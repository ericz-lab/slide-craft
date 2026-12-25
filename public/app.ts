import {
  DECK_THEMES,
  VALID_LAYOUTS,
  VALID_THEMES,
  createBlankSlide,
  ensureLayoutDefaults,
  makeId,
  type Deck,
  type DeckDensity,
  type DeckOutline,
  type DeckSummary,
  type DeckThemeId,
  type Slide,
  type SlideLayout,
} from "../src/types.ts";
import { renderSlideCardHtml } from "./slide-renderer.ts";

// ============================================================================
// Bilingual Dictionary (zh / en)
// ============================================================================

const MESSAGES = {
  en: {
    title: "Slide Craft",
    language: "Language",
    theme_system: "Theme: system",
    theme_light: "Theme: light",
    theme_dark: "Theme: dark",
    themeNext: "click to change",
    aiGenerate: "AI Generate",
    present: "Present",
    exportPptx: "PPTX",
    exportHtml: "HTML",
    exportPptxTitle: "Download native PowerPoint (.pptx)",
    exportHtmlTitle: "Download standalone offline presentation (.html)",
    tabSlides: "Slides",
    tabStage: "Canvas",
    tabInspector: "Inspect",
    decksLabel: "Decks",
    newDeck: "+ Blank",
    duplicateDeck: "Copy",
    deleteDeck: "Delete",
    confirmDeleteDeck: "Delete this deck permanently?",
    slidesCount: "{count} Slides",
    addSlide: "+ Add",
    speakerNotes: "Speaker Notes",
    noNotes: "No speaker notes for this slide yet.",
    saved: "Saved",
    saving: "Saving…",
    saveFailed: "Save failed",
    aiRefineTitle: "AI Refine This Slide",
    refinePlaceholder: "e.g. Make bullets punchier, or convert into a 3-stat KPI grid…",
    refineHint: "Enter to refine · Shift+Enter newline",
    refineBtn: "Refine",
    refining: "Refining…",
    chipConcise: "More concise",
    chipStats: "Convert to KPI stats",
    chipChart: "Turn into bar chart",
    chipVisualPolish: "Executive polish",
    layoutLabel: "Slide Layout",
    eyebrowLabel: "Eyebrow / Kicker",
    titleLabel: "Headline",
    subtitleLabel: "Subtitle / Takeaway",
    metaLabel: "Footer / Author Metadata",
    ctaLabel: "Call to Action",
    contactLabel: "Contact / Closing Line",
    quoteLabel: "Pull Quote",
    attributionLabel: "Attribution",
    roleLabel: "Role / Source",
    leftColTitle: "Left Column Title",
    rightColTitle: "Right Column Title",
    leftPointsLabel: "Left Points (one per line)",
    rightPointsLabel: "Right Points (one per line)",
    bulletsLabel: "Key Points",
    addItem: "+ Add item",
    itemHeading: "Lead-in heading",
    itemDetail: "Supporting detail",
    statsLabel: "KPI Metric Cards",
    addStat: "+ Add stat",
    statValue: "Value (e.g. 94%)",
    statLabel: "Label",
    statNote: "Short note",
    stepsLabel: "Timeline Steps",
    addStep: "+ Add step",
    stepTag: "Phase / Tag",
    stepTitle: "Milestone title",
    stepDetail: "Description",
    barsLabel: "Bar Chart Series",
    addBar: "+ Add bar",
    barLabel: "Category label",
    barValue: "Numeric value",
    barDisplay: "Display text",
    barNote: "Note (optional)",
    visualSection: "AI Slide Visual",
    visualPromptPh: "Optional custom art direction (leave blank to auto-derive from slide)…",
    generateVisual: "Generate Visual",
    generatingVisual: "Drawing visual…",
    removeVisual: "Remove",
    visualCaptionPh: "Optional caption",
    notesFieldLabel: "Speaker Notes",
    notesPlaceholder: "Talking points visible in Presentation Mode (press N) and exported to PowerPoint notes…",
    genModalTitle: "Generate Card Presentation",
    genModalSub: "Describe your topic or attach notes/CSV to build an editorial deck.",
    genTopicLabel: "Topic or Prompt",
    genTopicPh: "e.g. Q3 Product Launch Review for our AI Workspace, covering adoption, roadmap, and customer ROI…",
    genNotesLabel: "Source Notes or Context (Optional)",
    genNotesPh: "Paste rough notes, meeting minutes, or key metrics here…",
    attachFiles: "+ Attach .txt / .md / .csv",
    fileLimits: "Up to 5 text files (.txt, .md, .csv), 20 KB each.",
    fileLimitErr: "Skipped some files: max 5 files, 20 KB each.",
    genCountLabel: "Slide Count",
    genDensityLabel: "Content Density",
    densityConcise: "Concise",
    densityBalanced: "Balanced",
    densityDetailed: "Detailed",
    genThemeLabel: "Editorial Visual Theme",
    btnMakeOutline: "1. Generate Outline",
    btnDirectGen: "Direct Generate",
    btnBack: "← Back",
    btnGenerateDeck: "Generate Full Deck",
    outlineDeckTitle: "Deck Title",
    outlineAddSlide: "+ Slide",
    outlineSummaryPh: "Slide plan summary…",
    statusOutlining: "Drafting structured outline…",
    statusGenerating: "Crafting slides and layouts…",
    presentNotesBtn: "Notes (N)",
    presentExitBtn: "Exit (Esc)",
    moveUp: "Move up",
    moveDown: "Move down",
    duplicateSlide: "Duplicate slide",
    deleteSlide: "Delete slide",
    remove: "Remove",
    toastDeckCreated: "Presentation ready",
    toastSlideRefined: "Slide refined by AI",
    toastVisualReady: "Slide visual generated",
    toastExported: "Download started",
    toastCopied: "Deck duplicated",
    errNeedTopic: "Please enter a topic or prompt first.",
    layout_hero: "Hero Cover",
    layout_bullets: "Key Bullets",
    layout_two_column: "Two Columns",
    layout_stat_grid: "KPI Stat Grid",
    layout_timeline: "Timeline",
    layout_comparison: "Comparison",
    layout_chart_bars: "Bar Chart",
    layout_quote: "Pull Quote",
    layout_closing: "Closing CTA",
    deckTitlePlaceholder: "Deck title…",
    slideThemeGroup: "Slide visual theme",
    prevSlide: "Previous slide",
    nextSlide: "Next slide",
    close: "Close",
  },
  zh: {
    title: "卡片演示 PPT",
    language: "语言",
    theme_system: "主题：跟随系统",
    theme_light: "主题：浅色",
    theme_dark: "主题：深色",
    themeNext: "点击切换",
    aiGenerate: "AI 生成",
    present: "放映",
    exportPptx: "导出 PPTX",
    exportHtml: "导出 HTML",
    exportPptxTitle: "下载原生 PowerPoint 演示文稿 (.pptx)",
    exportHtmlTitle: "下载离线可放映的独立网页 (.html)",
    tabSlides: "页面",
    tabStage: "画布",
    tabInspector: "编辑",
    decksLabel: "演示文稿",
    newDeck: "+ 空白",
    duplicateDeck: "复制",
    deleteDeck: "删除",
    confirmDeleteDeck: "确定永久删除这份演示文稿吗？",
    slidesCount: "共 {count} 页",
    addSlide: "+ 加页",
    speakerNotes: "演讲备注",
    noNotes: "当前页还没有演讲者备注。",
    saved: "已保存",
    saving: "保存中…",
    saveFailed: "保存失败",
    aiRefineTitle: "让 AI 优化这一页",
    refinePlaceholder: "例如：把要点压缩得更精炼，或改成 3 张核心 KPI 数据卡片…",
    refineHint: "Enter 发送 · Shift+Enter 换行",
    refineBtn: "优化本页",
    refining: "优化中…",
    chipConcise: "更精炼",
    chipStats: "转为数据 KPI 页",
    chipChart: "转为柱状图",
    chipVisualPolish: "高管汇报润色",
    layoutLabel: "页面版式",
    eyebrowLabel: "眉题 / 分类标签",
    titleLabel: "主标题",
    subtitleLabel: "副标题 / 结论句",
    metaLabel: "封面署名与日期",
    ctaLabel: "行动号召 / 下一步",
    contactLabel: "联系方式 / 落款",
    quoteLabel: "引言正文",
    attributionLabel: "引述来源 / 作者",
    roleLabel: "头衔 / 背景说明",
    leftColTitle: "左侧栏标题",
    rightColTitle: "右侧栏标题",
    leftPointsLabel: "左侧要点（每行一条）",
    rightPointsLabel: "右侧要点（每行一条）",
    bulletsLabel: "结构化要点",
    addItem: "+ 添加要点",
    itemHeading: "要点小标题",
    itemDetail: "补充说明",
    statsLabel: "KPI 指标卡片",
    addStat: "+ 添加指标",
    statValue: "数值（如 94%）",
    statLabel: "指标名称",
    statNote: "补充注释",
    stepsLabel: "时间轴节点",
    addStep: "+ 添加阶段",
    stepTag: "阶段标识（如 Q1）",
    stepTitle: "阶段标题",
    stepDetail: "核心交付物",
    barsLabel: "柱状图数据",
    addBar: "+ 添加数据项",
    barLabel: "维度名称",
    barValue: "数值",
    barDisplay: "显示文本",
    barNote: "备注（可选）",
    visualSection: "AI 页面配图",
    visualPromptPh: "可选：自定义画面描述（留空则根据本页内容自动构图）…",
    generateVisual: "生成配图",
    generatingVisual: "正在绘制配图…",
    removeVisual: "移除配图",
    visualCaptionPh: "图片说明（可选）",
    notesFieldLabel: "演讲者备注",
    notesPlaceholder: "放映模式按 N 查看，导出 PPTX 时自动写入演讲者备注栏…",
    genModalTitle: "AI 生成卡片演示",
    genModalSub: "输入主题或导入文档 / CSV，一键生成 Gamma 风格的高颜值演示文稿。",
    genTopicLabel: "主题或创作指令",
    genTopicPh: "例如：2026 Q3 产品战略与增长复盘，包含核心数据、路线图与落地对比…",
    genNotesLabel: "参考笔记或资料（可选）",
    genNotesPh: "粘贴会议纪要、文章段落或关键数据…",
    attachFiles: "+ 上传 .txt / .md / .csv",
    fileLimits: "最多 5 个文本文件（.txt / .md / .csv），单个不超过 20 KB。",
    fileLimitErr: "部分文件已跳过：最多 5 个文件，单个不超过 20 KB。",
    genCountLabel: "生成页数",
    genDensityLabel: "内容密度",
    densityConcise: "精炼",
    densityBalanced: "均衡",
    densityDetailed: "详尽",
    genThemeLabel: "编辑级视觉主题",
    btnMakeOutline: "1. 先生成大纲",
    btnDirectGen: "一键直接生成",
    btnBack: "← 返回修改",
    btnGenerateDeck: "按大纲生成全稿",
    outlineDeckTitle: "演示文稿标题",
    outlineAddSlide: "+ 加一页",
    outlineSummaryPh: "该页内容规划…",
    statusOutlining: "正在规划演示大纲…",
    statusGenerating: "正在生成结构化卡片演示…",
    presentNotesBtn: "备注 (N)",
    presentExitBtn: "退出 (Esc)",
    moveUp: "上移",
    moveDown: "下移",
    duplicateSlide: "复制此页",
    deleteSlide: "删除此页",
    remove: "移除",
    toastDeckCreated: "演示文稿已生成",
    toastSlideRefined: "AI 已完成单页优化",
    toastVisualReady: "配图已生成并嵌入",
    toastExported: "已开始下载",
    toastCopied: "已复制演示文稿",
    errNeedTopic: "请先输入主题或创作指令。",
    layout_hero: "封面页 Hero",
    layout_bullets: "要点卡片",
    layout_two_column: "双栏结构",
    layout_stat_grid: "核心指标 KPI",
    layout_timeline: "时间轴进程",
    layout_comparison: "前后对比",
    layout_chart_bars: "数据柱状图",
    layout_quote: "金句引言",
    layout_closing: "总结结束页",
    deckTitlePlaceholder: "输入演示文稿标题…",
    slideThemeGroup: "演示视觉主题",
    prevSlide: "上一页",
    nextSlide: "下一页",
    close: "关闭",
  },
} as const;

