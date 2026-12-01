import {
  generateDeckContent,
  generateOutline,
  generateSlideArt,
  refineSlideWithAI,
  type AskFn,
  type ImageFn,
  type SourceAttachment,
} from "./ai.ts";
import type { SlideStore } from "./db.ts";
import { buildStandaloneHtml } from "./html-export.ts";
import { buildPptx } from "./pptx.ts";
import {
  createBlankSlide,
  isDeckTheme,
  type DeckDensity,
  type DeckOutline,
  type DeckThemeId,
  type Slide,
} from "./types.ts";

export interface ApiDeps {
  store: SlideStore;
  askFn?: AskFn;
  imageFn?: ImageFn;
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

function errJson(error: string, status = 400): Response {
  return Response.json({ ok: false, error }, { status });
}

function safeDownloadFilename(title: string, ext: string): { ascii: string; utf8: string } {
  const cleaned = title.replace(/[\\/:*?"<>|\r\n]+/g, " ").trim().slice(0, 80) || "slide-craft-deck";
  const ascii = cleaned.replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, "-").replace(/^-+|-+$/g, "") || "slide-craft-deck";
  return { ascii: `${ascii}.${ext}`, utf8: encodeURIComponent(`${cleaned}.${ext}`) };
}

async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const data = await req.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Expected JSON object");
    }
    return data as Record<string, unknown>;
  } catch {
    throw new Error("Invalid JSON request body");
  }
}

function parseAttachments(raw: unknown): SourceAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 5)
    .map((item) => {
      const o = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      return {
        name: typeof o.name === "string" ? o.name.slice(0, 120) : "file.txt",
        content: typeof o.content === "string" ? o.content.slice(0, 20_000) : "",
      };
    })
    .filter((f) => f.content.trim().length > 0);
}

