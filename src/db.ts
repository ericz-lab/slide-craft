import { Database } from "bun:sqlite";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  type Deck,
  type DeckSummary,
  type DeckThemeId,
  type Slide,
  isDeckTheme,
  makeId,
  normalizeSlide,
} from "./types.ts";

interface DeckRow {
  id: string;
  title: string;
  subtitle: string;
  theme: string;
  aspect_ratio: string;
  language: string;
  slides_json: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDeckInput {
  id?: string;
  title: string;
  subtitle?: string;
  theme?: DeckThemeId;
  aspectRatio?: "16:9";
  language?: string;
  slides: Slide[];
}

export interface UpdateDeckInput {
  title?: string;
  subtitle?: string;
  theme?: DeckThemeId;
  language?: string;
  slides?: Slide[];
}

export function resolveDataDir(overrideDir?: string): string {
  const dir = overrideDir ?? process.env.SPACE_APP_DATA_DIR ?? join(import.meta.dir, "..", ".data");
  return resolve(dir);
}

export function buildDemoDeck(): CreateDeckInput {
  return {
    id: "deck_demo_showcase",
    title: "2026 AI Workspace Strategy · 智能协作战略简报",
    subtitle: "From fragmented docs to crisp card-first visual storytelling / 从零散文档到高密度卡片叙事",
    theme: "editorial",
    aspectRatio: "16:9",
    language: "zh",
    slides: [
      {
        id: "demo_sl_01",
        layout: "hero",
        eyebrow: "EXECUTIVE BRIEF · 2026 Q3",
        title: "AI 驱动的下一代卡片演示工作流",
        subtitle: "Turning raw notes, spreadsheets, and strategy outlines into executive-ready visual narratives in under 90 seconds.",
        meta: "Slide Craft Studio · Product Strategy Team · 2026",
        notes: "开场强调核心痛点：团队每周花费 6–10 小时在手工对齐文本框与图表上，而真正有价值的是结构化思考与清晰叙事。",
      },
      {
        id: "demo_sl_02",
        layout: "stat-grid",
        eyebrow: "IMPACT SNAPSHOT · 核心量化收益",
        title: "效率与呈现质量的双重跃升",
        subtitle: "Measured across 140+ internal reviews, client pitches, and quarterly business decks.",
        stats: [
          { value: "4.6x", label: "制作效率提升 / Faster Drafting", note: "从大纲到成稿缩短至 15 分钟内" },
          { value: "94%", label: "视觉一致性 / Brand Polish", note: "编辑级排版主题跨页自动统一" },
          { value: "-62%", label: "反复返工耗时 / Fewer Edits", note: "单页 AI 局部微调替代推倒重做" },
          { value: "100%", label: "离线可交付 / Native Export", note: "支持原生 PPTX 与独立 HTML 放映" },
        ],
        notes: "重点解读四个数字：尤其是 100% 离线可交付，让客户汇报和线下会议完全摆脱网络与平台锁定的焦虑。",
      },
      {
        id: "demo_sl_03",
        layout: "two-column",
        eyebrow: "CORE ARCHITECTURE · 为什么选择卡片结构",
        title: "结构先行，视觉自动对齐",
        subtitle: "Separating narrative structure from visual styling unlocks effortless iteration.",
        leftTitle: "传统幻灯片瓶颈 / Legacy Decks",
        leftPoints: [
          "空白画布起步，大纲与排版纠缠消耗精力",
          "新增一条观点往往破坏整页字号与对齐",
          "不同成员拼装的页面配色与层次割裂",
          "数据更新后柱状图和标注需要手工重画",
        ],
        rightTitle: "Slide Craft 工作流 / Card-First Flow",
        rightPoints: [
          "输入想法或导入 CSV/MD，自动提炼结构大纲",
          "9 种编辑级版式按内容语义智能匹配",
          "5 套高审美主题一键切换，全盘同步生效",
          "每页支持定点 AI 润色与专属配图生成",
        ],
        notes: "用左右对照让听众直观感受到：我们不是在做又一个拖拽画图工具，而是在重构从思考到表达的链路。",
      },
      {
        id: "demo_sl_04",
        layout: "chart-bars",
        eyebrow: "ADOPTION METRICS · 场景覆盖分布",
        title: "高频商业与学术场景采用率",
        subtitle: "Share of teams adopting card-based decks as their default presentation format (%).",
        bars: [
          { label: "季度复盘与高管汇报 / QBR", value: 91, display: "91%", note: "数据卡片与柱图最受欢迎" },
          { label: "产品发布与路演提案 / Pitch", value: 84, display: "84%", note: "配合 AI 配图提升记忆点" },
          { label: "客户方案与咨询交付 / Proposal", value: 78, display: "78%", note: "原生导出 PPTX 无缝交付" },
          { label: "课程讲义与研究分享 / Seminar", value: 69, display: "69%", note: "独立 HTML 方便课后分发" },
        ],
        notes: "柱状图清晰展示了最核心的四大落地场景：高管汇报（91%）与路演提案（84%）领跑全团队采用率。",
      },
      {
        id: "demo_sl_05",
        layout: "timeline",
        eyebrow: "EXECUTION ROADMAP · 三步交付节奏",
        title: "90 秒完成一份可放映演示文稿",
        subtitle: "A calm, predictable workflow from rough ideas to polished delivery.",
        steps: [
          { step: "STEP 01", title: "输入主题或文档", detail: "粘贴会议纪要或上传 Markdown / CSV，选定页数与信息密度。" },
          { step: "STEP 02", title: "审阅大纲与版式", detail: "自由调整每页标题与版式提示，一键生成完整卡片演示。" },
          { step: "STEP 03", title: "单页精修与配图", detail: "在右侧检查器微调数据，或向 AI 下达单页优化与生图指令。" },
          { step: "STEP 04", title: "全屏放映与导出", detail: "带演讲者备注全屏演示，或直接导出原生 PPTX / 离线 HTML。" },
        ],
        notes: "强调每一步都可以随时人工介入：AI 负责 80% 的结构起草，人牢牢掌控最终的叙事节奏和细节。",
      },
      {
        id: "demo_sl_06",
        layout: "comparison",
        eyebrow: "BEFORE vs AFTER · 真实工作流对比",
        title: "周度经营复盘：4 小时压缩至 20 分钟",
        subtitle: "Real comparison from a 12-slide cross-functional leadership review.",
        leftTitle: "改造前 / Manual Workflow (4h)",
        leftPoints: [
          "60 分钟：从多份文档复制粘贴整理大纲",
          "120 分钟：寻找模板、对齐色块与重画图表",
          "45 分钟：根据老板意见逐页手动删改字号",
          "15 分钟：排查字体错位与导出 PDF 截断",
        ],
        rightTitle: "改造后 / Slide Craft (20m)",
        rightPoints: [
          "2 分钟：上传周报 CSV 与纪要生成 10 页大纲",
          "3 分钟：一键成稿并切换 Editorial / Midnight 主题",
          "10 分钟：对关键 KPI 页做单页 AI 精炼与备注补充",
          "5 分钟：全屏彩排并一键导出原生 .pptx 归档",
        ],
        notes: "把时间账算清楚，听众最容易共鸣——省下的不是几分钟，而是整个下午的高专注力时段。",
      },
      {
        id: "demo_sl_07",
        layout: "quote",
        eyebrow: "DESIGN PHILOSOPHY · 设计信条",
        title: "Clarity Over Decoration",
        subtitle: "",
        quote: "“好的演示文稿不是把文档塞进幻灯片，而是替听众建立清晰的视觉阶梯，让每个核心判断在三秒内被一眼看懂。”",
        attribution: "Slide Craft Design Principles",
        role: "Editorial Presentation System · 2026",
        notes: "这一页留白充足，适合讲者放慢语速，把观众注意力从密集数据拉回到核心理念上。",
      },
      {
        id: "demo_sl_08",
        layout: "closing",
        eyebrow: "NEXT STEPS · 立即开始创作",
        title: "试试点击左上角「AI 生成」，做出你的第一份演示",
        subtitle: "Switch themes in the top bar, press Present for full-screen mode, or export native .pptx right now.",
        cta: "点击右上角导出原生 PPTX · 或按快捷键开始放映",
        contact: "Slide Craft · Local-first AI Presentation Studio",
        notes: "结束页引导现场演示：可以现场切换 5 套主题、点击全屏放映，并下载一份 .pptx 在 PowerPoint/Keynote 中打开验证。",
      },
    ],
  };
}

export class SlideStore {
  readonly db: Database;
  readonly dataDir: string;
  readonly mediaDir: string;