type Lang = keyof typeof MESSAGES;
type MsgKey = keyof (typeof MESSAGES)["en"];
type ChromeTheme = "system" | "light" | "dark";

const root = document.documentElement;
const savePref = (k: string, v: string) => {
  try { localStorage.setItem(k, v); } catch { /* ignore */ }
};

let lang: Lang = root.lang.startsWith("zh") ? "zh" : "en";
let chromeTheme: ChromeTheme = (root.dataset.theme as ChromeTheme | undefined) ?? "system";
if (new URLSearchParams(location.search).get("lang")) savePref("slide-craft.lang", lang);

const t = (key: MsgKey, vars: Record<string, string | number> = {}): string =>
  MESSAGES[lang][key].replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] !== undefined ? String(vars[k]) : m));

function layoutLabel(layout: SlideLayout): string {
  const key = `layout_${layout.replace(/-/g, "_")}` as MsgKey;
  return t(key);
}

const LAYOUT_GLYPHS: Record<SlideLayout, string> = {
  hero: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="5" y="5" width="9" height="2.2" rx="1" fill="currentColor"/><rect x="5" y="9.5" width="24" height="3.2" rx="1" fill="currentColor" opacity="0.85"/><rect x="5" y="14.8" width="17" height="2" rx="1" fill="currentColor" opacity="0.45"/>',
  bullets: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><circle cx="7" cy="7" r="1.6" fill="currentColor"/><rect x="11" y="6" width="24" height="2" rx="1" fill="currentColor" opacity="0.75"/><circle cx="7" cy="12" r="1.6" fill="currentColor"/><rect x="11" y="11" width="20" height="2" rx="1" fill="currentColor" opacity="0.65"/><circle cx="7" cy="17" r="1.6" fill="currentColor"/><rect x="11" y="16" width="22" height="2" rx="1" fill="currentColor" opacity="0.55"/>',
  "two-column": '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="4.5" y="5" width="15" height="14" rx="1.5" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="1"/><rect x="22.5" y="5" width="15" height="14" rx="1.5" fill="currentColor" opacity="0.18" stroke="currentColor" stroke-width="1"/>',
  "stat-grid": '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="4" y="6" width="10" height="12" rx="1.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1"/><rect x="16" y="6" width="10" height="12" rx="1.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1"/><rect x="28" y="6" width="10" height="12" rx="1.5" fill="currentColor" opacity="0.2" stroke="currentColor" stroke-width="1"/>',
  timeline: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><line x1="7" y1="8.5" x2="35" y2="8.5" stroke="currentColor" stroke-width="1.2" opacity="0.55"/><circle cx="8" cy="8.5" r="2.2" fill="currentColor"/><circle cx="21" cy="8.5" r="2.2" fill="currentColor"/><circle cx="34" cy="8.5" r="2.2" fill="currentColor"/><rect x="4.5" y="13" width="7.5" height="6" rx="1" fill="currentColor" opacity="0.25"/><rect x="17.2" y="13" width="7.5" height="6" rx="1" fill="currentColor" opacity="0.25"/><rect x="30" y="13" width="7.5" height="6" rx="1" fill="currentColor" opacity="0.25"/>',
  comparison: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="4.5" y="5" width="15" height="14" rx="1.5" fill="currentColor" opacity="0.12" stroke="currentColor" stroke-width="1" stroke-dasharray="2 1.5"/><rect x="22.5" y="5" width="15" height="14" rx="1.5" fill="currentColor" opacity="0.28" stroke="currentColor" stroke-width="1.3"/>',
  "chart-bars": '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="6" y="5.5" width="28" height="3" rx="1.5" fill="currentColor"/><rect x="6" y="10.5" width="21" height="3" rx="1.5" fill="currentColor" opacity="0.75"/><rect x="6" y="15.5" width="14" height="3" rx="1.5" fill="currentColor" opacity="0.5"/>',
  quote: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><text x="6" y="12" font-size="11" font-family="Georgia,serif" fill="currentColor">“</text><rect x="13" y="8" width="22" height="2.4" rx="1" fill="currentColor" opacity="0.75"/><rect x="13" y="12.5" width="16" height="2" rx="1" fill="currentColor" opacity="0.5"/>',
  closing: '<rect x="1" y="1" width="40" height="22" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/><rect x="10" y="6.5" width="22" height="3" rx="1.5" fill="currentColor" opacity="0.85"/><rect x="13" y="11.5" width="16" height="2" rx="1" fill="currentColor" opacity="0.45"/><rect x="14" y="15.5" width="14" height="3.5" rx="1.75" fill="currentColor"/>',
};

const CHROME_ICONS: Record<ChromeTheme, string> = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  dark: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
};

// ============================================================================
// Application State
// ============================================================================

let decks: DeckSummary[] = [];
let activeDeck: Deck | null = null;
let activeSlideIndex = 0;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveStatus: "idle" | "saving" | "saved" | "error" = "idle";
let toastTimer: ReturnType<typeof setTimeout> | null = null;
let isRefining = false;
let isDrawingVisual = false;
let isPresenting = false;
let presentIndex = 0;
let presentNotesOpen = false;
let dragSourceIndex: number | null = null;

// Generator modal state
let genDensity: DeckDensity = "balanced";
let genTheme: DeckThemeId = "editorial";
let genFiles: { name: string; content: string; size: number }[] = [];
let genOutline: DeckOutline | null = null;
let genBusy = false;

