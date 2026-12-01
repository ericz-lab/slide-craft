export type DeckThemeId = "editorial" | "swiss" | "midnight" | "forest" | "sand";

export type SlideLayout =
  | "hero"
  | "bullets"
  | "two-column"
  | "stat-grid"
  | "timeline"
  | "comparison"
  | "chart-bars"
  | "quote"
  | "closing";

export type DeckDensity = "concise" | "balanced" | "detailed";

export interface BulletItem {
  heading: string;
  detail: string;
}

export interface StatItem {
  value: string;
  label: string;
  note: string;
}

export interface TimelineStep {
  step: string;
  title: string;
  detail: string;
}

export interface BarItem {
  label: string;
  value: number;
  display?: string;
  note?: string;
}

export interface Slide {
  id: string;
  layout: SlideLayout;
  eyebrow: string;
  title: string;
  subtitle: string;
  notes: string;
  imageUrl?: string;
  imageCaption?: string;
  imagePrompt?: string;
  // hero / closing
  meta?: string;
  cta?: string;
  contact?: string;
  // bullets
  items?: BulletItem[];
  // two-column / comparison
  leftTitle?: string;
  leftPoints?: string[];
  rightTitle?: string;
  rightPoints?: string[];
  // stat-grid
  stats?: StatItem[];
  // timeline
  steps?: TimelineStep[];
  // chart-bars
  bars?: BarItem[];
  // quote
  quote?: string;
  attribution?: string;
  role?: string;
}

export interface Deck {
  id: string;
  title: string;
  subtitle: string;
  theme: DeckThemeId;
  aspectRatio: "16:9";
  language: string;
  slides: Slide[];
  createdAt: string;
  updatedAt: string;
}

