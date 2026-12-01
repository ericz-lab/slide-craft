import { afterEach, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { generateDeckContent, generateOutline, parseJsonPayload, refineSlideWithAI } from "../src/ai.ts";
import { handleApiRequest } from "../src/api.ts";
import { SlideStore } from "../src/db.ts";
import { buildStandaloneHtml } from "../src/html-export.ts";
import { buildPptx, crc32, xmlEscape } from "../src/pptx.ts";
import { createBlankSlide, type Deck } from "../src/types.ts";

// Minimal valid 1x1 transparent PNG
const TINY_PNG_B64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "slide-craft-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
});

describe("SlideStore (SQLite CRUD & Media)", () => {
  test("seeds one bilingual demo deck on first boot only", () => {
    const dir = makeTempDir();
    const store = new SlideStore(dir);
    const list1 = store.listDecks();
    expect(list1.length).toBe(1);
    expect(list1[0]!.id).toBe("deck_demo_showcase");
    expect(list1[0]!.slideCount).toBeGreaterThanOrEqual(7);
    store.close();

    // Reopen should not duplicate demo deck
    const store2 = new SlideStore(dir);
    expect(store2.listDecks().length).toBe(1);
    store2.close();
  });

  test("supports full CRUD, duplicate, and safe media storage", () => {
    const dir = makeTempDir();
    const store = new SlideStore(dir);

    const created = store.createDeck({
      title: "Product Roadmap",
      subtitle: "2026 Priorities",
      theme: "midnight",
      language: "en",
      slides: [createBlankSlide("hero", "en"), createBlankSlide("stat-grid", "en")],
    });
    expect(created.id).toMatch(/^deck_/);
    expect(created.theme).toBe("midnight");
    expect(created.slides.length).toBe(2);

    const fetched = store.getDeck(created.id);
    expect(fetched?.title).toBe("Product Roadmap");

    const updated = store.updateDeck(created.id, { title: "Roadmap v2", theme: "swiss" });
    expect(updated?.title).toBe("Roadmap v2");
    expect(updated?.theme).toBe("swiss");

    const copy = store.duplicateDeck(created.id);
    expect(copy).not.toBeNull();
    expect(copy!.id).not.toBe(created.id);
    expect(copy!.title).toContain("(Copy)");

    // Media save + read + path traversal rejection
    const savedImg = store.saveMediaBase64(TINY_PNG_B64, "image/png");
    expect(savedImg.url).toMatch(/^api\/media\/img_.*\.png$/);
    const bytes = store.readMediaByUrl(savedImg.url);
    expect(bytes).not.toBeNull();
    expect(bytes!.mime).toBe("image/png");
    expect(bytes!.bytes[0]).toBe(0x89);
    expect(bytes!.bytes[1]).toBe(0x50); // 'P'
    expect(store.readMediaBytes("../slide-craft.db")).toBeNull();

    expect(store.deleteDeck(created.id)).toBe(true);
    expect(store.getDeck(created.id)).toBeNull();
    store.close();
  });
});