// ============================================================================
// DOM References
// ============================================================================

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

const deckTitleInput = $<HTMLInputElement>("#deckTitleInput");
const saveStateEl = $("#saveState");
const slideThemeSwatches = $("#slideThemeSwatches");
const deckSelect = $<HTMLSelectElement>("#deckSelect");
const slideCountLabel = $("#slideCountLabel");
const addSlideLayout = $<HTMLSelectElement>("#addSlideLayout");
const thumbList = $("#thumbList");
const stageFrame = $("#stageFrame");
const stageScaleBox = $("#stageScaleBox");
const stageCounter = $("#stageCounter");
const stageLayoutPill = $("#stageLayoutPill");
const stageNotesPreview = $("#stageNotesPreview");
const inspectorFields = $("#inspectorFields");
const refineInput = $<HTMLTextAreaElement>("#refineInput");
const refineChips = $("#refineChips");
const refineSendBtn = $<HTMLButtonElement>("#refineSendBtn");
const studioEl = $("#studio");
const mobileTabs = $("#mobileTabs");
const toastEl = $("#toast");

// Modal DOM
const genModal = $("#genModal");
const genStepInput = $("#genStepInput");
const genStepOutline = $("#genStepOutline");
const genFootStep1 = $("#genFootStep1");
const genFootStep2 = $("#genFootStep2");
const genTopic = $<HTMLTextAreaElement>("#genTopic");
const genNotes = $<HTMLTextAreaElement>("#genNotes");
const genFileInput = $<HTMLInputElement>("#genFileInput");
const genFileChips = $("#genFileChips");
const genCount = $<HTMLInputElement>("#genCount");
const genCountVal = $("#genCountVal");
const genDensitySeg = $("#genDensitySeg");
const genThemeGrid = $("#genThemeGrid");
const genStatus = $("#genStatus");
const outlineTitle = $<HTMLInputElement>("#outlineTitle");
const outlineList = $("#outlineList");

// Present DOM
const presentOverlay = $("#presentOverlay");
const presentStage = $("#presentStage");
const presentScaleBox = $("#presentScaleBox");
const presentNotes = $("#presentNotes");
const presentCounter = $("#presentCounter");
const presentProgress = $("#presentProgress");

// ============================================================================
// Helpers
// ============================================================================

function showToast(msg: string, isError = false): void {
  toastEl.textContent = msg;
  toastEl.classList.toggle("error", isError);
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3400);
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  const data = (await res.json()) as { ok?: boolean; error?: string } & T;
  if (!res.ok || data.ok === false) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data;
}

function activeSlide(): Slide | null {
  if (!activeDeck || activeDeck.slides.length === 0) return null;
  activeSlideIndex = Math.max(0, Math.min(activeDeck.slides.length - 1, activeSlideIndex));
  return activeDeck.slides[activeSlideIndex] ?? null;
}

function renderSaveState(): void {
  if (saveStatus === "saving") saveStateEl.textContent = t("saving");
  else if (saveStatus === "saved") saveStateEl.textContent = t("saved");
  else if (saveStatus === "error") saveStateEl.textContent = t("saveFailed");
  else saveStateEl.textContent = "";
}

function scheduleSave(immediate = false): void {
  if (!activeDeck) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveStatus = "saving";
  renderSaveState();

  const runSave = async () => {
    if (!activeDeck) return;
    try {
      const payload = {
        title: activeDeck.title,
        subtitle: activeDeck.subtitle,
        theme: activeDeck.theme,
        language: activeDeck.language,
        slides: activeDeck.slides,
      };
      const res = await api<{ deck: Deck }>(`api/decks/${encodeURIComponent(activeDeck.id)}`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      activeDeck.updatedAt = res.deck.updatedAt;
      // Refresh summary entry in local list
      const existing = decks.find((d) => d.id === activeDeck!.id);
      if (existing) {
        existing.title = activeDeck.title;
        existing.theme = activeDeck.theme;
        existing.slideCount = activeDeck.slides.length;
        existing.updatedAt = activeDeck.updatedAt;
      }
      renderDeckSelect();
      saveStatus = "saved";
      renderSaveState();
    } catch (e) {
      saveStatus = "error";
      renderSaveState();
      showToast(String((e as Error).message ?? e), true);
    }
  };

  if (immediate) void runSave();
  else saveTimer = setTimeout(() => void runSave(), 480);
}

// ============================================================================
// Chrome I18n & Theme Paint
// ============================================================================

function paintStaticI18n(): void {
  root.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = t("title");
  for (const el of document.querySelectorAll<HTMLElement>("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n as MsgKey);
  }
  const langsEl = $("#langs");
  langsEl.setAttribute("aria-label", t("language"));
  for (const b of langsEl.querySelectorAll<HTMLElement>("[data-lang]")) {
    b.setAttribute("aria-pressed", String(b.dataset.lang === lang));
  }
  const themeBtn = $<HTMLButtonElement>("#theme");
  themeBtn.title = `${t(`theme_${chromeTheme}`)} (${t("themeNext")})`;
  themeBtn.setAttribute("aria-label", themeBtn.title);
  themeBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${CHROME_ICONS[chromeTheme]}</svg>`;

  deckTitleInput.placeholder = t("deckTitlePlaceholder");
  deckTitleInput.setAttribute("aria-label", t("outlineDeckTitle"));
  $("#exportPptxBtn").title = t("exportPptxTitle");
  $("#exportHtmlBtn").title = t("exportHtmlTitle");
  $("#prevSlideBtn").setAttribute("aria-label", t("prevSlide"));
  $("#nextSlideBtn").setAttribute("aria-label", t("nextSlide"));
  $("#presentPrev").setAttribute("aria-label", t("prevSlide"));
  $("#presentNext").setAttribute("aria-label", t("nextSlide"));
  $("#closeGenBtn").setAttribute("aria-label", t("close"));
  slideThemeSwatches.setAttribute("aria-label", t("slideThemeGroup"));

  refineInput.placeholder = t("refinePlaceholder");
  genTopic.placeholder = t("genTopicPh");
  genNotes.placeholder = t("genNotesPh");

  renderAddSlideLayoutOptions();
  renderSlideThemeSwatches();
  renderRefineChips();
  renderGenThemeGrid();
  renderSaveState();
}

function renderAddSlideLayoutOptions(): void {
  const prev = addSlideLayout.value || "bullets";
  addSlideLayout.innerHTML = VALID_LAYOUTS.map(
    (l) => `<option value="${l}">${layoutLabel(l)}</option>`,
  ).join("");
  addSlideLayout.value = prev;
}

function renderSlideThemeSwatches(): void {
  const current = activeDeck?.theme ?? "editorial";
  slideThemeSwatches.innerHTML = VALID_THEMES.map((id) => {
    const th = DECK_THEMES[id];
    const name = lang === "zh" ? th.nameZh : th.nameEn;
    return `<button type="button" class="swatch-btn" data-slide-theme="${id}" aria-pressed="${id === current}" title="${name}" aria-label="${name}" style="background:${th.bg}">
      <span class="swatch-dot" style="background:${th.accent}"></span>
    </button>`;
  }).join("");
}

function renderRefineChips(): void {
  const chips: { key: MsgKey; promptEn: string; promptZh: string }[] = [
    { key: "chipConcise", promptEn: "Tighten every line by 35% so the slide reads effortlessly in 5 seconds.", promptZh: "将本页文案精简 35%，让听众 5 秒内一眼看懂核心判断。" },
    { key: "chipStats", promptEn: "Convert the key numbers or impact of this slide into a bold stat-grid layout with 3 KPI cards.", promptZh: "将本页核心成果提炼为 3 张醒目的 KPI 指标卡片（stat-grid 版式）。" },
    { key: "chipChart", promptEn: "Turn the quantitative points into a clean chart-bars layout with clear numeric bars.", promptZh: "将本页数据改写为清晰的横向柱状图（chart-bars 版式）。" },
    { key: "chipVisualPolish", promptEn: "Upgrade the headline and supporting points to sharp executive-boardroom polish.", promptZh: "以高管汇报标准重写标题与论点，增强说服力与结论感。" },
  ];
  refineChips.innerHTML = chips
    .map((c) => {
      const prompt = lang === "zh" ? c.promptZh : c.promptEn;
      return `<button type="button" class="chip-btn" data-refine-prompt="${prompt.replace(/"/g, "&quot;")}">${t(c.key)}</button>`;
    })
    .join("");
}

function renderGenThemeGrid(): void {
  genThemeGrid.innerHTML = VALID_THEMES.map((id) => {
    const th = DECK_THEMES[id];
    const name = lang === "zh" ? th.nameZh : th.nameEn;
    return `<button type="button" class="theme-card" data-gen-theme="${id}" aria-pressed="${id === genTheme}">
      <div class="theme-card-preview" style="background:${th.bg}">
        <div class="theme-card-bar" style="background:${th.accent}"></div>
        <div class="theme-card-lines">
          <span style="background:${th.ink}"></span>
          <span style="background:${th.muted}"></span>
        </div>
      </div>
      <span class="theme-card-name">${name}</span>
    </button>`;
  }).join("");
}

