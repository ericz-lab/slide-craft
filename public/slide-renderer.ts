import { DECK_THEMES, type DeckThemeId, type Slide } from "../src/types.ts";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function themeStyleVars(themeId: DeckThemeId): string {
  const th = DECK_THEMES[themeId] ?? DECK_THEMES.editorial;
  return [
    `--s-bg:${th.bg}`,
    `--s-surface:${th.surface}`,
    `--s-surface-alt:${th.surfaceAlt}`,
    `--s-ink:${th.ink}`,
    `--s-muted:${th.muted}`,
    `--s-accent:${th.accent}`,
    `--s-accent-soft:${th.accentSoft}`,
    `--s-accent-ink:${th.accentInk}`,
    `--s-border:${th.border}`,
    `--s-font-head:${th.headingFont}`,
    `--s-font-body:${th.bodyFont}`,
  ].join(";");
}

export function renderSlideCardHtml(
  slide: Slide,
  themeId: DeckThemeId,
  index: number,
  total: number,
  deckTitle: string,
): string {
  const num = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  const eyebrow = slide.eyebrow ? `<div class="sc-eyebrow">${esc(slide.eyebrow)}</div>` : "";
  const subtitle = slide.subtitle ? `<p class="sc-subtitle">${esc(slide.subtitle)}</p>` : "";
  const imgTag = slide.imageUrl
    ? `<figure class="sc-visual"><img src="${esc(slide.imageUrl)}" alt="${esc(slide.imageCaption || slide.title)}" />${
        slide.imageCaption ? `<figcaption>${esc(slide.imageCaption)}</figcaption>` : ""
      }</figure>`
    : "";

  let body = "";

  if (slide.layout === "hero") {
    body = `<div class="sc-hero ${slide.imageUrl ? "has-visual" : ""}">
      <div class="sc-hero-copy">
        ${slide.eyebrow ? `<div class="sc-pill">${esc(slide.eyebrow)}</div>` : ""}
        <h1 class="sc-hero-title">${esc(slide.title)}</h1>
        <div class="sc-rule"></div>
        ${subtitle}
        ${slide.meta ? `<div class="sc-meta">${esc(slide.meta)}</div>` : ""}
      </div>
      ${imgTag}
    </div>`;
  } else if (slide.layout === "bullets") {
    const items = (slide.items ?? [])
      .map(
        (it, i) => `<div class="sc-bullet-card">
          <div class="sc-badge">${i + 1}</div>
          <div class="sc-bullet-body">
            <div class="sc-bullet-head">${esc(it.heading)}</div>
            ${it.detail ? `<div class="sc-bullet-detail">${esc(it.detail)}</div>` : ""}
          </div>
        </div>`,
      )
      .join("");
    body = `<div class="sc-head">${eyebrow}<h2 class="sc-title">${esc(slide.title)}</h2>${subtitle}</div>
      <div class="sc-bullets-wrap ${slide.imageUrl ? "has-visual" : ""}">
        <div class="sc-bullets">${items}</div>
        ${imgTag}
      </div>`;
  } else if (slide.layout === "two-column" || slide.layout === "comparison") {
    const isComp = slide.layout === "comparison";
    const leftPts = (slide.leftPoints ?? []).map((p) => `<li>${esc(p)}</li>`).join("");
    const rightPts = (slide.rightPoints ?? []).map((p) => `<li>${esc(p)}</li>`).join("");
    body = `<div class="sc-head">${eyebrow}<h2 class="sc-title">${esc(slide.title)}</h2>${subtitle}</div>
      <div class="sc-two-col ${isComp ? "is-comparison" : ""}">
        <div class="sc-col-card sc-col-left">
          <div class="sc-col-rule"></div>
          <h3>${esc(slide.leftTitle || "")}</h3>
          <ul>${leftPts}</ul>
        </div>
        <div class="sc-col-card sc-col-right">
          <div class="sc-col-rule"></div>
          <h3>${esc(slide.rightTitle || "")}</h3>
          <ul>${rightPts}</ul>
        </div>
      </div>`;
  } else if (slide.layout === "stat-grid") {
    const stats = (slide.stats ?? [])
      .map(
        (st) => `<div class="sc-stat-card">
          <div class="sc-stat-rule"></div>
          <div class="sc-stat-val">${esc(st.value)}</div>
          <div class="sc-stat-label">${esc(st.label)}</div>
          ${st.note ? `<div class="sc-stat-note">${esc(st.note)}</div>` : ""}
        </div>`,
      )
      .join("");
    body = `<div class="sc-head">${eyebrow}<h2 class="sc-title">${esc(slide.title)}</h2>${subtitle}</div>
      <div class="sc-stat-grid" style="--cols:${Math.min(4, Math.max(2, (slide.stats ?? []).length))}">${stats}</div>`;
  } else if (slide.layout === "timeline") {
    const steps = (slide.steps ?? [])
      .map(
        (st, i) => `<div class="sc-step">
          <div class="sc-step-dot">${i + 1}</div>
          <div class="sc-step-card">
            <div class="sc-step-tag">${esc(st.step)}</div>
            <div class="sc-step-title">${esc(st.title)}</div>
            <div class="sc-step-detail">${esc(st.detail)}</div>
          </div>
        </div>`,
      )
      .join("");
    body = `<div class="sc-head">${eyebrow}<h2 class="sc-title">${esc(slide.title)}</h2>${subtitle}</div>
      <div class="sc-timeline">${steps}</div>`;
  } else if (slide.layout === "chart-bars") {
    const bars = slide.bars ?? [];
    const maxVal = Math.max(1, ...bars.map((b) => b.value));
    const rows = bars
      .map((b) => {
        const pct = Math.max(4, Math.min(100, Math.round((b.value / maxVal) * 100)));
        return `<div class="sc-bar-row">
          <div class="sc-bar-meta">
            <span class="sc-bar-label">${esc(b.label)}</span>
            ${b.note ? `<span class="sc-bar-note">${esc(b.note)}</span>` : ""}
          </div>
          <div class="sc-bar-track"><div class="sc-bar-fill" style="width:${pct}%"></div></div>
          <div class="sc-bar-val">${esc(b.display || String(b.value))}</div>
        </div>`;
      })
      .join("");
    body = `<div class="sc-head">${eyebrow}<h2 class="sc-title">${esc(slide.title)}</h2>${subtitle}</div>
      <div class="sc-chart">${rows}</div>`;
  } else if (slide.layout === "quote") {
    body = `<div class="sc-quote-wrap">
      ${eyebrow}
      <div class="sc-quote-mark">“</div>
      <blockquote class="sc-quote-text">${esc(slide.quote || slide.title)}</blockquote>
      <div class="sc-rule"></div>
      <div class="sc-quote-attr">${esc(slide.attribution || "")}</div>
      ${slide.role ? `<div class="sc-quote-role">${esc(slide.role)}</div>` : ""}
    </div>`;
  } else if (slide.layout === "closing") {
    body = `<div class="sc-closing">
      ${eyebrow}
      <h2 class="sc-closing-title">${esc(slide.title)}</h2>
      ${subtitle}
      ${slide.cta ? `<div class="sc-cta">${esc(slide.cta)}</div>` : ""}
      ${slide.contact ? `<div class="sc-contact">${esc(slide.contact)}</div>` : ""}
    </div>`;
  }

  // Corner preview image for non-hero/non-bullets layouts that carry an image
  const cornerVisual =
    slide.imageUrl && slide.layout !== "hero" && slide.layout !== "bullets"
      ? `<div class="sc-corner-img"><img src="${esc(slide.imageUrl)}" alt="${esc(slide.imageCaption || slide.title)}" /></div>`
      : "";

  return `<div class="sc-canvas" data-slide-theme="${esc(themeId)}" style="${themeStyleVars(themeId)}">
    <div class="sc-top-bar"></div>
    ${cornerVisual}
    <div class="sc-inner">${body}</div>
    <footer class="sc-footer">
      <span class="sc-footer-title">${esc(deckTitle)}</span>
      <span class="sc-footer-num">${num}</span>
    </footer>
  </div>`;
}