  constructor(dataDir?: string) {
    this.dataDir = resolveDataDir(dataDir);
    this.mediaDir = join(this.dataDir, "media");
    mkdirSync(this.dataDir, { recursive: true });
    mkdirSync(this.mediaDir, { recursive: true });

    const dbPath = join(this.dataDir, "slide-craft.db");
    this.db = new Database(dbPath, { create: true });
    this.db.run("PRAGMA journal_mode = WAL;");
    this.db.run("PRAGMA foreign_keys = ON;");
    this.migrate();
    this.seedIfEmpty();
  }

  private migrate(): void {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS decks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        subtitle TEXT NOT NULL DEFAULT '',
        theme TEXT NOT NULL DEFAULT 'editorial',
        aspect_ratio TEXT NOT NULL DEFAULT '16:9',
        language TEXT NOT NULL DEFAULT 'en',
        slides_json TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_decks_updated_at ON decks(updated_at DESC);
    `);
  }

  private seedIfEmpty(): void {
    const row = this.db.query<{ count: number }, []>("SELECT COUNT(*) as count FROM decks").get();
    if (!row || row.count === 0) {
      this.createDeck(buildDemoDeck());
    }
  }

  private rowToDeck(row: DeckRow): Deck {
    let parsed: unknown[] = [];
    try {
      const raw = JSON.parse(row.slides_json);
      if (Array.isArray(raw)) parsed = raw;
    } catch {
      parsed = [];
    }
    const slides = parsed.map((s, idx) => normalizeSlide(s, idx));
    return {
      id: row.id,
      title: row.title,
      subtitle: row.subtitle,
      theme: isDeckTheme(row.theme) ? row.theme : "editorial",
      aspectRatio: "16:9",
      language: row.language || "en",
      slides,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  listDecks(): DeckSummary[] {
    const rows = this.db
      .query<DeckRow, []>(
        "SELECT id, title, subtitle, theme, aspect_ratio, language, slides_json, created_at, updated_at FROM decks ORDER BY updated_at DESC",
      )
      .all();
    return rows.map((row) => {
      let count = 0;
      try {
        const arr = JSON.parse(row.slides_json);
        if (Array.isArray(arr)) count = arr.length;
      } catch {
        count = 0;
      }
      return {
        id: row.id,
        title: row.title,
        subtitle: row.subtitle,
        theme: isDeckTheme(row.theme) ? row.theme : "editorial",
        aspectRatio: "16:9",
        language: row.language || "en",
        slideCount: count,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    });
  }

  getDeck(id: string): Deck | null {
    const row = this.db
      .query<DeckRow, [string]>(
        "SELECT id, title, subtitle, theme, aspect_ratio, language, slides_json, created_at, updated_at FROM decks WHERE id = ?",
      )
      .get(id);
    return row ? this.rowToDeck(row) : null;
  }

  createDeck(input: CreateDeckInput): Deck {
    const now = new Date().toISOString();
    const id = input.id?.trim() || makeId("deck");
    const title = (input.title || "Untitled Deck").trim().slice(0, 200);
    const subtitle = (input.subtitle || "").trim().slice(0, 500);
    const theme: DeckThemeId = isDeckTheme(input.theme) ? input.theme : "editorial";
    const language = (input.language || "en").trim().slice(0, 16) || "en";
    const slides = (Array.isArray(input.slides) && input.slides.length > 0 ? input.slides : []).map((s, idx) =>
      normalizeSlide(s, idx),
    );
    const slidesJson = JSON.stringify(slides);

    this.db.run(
      `INSERT INTO decks (id, title, subtitle, theme, aspect_ratio, language, slides_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, subtitle, theme, "16:9", language, slidesJson, now, now],
    );
    return {
      id,
      title,
      subtitle,
      theme,
      aspectRatio: "16:9",
      language,
      slides,
      createdAt: now,
      updatedAt: now,
    };
  }