// ============================================================================
// Rendering: Deck List, Thumbnails, Center Stage, Right Inspector
// ============================================================================

function renderDeckSelect(): void {
  deckSelect.innerHTML = decks
    .map(
      (d) =>
        `<option value="${d.id}" ${activeDeck?.id === d.id ? "selected" : ""}>${d.title.replace(/</g, "&lt;")} (${d.slideCount})</option>`,
    )
    .join("");
}

function fitStageScale(): void {
  const rect = stageFrame.getBoundingClientRect();
  if (rect.width <= 0) return;
  const scale = rect.width / 1280;
  stageScaleBox.style.transform = `scale(${scale})`;
}

function fitThumbScales(): void {
  for (const box of thumbList.querySelectorAll<HTMLElement>(".thumb-preview")) {
    const w = box.clientWidth;
    if (w > 0) {
      const inner = box.firstElementChild as HTMLElement | null;
      if (inner) inner.style.transform = `scale(${w / 1280})`;
    }
  }
}

function renderStage(): void {
  const slide = activeSlide();
  if (!activeDeck || !slide) {
    stageScaleBox.innerHTML = "";
    stageCounter.textContent = "0 / 0";
    stageLayoutPill.textContent = "-";
    stageNotesPreview.textContent = t("noNotes");
    return;
  }
  stageScaleBox.innerHTML = renderSlideCardHtml(
    slide,
    activeDeck.theme,
    activeSlideIndex,
    activeDeck.slides.length,
    activeDeck.title,
  );
  stageCounter.textContent = `${String(activeSlideIndex + 1).padStart(2, "0")} / ${String(activeDeck.slides.length).padStart(2, "0")}`;
  stageLayoutPill.textContent = layoutLabel(slide.layout);
  stageNotesPreview.textContent = slide.notes?.trim() ? slide.notes : t("noNotes");
  fitStageScale();
}

function renderThumbnails(): void {
  if (!activeDeck) {
    thumbList.innerHTML = "";
    slideCountLabel.textContent = t("slidesCount", { count: 0 });
    return;
  }
  const deck = activeDeck;
  slideCountLabel.textContent = t("slidesCount", { count: deck.slides.length });

  thumbList.innerHTML = deck.slides
    .map((sl, i) => {
      const cardHtml = renderSlideCardHtml(sl, deck.theme, i, deck.slides.length, deck.title);
      return `<div class="thumb-item ${i === activeSlideIndex ? "active" : ""}" data-idx="${i}" draggable="true">
        <div class="thumb-preview">
          <div class="thumb-scale">${cardHtml}</div>
        </div>
        <div class="thumb-foot">
          <span class="thumb-idx"><span class="thumb-num">${String(i + 1).padStart(2, "0")}</span>${sl.title.replace(/</g, "&lt;")}</span>
          <div class="thumb-ops">
            <button type="button" data-op="up" data-idx="${i}" title="${t("moveUp")}" aria-label="${t("moveUp")}" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" data-op="down" data-idx="${i}" title="${t("moveDown")}" aria-label="${t("moveDown")}" ${i === deck.slides.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" data-op="dup" data-idx="${i}" title="${t("duplicateSlide")}" aria-label="${t("duplicateSlide")}">⧉</button>
            <button type="button" class="del" data-op="del" data-idx="${i}" title="${t("deleteSlide")}" aria-label="${t("deleteSlide")}" ${deck.slides.length <= 1 ? "disabled" : ""}>✕</button>
          </div>
        </div>
      </div>`;
    })
    .join("");

  requestAnimationFrame(fitThumbScales);
}

function updateActiveThumbPreview(): void {
  if (!activeDeck) return;
  const slide = activeSlide();
  if (!slide) return;
  const el = thumbList.querySelector<HTMLElement>(`.thumb-item[data-idx="${activeSlideIndex}"]`);
  if (!el) return;
  const scaleEl = el.querySelector<HTMLElement>(".thumb-scale");
  if (scaleEl) {
    scaleEl.innerHTML = renderSlideCardHtml(slide, activeDeck.theme, activeSlideIndex, activeDeck.slides.length, activeDeck.title);
  }
  const idxEl = el.querySelector<HTMLElement>(".thumb-idx");
  if (idxEl) idxEl.innerHTML = `<span class="thumb-num">${String(activeSlideIndex + 1).padStart(2, "0")}</span>${slide.title.replace(/</g, "&lt;")}`;
}

