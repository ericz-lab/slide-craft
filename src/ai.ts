import { ask as defaultAsk, generateImage as defaultGenerateImage, type AskOptions, type GeneratedImageResult, type ImageOptions } from "../model.ts";
import {
  DECK_THEMES,
  VALID_LAYOUTS,
  type Deck,
  type DeckDensity,
  type DeckOutline,
  type DeckThemeId,
  type OutlineItem,
  type Slide,
  type SlideLayout,
  isSlideLayout,
  makeId,
  normalizeSlide,
} from "./types.ts";

export interface SourceAttachment {
  name: string;
  content: string;
}

export interface OutlineRequest {
  topic: string;
  notes?: string;
  files?: SourceAttachment[];
  slideCount?: number;
  density?: DeckDensity;
  theme?: DeckThemeId;
}

export interface GenerateDeckRequest extends OutlineRequest {
  outline?: DeckOutline;
}

export type AskFn = (prompt: string, opts?: AskOptions) => Promise<string>;
export type ImageFn = (prompt: string, opts?: ImageOptions) => Promise<GeneratedImageResult>;

export function detectLanguage(text: string): "zh" | "en" {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  return cjk >= 4 ? "zh" : "en";
}

export function parseJsonPayload<T = unknown>(raw: string): T {
  const trimmed = raw.trim();
  const candidates: string[] = [];

  // 1. Inside fenced code block
  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi;
  let m: RegExpExecArray | null;
  while ((m = fenceRegex.exec(trimmed)) !== null) {
    if (m[1]) candidates.push(m[1].trim());
  }

  // 2. Whole string
  candidates.push(trimmed);

  // 3. First { ... } or [ ... ] slice
  const firstObj = trimmed.indexOf("{");
  const lastObj = trimmed.lastIndexOf("}");
  if (firstObj !== -1 && lastObj > firstObj) {
    candidates.push(trimmed.slice(firstObj, lastObj + 1));
  }
  const firstArr = trimmed.indexOf("[");
  const lastArr = trimmed.lastIndexOf("]");
  if (firstArr !== -1 && lastArr > firstArr) {
    candidates.push(trimmed.slice(firstArr, lastArr + 1));
  }

  for (const cand of candidates) {
    try {
      return JSON.parse(cand) as T;
    } catch {
      // Try removing trailing commas before } or ]
      const cleaned = cand.replace(/,\s*([}\]])/g, "$1");
      try {
        return JSON.parse(cleaned) as T;
      } catch {
        // continue
      }
    }
  }
  throw new Error("Could not parse structured JSON from AI response.");
}

function formatSourceMaterial(notes?: string, files?: SourceAttachment[]): string {
  const parts: string[] = [];
  if (notes && notes.trim()) {
    parts.push(`### Additional Notes\n${notes.trim().slice(0, 12_000)}`);
  }
  if (Array.isArray(files) && files.length > 0) {
    for (const f of files.slice(0, 5)) {
      if (!f?.content?.trim()) continue;
      parts.push(`### Attached File: ${f.name.slice(0, 120)}\n${f.content.trim().slice(0, 12_000)}`);
    }
  }
  return parts.join("\n\n").slice(0, 32_000);
}

