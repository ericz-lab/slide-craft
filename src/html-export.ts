import { DECK_THEMES, type Deck, type Slide } from "./types.ts";
import type { MediaResolver } from "./pptx.ts";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderSlideHtml(slide: Slide, index: number, total: number, deckTitle: string, imgDataUri?: string): string {
  const num = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  const eyebrow = slide.eyebrow ? `<div class="sc-eyebrow">${esc(slide.eyebrow)}</div>` : "";
  const subtitle = slide.subtitle ? `<p class="sc-subtitle">${esc(slide.subtitle)}</p>` : "";
  const imgTag = imgDataUri
    ? `<figure class="sc-visual"><img src="${imgDataUri}" alt="${esc(slide.imageCaption || slide.title)}" />${slide.imageCaption ? `<figcaption>${esc(slide.imageCaption)}</figcaption>` : ""}</figure>`
    : "";

  let body = "";

  if (slide.layout === "hero") {
    body = `<div class="sc-hero ${imgDataUri ? "has-visual" : ""}">
      <div class="sc-hero-copy">
        ${eyebrow ? `<div class="sc-pill">${esc(slide.eyebrow)}</div>` : ""}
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
      <div class="sc-bullets-wrap ${imgDataUri ? "has-visual" : ""}">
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

  return `<section class="slide" data-index="${index}" data-notes="${esc(slide.notes || "")}">
    <div class="sc-top-bar"></div>
    <div class="sc-inner">${body}</div>
    <footer class="sc-footer">
      <span>${esc(deckTitle)}</span>
      <span>${num}</span>
    </footer>
  </section>`;
}

export function buildStandaloneHtml(deck: Deck, resolveMedia?: MediaResolver): string {
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const slidesHtml = deck.slides
    .map((s, idx) => {
      let dataUri: string | undefined;
      if (s.imageUrl && resolveMedia) {
        const media = resolveMedia(s.imageUrl);
        if (media) {
          dataUri = `data:${media.mime};base64,${Buffer.from(media.bytes).toString("base64")}`;
        }
      } else if (s.imageUrl && s.imageUrl.startsWith("data:image/")) {
        dataUri = s.imageUrl;
      }
      return renderSlideHtml(s, idx, deck.slides.length, deck.title, dataUri);
    })
    .join("\n");

  const langAttr = /^zh/i.test(deck.language) ? "zh-CN" : "en";

  return `<!doctype html>
<html lang="${langAttr}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(deck.title)}</title>
<style>
  :root {
    --bg: ${theme.bg};
    --surface: ${theme.surface};
    --surface-alt: ${theme.surfaceAlt};
    --ink: ${theme.ink};
    --muted: ${theme.muted};
    --accent: ${theme.accent};
    --accent-soft: ${theme.accentSoft};
    --accent-ink: ${theme.accentInk};
    --border: ${theme.border};
    --font-head: ${theme.headingFont};
    --font-body: ${theme.bodyFont};
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; background: #09090b; color: var(--ink); font-family: var(--font-body); }
  .viewport { position: fixed; inset: 0; display: grid; place-items: center; padding: 24px 24px 64px; }
  .stage-shell { position: relative; width: 1280px; height: 720px; transform-origin: center center; box-shadow: 0 24px 80px rgba(0,0,0,0.45); border-radius: 10px; overflow: hidden; background: var(--bg); }
  .slide { position: absolute; inset: 0; display: none; flex-direction: column; background: var(--bg); color: var(--ink); }
  .slide.active { display: flex; }
  .sc-top-bar { height: 7px; background: var(--accent); flex: none; }
  .sc-inner { flex: 1; min-height: 0; padding: 40px 64px 24px; display: flex; flex-direction: column; justify-content: center; overflow: hidden; }
  .sc-footer { flex: none; display: flex; justify-content: space-between; align-items: center; margin: 0 64px 22px; padding-top: 12px; border-top: 1px solid var(--border); font-size: 13px; color: var(--muted); }
  .sc-eyebrow { font-size: 13px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent); margin-bottom: 10px; }
  .sc-pill { display: inline-block; padding: 6px 14px; border-radius: 999px; background: var(--accent-soft); color: var(--accent); font-size: 13px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 20px; }
  .sc-head { margin-bottom: 28px; }
  .sc-title { margin: 0 0 8px; font-family: var(--font-head); font-size: 38px; line-height: 1.15; font-weight: 700; color: var(--ink); }
  .sc-subtitle { margin: 0; font-size: 18px; line-height: 1.45; color: var(--muted); max-width: 960px; }
  .sc-rule { width: 84px; height: 5px; border-radius: 3px; background: var(--accent); margin: 22px 0; }
  .sc-hero { display: grid; grid-template-columns: 1fr; gap: 40px; align-items: center; }
  .sc-hero.has-visual { grid-template-columns: 1.35fr 0.9fr; }
  .sc-hero-title { margin: 0; font-family: var(--font-head); font-size: 56px; line-height: 1.1; font-weight: 700; color: var(--ink); }
  .sc-meta { margin-top: 32px; font-size: 15px; font-weight: 600; color: var(--muted); }
  .sc-visual { margin: 0; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 8px; max-height: 460px; }
  .sc-visual img { width: 100%; height: 100%; max-height: 400px; object-fit: cover; border-radius: 8px; }
  .sc-visual figcaption { font-size: 12px; color: var(--muted); text-align: center; }
  .sc-bullets-wrap { display: grid; grid-template-columns: 1fr; gap: 28px; align-items: center; }
  .sc-bullets-wrap.has-visual { grid-template-columns: 1.35fr 0.85fr; }
  .sc-bullets { display: flex; flex-direction: column; gap: 14px; }
  .sc-bullet-card { display: flex; align-items: flex-start; gap: 16px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px 20px; }
  .sc-badge { flex: none; width: 32px; height: 32px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-size: 14px; font-weight: 700; }
  .sc-bullet-head { font-size: 19px; font-weight: 700; color: var(--ink); margin-bottom: 4px; }
  .sc-bullet-detail { font-size: 15px; line-height: 1.45; color: var(--muted); }
  .sc-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; flex: 1; min-height: 0; }
  .sc-col-card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 26px 28px; display: flex; flex-direction: column; }
  .sc-two-col.is-comparison .sc-col-right { background: var(--surface-alt); border-color: var(--accent); border-width: 2px; }
  .sc-col-rule { width: 56px; height: 4px; border-radius: 2px; background: var(--accent); margin-bottom: 14px; }
  .sc-two-col.is-comparison .sc-col-left .sc-col-rule { background: var(--muted); }
  .sc-col-card h3 { margin: 0 0 16px; font-family: var(--font-head); font-size: 22px; }
  .sc-two-col.is-comparison .sc-col-right h3 { color: var(--accent); }
  .sc-col-card ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 12px; font-size: 16px; line-height: 1.45; }
  .sc-stat-grid { display: grid; grid-template-columns: repeat(var(--cols, 3), 1fr); gap: 20px; }
  .sc-stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 28px 24px; display: flex; flex-direction: column; justify-content: center; min-height: 280px; }
  .sc-stat-rule { width: 44px; height: 4px; border-radius: 2px; background: var(--accent); margin-bottom: 20px; }
  .sc-stat-val { font-family: var(--font-head); font-size: 50px; font-weight: 700; color: var(--accent); line-height: 1.05; margin-bottom: 12px; }
  .sc-stat-label { font-size: 17px; font-weight: 700; color: var(--ink); margin-bottom: 6px; }
  .sc-stat-note { font-size: 14px; line-height: 1.4; color: var(--muted); }
  .sc-timeline { position: relative; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 18px; padding-top: 12px; }
  .sc-timeline::before { content: ""; position: absolute; top: 34px; left: 48px; right: 48px; height: 3px; background: var(--border); }
  .sc-step { position: relative; display: flex; flex-direction: column; align-items: stretch; gap: 16px; }
  .sc-step-dot { width: 44px; height: 44px; margin: 0 auto; border-radius: 999px; background: var(--accent); color: var(--accent-ink); display: grid; place-items: center; font-weight: 700; font-size: 16px; position: relative; z-index: 1; }
  .sc-step-card { flex: 1; background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 20px; }
  .sc-step-tag { font-size: 12px; font-weight: 700; color: var(--accent); letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 6px; }
  .sc-step-title { font-family: var(--font-head); font-size: 19px; font-weight: 700; margin-bottom: 8px; }
  .sc-step-detail { font-size: 14px; line-height: 1.45; color: var(--muted); }
  .sc-chart { display: flex; flex-direction: column; gap: 18px; }
  .sc-bar-row { display: grid; grid-template-columns: 310px 1fr 96px; gap: 18px; align-items: center; }
  .sc-bar-meta { display: flex; flex-direction: column; gap: 3px; }
  .sc-bar-label { font-size: 16px; font-weight: 700; color: var(--ink); }
  .sc-bar-note { font-size: 12.5px; color: var(--muted); }
  .sc-bar-track { height: 28px; border-radius: 999px; background: var(--surface-alt); overflow: hidden; }
  .sc-bar-fill { height: 100%; border-radius: 999px; background: var(--accent); }
  .sc-bar-val { text-align: right; font-family: var(--font-head); font-size: 22px; font-weight: 700; color: var(--accent); }
  .sc-quote-wrap { max-width: 980px; padding: 12px 16px; }
  .sc-quote-mark { font-family: Georgia, serif; font-size: 86px; line-height: 0.7; color: var(--accent); margin-bottom: 12px; }
  .sc-quote-text { margin: 0; font-family: var(--font-head); font-size: 34px; line-height: 1.38; font-style: italic; color: var(--ink); }
  .sc-quote-attr { font-size: 18px; font-weight: 700; color: var(--ink); }
  .sc-quote-role { font-size: 14px; color: var(--muted); margin-top: 4px; }
  .sc-closing { background: var(--surface); border: 1px solid var(--border); border-radius: 18px; padding: 56px 64px; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; }
  .sc-closing-title { margin: 0 0 14px; font-family: var(--font-head); font-size: 44px; line-height: 1.15; }
  .sc-cta { margin-top: 28px; padding: 14px 28px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-size: 16px; font-weight: 700; }
  .sc-contact { margin-top: 20px; font-size: 14px; color: var(--muted); }
  .hud { position: fixed; left: 0; right: 0; bottom: 0; height: 52px; padding: 0 20px; background: rgba(12, 12, 16, 0.9); color: #f4f4f5; display: flex; align-items: center; gap: 14px; font-size: 13px; border-top: 1px solid rgba(255,255,255,0.1); }
  .hud button { background: rgba(255,255,255,0.1); color: #fff; border: 1px solid rgba(255,255,255,0.15); border-radius: 6px; padding: 6px 12px; cursor: pointer; font: inherit; }
  .hud button:hover { background: rgba(255,255,255,0.2); }
  .hud-progress { flex: 1; height: 4px; background: rgba(255,255,255,0.16); border-radius: 999px; overflow: hidden; }
  .hud-progress-fill { height: 100%; background: var(--accent); transition: width 0.2s ease; }
  .notes-drawer { position: fixed; left: 24px; right: 24px; bottom: 62px; max-height: 160px; overflow: auto; background: rgba(15, 15, 20, 0.94); color: #e4e4e7; border: 1px solid rgba(255,255,255,0.16); border-radius: 10px; padding: 14px 18px; font-size: 14px; line-height: 1.55; display: none; }
  .notes-drawer.open { display: block; }
</style>
</head>
<body>
  <div class="viewport">
    <div class="stage-shell" id="stage">
      ${slidesHtml}
    </div>
  </div>
  <div class="notes-drawer" id="notes"></div>
  <div class="hud">
    <button type="button" id="prev">←</button>
    <span id="counter">1 / ${deck.slides.length}</span>
    <button type="button" id="next">→</button>
    <div class="hud-progress"><div class="hud-progress-fill" id="progress"></div></div>
    <button type="button" id="toggleNotes">Notes (N)</button>
    <button type="button" id="toggleFs">Fullscreen (F)</button>
  </div>
  <script>
    (function () {
      var slides = Array.from(document.querySelectorAll('.slide'));
      var stage = document.getElementById('stage');
      var counter = document.getElementById('counter');
      var progress = document.getElementById('progress');
      var notesEl = document.getElementById('notes');
      var idx = 0;
      function fit() {
        var vw = window.innerWidth - 48;
        var vh = window.innerHeight - 88;
        var scale = Math.min(vw / 1280, vh / 720, 1.5);
        stage.style.transform = 'scale(' + Math.max(0.2, scale) + ')';
      }
      function show(n) {
        if (!slides.length) return;
        idx = Math.max(0, Math.min(slides.length - 1, n));
        slides.forEach(function (s, i) { s.classList.toggle('active', i === idx); });
        counter.textContent = (idx + 1) + ' / ' + slides.length;
        progress.style.width = (((idx + 1) / slides.length) * 100) + '%';
        var note = slides[idx].getAttribute('data-notes') || '';
        notesEl.textContent = note || '(No speaker notes on this slide)';
      }
      document.getElementById('prev').onclick = function () { show(idx - 1); };
      document.getElementById('next').onclick = function () { show(idx + 1); };
      document.getElementById('toggleNotes').onclick = function () { notesEl.classList.toggle('open'); };
      document.getElementById('toggleFs').onclick = function () {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
        else document.exitFullscreen && document.exitFullscreen();
      };
      window.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); show(idx + 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); show(idx - 1); }
        else if (e.key === 'n' || e.key === 'N') { notesEl.classList.toggle('open'); }
        else if (e.key === 'f' || e.key === 'F') {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
          else document.exitFullscreen && document.exitFullscreen();
        }
      });
      window.addEventListener('resize', fit);
      fit();
      show(0);
    })();
  </script>
</body>
</html>`;
}