function renderInspector(): void {
  const slide = activeSlide();
  if (!activeDeck || !slide) {
    inspectorFields.innerHTML = "";
    return;
  }

  inspectorFields.innerHTML = "";

  const makeRow = (labelText: string, control: HTMLElement): HTMLElement => {
    const wrap = document.createElement("div");
    wrap.className = "form-row";
    const lab = document.createElement("label");
    lab.className = "field-label";
    lab.textContent = labelText;
    wrap.append(lab, control);
    return wrap;
  };

  const onSlideEdit = (rerenderInspector = false) => {
    renderStage();
    updateActiveThumbPreview();
    if (rerenderInspector) renderInspector();
    scheduleSave();
  };

  // Visual wireframe layout tile selector
  const layoutGrid = document.createElement("div");
  layoutGrid.className = "layout-tile-grid";
  layoutGrid.setAttribute("role", "group");
  layoutGrid.setAttribute("aria-label", t("layoutLabel"));
  for (const l of VALID_LAYOUTS) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "layout-tile";
    tile.setAttribute("aria-pressed", String(l === slide.layout));
    tile.title = layoutLabel(l);
    tile.innerHTML = `<svg viewBox="0 0 42 24" aria-hidden="true">${LAYOUT_GLYPHS[l]}</svg><span>${layoutLabel(l)}</span>`;
    tile.addEventListener("click", () => {
      if (slide.layout === l) return;
      slide.layout = l;
      ensureLayoutDefaults(slide);
      onSlideEdit(true);
    });
    layoutGrid.appendChild(tile);
  }
  inspectorFields.appendChild(makeRow(t("layoutLabel"), layoutGrid));

  // Eyebrow
  const eyebrowInp = document.createElement("input");
  eyebrowInp.className = "input";
  eyebrowInp.value = slide.eyebrow;
  eyebrowInp.addEventListener("input", () => {
    slide.eyebrow = eyebrowInp.value;
    onSlideEdit();
  });
  inspectorFields.appendChild(makeRow(t("eyebrowLabel"), eyebrowInp));

  // Title
  const titleInp = document.createElement("textarea");
  titleInp.className = "textarea";
  titleInp.rows = 2;
  titleInp.value = slide.title;
  titleInp.addEventListener("input", () => {
    slide.title = titleInp.value;
    onSlideEdit();
  });
  inspectorFields.appendChild(makeRow(t("titleLabel"), titleInp));

  // Subtitle (except quote)
  if (slide.layout !== "quote") {
    const subInp = document.createElement("textarea");
    subInp.className = "textarea";
    subInp.rows = 2;
    subInp.value = slide.subtitle;
    subInp.addEventListener("input", () => {
      slide.subtitle = subInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("subtitleLabel"), subInp));
  }

  // Layout-specific structured editors
  if (slide.layout === "hero") {
    const metaInp = document.createElement("input");
    metaInp.className = "input";
    metaInp.value = slide.meta ?? "";
    metaInp.addEventListener("input", () => {
      slide.meta = metaInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("metaLabel"), metaInp));
  } else if (slide.layout === "closing") {
    const ctaInp = document.createElement("input");
    ctaInp.className = "input";
    ctaInp.value = slide.cta ?? "";
    ctaInp.addEventListener("input", () => {
      slide.cta = ctaInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("ctaLabel"), ctaInp));

    const contactInp = document.createElement("input");
    contactInp.className = "input";
    contactInp.value = slide.contact ?? "";
    contactInp.addEventListener("input", () => {
      slide.contact = contactInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("contactLabel"), contactInp));
  } else if (slide.layout === "quote") {
    const qInp = document.createElement("textarea");
    qInp.className = "textarea";
    qInp.rows = 3;
    qInp.value = slide.quote ?? "";
    qInp.addEventListener("input", () => {
      slide.quote = qInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("quoteLabel"), qInp));

    const attrInp = document.createElement("input");
    attrInp.className = "input";
    attrInp.value = slide.attribution ?? "";
    attrInp.addEventListener("input", () => {
      slide.attribution = attrInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("attributionLabel"), attrInp));

    const roleInp = document.createElement("input");
    roleInp.className = "input";
    roleInp.value = slide.role ?? "";
    roleInp.addEventListener("input", () => {
      slide.role = roleInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("roleLabel"), roleInp));
  } else if (slide.layout === "two-column" || slide.layout === "comparison") {
    const ltInp = document.createElement("input");
    ltInp.className = "input";
    ltInp.value = slide.leftTitle ?? "";
    ltInp.addEventListener("input", () => {
      slide.leftTitle = ltInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("leftColTitle"), ltInp));

    const lpInp = document.createElement("textarea");
    lpInp.className = "textarea";
    lpInp.rows = 4;
    lpInp.value = (slide.leftPoints ?? []).join("\n");
    lpInp.addEventListener("input", () => {
      slide.leftPoints = lpInp.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("leftPointsLabel"), lpInp));

    const rtInp = document.createElement("input");
    rtInp.className = "input";
    rtInp.value = slide.rightTitle ?? "";
    rtInp.addEventListener("input", () => {
      slide.rightTitle = rtInp.value;
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("rightColTitle"), rtInp));

    const rpInp = document.createElement("textarea");
    rpInp.className = "textarea";
    rpInp.rows = 4;
    rpInp.value = (slide.rightPoints ?? []).join("\n");
    rpInp.addEventListener("input", () => {
      slide.rightPoints = rpInp.value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      onSlideEdit();
    });
    inspectorFields.appendChild(makeRow(t("rightPointsLabel"), rpInp));
  } else if (slide.layout === "bullets") {
    slide.items = slide.items ?? [];
    const head = document.createElement("div");
    head.className = "label-between";
    const lab = document.createElement("span");
    lab.className = "field-label";
    lab.textContent = t("bulletsLabel");
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-xs btn-ghost";
    addBtn.textContent = t("addItem");
    addBtn.addEventListener("click", () => {
      slide.items!.push({ heading: "", detail: "" });
      onSlideEdit(true);
    });
    head.append(lab, addBtn);
    inspectorFields.appendChild(head);

    slide.items.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "sub-card";
      const ch = document.createElement("div");
      ch.className = "sub-card-head";
      ch.innerHTML = `<span class="sub-card-idx">#${idx + 1}</span>`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-xs btn-danger-ghost";
      rm.textContent = t("remove");
      rm.addEventListener("click", () => {
        slide.items!.splice(idx, 1);
        onSlideEdit(true);
      });
      ch.appendChild(rm);

      const hInp = document.createElement("input");
      hInp.className = "input";
      hInp.placeholder = t("itemHeading");
      hInp.value = item.heading;
      hInp.addEventListener("input", () => {
        item.heading = hInp.value;
        onSlideEdit();
      });

      const dInp = document.createElement("input");
      dInp.className = "input";
      dInp.placeholder = t("itemDetail");
      dInp.value = item.detail;
      dInp.addEventListener("input", () => {
        item.detail = dInp.value;
        onSlideEdit();
      });

      card.append(ch, hInp, dInp);
      inspectorFields.appendChild(card);
    });
  } else if (slide.layout === "stat-grid") {
    slide.stats = slide.stats ?? [];
    const head = document.createElement("div");
    head.className = "label-between";
    const lab = document.createElement("span");
    lab.className = "field-label";
    lab.textContent = t("statsLabel");
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-xs btn-ghost";
    addBtn.textContent = t("addStat");
    addBtn.addEventListener("click", () => {
      slide.stats!.push({ value: "99%", label: "", note: "" });
      onSlideEdit(true);
    });
    head.append(lab, addBtn);
    inspectorFields.appendChild(head);

    slide.stats.forEach((st, idx) => {
      const card = document.createElement("div");
      card.className = "sub-card";
      const ch = document.createElement("div");
      ch.className = "sub-card-head";
      ch.innerHTML = `<span class="sub-card-idx">KPI #${idx + 1}</span>`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-xs btn-danger-ghost";
      rm.textContent = t("remove");
      rm.addEventListener("click", () => {
        slide.stats!.splice(idx, 1);
        onSlideEdit(true);
      });
      ch.appendChild(rm);

      const row = document.createElement("div");
      row.className = "inline-grid-2";
      const vInp = document.createElement("input");
      vInp.className = "input";
      vInp.placeholder = t("statValue");
      vInp.value = st.value;
      vInp.addEventListener("input", () => { st.value = vInp.value; onSlideEdit(); });

      const lInp = document.createElement("input");
      lInp.className = "input";
      lInp.placeholder = t("statLabel");
      lInp.value = st.label;
      lInp.addEventListener("input", () => { st.label = lInp.value; onSlideEdit(); });
      row.append(vInp, lInp);

      const nInp = document.createElement("input");
      nInp.className = "input";
      nInp.placeholder = t("statNote");
      nInp.value = st.note;
      nInp.addEventListener("input", () => { st.note = nInp.value; onSlideEdit(); });

      card.append(ch, row, nInp);
      inspectorFields.appendChild(card);
    });
  } else if (slide.layout === "timeline") {
    slide.steps = slide.steps ?? [];
    const head = document.createElement("div");
    head.className = "label-between";
    const lab = document.createElement("span");
    lab.className = "field-label";
    lab.textContent = t("stepsLabel");
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-xs btn-ghost";
    addBtn.textContent = t("addStep");
    addBtn.addEventListener("click", () => {
      slide.steps!.push({ step: `0${slide.steps!.length + 1}`, title: "", detail: "" });
      onSlideEdit(true);
    });
    head.append(lab, addBtn);
    inspectorFields.appendChild(head);

    slide.steps.forEach((st, idx) => {
      const card = document.createElement("div");
      card.className = "sub-card";
      const ch = document.createElement("div");
      ch.className = "sub-card-head";
      ch.innerHTML = `<span class="sub-card-idx">#${idx + 1}</span>`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-xs btn-danger-ghost";
      rm.textContent = t("remove");
      rm.addEventListener("click", () => {
        slide.steps!.splice(idx, 1);
        onSlideEdit(true);
      });
      ch.appendChild(rm);

      const row = document.createElement("div");
      row.className = "inline-grid-2";
      const tagInp = document.createElement("input");
      tagInp.className = "input";
      tagInp.placeholder = t("stepTag");
      tagInp.value = st.step;
      tagInp.addEventListener("input", () => { st.step = tagInp.value; onSlideEdit(); });

      const tInp = document.createElement("input");
      tInp.className = "input";
      tInp.placeholder = t("stepTitle");
      tInp.value = st.title;
      tInp.addEventListener("input", () => { st.title = tInp.value; onSlideEdit(); });
      row.append(tagInp, tInp);

      const dInp = document.createElement("input");
      dInp.className = "input";
      dInp.placeholder = t("stepDetail");
      dInp.value = st.detail;
      dInp.addEventListener("input", () => { st.detail = dInp.value; onSlideEdit(); });

      card.append(ch, row, dInp);
      inspectorFields.appendChild(card);
    });
  } else if (slide.layout === "chart-bars") {
    slide.bars = slide.bars ?? [];
    const head = document.createElement("div");
    head.className = "label-between";
    const lab = document.createElement("span");
    lab.className = "field-label";
    lab.textContent = t("barsLabel");
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "btn btn-xs btn-ghost";
    addBtn.textContent = t("addBar");
    addBtn.addEventListener("click", () => {
      slide.bars!.push({ label: "New Item", value: 50, display: "50%" });
      onSlideEdit(true);
    });
    head.append(lab, addBtn);
    inspectorFields.appendChild(head);

    slide.bars.forEach((b, idx) => {
      const card = document.createElement("div");
      card.className = "sub-card";
      const ch = document.createElement("div");
      ch.className = "sub-card-head";
      ch.innerHTML = `<span class="sub-card-idx">#${idx + 1}</span>`;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-xs btn-danger-ghost";
      rm.textContent = t("remove");
      rm.addEventListener("click", () => {
        slide.bars!.splice(idx, 1);
        onSlideEdit(true);
      });
      ch.appendChild(rm);

      const lInp = document.createElement("input");
      lInp.className = "input";
      lInp.placeholder = t("barLabel");
      lInp.value = b.label;
      lInp.addEventListener("input", () => { b.label = lInp.value; onSlideEdit(); });

      const row = document.createElement("div");
      row.className = "inline-grid-2";
      const vInp = document.createElement("input");
      vInp.className = "input";
      vInp.type = "number";
      vInp.min = "0";
      vInp.placeholder = t("barValue");
      vInp.value = String(b.value);
      vInp.addEventListener("input", () => {
        const n = Number(vInp.value);
        b.value = Number.isFinite(n) ? Math.max(0, n) : 0;
        onSlideEdit();
      });

      const dispInp = document.createElement("input");
      dispInp.className = "input";
      dispInp.placeholder = t("barDisplay");
      dispInp.value = b.display ?? "";
      dispInp.addEventListener("input", () => { b.display = dispInp.value; onSlideEdit(); });
      row.append(vInp, dispInp);

      const nInp = document.createElement("input");
      nInp.className = "input";
      nInp.placeholder = t("barNote");
      nInp.value = b.note ?? "";
      nInp.addEventListener("input", () => { b.note = nInp.value; onSlideEdit(); });

      card.append(ch, lInp, row, nInp);
      inspectorFields.appendChild(card);
    });
  }

  // AI Slide Visual controls
  const visualWrap = document.createElement("div");
  visualWrap.className = "sub-card";
  const vHead = document.createElement("div");
  vHead.className = "sub-card-head";
  const vTitle = document.createElement("span");
  vTitle.className = "field-label";
  vTitle.style.margin = "0";
  vTitle.textContent = t("visualSection");
  vHead.appendChild(vTitle);
  visualWrap.appendChild(vHead);

  if (slide.imageUrl) {
    const pv = document.createElement("div");
    pv.className = "visual-preview-box";
    const img = document.createElement("img");
    img.src = slide.imageUrl;
    img.alt = slide.imageCaption || slide.title;
    pv.appendChild(img);
    visualWrap.appendChild(pv);

    const capInp = document.createElement("input");
    capInp.className = "input";
    capInp.placeholder = t("visualCaptionPh");
    capInp.value = slide.imageCaption ?? "";
    capInp.addEventListener("input", () => {
      slide.imageCaption = capInp.value;
      onSlideEdit();
    });
    visualWrap.appendChild(capInp);
  }

  const vPrompt = document.createElement("textarea");
  vPrompt.className = "textarea";
  vPrompt.rows = 2;
  vPrompt.placeholder = t("visualPromptPh");
  vPrompt.value = slide.imagePrompt ?? "";
  visualWrap.appendChild(vPrompt);

  const vBtns = document.createElement("div");
  vBtns.className = "inline-grid-2";
  const genImgBtn = document.createElement("button");
  genImgBtn.type = "button";
  genImgBtn.className = "btn btn-xs btn-secondary";
  genImgBtn.disabled = isDrawingVisual;
  genImgBtn.textContent = isDrawingVisual ? t("generatingVisual") : t("generateVisual");
  genImgBtn.addEventListener("click", () => void handleGenerateVisual(vPrompt.value));
  vBtns.appendChild(genImgBtn);

  if (slide.imageUrl) {
    const rmImgBtn = document.createElement("button");
    rmImgBtn.type = "button";
    rmImgBtn.className = "btn btn-xs btn-danger-ghost";
    rmImgBtn.textContent = t("removeVisual");
    rmImgBtn.addEventListener("click", () => void handleRemoveVisual());
    vBtns.appendChild(rmImgBtn);
  }
  visualWrap.appendChild(vBtns);
  inspectorFields.appendChild(visualWrap);

  // Speaker Notes
  const notesInp = document.createElement("textarea");
  notesInp.className = "textarea";
  notesInp.rows = 3;
  notesInp.placeholder = t("notesPlaceholder");
  notesInp.value = slide.notes;
  notesInp.addEventListener("input", () => {
    slide.notes = notesInp.value;
    stageNotesPreview.textContent = slide.notes.trim() ? slide.notes : t("noNotes");
    scheduleSave();
  });
  inspectorFields.appendChild(makeRow(t("notesFieldLabel"), notesInp));
}