export async function handleApiRequest(req: Request, deps: ApiDeps): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname;
  const method = req.method.toUpperCase();
  const { store } = deps;

  if (path === "/healthz" && method === "GET") {
    return new Response("ok", { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
  }

  // Widget feed for ai-space panel
  if (path === "/api/widget" && method === "GET") {
    const { deckCount, totalSlides, recent } = store.stats();
    const items = recent.map((d) => ({
      text: `${d.title} · ${d.slideCount} slides`,
      url: `/#deck=${encodeURIComponent(d.id)}`,
      time: d.updatedAt,
    }));
    const blocks: unknown[] = [
      {
        type: "metric",
        label: { en: "Decks", zh: "演示文稿" },
        value: deckCount,
        caption: { en: `${totalSlides} slides total`, zh: `共 ${totalSlides} 页卡片` },
        url: "/",
      },
      {
        type: "metric",
        label: { en: "Total Slides", zh: "总页数" },
        value: totalSlides,
        url: "/",
      },
      ...recent.slice(0, 3).map((d) => ({
        type: "status",
        label: d.title,
        value: { en: `${d.slideCount} slides`, zh: `${d.slideCount} 页` },
        time: d.updatedAt,
        tone: "positive",
        url: `/#deck=${encodeURIComponent(d.id)}`,
      })),
    ];
    return json({
      ok: true,
      asOf: new Date().toISOString(),
      items,
      blocks,
    });
  }

  // Media serving
  const mediaMatch = /^\/api\/media\/([a-zA-Z0-9._-]+)$/.exec(path);
  if (mediaMatch && method === "GET") {
    const media = store.readMediaBytes(mediaMatch[1]!);
    if (!media) return errJson("Media not found", 404);
    return new Response(media.bytes, {
      status: 200,
      headers: {
        "content-type": media.mime,
        "x-content-type-options": "nosniff",
        "cache-control": "public, max-age=86400",
      },
    });
  }

  // List / Create decks
  if (path === "/api/decks") {
    if (method === "GET") {
      return json({ ok: true, decks: store.listDecks() });
    }
    if (method === "POST") {
      try {
        const body = await readJsonBody(req);
        const lang = typeof body.language === "string" ? body.language : "en";
        const theme: DeckThemeId = isDeckTheme(body.theme) ? body.theme : "editorial";
        const title =
          typeof body.title === "string" && body.title.trim()
            ? body.title.trim()
            : /^zh/i.test(lang)
              ? "未命名卡片演示"
              : "Untitled Presentation";
        const subtitle = typeof body.subtitle === "string" ? body.subtitle : "";
        const slides = Array.isArray(body.slides) && body.slides.length > 0
          ? (body.slides as Slide[])
          : [createBlankSlide("hero", lang), createBlankSlide("bullets", lang), createBlankSlide("closing", lang)];

        const deck = store.createDeck({ title, subtitle, theme, language: lang, slides });
        return json({ ok: true, deck }, 201);
      } catch (e) {
        return errJson(String((e as Error).message ?? e), 400);
      }
    }
  }

  // AI Outline
  if (path === "/api/ai/outline" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      if (!topic) return errJson("Topic is required", 400);
      const slideCount = typeof body.slideCount === "number" ? body.slideCount : 8;
      const density: DeckDensity =
        body.density === "concise" || body.density === "detailed" ? body.density : "balanced";
      const notes = typeof body.notes === "string" ? body.notes : undefined;
      const files = parseAttachments(body.files);

      const outline = await generateOutline({ topic, notes, files, slideCount, density }, deps.askFn);
      return json({ ok: true, outline });
    } catch (e) {
      return errJson(String((e as Error).message ?? e), 502);
    }
  }

  // AI Full Deck Generation
  if (path === "/api/ai/generate" && method === "POST") {
    try {
      const body = await readJsonBody(req);
      const topic = typeof body.topic === "string" ? body.topic.trim() : "";
      const outline = body.outline && typeof body.outline === "object" ? (body.outline as DeckOutline) : undefined;
      if (!topic && !outline) return errJson("Topic or outline is required", 400);

      const slideCount = typeof body.slideCount === "number" ? body.slideCount : 8;
      const density: DeckDensity =
        body.density === "concise" || body.density === "detailed" ? body.density : "balanced";
      const theme: DeckThemeId = isDeckTheme(body.theme) ? body.theme : "editorial";
      const notes = typeof body.notes === "string" ? body.notes : undefined;
      const files = parseAttachments(body.files);

      const generated = await generateDeckContent(
        { topic, notes, files, slideCount, density, theme, outline },
        deps.askFn,
      );
      const deck = store.createDeck({
        title: generated.title,
        subtitle: generated.subtitle,
        theme,
        language: generated.language,
        slides: generated.slides,
      });
      return json({ ok: true, deck }, 201);
    } catch (e) {
      return errJson(String((e as Error).message ?? e), 502);
    }
  }

  // Single deck operations & sub-routes
  const deckSubMatch = /^\/api\/decks\/([^/]+)(?:\/(.*))?$/.exec(path);
  if (deckSubMatch) {
    const deckId = decodeURIComponent(deckSubMatch[1]!);
    const sub = deckSubMatch[2] ?? "";

    // GET / PUT / DELETE /api/decks/:id
    if (!sub) {
      if (method === "GET") {
        const deck = store.getDeck(deckId);
        if (!deck) return errJson("Deck not found", 404);
        return json({ ok: true, deck });
      }
      if (method === "PUT") {
        try {
          const body = await readJsonBody(req);
          const updated = store.updateDeck(deckId, {
            title: typeof body.title === "string" ? body.title : undefined,
            subtitle: typeof body.subtitle === "string" ? body.subtitle : undefined,
            theme: isDeckTheme(body.theme) ? body.theme : undefined,
            language: typeof body.language === "string" ? body.language : undefined,
            slides: Array.isArray(body.slides) ? (body.slides as Slide[]) : undefined,
          });
          if (!updated) return errJson("Deck not found", 404);
          return json({ ok: true, deck: updated });
        } catch (e) {
          return errJson(String((e as Error).message ?? e), 400);
        }
      }
      if (method === "DELETE") {
        const ok = store.deleteDeck(deckId);
        if (!ok) return errJson("Deck not found", 404);
        return json({ ok: true });
      }
    }

    // POST /api/decks/:id/duplicate
    if (sub === "duplicate" && method === "POST") {
      const copy = store.duplicateDeck(deckId);
      if (!copy) return errJson("Deck not found", 404);
      return json({ ok: true, deck: copy }, 201);
    }

    // GET /api/decks/:id/export.pptx
    if (sub === "export.pptx" && method === "GET") {
      const deck = store.getDeck(deckId);
      if (!deck) return errJson("Deck not found", 404);
      const bytes = buildPptx(deck, (u) => store.readMediaByUrl(u));
      const { ascii, utf8 } = safeDownloadFilename(deck.title, "pptx");
      return new Response(bytes, {
        status: 200,
        headers: {
          "content-type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`,
          "cache-control": "no-store",
        },
      });
    }

    // GET /api/decks/:id/export.html
    if (sub === "export.html" && method === "GET") {
      const deck = store.getDeck(deckId);
      if (!deck) return errJson("Deck not found", 404);
      const html = buildStandaloneHtml(deck, (u) => store.readMediaByUrl(u));
      const { ascii, utf8 } = safeDownloadFilename(deck.title, "html");
      return new Response(html, {
        status: 200,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`,
          "cache-control": "no-store",
        },
      });
    }

    // Slide AI actions: /api/decks/:id/slides/:slideId/refine or /visual
    const slideAction = /^slides\/([^/]+)\/(refine|visual)$/.exec(sub);
    if (slideAction) {
      const slideId = decodeURIComponent(slideAction[1]!);
      const action = slideAction[2]!;
      const deck = store.getDeck(deckId);
      if (!deck) return errJson("Deck not found", 404);
      const idx = deck.slides.findIndex((s) => s.id === slideId);
      if (idx === -1) return errJson("Slide not found", 404);

      if (action === "refine" && method === "POST") {
        try {
          const body = await readJsonBody(req);
          const instruction = typeof body.instruction === "string" ? body.instruction.trim() : "";
          if (!instruction) return errJson("Instruction is required", 400);
          const updatedSlide = await refineSlideWithAI(deck, idx, instruction, deps.askFn);
          const nextSlides = [...deck.slides];
          nextSlides[idx] = updatedSlide;
          const saved = store.updateDeck(deckId, { slides: nextSlides })!;
          return json({ ok: true, slide: updatedSlide, deck: saved });
        } catch (e) {
          return errJson(String((e as Error).message ?? e), 502);
        }
      }

      if (action === "visual" && method === "POST") {
        try {
          const body = await readJsonBody(req).catch(() => ({} as Record<string, unknown>));
          const customPrompt = typeof body.prompt === "string" ? body.prompt.trim() : undefined;
          const art = await generateSlideArt(deck.slides[idx]!, deck.theme, customPrompt, deps.imageFn);
          const savedMedia = store.saveMediaBase64(art.data, art.type);
          const updatedSlide: Slide = {
            ...deck.slides[idx]!,
            imageUrl: savedMedia.url,
            imagePrompt: art.prompt,
          };
          const nextSlides = [...deck.slides];
          nextSlides[idx] = updatedSlide;
          const saved = store.updateDeck(deckId, { slides: nextSlides })!;
          return json({ ok: true, slide: updatedSlide, deck: saved });
        } catch (e) {
          return errJson(String((e as Error).message ?? e), 502);
        }
      }

      if (action === "visual" && method === "DELETE") {
        const oldUrl = deck.slides[idx]!.imageUrl;
        const updatedSlide: Slide = { ...deck.slides[idx]! };
        delete updatedSlide.imageUrl;
        delete updatedSlide.imageCaption;
        const nextSlides = [...deck.slides];
        nextSlides[idx] = updatedSlide;
        const saved = store.updateDeck(deckId, { slides: nextSlides })!;
        // Clean up file if unused in this deck
        if (oldUrl && !nextSlides.some((s) => s.imageUrl === oldUrl)) {
          store.deleteMediaByUrl(oldUrl);
        }
        return json({ ok: true, slide: updatedSlide, deck: saved });
      }
    }
  }

  if (path.startsWith("/api/")) {
    return errJson("Not found", 404);
  }
  return null;
}