describe("AI JSON parsing and workflows", () => {
  test("parses fenced, wrapped, and trailing-comma JSON safely", () => {
    expect(parseJsonPayload<{ a: number }>('```json\n{"a": 1,}\n```')).toEqual({ a: 1 });
    expect(parseJsonPayload<{ ok: boolean }>('Here is the result:\n{"ok": true}\nThanks!')).toEqual({ ok: true });
    expect(() => parseJsonPayload("not json at all")).toThrow();
  });

  test("generateOutline, generateDeckContent, and refineSlideWithAI preserve structure", async () => {
    const outline = await generateOutline(
      { topic: "2026 季度业务复盘", slideCount: 6, density: "balanced" },
      async () =>
        JSON.stringify({
          title: "2026 季度业务复盘",
          subtitle: "增长与效率双轮驱动",
          language: "zh",
          slides: [
            { title: "封面", layout: "hero", summary: "总览" },
            { title: "核心指标", layout: "stat-grid", summary: "KPI" },
            { title: "结束", layout: "closing", summary: "CTA" },
          ],
        }),
    );
    expect(outline.language).toBe("zh");
    expect(outline.slides.length).toBe(3);

    const deckData = await generateDeckContent(
      { topic: "2026 季度业务复盘", outline },
      async () =>
        '```json\n' +
        JSON.stringify({
          title: "2026 季度业务复盘",
          subtitle: "增长与效率双轮驱动",
          language: "zh",
          slides: [
            { layout: "hero", eyebrow: "Q3", title: "业务复盘", subtitle: "概览", meta: "2026", notes: "开场" },
            {
              layout: "chart-bars",
              eyebrow: "DATA",
              title: "区域增长",
              subtitle: "同比表现",
              bars: [
                { label: "华东", value: 88, display: "88%" },
                { label: "华南", value: 72, display: "72%" },
              ],
              notes: "重点看华东",
            },
          ],
        }) +
        "\n```",
    );
    expect(deckData.slides.length).toBe(2);
    expect(deckData.slides[1]!.bars?.[0]?.value).toBe(88);

    const fakeDeck: Deck = {
      id: "deck_1",
      title: deckData.title,
      subtitle: deckData.subtitle,
      theme: "editorial",
      aspectRatio: "16:9",
      language: "zh",
      slides: deckData.slides,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const refined = await refineSlideWithAI(fakeDeck, 1, "转为 KPI 指标卡片", async () =>
      JSON.stringify({
        layout: "stat-grid",
        eyebrow: "KPI",
        title: "区域增长亮点",
        subtitle: "双位数扩张",
        stats: [{ value: "+88%", label: "华东增速", note: "领跑全国" }],
        notes: "强调华东",
      }),
    );
    expect(refined.id).toBe(fakeDeck.slides[1]!.id);
    expect(refined.layout).toBe("stat-grid");
    expect(refined.stats?.[0]?.value).toBe("+88%");
  });
});

describe("PPTX OOXML Builder & Standalone HTML Export", () => {
  test("xmlEscape escapes special characters and strips invalid control chars", () => {
    expect(xmlEscape(`A & B <C> "D" 'E'\x00\x07`)).toBe("A &amp; B &lt;C&gt; &quot;D&quot; &apos;E&apos;");
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  test("builds valid PPTX archive with all layouts, speaker notes, XML escaping, and embedded PNG", () => {
    const dir = makeTempDir();
    const store = new SlideStore(dir);
    const demo = store.getDeck("deck_demo_showcase")!;
    const savedImg = store.saveMediaBase64(TINY_PNG_B64, "image/png");

    // Inject special XML characters & image into slide 1 + bullets slide
    demo.title = `Q3 Strategy & Growth <2026> "Live"`;
    demo.slides[0]!.imageUrl = savedImg.url;
    demo.slides.push({
      ...createBlankSlide("bullets", "en"),
      title: `Bullets & Notes <Check> 'OK'`,
      notes: `Speaker note with & < > "quotes"`,
      imageUrl: savedImg.url,
    });

    const pptxBytes = buildPptx(demo, (u) => store.readMediaByUrl(u));
    // Verify ZIP PK header
    expect(pptxBytes[0]).toBe(0x50); // P
    expect(pptxBytes[1]).toBe(0x4b); // K
    expect(pptxBytes[2]).toBe(0x03);
    expect(pptxBytes[3]).toBe(0x04);

    const outPath = join(dir, "test-deck.pptx");
    writeFileSync(outPath, pptxBytes);

    // Validate ZIP integrity and parse every XML part inside with Python's stdlib zipfile + ElementTree
    const checkScript = `
import sys, zipfile, xml.etree.ElementTree as ET
path = sys.argv[1]
with zipfile.ZipFile(path, 'r') as zf:
    bad = zf.testzip()
    assert bad is None, f"Corrupt zip member: {bad}"
    names = set(zf.namelist())
    for req in [
        '[Content_Types].xml',
        '_rels/.rels',
        'ppt/presentation.xml',
        'ppt/slides/slide1.xml',
        'ppt/notesSlides/notesSlide1.xml',
        'ppt/media/image1.png',
    ]:
        assert req in names, f"Missing {req}"
    for name in names:
        if name.endswith('.xml') or name.endswith('.rels'):
            ET.fromstring(zf.read(name))
    slide1 = zf.read('ppt/slides/slide1.xml').decode('utf-8')
    assert 'r:embed="rId3"' in slide1
print("OK:" + str(len(names)))
`;
    const proc = Bun.spawnSync(["python3", "-c", checkScript, outPath]);
    expect(proc.exitCode).toBe(0);
    expect(new TextDecoder().decode(proc.stdout).trim()).toMatch(/^OK:\d+$/);

    // Also verify standalone HTML export
    const html = buildStandaloneHtml(demo, (u) => store.readMediaByUrl(u));
    expect(html).toContain("<!doctype html>");
    expect(html).toContain("Q3 Strategy &amp; Growth &lt;2026&gt;");
    expect(html).toContain("data:image/png;base64,");
    expect(html).toContain("ArrowRight");

    store.close();
  });
});

describe("HTTP API routes", () => {
  test("serves healthz, widget, deck CRUD, AI endpoints, media, and exports", async () => {
    const dir = makeTempDir();
    const store = new SlideStore(dir);
    const deps = {
      store,
      askFn: async () =>
        JSON.stringify({
          title: "AI Deck",
          subtitle: "Generated",
          language: "en",
          slides: [
            { layout: "hero", eyebrow: "INTRO", title: "AI Deck", subtitle: "Fast", meta: "2026", notes: "Hi" },
            { layout: "closing", eyebrow: "END", title: "Thanks", subtitle: "Q&A", cta: "Start", notes: "Bye" },
          ],
        }),
      imageFn: async () => ({ type: "image/png", data: TINY_PNG_B64, text: "drawn" }),
    };

    // /healthz
    const hz = await handleApiRequest(new Request("http://127.0.0.1/healthz"), deps);
    expect(hz?.status).toBe(200);
    expect(await hz?.text()).toBe("ok");

    // /api/widget
    const wRes = await handleApiRequest(new Request("http://127.0.0.1/api/widget"), deps);
    expect(wRes?.status).toBe(200);
    const widget = (await wRes?.json()) as { ok: boolean; items: unknown[]; blocks: unknown[] };
    expect(widget.ok).toBe(true);
    expect(widget.items.length).toBeGreaterThanOrEqual(1);
    expect(widget.blocks.length).toBeGreaterThanOrEqual(2);

    // GET /api/decks
    const listRes = await handleApiRequest(new Request("http://127.0.0.1/api/decks"), deps);
    const listData = (await listRes?.json()) as { ok: boolean; decks: { id: string }[] };
    expect(listData.ok).toBe(true);
    const demoId = listData.decks[0]!.id;

    // POST /api/ai/generate
    const genRes = await handleApiRequest(
      new Request("http://127.0.0.1/api/ai/generate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic: "Launch Plan", theme: "forest", slideCount: 5 }),
      }),
      deps,
    );
    expect(genRes?.status).toBe(201);
    const genData = (await genRes?.json()) as { ok: boolean; deck: Deck };
    expect(genData.deck.theme).toBe("forest");
    expect(genData.deck.slides.length).toBe(2);

    // POST /api/decks/:id/slides/:slideId/visual + GET /api/media/:file
    const firstSlideId = genData.deck.slides[0]!.id;
    const visRes = await handleApiRequest(
      new Request(`http://127.0.0.1/api/decks/${genData.deck.id}/slides/${firstSlideId}/visual`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      deps,
    );
    expect(visRes?.status).toBe(200);
    const visData = (await visRes?.json()) as { ok: boolean; slide: { imageUrl?: string } };
    expect(visData.slide.imageUrl).toMatch(/^api\/media\/img_.*\.png$/);

    const mediaRes = await handleApiRequest(new Request(`http://127.0.0.1/${visData.slide.imageUrl}`), deps);
    expect(mediaRes?.status).toBe(200);
    expect(mediaRes?.headers.get("content-type")).toBe("image/png");

    // GET /api/decks/:id/export.pptx
    const pptxRes = await handleApiRequest(
      new Request(`http://127.0.0.1/api/decks/${demoId}/export.pptx`),
      deps,
    );
    expect(pptxRes?.status).toBe(200);
    expect(pptxRes?.headers.get("content-type")).toContain("presentationml.presentation");
    const pptxBuf = new Uint8Array(await pptxRes!.arrayBuffer());
    expect(pptxBuf[0]).toBe(0x50);
    expect(pptxBuf[1]).toBe(0x4b);

    // GET /api/decks/:id/export.html
    const htmlRes = await handleApiRequest(
      new Request(`http://127.0.0.1/api/decks/${demoId}/export.html`),
      deps,
    );
    expect(htmlRes?.status).toBe(200);
    expect(htmlRes?.headers.get("content-type")).toContain("text/html");
    const htmlBody = await htmlRes!.text();
    expect(htmlBody).toContain("<!doctype html>");

    store.close();
  });
});