export interface DeckSummary {
  id: string;
  title: string;
  subtitle: string;
  theme: DeckThemeId;
  aspectRatio: "16:9";
  language: string;
  slideCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OutlineItem {
  title: string;
  layout: SlideLayout;
  summary: string;
}

export interface DeckOutline {
  title: string;
  subtitle: string;
  language: string;
  slides: OutlineItem[];
}

export interface DeckThemeSpec {
  id: DeckThemeId;
  nameEn: string;
  nameZh: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  accentInk: string;
  border: string;
  isDark: boolean;
  headingFont: string;
  bodyFont: string;
}

export const DECK_THEMES: Record<DeckThemeId, DeckThemeSpec> = {
  editorial: {
    id: "editorial",
    nameEn: "Warm Editorial",
    nameZh: "暖纸编辑",
    bg: "#faf8f4",
    surface: "#f3efe6",
    surfaceAlt: "#eae3d5",
    ink: "#171717",
    muted: "#57534e",
    accent: "#c2410c",
    accentSoft: "#fde8dc",
    accentInk: "#ffffff",
    border: "#e2d9cb",
    isDark: false,
    headingFont: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
    bodyFont: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  swiss: {
    id: "swiss",
    nameEn: "Swiss Bold",
    nameZh: "瑞士极简",
    bg: "#ffffff",
    surface: "#f4f4f5",
    surfaceAlt: "#e4e4e7",
    ink: "#0a0a0a",
    muted: "#52525b",
    accent: "#dc2626",
    accentSoft: "#fee2e2",
    accentInk: "#ffffff",
    border: "#d4d4d8",
    isDark: false,
    headingFont: "'Helvetica Neue', system-ui, 'PingFang SC', sans-serif",
    bodyFont: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  midnight: {
    id: "midnight",
    nameEn: "Midnight Slate",
    nameZh: "午夜星岩",
    bg: "#0b1120",
    surface: "#162033",
    surfaceAlt: "#1e293b",
    ink: "#f1f5f9",
    muted: "#94a3b8",
    accent: "#38bdf8",
    accentSoft: "#0c3553",
    accentInk: "#0b1120",
    border: "#263449",
    isDark: true,
    headingFont: "'SF Pro Display', system-ui, 'PingFang SC', sans-serif",
    bodyFont: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  forest: {
    id: "forest",
    nameEn: "Botanical Calm",
    nameZh: "森系静谧",
    bg: "#f3f6f3",
    surface: "#e6ede7",
    surfaceAlt: "#d9e4db",
    ink: "#14332a",
    muted: "#45635a",
    accent: "#15803d",
    accentSoft: "#dcfce7",
    accentInk: "#ffffff",
    border: "#c8d8cb",
    isDark: false,
    headingFont: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
    bodyFont: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
  sand: {
    id: "sand",
    nameEn: "Warm Studio",
    nameZh: "暖砂画室",
    bg: "#f7f3eb",
    surface: "#ede5d8",
    surfaceAlt: "#e2d6c3",
    ink: "#261c15",
    muted: "#6b5a4e",
    accent: "#b45309",
    accentSoft: "#fef3c7",
    accentInk: "#ffffff",
    border: "#dccfb9",
    isDark: false,
    headingFont: "Georgia, 'Songti SC', 'Noto Serif SC', serif",
    bodyFont: "system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif",
  },
};

export const VALID_THEMES = Object.keys(DECK_THEMES) as DeckThemeId[];

export const VALID_LAYOUTS: SlideLayout[] = [
  "hero",
  "bullets",
  "two-column",
  "stat-grid",
  "timeline",
  "comparison",
  "chart-bars",
  "quote",
  "closing",
];

export function isDeckTheme(v: unknown): v is DeckThemeId {
  return typeof v === "string" && (VALID_THEMES as string[]).includes(v);
}

export function isSlideLayout(v: unknown): v is SlideLayout {
  return typeof v === "string" && (VALID_LAYOUTS as string[]).includes(v);
}

export function makeId(prefix = "s"): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function cleanStr(v: unknown, maxLen = 2000): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, maxLen);
}

function cleanStrList(v: unknown, maxItems = 8, maxLen = 400): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === "string" ? x.trim().slice(0, maxLen) : ""))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function normalizeSlide(raw: unknown, fallbackIndex = 0): Slide {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const layout: SlideLayout = isSlideLayout(obj.layout) ? obj.layout : "bullets";
  const id = cleanStr(obj.id, 64) || makeId("sl");

  const slide: Slide = {
    id,
    layout,
    eyebrow: cleanStr(obj.eyebrow, 120),
    title: cleanStr(obj.title, 240) || `Slide ${fallbackIndex + 1}`,
    subtitle: cleanStr(obj.subtitle, 500),
    notes: cleanStr(obj.notes, 3000),
  };

  const imageUrl = cleanStr(obj.imageUrl, 300);
  if (imageUrl && /^(api\/media\/[a-zA-Z0-9._-]+|data:image\/(png|jpeg|webp);base64,)/.test(imageUrl)) {
    slide.imageUrl = imageUrl;
  }
  const imageCaption = cleanStr(obj.imageCaption, 240);
  if (imageCaption) slide.imageCaption = imageCaption;
  const imagePrompt = cleanStr(obj.imagePrompt, 600);
  if (imagePrompt) slide.imagePrompt = imagePrompt;

  if (obj.meta !== undefined) slide.meta = cleanStr(obj.meta, 240);
  if (obj.cta !== undefined) slide.cta = cleanStr(obj.cta, 240);
  if (obj.contact !== undefined) slide.contact = cleanStr(obj.contact, 240);

  if (Array.isArray(obj.items)) {
    slide.items = obj.items
      .slice(0, 8)
      .map((it) => {
        if (typeof it === "string") {
          const parts = it.split(/[:：]/);
          if (parts.length >= 2) {
            return { heading: cleanStr(parts[0], 140), detail: cleanStr(parts.slice(1).join(":"), 400) };
          }
          return { heading: cleanStr(it, 140), detail: "" };
        }
        const o = (it && typeof it === "object" ? it : {}) as Record<string, unknown>;
        return {
          heading: cleanStr(o.heading ?? o.title ?? o.label, 140),
          detail: cleanStr(o.detail ?? o.description ?? o.text ?? o.body, 400),
        };
      })
      .filter((x) => x.heading || x.detail);
  }

  if (obj.leftTitle !== undefined) slide.leftTitle = cleanStr(obj.leftTitle, 140);
  if (obj.rightTitle !== undefined) slide.rightTitle = cleanStr(obj.rightTitle, 140);
  if (Array.isArray(obj.leftPoints)) slide.leftPoints = cleanStrList(obj.leftPoints, 8, 360);
  if (Array.isArray(obj.rightPoints)) slide.rightPoints = cleanStrList(obj.rightPoints, 8, 360);

  if (Array.isArray(obj.stats)) {
    slide.stats = obj.stats
      .slice(0, 6)
      .map((st) => {
        const o = (st && typeof st === "object" ? st : {}) as Record<string, unknown>;
        return {
          value: cleanStr(String(o.value ?? ""), 48),
          label: cleanStr(o.label ?? o.title, 120),
          note: cleanStr(o.note ?? o.detail ?? o.description, 220),
        };
      })
      .filter((x) => x.value || x.label);
  }

  if (Array.isArray(obj.steps)) {
    slide.steps = obj.steps
      .slice(0, 6)
      .map((st, idx) => {
        const o = (st && typeof st === "object" ? st : {}) as Record<string, unknown>;
        return {
          step: cleanStr(o.step ?? o.phase ?? `0${idx + 1}`, 40),
          title: cleanStr(o.title ?? o.heading, 140),
          detail: cleanStr(o.detail ?? o.description ?? o.text, 320),
        };
      })
      .filter((x) => x.title || x.detail);
  }

  if (Array.isArray(obj.bars)) {
    slide.bars = obj.bars
      .slice(0, 8)
      .map((b) => {
        const o = (b && typeof b === "object" ? b : {}) as Record<string, unknown>;
        const num = Number(o.value);
        const value = Number.isFinite(num) ? Math.max(0, num) : 0;
        const bar: BarItem = {
          label: cleanStr(o.label ?? o.name, 100),
          value,
        };
        const display = cleanStr(o.display, 48);
        if (display) bar.display = display;
        const note = cleanStr(o.note, 160);
        if (note) bar.note = note;
        return bar;
      })
      .filter((x) => x.label);
  }

  if (obj.quote !== undefined) slide.quote = cleanStr(obj.quote, 800);
  if (obj.attribution !== undefined) slide.attribution = cleanStr(obj.attribution, 160);
  if (obj.role !== undefined) slide.role = cleanStr(obj.role, 160);

  // Fill sensible defaults when switching layouts so the slide never looks broken
  ensureLayoutDefaults(slide);
  return slide;
}

export function ensureLayoutDefaults(slide: Slide): Slide {
  switch (slide.layout) {
    case "bullets":
      if (!slide.items || slide.items.length === 0) {
        slide.items = [
          { heading: "Key Insight", detail: "Add a crisp supporting point here." },
        ];
      }
      break;
    case "two-column":
    case "comparison":
      if (!slide.leftTitle) slide.leftTitle = slide.layout === "comparison" ? "Before" : "Column A";
      if (!slide.rightTitle) slide.rightTitle = slide.layout === "comparison" ? "After" : "Column B";
      if (!slide.leftPoints || slide.leftPoints.length === 0) slide.leftPoints = ["Point 1"];
      if (!slide.rightPoints || slide.rightPoints.length === 0) slide.rightPoints = ["Point 1"];
      break;
    case "stat-grid":
      if (!slide.stats || slide.stats.length === 0) {
        slide.stats = [
          { value: "42%", label: "Growth", note: "Year over year" },
          { value: "3.2x", label: "Efficiency", note: "Faster delivery" },
        ];
      }
      break;
    case "timeline":
      if (!slide.steps || slide.steps.length === 0) {
        slide.steps = [
          { step: "Q1", title: "Discover", detail: "Align goals and scope" },
          { step: "Q2", title: "Build", detail: "Ship core milestones" },
          { step: "Q3", title: "Scale", detail: "Measure and expand" },
        ];
      }
      break;
    case "chart-bars":
      if (!slide.bars || slide.bars.length === 0) {
        slide.bars = [
          { label: "Segment A", value: 78, display: "78%" },
          { label: "Segment B", value: 54, display: "54%" },
          { label: "Segment C", value: 36, display: "36%" },
        ];
      }
      break;
    case "quote":
      if (!slide.quote) slide.quote = slide.subtitle || slide.title;
      if (!slide.attribution) slide.attribution = "Editorial Note";
      break;
    case "closing":
      if (!slide.cta) slide.cta = "Questions & Discussion";
      break;
    case "hero":
      break;
  }
  return slide;
}

export function createBlankSlide(layout: SlideLayout, lang: string = "en"): Slide {
  const isZh = /^zh/i.test(lang);
  const id = makeId("sl");
  const base: Slide = {
    id,
    layout,
    eyebrow: isZh ? "章节标题" : "SECTION",
    title: isZh ? "新建卡片页" : "New Slide Title",
    subtitle: isZh ? "在这里补充核心观点或背景说明。" : "Add a clear supporting takeaway or context line.",
    notes: "",
  };
  if (layout === "hero") {
    base.eyebrow = isZh ? "专题汇报" : "KEYNOTE DECK";
    base.title = isZh ? "演示文稿主标题" : "Presentation Headline";
    base.subtitle = isZh ? "用一句话概括这份卡片演示的核心价值与结论。" : "Summarize the core thesis and audience takeaway in one crisp sentence.";
    base.meta = isZh ? "作者 · 2026" : "Author · 2026";
  } else if (layout === "bullets") {
    base.items = isZh
      ? [
          { heading: "核心结论一", detail: "用一句话给出数据或事实支撑。" },
          { heading: "核心结论二", detail: "突出对比变化与业务影响。" },
          { heading: "核心结论三", detail: "明确下一步行动与负责人。" },
        ]
      : [
          { heading: "First Pillar", detail: "Anchor the claim with concrete evidence or data." },
          { heading: "Second Pillar", detail: "Highlight the measurable shift or customer impact." },
          { heading: "Third Pillar", detail: "Define the next milestone and clear owner." },
        ];
  } else if (layout === "two-column") {
    base.leftTitle = isZh ? "现状与洞察" : "Current Signal";
    base.leftPoints = isZh ? ["关键现象与用户反馈", "瓶颈集中在交付环节"] : ["Observed signal from recent usage", "Primary friction sits in handoff"];
    base.rightTitle = isZh ? "行动方案" : "Recommended Move";
    base.rightPoints = isZh ? ["自动化高频重复步骤", "建立周度指标看板追踪"] : ["Automate high-frequency workflow steps", "Track weekly outcome metrics"];
  } else if (layout === "stat-grid") {
    base.stats = isZh
      ? [
          { value: "3.4x", label: "产出提速", note: "较上季度平均周期" },
          { value: "92%", label: "团队采用率", note: "覆盖核心业务线" },
          { value: "-41%", label: "沟通损耗", note: "周会时长显著下降" },
        ]
      : [
          { value: "3.4x", label: "Faster Delivery", note: "vs. prior quarter baseline" },
          { value: "92%", label: "Team Adoption", note: "across active workspaces" },
          { value: "-41%", label: "Review Overhead", note: "fewer revision cycles" },
        ];
  } else if (layout === "timeline") {
    base.steps = isZh
      ? [
          { step: "阶段 01", title: "需求对齐", detail: "明确目标受众与核心叙事主线" },
          { step: "阶段 02", title: "方案验证", detail: "小范围试点并收集量化反馈" },
          { step: "阶段 03", title: "全面推广", detail: "沉淀模板并接入日常工作流" },
        ]
      : [
          { step: "Phase 01", title: "Align", detail: "Lock scope, audience, and success metrics" },
          { step: "Phase 02", title: "Validate", detail: "Run focused pilot and capture real feedback" },
          { step: "Phase 03", title: "Scale", detail: "Roll out across teams with clear playbooks" },
        ];
  } else if (layout === "comparison") {
    base.leftTitle = isZh ? "传统方式" : "Before";
    base.leftPoints = isZh ? ["逐页手动排版耗时数小时", "视觉风格分散难以统一", "修改内容后图表需重新绘制"] : ["Hours spent manually nudging text boxes", "Inconsistent visual hierarchy across slides", "Charts break whenever numbers change"];
    base.rightTitle = isZh ? "卡片式工作流" : "After";
    base.rightPoints = isZh ? ["大纲一键生成结构化页面", "五套编辑级主题秒级切换", "实时编辑并原生导出 PPTX"] : ["Structured layouts generated from outlines", "Instant editorial themes across the whole deck", "Live editing with native PPTX & HTML export"];
  } else if (layout === "chart-bars") {
    base.bars = isZh
      ? [
          { label: "产品增长", value: 86, display: "86%" },
          { label: "客户留存", value: 74, display: "74%" },
          { label: "交付效率", value: 65, display: "65%" },
          { label: "内容复用", value: 52, display: "52%" },
        ]
      : [
          { label: "Product Growth", value: 86, display: "86%" },
          { label: "Net Retention", value: 74, display: "74%" },
          { label: "Delivery Speed", value: 65, display: "65%" },
          { label: "Asset Reuse", value: 52, display: "52%" },
        ];
  } else if (layout === "quote") {
    base.quote = isZh
      ? "“优秀的演示不是把文档塞进幻灯片，而是把复杂思考提炼成一眼看懂的视觉叙事。”"
      : "“Great presentations do not compress documents onto slides—they clarify complex thinking into visual momentum.”";
    base.attribution = isZh ? "编辑团队" : "Editorial Team";
    base.role = isZh ? "产品设计原则" : "Design Principle";
  } else if (layout === "closing") {
    base.title = isZh ? "感谢聆听 · 欢迎交流" : "Thank You · Let’s Discuss";
    base.subtitle = isZh ? "下一步行动与开放问答" : "Next steps and open Q&A";
    base.cta = isZh ? "预约深度方案评审" : "Schedule Follow-Up Review";
    base.contact = isZh ? "Slide Craft · 卡片演示工作室" : "Slide Craft · Presentation Studio";
  }
  return base;
}