  updateDeck(id: string, patch: UpdateDeckInput): Deck | null {
    const existing = this.getDeck(id);
    if (!existing) return null;

    const title = patch.title !== undefined ? patch.title.trim().slice(0, 200) || existing.title : existing.title;
    const subtitle = patch.subtitle !== undefined ? patch.subtitle.trim().slice(0, 500) : existing.subtitle;
    const theme: DeckThemeId = patch.theme !== undefined && isDeckTheme(patch.theme) ? patch.theme : existing.theme;
    const language = patch.language !== undefined ? patch.language.trim().slice(0, 16) || existing.language : existing.language;
    const slides =
      patch.slides !== undefined
        ? patch.slides.map((s, idx) => normalizeSlide(s, idx))
        : existing.slides;
    const updatedAt = new Date().toISOString();

    this.db.run(
      `UPDATE decks SET title = ?, subtitle = ?, theme = ?, language = ?, slides_json = ?, updated_at = ? WHERE id = ?`,
      [title, subtitle, theme, language, JSON.stringify(slides), updatedAt, id],
    );
    return {
      ...existing,
      title,
      subtitle,
      theme,
      language,
      slides,
      updatedAt,
    };
  }

  deleteDeck(id: string): boolean {
    const res = this.db.run("DELETE FROM decks WHERE id = ?", [id]);
    return res.changes > 0;
  }