export function normalizeOutline(raw: unknown, fallbackTopic: string, targetCount: number): DeckOutline {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const language = typeof obj.language === "string" && obj.language.trim()
    ? obj.language.trim().slice(0, 16)
    : detectLanguage(fallbackTopic);
  const title = typeof obj.title === "string" && obj.title.trim() ? obj.title.trim().slice(0, 200) : fallbackTopic.slice(0, 120);
  const subtitle = typeof obj.subtitle === "string" ? obj.subtitle.trim().slice(0, 360) : "";

  const rawSlides = Array.isArray(obj.slides) ? obj.slides : [];
  const slides: OutlineItem[] = rawSlides
    .slice(0, 16)
    .map((item, idx) => {
      const o = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
      let layout: SlideLayout = isSlideLayout(o.layout) ? o.layout : "bullets";
      if (idx === 0 && !isSlideLayout(o.layout)) layout = "hero";
      return {
        title: typeof o.title === "string" && o.title.trim() ? o.title.trim().slice(0, 180) : `Slide ${idx + 1}`,
        layout,
        summary: typeof o.summary === "string" ? o.summary.trim().slice(0, 360) : "",
      };
    })
    .filter((s) => s.title);

  if (slides.length === 0) {
    slides.push(
      { title, layout: "hero", summary: subtitle || fallbackTopic },
      { title: language === "zh" ? "核心观点" : "Key Takeaways", layout: "bullets", summary: "" },
      { title: language === "zh" ? "总结与下一步" : "Summary & Next Steps", layout: "closing", summary: "" },
    );
  }
  return { title, subtitle, language, slides: slides.slice(0, Math.max(3, Math.min(16, targetCount + 2))) };
}

export async function generateOutline(req: OutlineRequest, askFn: AskFn = defaultAsk): Promise<DeckOutline> {
  const topic = req.topic.trim();
  if (!topic) throw new Error("Topic or prompt is required.");
  const slideCount = Math.max(5, Math.min(14, Math.round(req.slideCount ?? 8)));
  const density: DeckDensity = req.density ?? "balanced";
  const sourceBlock = formatSourceMaterial(req.notes, req.files);
  const lang = detectLanguage(`${topic}\n${req.notes ?? ""}`);

  const system = `You are an elite presentation strategist and Gamma-style editorial deck architect.
Always output ONLY valid JSON (no prose, no markdown fences if avoidable).
Preserve the exact language of the user's input (${lang === "zh" ? "Chinese (中文)" : "English"}).
Choose varied layouts across slides so consecutive slides feel dynamic and magazine-grade.
Allowed layouts: ${VALID_LAYOUTS.join(", ")}.
First slide should be "hero" and last slide should be "closing".`;

  const prompt = `Create a ${slideCount}-slide presentation outline.
Density: ${density}
Topic / Brief:
${topic}

${sourceBlock ? `Reference Material:\n${sourceBlock}\n` : ""}
Return strictly this JSON schema:
{
  "title": "Deck title",
  "subtitle": "One-sentence thesis subtitle",
  "language": "${lang}",
  "slides": [
    {
      "title": "Sharp slide headline",
      "layout": "hero | bullets | two-column | stat-grid | timeline | comparison | chart-bars | quote | closing",
      "summary": "1-2 sentence plan of what evidence, metrics, or narrative belongs on this slide"
    }
  ]
}`;

  const raw = await askFn(prompt, { tag: "outline", system, timeoutMs: 180_000 });
  const parsed = parseJsonPayload(raw);
  return normalizeOutline(parsed, topic, slideCount);
}

const SLIDE_SCHEMA_GUIDE = `Each slide object must follow this structure depending on its "layout":
Common fields for ALL layouts:
- "layout": one of ${VALID_LAYOUTS.join(" | ")}
- "eyebrow": short uppercase/category kicker (2-5 words)
- "title": crisp editorial headline (impactful, never generic)
- "subtitle": 1 short sentence of context or takeaway (can be "" on quote slides)
- "notes": practical 1-3 sentence speaker note for the presenter

Layout-specific fields:
- "hero": "meta" (author, date, or occasion)
- "bullets": "items": [{ "heading": "Bold lead-in", "detail": "Crisp supporting point" }] (3-5 items)
- "two-column": "leftTitle", "leftPoints": ["..."], "rightTitle", "rightPoints": ["..."] (3-4 points each)
- "stat-grid": "stats": [{ "value": "3.4x", "label": "Short KPI name", "note": "Short context" }] (3-4 stats)
- "timeline": "steps": [{ "step": "Q1 / 01", "title": "Milestone", "detail": "What ships" }] (3-5 steps)
- "comparison": "leftTitle" (e.g. Before / Option A), "leftPoints": ["..."], "rightTitle" (e.g. After / Option B), "rightPoints": ["..."]
- "chart-bars": "bars": [{ "label": "Category", "value": 85, "display": "85%", "note": "Short note" }] (3-6 numeric bars; value must be a positive number!)
- "quote": "quote" (memorable editorial pull-quote), "attribution" (speaker/source), "role" (title or context)
- "closing": "cta" (next step / call to action), "contact" (team, email, or closing line)`;