function renderAll(): void {
  renderDeckSelect();
  deckTitleInput.value = activeDeck?.title ?? "";
  renderSlideThemeSwatches();
  renderThumbnails();
  renderStage();
  renderInspector();
}

// ============================================================================
// Data Loading & Deck Operations
// ============================================================================

async function loadDeck(id: string): Promise<void> {
  const res = await api<{ deck: Deck }>(`api/decks/${encodeURIComponent(id)}`);
  activeDeck = res.deck;
  activeSlideIndex = 0;
  saveStatus = "idle";
  renderSaveState();
  renderAll();
  history.replaceState(null, "", `#deck=${encodeURIComponent(activeDeck.id)}`);
}

async function initDecks(): Promise<void> {
  const res = await api<{ decks: DeckSummary[] }>("api/decks");
  decks = res.decks;
  const hashMatch = /deck=([^&]+)/.exec(location.hash);
  const requestedId = hashMatch ? decodeURIComponent(hashMatch[1]!) : null;
  const target = decks.find((d) => d.id === requestedId) ?? decks[0];
  if (target) {
    await loadDeck(target.id);
  } else {
    const created = await api<{ deck: Deck }>("api/decks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ language: lang, theme: "editorial" }),
    });
    decks = [
      {
        id: created.deck.id,
        title: created.deck.title,
        subtitle: created.deck.subtitle,
        theme: created.deck.theme,
        aspectRatio: "16:9",
        language: created.deck.language,
        slideCount: created.deck.slides.length,
        createdAt: created.deck.createdAt,
        updatedAt: created.deck.updatedAt,
      },
    ];
    activeDeck = created.deck;
    activeSlideIndex = 0;
    renderAll();
  }
}

async function handleCreateBlankDeck(): Promise<void> {
  try {
    const res = await api<{ deck: Deck }>("api/decks", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ language: lang, theme: activeDeck?.theme ?? "editorial" }),
    });
    const listRes = await api<{ decks: DeckSummary[] }>("api/decks");
    decks = listRes.decks;
    activeDeck = res.deck;
    activeSlideIndex = 0;
    renderAll();
    showToast(t("toastDeckCreated"));
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  }
}

async function handleDuplicateDeck(): Promise<void> {
  if (!activeDeck) return;
  try {
    const res = await api<{ deck: Deck }>(`api/decks/${encodeURIComponent(activeDeck.id)}/duplicate`, { method: "POST" });
    const listRes = await api<{ decks: DeckSummary[] }>("api/decks");
    decks = listRes.decks;
    activeDeck = res.deck;
    activeSlideIndex = 0;
    renderAll();
    showToast(t("toastCopied"));
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  }
}

async function handleDeleteDeck(): Promise<void> {
  if (!activeDeck) return;
  if (!confirm(t("confirmDeleteDeck"))) return;
  try {
    await api(`api/decks/${encodeURIComponent(activeDeck.id)}`, { method: "DELETE" });
    await initDecks();
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  }
}

function reorderSlides(fromIdx: number, toIdx: number): void {
  if (!activeDeck || fromIdx === toIdx) return;
  if (fromIdx < 0 || toIdx < 0 || fromIdx >= activeDeck.slides.length || toIdx >= activeDeck.slides.length) return;
  const [moved] = activeDeck.slides.splice(fromIdx, 1);
  activeDeck.slides.splice(toIdx, 0, moved!);
  activeSlideIndex = toIdx;
  renderThumbnails();
  renderStage();
  renderInspector();
  scheduleSave(true);
}

// ============================================================================
// AI Refine & Slide Visual
// ============================================================================