  duplicateDeck(id: string): Deck | null {
    const existing = this.getDeck(id);
    if (!existing) return null;
    const suffix = /^zh/i.test(existing.language) ? "（副本）" : " (Copy)";
    const clonedSlides = existing.slides.map((s) => ({ ...s, id: makeId("sl") }));
    return this.createDeck({
      title: `${existing.title}${suffix}`,
      subtitle: existing.subtitle,
      theme: existing.theme,
      language: existing.language,
      slides: clonedSlides,
    });
  }

  stats(): { deckCount: number; totalSlides: number; recent: DeckSummary[] } {
    const decks = this.listDecks();
    const totalSlides = decks.reduce((acc, d) => acc + d.slideCount, 0);
    return {
      deckCount: decks.length,
      totalSlides,
      recent: decks.slice(0, 5),
    };
  }

  // --- Media storage (PNG / JPEG / WebP images generated for slides) ---

  saveMediaBase64(base64Data: string, mimeType = "image/png"): { filename: string; url: string } {
    const cleanB64 = base64Data.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "").trim();
    const bytes = Buffer.from(cleanB64, "base64");
    const ext = mimeType.includes("jpeg") || mimeType.includes("jpg") ? "jpg" : mimeType.includes("webp") ? "webp" : "png";
    const filename = `${makeId("img")}.${ext}`;
    writeFileSync(join(this.mediaDir, filename), bytes);
    return { filename, url: `api/media/${filename}` };
  }

  safeMediaPath(filename: string): string | null {
    if (!/^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp)$/i.test(filename)) return null;
    return join(this.mediaDir, filename);
  }

  readMediaBytes(filename: string): { bytes: Uint8Array; mime: string } | null {
    const full = this.safeMediaPath(filename);
    if (!full || !existsSync(full)) return null;
    const bytes = new Uint8Array(readFileSync(full));
    const lower = filename.toLowerCase();
    const mime = lower.endsWith(".jpg") || lower.endsWith(".jpeg")
      ? "image/jpeg"
      : lower.endsWith(".webp")
        ? "image/webp"
        : "image/png";
    return { bytes, mime };
  }

  readMediaByUrl(url?: string): { bytes: Uint8Array; mime: string } | null {
    if (!url) return null;
    if (url.startsWith("api/media/")) {
      return this.readMediaBytes(url.slice("api/media/".length));
    }
    const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(url);
    if (match) {
      return { mime: match[1]!, bytes: new Uint8Array(Buffer.from(match[2]!, "base64")) };
    }
    return null;
  }

  deleteMediaByUrl(url?: string): void {
    if (!url || !url.startsWith("api/media/")) return;
    const full = this.safeMediaPath(url.slice("api/media/".length));
    if (full && existsSync(full)) {
      try { unlinkSync(full); } catch { /* ignore */ }
    }
  }

  close(): void {
    this.db.close();
  }
}