export function parseGeneratedDeckResponse(
  raw: string,
  fallback: { title: string; subtitle: string; language: string },
): { title: string; subtitle: string; language: string; slides: Slide[] } {
  const parsed = parseJsonPayload<Record<string, unknown>>(raw);
  const title = typeof parsed.title === "string" && parsed.title.trim()
    ? parsed.title.trim().slice(0, 200)
    : fallback.title;
  const subtitle = typeof parsed.subtitle === "string"
    ? parsed.subtitle.trim().slice(0, 500)
    : fallback.subtitle;
  const language = typeof parsed.language === "string" && parsed.language.trim()
    ? parsed.language.trim().slice(0, 16)
    : fallback.language;

  const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
  if (rawSlides.length === 0) {
    throw new Error("AI response did not include any slides.");
  }
  const slides = rawSlides.slice(0, 20).map((s, idx) => {
    const normalized = normalizeSlide(s, idx);
    normalized.id = makeId("sl");
    return normalized;
  });

  return { title, subtitle, language, slides };
}

export async function generateDeckContent(
  req: GenerateDeckRequest,
  askFn: AskFn = defaultAsk,
): Promise<{ title: string; subtitle: string; language: string; slides: Slide[] }> {
  const topic = req.topic.trim();
  if (!topic && !req.outline) throw new Error("Topic or outline is required.");

  const slideCount = req.outline?.slides?.length
    ? req.outline.slides.length
    : Math.max(5, Math.min(14, Math.round(req.slideCount ?? 8)));
  const density: DeckDensity = req.density ?? "balanced";
  const sourceBlock = formatSourceMaterial(req.notes, req.files);
  const lang = req.outline?.language || detectLanguage(`${topic}\n${req.notes ?? ""}`);

  const densityInstruction =
    density === "concise"
      ? "Keep every bullet and detail ultra-punchy (max 12-16 words per point). High visual breathing room."
      : density === "detailed"
        ? "Provide substantive executive detail, rich metrics, and thorough speaker notes while staying readable on 16:9 cards."
        : "Balance punchy scannable headlines with concrete supporting facts (15-24 words per point).";

  const system = `You are an award-winning presentation designer building Gamma-style visual card decks.
Return ONLY valid JSON matching the exact schema. Do not wrap in commentary.
Preserve the user's language strictly (${lang === "zh" ? "Chinese (中文)" : "English"}).
Ground numbers and facts in the provided reference material whenever supplied; if making illustrative metrics for a conceptual topic, keep them realistic and clearly framed.
Vary layouts across slides (mix hero, stat-grid, bullets, two-column, chart-bars, timeline, comparison, quote, closing).
${densityInstruction}`;

  const outlineBlock = req.outline
    ? `Follow this approved slide-by-slide outline:\n${JSON.stringify(req.outline, null, 2)}`
    : `Design ${slideCount} well-paced slides starting with "hero" and ending with "closing".`;

  const prompt = `Build a complete ${slideCount}-slide presentation deck in JSON.

Topic / Goal:
${topic || req.outline?.title || ""}

${outlineBlock}

${sourceBlock ? `Reference Material:\n${sourceBlock}\n` : ""}

${SLIDE_SCHEMA_GUIDE}

Return strictly this JSON envelope:
{
  "title": "Deck title",
  "subtitle": "Subtitle",
  "language": "${lang}",
  "slides": [ ... ]
}`;

  const raw = await askFn(prompt, { tag: "generate", system, timeoutMs: 240_000 });
  return parseGeneratedDeckResponse(raw, {
    title: req.outline?.title || topic.slice(0, 120) || "Untitled Deck",
    subtitle: req.outline?.subtitle || "",
    language: lang,
  });
}