async function handleRefineSlide(): Promise<void> {
  const slide = activeSlide();
  if (!activeDeck || !slide || isRefining) return;
  const instruction = refineInput.value.trim();
  if (!instruction) return;

  isRefining = true;
  refineSendBtn.disabled = true;
  refineSendBtn.textContent = t("refining");

  try {
    // Ensure latest local edits are saved before refining
    await api(`api/decks/${encodeURIComponent(activeDeck.id)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        title: activeDeck.title,
        subtitle: activeDeck.subtitle,
        theme: activeDeck.theme,
        language: activeDeck.language,
        slides: activeDeck.slides,
      }),
    });

    const res = await api<{ slide: Slide; deck: Deck }>(
      `api/decks/${encodeURIComponent(activeDeck.id)}/slides/${encodeURIComponent(slide.id)}/refine`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ instruction }),
      },
    );
    activeDeck = res.deck;
    refineInput.value = "";
    renderAll();
    showToast(t("toastSlideRefined"));
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  } finally {
    isRefining = false;
    refineSendBtn.disabled = false;
    refineSendBtn.textContent = t("refineBtn");
  }
}

async function handleGenerateVisual(customPrompt: string): Promise<void> {
  const slide = activeSlide();
  if (!activeDeck || !slide || isDrawingVisual) return;
  isDrawingVisual = true;
  renderInspector();

  try {
    const res = await api<{ slide: Slide; deck: Deck }>(
      `api/decks/${encodeURIComponent(activeDeck.id)}/slides/${encodeURIComponent(slide.id)}/visual`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt: customPrompt.trim() || undefined }),
      },
    );
    activeDeck = res.deck;
    renderAll();
    showToast(t("toastVisualReady"));
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  } finally {
    isDrawingVisual = false;
    renderInspector();
  }
}

async function handleRemoveVisual(): Promise<void> {
  const slide = activeSlide();
  if (!activeDeck || !slide) return;
  try {
    const res = await api<{ slide: Slide; deck: Deck }>(
      `api/decks/${encodeURIComponent(activeDeck.id)}/slides/${encodeURIComponent(slide.id)}/visual`,
      { method: "DELETE" },
    );
    activeDeck = res.deck;
    renderAll();
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  }
}

// ============================================================================
// AI Generator Modal (Files, Outline, Direct Generate)
// ============================================================================

function openGenModal(): void {
  genTheme = activeDeck?.theme ?? "editorial";
  genOutline = null;
  genStepInput.hidden = false;
  genStepOutline.hidden = true;
  genFootStep1.hidden = false;
  genFootStep2.hidden = true;
  genStatus.textContent = "";
  renderGenThemeGrid();
  renderGenFileChips();
  genModal.hidden = false;
  genTopic.focus();
}

function closeGenModal(): void {
  if (genBusy) return;
  genModal.hidden = true;
}

function renderGenFileChips(): void {
  genFileChips.innerHTML = genFiles
    .map(
      (f, idx) => `<span class="file-chip">
        <span>${f.name.replace(/</g, "&lt;")} (${Math.max(1, Math.round(f.size / 1024))} KB)</span>
        <button type="button" data-rm-file="${idx}" aria-label="${t("remove")}">✕</button>
      </span>`,
    )
    .join("");
}

function setGenBusy(busy: boolean, statusText = ""): void {
  genBusy = busy;
  genStatus.textContent = statusText;
  for (const id of ["#makeOutlineBtn", "#directGenBtn", "#backToInputBtn", "#genFromOutlineBtn", "#closeGenBtn"]) {
    $<HTMLButtonElement>(id).disabled = busy;
  }
}

function renderOutlineEditor(): void {
  if (!genOutline) return;
  outlineTitle.value = genOutline.title;
  outlineList.innerHTML = "";

  genOutline.slides.forEach((item, idx) => {
    const row = document.createElement("div");
    row.className = "outline-item";

    const top = document.createElement("div");
    top.className = "outline-item-top";
    const num = document.createElement("span");
    num.className = "outline-num";
    num.textContent = String(idx + 1).padStart(2, "0");

    const tInp = document.createElement("input");
    tInp.className = "input flex-1";
    tInp.value = item.title;
    tInp.addEventListener("input", () => { item.title = tInp.value; });

    const lSel = document.createElement("select");
    lSel.className = "select select-xs";
    lSel.style.width = "132px";
    for (const l of VALID_LAYOUTS) {
      const opt = document.createElement("option");
      opt.value = l;
      opt.textContent = layoutLabel(l);
      if (l === item.layout) opt.selected = true;
      lSel.appendChild(opt);
    }
    lSel.addEventListener("change", () => { item.layout = lSel.value as SlideLayout; });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-xs btn-danger-ghost";
    delBtn.textContent = "✕";
    delBtn.disabled = genOutline!.slides.length <= 2;
    delBtn.addEventListener("click", () => {
      genOutline!.slides.splice(idx, 1);
      renderOutlineEditor();
    });

    top.append(num, tInp, lSel, delBtn);

    const sInp = document.createElement("input");
    sInp.className = "input";
    sInp.placeholder = t("outlineSummaryPh");
    sInp.value = item.summary;
    sInp.addEventListener("input", () => { item.summary = sInp.value; });

    row.append(top, sInp);
    outlineList.appendChild(row);
  });
}

async function handleMakeOutline(): Promise<void> {
  const topic = genTopic.value.trim();
  if (!topic) {
    showToast(t("errNeedTopic"), true);
    return;
  }
  setGenBusy(true, t("statusOutlining"));
  try {
    const res = await api<{ outline: DeckOutline }>("api/ai/outline", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topic,
        notes: genNotes.value.trim() || undefined,
        files: genFiles.map((f) => ({ name: f.name, content: f.content })),
        slideCount: Number(genCount.value) || 8,
        density: genDensity,
      }),
    });
    genOutline = res.outline;
    genStepInput.hidden = true;
    genStepOutline.hidden = false;
    genFootStep1.hidden = true;
    genFootStep2.hidden = false;
    renderOutlineEditor();
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  } finally {
    setGenBusy(false, "");
  }
}

async function handleGenerateDeck(useOutline: boolean): Promise<void> {
  const topic = genTopic.value.trim();
  if (!topic && !useOutline) {
    showToast(t("errNeedTopic"), true);
    return;
  }
  if (useOutline && genOutline) {
    genOutline.title = outlineTitle.value.trim() || genOutline.title;
  }
  setGenBusy(true, t("statusGenerating"));
  try {
    const res = await api<{ deck: Deck }>("api/ai/generate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        topic,
        notes: genNotes.value.trim() || undefined,
        files: genFiles.map((f) => ({ name: f.name, content: f.content })),
        slideCount: Number(genCount.value) || 8,
        density: genDensity,
        theme: genTheme,
        outline: useOutline ? genOutline : undefined,
      }),
    });
    const listRes = await api<{ decks: DeckSummary[] }>("api/decks");
    decks = listRes.decks;
    activeDeck = res.deck;
    activeSlideIndex = 0;
    genModal.hidden = true;
    renderAll();
    history.replaceState(null, "", `#deck=${encodeURIComponent(activeDeck.id)}`);
    showToast(t("toastDeckCreated"));
  } catch (e) {
    showToast(String((e as Error).message ?? e), true);
  } finally {
    setGenBusy(false, "");
  }
}

// ============================================================================
// Full-Screen Presentation Mode
// ============================================================================

function fitPresentScale(): void {
  const rect = presentStage.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const scale = Math.min((rect.width - 16) / 1280, (rect.height - 16) / 720);
  presentScaleBox.style.transform = `scale(${Math.max(0.2, scale)})`;
}

function renderPresentSlide(): void {
  if (!activeDeck || activeDeck.slides.length === 0) return;
  presentIndex = Math.max(0, Math.min(activeDeck.slides.length - 1, presentIndex));
  const slide = activeDeck.slides[presentIndex]!;
  presentScaleBox.innerHTML = renderSlideCardHtml(
    slide,
    activeDeck.theme,
    presentIndex,
    activeDeck.slides.length,
    activeDeck.title,
  );
  presentCounter.textContent = `${presentIndex + 1} / ${activeDeck.slides.length}`;
  presentProgress.style.width = `${((presentIndex + 1) / activeDeck.slides.length) * 100}%`;
  presentNotes.textContent = slide.notes?.trim() ? slide.notes : t("noNotes");
  presentNotes.hidden = !presentNotesOpen;
  fitPresentScale();
}

function openPresentMode(): void {
  if (!activeDeck || activeDeck.slides.length === 0) return;
  isPresenting = true;
  presentIndex = activeSlideIndex;
  presentNotesOpen = false;
  presentOverlay.hidden = false;
  renderPresentSlide();
}

function closePresentMode(): void {
  if (!isPresenting) return;
  isPresenting = false;
  presentOverlay.hidden = true;
  activeSlideIndex = presentIndex;
  renderThumbnails();
  renderStage();
  renderInspector();
}

// ============================================================================
// Event Bindings
// ============================================================================

// Language & Chrome Theme
$("#langs").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-lang]");
  if (!b) return;
  lang = b.dataset.lang as Lang;
  savePref("slide-craft.lang", lang);
  paintStaticI18n();
  renderAll();
});

$("#theme").addEventListener("click", () => {
  chromeTheme = ({ system: "light", light: "dark", dark: "system" } as const)[chromeTheme];
  if (chromeTheme === "system") delete root.dataset.theme;
  else root.dataset.theme = chromeTheme;
  savePref("slide-craft.theme", chromeTheme);
  paintStaticI18n();
});
// In the system bar the panel's language and theme hold, and change while the page is open; not saved.
addEventListener("space-bar", (e) => {
  const panel = (e as CustomEvent<{ lang: Lang; theme: ChromeTheme }>).detail;
  chromeTheme = panel.theme;
  if (panel.lang === lang) return paintStaticI18n();
  lang = panel.lang;
  paintStaticI18n();
  renderAll();
});
/** The deck's title and slide theme are the deck's own settings: in the system bar they stand beside the deck switcher. */
function placeDeckSettings(): void {
  if (root.dataset.bar === "space") $(".rail-deck-box").append(deckTitleInput, slideThemeSwatches);
  else {
    $(".bar-deck").prepend(deckTitleInput);
    $("#presentBtn").before(slideThemeSwatches);
  }
}
new MutationObserver(placeDeckSettings).observe(root, { attributeFilter: ["data-bar"] });
placeDeckSettings();

// Mobile pane switching
mobileTabs.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-pane]");
  if (!btn) return;
  const pane = btn.dataset.pane!;
  studioEl.dataset.mobilePane = pane;
  for (const tab of mobileTabs.querySelectorAll<HTMLButtonElement>("[data-pane]")) {
    tab.setAttribute("aria-selected", String(tab === btn));
  }
  requestAnimationFrame(() => {
    fitStageScale();
    fitThumbScales();
  });
});

// Deck title edit
deckTitleInput.addEventListener("input", () => {
  if (!activeDeck) return;
  activeDeck.title = deckTitleInput.value;
  renderStage();
  scheduleSave();
});