export async function refineSlideWithAI(
  deck: Deck,
  slideIndex: number,
  instruction: string,
  askFn: AskFn = defaultAsk,
): Promise<Slide> {
  const slide = deck.slides[slideIndex];
  if (!slide) throw new Error("Slide not found.");
  const cleanInstruction = instruction.trim();
  if (!cleanInstruction) throw new Error("Refinement instruction is required.");

  const lang = detectLanguage(`${slide.title} ${slide.subtitle} ${cleanInstruction}`) || deck.language;
  const system = `You are an expert presentation editor refining one slide inside an existing deck.
Return ONLY a single valid JSON object representing the updated slide.
Keep the slide's language consistent (${lang === "zh" ? "Chinese (中文)" : "English"}) unless the user explicitly asks to translate it.
You may switch "layout" if the instruction calls for it (e.g. turning bullets into stat-grid or chart-bars or comparison).
${SLIDE_SCHEMA_GUIDE}`;

  const prompt = `Deck title: ${deck.title}
Slide position: ${slideIndex + 1} of ${deck.slides.length}
Current slide JSON:
${JSON.stringify(slide, null, 2)}

User refinement request:
${cleanInstruction}

Return ONLY the updated slide JSON object.`;

  const raw = await askFn(prompt, { tag: "rewrite", system, timeoutMs: 180_000 });
  const parsed = parseJsonPayload<Record<string, unknown>>(raw);
  const updated = normalizeSlide(parsed, slideIndex);
  // Preserve identity and existing image unless replaced
  updated.id = slide.id;
  if (slide.imageUrl && !updated.imageUrl) {
    updated.imageUrl = slide.imageUrl;
    updated.imageCaption = updated.imageCaption || slide.imageCaption;
    updated.imagePrompt = updated.imagePrompt || slide.imagePrompt;
  }
  return updated;
}

export function buildSlideImagePrompt(slide: Slide, themeId: DeckThemeId, customPrompt?: string): string {
  const theme = DECK_THEMES[themeId] ?? DECK_THEMES.editorial;
  const paletteHint = `Color palette harmonized with background ${theme.bg}, accent ${theme.accent}, surface ${theme.surface}.`;
  if (customPrompt && customPrompt.trim()) {
    return `${customPrompt.trim()}. Clean modern editorial presentation illustration, minimal composition, sharp geometry, high aesthetic polish, NO text, NO letters, NO watermarks. ${paletteHint}`;
  }
  const summaryParts = [
    slide.eyebrow,
    slide.title,
    slide.subtitle,
    ...(slide.items ?? []).slice(0, 3).map((x) => x.heading),
    ...(slide.stats ?? []).slice(0, 2).map((x) => x.label),
  ]
    .filter(Boolean)
    .join(" — ");

  return `Minimalist editorial spot illustration for a presentation slide about: ${summaryParts.slice(0, 420)}. Style: magazine-grade architectural & conceptual art direction, crisp lighting, tactile paper or sleek studio finish, clean focal subject, generous negative space, absolutely NO text, NO words, NO numbers, NO watermarks. ${paletteHint}`;
}

export async function generateSlideArt(
  slide: Slide,
  themeId: DeckThemeId,
  customPrompt?: string,
  imageFn: ImageFn = defaultGenerateImage,
): Promise<{ data: string; type: string; prompt: string }> {
  const prompt = buildSlideImagePrompt(slide, themeId, customPrompt);
  const res = await imageFn(prompt, { tag: "slide-art", images: [], timeoutMs: 600_000 });
  return { data: res.data, type: res.type, prompt };
}