// Slide visual theme swatches
slideThemeSwatches.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("[data-slide-theme]");
  if (!btn || !activeDeck) return;
  activeDeck.theme = btn.dataset.slideTheme as DeckThemeId;
  renderSlideThemeSwatches();
  renderStage();
  renderThumbnails();
  scheduleSave(true);
});

// Deck switcher & actions
deckSelect.addEventListener("change", () => {
  if (deckSelect.value) void loadDeck(deckSelect.value);
});
$("#newDeckBtn").addEventListener("click", () => void handleCreateBlankDeck());
$("#dupDeckBtn").addEventListener("click", () => void handleDuplicateDeck());
$("#delDeckBtn").addEventListener("click", () => void handleDeleteDeck());

// Add slide
$("#addSlideBtn").addEventListener("click", () => {
  if (!activeDeck) return;
  const layout = (addSlideLayout.value as SlideLayout) || "bullets";
  const newSlide = createBlankSlide(layout, activeDeck.language || lang);
  const insertAt = Math.min(activeDeck.slides.length, activeSlideIndex + 1);
  activeDeck.slides.splice(insertAt, 0, newSlide);
  activeSlideIndex = insertAt;
  renderThumbnails();
  renderStage();
  renderInspector();
  scheduleSave(true);
});

// Thumbnail strip click, reorder buttons, and drag & drop
thumbList.addEventListener("click", (e) => {
  if (!activeDeck) return;
  const opBtn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-op]");
  if (opBtn) {
    e.stopPropagation();
    const idx = Number(opBtn.dataset.idx);
    const op = opBtn.dataset.op;
    if (op === "up") reorderSlides(idx, idx - 1);
    else if (op === "down") reorderSlides(idx, idx + 1);
    else if (op === "dup") {
      const clone: Slide = structuredClone(activeDeck.slides[idx]!);
      clone.id = makeId("sl");
      activeDeck.slides.splice(idx + 1, 0, clone);
      activeSlideIndex = idx + 1;
      renderThumbnails();
      renderStage();
      renderInspector();
      scheduleSave(true);
    } else if (op === "del" && activeDeck.slides.length > 1) {
      activeDeck.slides.splice(idx, 1);
      activeSlideIndex = Math.max(0, Math.min(activeSlideIndex, activeDeck.slides.length - 1));
      renderThumbnails();
      renderStage();
      renderInspector();
      scheduleSave(true);
    }
    return;
  }
  const item = (e.target as HTMLElement).closest<HTMLElement>(".thumb-item");
  if (!item) return;
  activeSlideIndex = Number(item.dataset.idx);
  renderThumbnails();
  renderStage();
  renderInspector();
});

thumbList.addEventListener("dragstart", (e) => {
  const item = (e.target as HTMLElement).closest<HTMLElement>(".thumb-item");
  if (!item) return;
  dragSourceIndex = Number(item.dataset.idx);
  item.classList.add("dragging");
  e.dataTransfer?.setData("text/plain", String(dragSourceIndex));
});
thumbList.addEventListener("dragend", () => {
  dragSourceIndex = null;
  for (const el of thumbList.querySelectorAll(".dragging")) el.classList.remove("dragging");
});
thumbList.addEventListener("dragover", (e) => {
  if (dragSourceIndex !== null) e.preventDefault();
});
thumbList.addEventListener("drop", (e) => {
  if (dragSourceIndex === null) return;
  e.preventDefault();
  const target = (e.target as HTMLElement).closest<HTMLElement>(".thumb-item");
  if (!target) return;
  const toIdx = Number(target.dataset.idx);
  const fromIdx = dragSourceIndex;
  dragSourceIndex = null;
  reorderSlides(fromIdx, toIdx);
});

// Stage navigation & notes preview
$("#prevSlideBtn").addEventListener("click", () => {
  if (!activeDeck || activeSlideIndex <= 0) return;
  activeSlideIndex--;
  renderThumbnails();
  renderStage();
  renderInspector();
});
$("#nextSlideBtn").addEventListener("click", () => {
  if (!activeDeck || activeSlideIndex >= activeDeck.slides.length - 1) return;
  activeSlideIndex++;
  renderThumbnails();
  renderStage();
  renderInspector();
});
$("#toggleStageNotesBtn").addEventListener("click", () => {
  stageNotesPreview.hidden = !stageNotesPreview.hidden;
  requestAnimationFrame(fitStageScale);
});

// AI Refine box (IME isComposing safe!)
refineInput.addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    void handleRefineSlide();
  }
});
refineSendBtn.addEventListener("click", () => void handleRefineSlide());
refineChips.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-refine-prompt]");
  if (!btn) return;
  refineInput.value = btn.dataset.refinePrompt!;
  refineInput.focus();
});

// Exports
$("#exportPptxBtn").addEventListener("click", () => {
  if (!activeDeck) return;
  window.location.href = `api/decks/${encodeURIComponent(activeDeck.id)}/export.pptx`;
  showToast(t("toastExported"));
});
$("#exportHtmlBtn").addEventListener("click", () => {
  if (!activeDeck) return;
  window.location.href = `api/decks/${encodeURIComponent(activeDeck.id)}/export.html`;
  showToast(t("toastExported"));
});

// Generator modal controls
$("#openGenBtn").addEventListener("click", openGenModal);
$("#closeGenBtn").addEventListener("click", closeGenModal);
genModal.addEventListener("click", (e) => {
  if (e.target === genModal) closeGenModal();
});
genCount.addEventListener("input", () => {
  genCountVal.textContent = genCount.value;
});
genDensitySeg.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-density]");
  if (!btn) return;
  genDensity = btn.dataset.density as DeckDensity;
  for (const b of genDensitySeg.querySelectorAll<HTMLButtonElement>("[data-density]")) {
    b.setAttribute("aria-pressed", String(b === btn));
  }
});
genThemeGrid.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-gen-theme]");
  if (!btn) return;
  genTheme = btn.dataset.genTheme as DeckThemeId;
  renderGenThemeGrid();
});
genFileInput.addEventListener("change", async () => {
  const selected = Array.from(genFileInput.files ?? []);
  let skipped = false;
  for (const file of selected) {
    if (genFiles.length >= 5 || file.size > 20 * 1024) {
      skipped = true;
      continue;
    }
    const content = await file.text();
    genFiles.push({ name: file.name, content: content.slice(0, 20_000), size: file.size });
  }
  genFileInput.value = "";
  if (skipped) showToast(t("fileLimitErr"), true);
  renderGenFileChips();
});
genFileChips.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-rm-file]");
  if (!btn) return;
  genFiles.splice(Number(btn.dataset.rmFile), 1);
  renderGenFileChips();
});
$("#makeOutlineBtn").addEventListener("click", () => void handleMakeOutline());
$("#directGenBtn").addEventListener("click", () => void handleGenerateDeck(false));
$("#backToInputBtn").addEventListener("click", () => {
  genStepInput.hidden = false;
  genStepOutline.hidden = true;
  genFootStep1.hidden = false;
  genFootStep2.hidden = true;
});
$("#outlineAddSlideBtn").addEventListener("click", () => {
  if (!genOutline) return;
  genOutline.slides.push({
    title: lang === "zh" ? "新增要点页" : "New Slide",
    layout: "bullets",
    summary: "",
  });
  renderOutlineEditor();
});
$("#genFromOutlineBtn").addEventListener("click", () => void handleGenerateDeck(true));

// Presentation Mode events
$("#presentBtn").addEventListener("click", openPresentMode);
$("#presentPrev").addEventListener("click", () => {
  presentIndex--;
  renderPresentSlide();
});
$("#presentNext").addEventListener("click", () => {
  presentIndex++;
  renderPresentSlide();
});
$("#presentNotesBtn").addEventListener("click", () => {
  presentNotesOpen = !presentNotesOpen;
  presentNotes.hidden = !presentNotesOpen;
  requestAnimationFrame(fitPresentScale);
});
$("#presentExitBtn").addEventListener("click", closePresentMode);

window.addEventListener("keydown", (e) => {
  if (isPresenting) {
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      presentIndex++;
      renderPresentSlide();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      presentIndex--;
      renderPresentSlide();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePresentMode();
    } else if (e.key === "n" || e.key === "N") {
      presentNotesOpen = !presentNotesOpen;
      presentNotes.hidden = !presentNotesOpen;
      requestAnimationFrame(fitPresentScale);
    }
    return;
  }
  if (!genModal.hidden && e.key === "Escape") {
    closeGenModal();
  }
});

// ResizeObservers for smooth crisp 16:9 scaling
const stageObserver = new ResizeObserver(() => fitStageScale());
stageObserver.observe(stageFrame);
const presentObserver = new ResizeObserver(() => {
  if (isPresenting) fitPresentScale();
});
presentObserver.observe(presentStage);
window.addEventListener("resize", () => {
  fitStageScale();
  fitThumbScales();
  if (isPresenting) fitPresentScale();
});

// Boot
paintStaticI18n();
void initDecks().catch((e) => showToast(String((e as Error).message ?? e), true));
