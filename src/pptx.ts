import { deflateRawSync } from "node:zlib";
import { DECK_THEMES, type Deck, type DeckThemeSpec, type Slide } from "./types.ts";

// ============================================================================
// Pure-TypeScript ZIP Writer (CRC-32 + RFC 1951 Deflate / Store)
// ============================================================================

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntryInput {
  name: string;
  data: Uint8Array;
  store?: boolean;
}

function dosDateTime(date: Date): { dosTime: number; dosDate: number } {
  const year = Math.max(1980, date.getUTCFullYear());
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const hours = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const seconds = Math.floor(date.getUTCSeconds() / 2);
  const dosTime = (hours << 11) | (minutes << 5) | seconds;
  const dosDate = ((year - 1980) << 9) | (month << 5) | day;
  return { dosTime, dosDate };
}

export function createZip(entries: ZipEntryInput[], now = new Date()): Uint8Array {
  const enc = new TextEncoder();
  const { dosTime, dosDate } = dosDateTime(now);

  interface WrittenEntry {
    nameBytes: Uint8Array;
    crc: number;
    method: number;
    compSize: number;
    uncompSize: number;
    offset: number;
  }

  const chunks: Uint8Array[] = [];
  const centralMeta: WrittenEntry[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const uncompressed = entry.data;
    const crc = crc32(uncompressed);

    let method = 0;
    let payload: Uint8Array = uncompressed;
    if (!entry.store && uncompressed.length > 64) {
      const deflated = new Uint8Array(deflateRawSync(uncompressed));
      if (deflated.length < uncompressed.length) {
        method = 8;
        payload = deflated;
      }
    }

    const lfh = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(lfh.buffer);
    dv.setUint32(0, 0x04034b50, true); // Local file header signature
    dv.setUint16(4, 20, true); // Version needed (2.0)
    dv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    dv.setUint16(8, method, true);
    dv.setUint16(10, dosTime, true);
    dv.setUint16(12, dosDate, true);
    dv.setUint32(14, crc, true);
    dv.setUint32(18, payload.length, true);
    dv.setUint32(22, uncompressed.length, true);
    dv.setUint16(26, nameBytes.length, true);
    dv.setUint16(28, 0, true); // Extra field length
    lfh.set(nameBytes, 30);

    centralMeta.push({
      nameBytes,
      crc,
      method,
      compSize: payload.length,
      uncompSize: uncompressed.length,
      offset,
    });

    chunks.push(lfh, payload);
    offset += lfh.length + payload.length;
  }

  const cdStart = offset;
  let cdSize = 0;
  for (const meta of centralMeta) {
    const cdh = new Uint8Array(46 + meta.nameBytes.length);
    const dv = new DataView(cdh.buffer);
    dv.setUint32(0, 0x02014b50, true); // Central directory signature
    dv.setUint16(4, 20, true); // Version made by
    dv.setUint16(6, 20, true); // Version needed
    dv.setUint16(8, 0x0800, true); // UTF-8 flag
    dv.setUint16(10, meta.method, true);
    dv.setUint16(12, dosTime, true);
    dv.setUint16(14, dosDate, true);
    dv.setUint32(16, meta.crc, true);
    dv.setUint32(20, meta.compSize, true);
    dv.setUint32(24, meta.uncompSize, true);
    dv.setUint16(28, meta.nameBytes.length, true);
    dv.setUint16(30, 0, true); // Extra len
    dv.setUint16(32, 0, true); // Comment len
    dv.setUint16(34, 0, true); // Disk number start
    dv.setUint16(36, 0, true); // Internal attrs
    dv.setUint32(38, 0, true); // External attrs
    dv.setUint32(42, meta.offset, true); // Relative offset of local header
    cdh.set(meta.nameBytes, 46);
    chunks.push(cdh);
    cdSize += cdh.length;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); // EOCD signature
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, centralMeta.length, true);
  ev.setUint16(10, centralMeta.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdStart, true);
  ev.setUint16(20, 0, true);
  chunks.push(eocd);

  const totalLen = cdStart + cdSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of chunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  return out;
}

// ============================================================================
// OOXML / DrawingML Helpers
// ============================================================================

const EMU_PER_INCH = 914400;
const SLIDE_W_IN = 13.333333;
const SLIDE_H_IN = 7.5;
const SLIDE_W_EMU = 12192000;
const SLIDE_H_EMU = 6858000;

function emu(inches: number): number {
  return Math.round(inches * EMU_PER_INCH);
}

function hex(color: string): string {
  return color.replace(/^#/, "").toUpperCase();
}

export function xmlEscape(text: string): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface TextRun {
  text: string;
  sizePt: number;
  color: string;
  bold?: boolean;
  italic?: boolean;
  font?: string;
}

interface TextPara {
  runs: TextRun[];
  align?: "l" | "ctr" | "r";
  spaceAfterPt?: number;
  spaceBeforePt?: number;
  lineSpacingPct?: number;
}

interface BoxOpts {
  id: number;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  border?: string;
  borderPt?: number;
  rounded?: boolean;
  radiusAdj?: number;
  anchor?: "t" | "ctr" | "b";
  padX?: number;
  padY?: number;
  paragraphs?: TextPara[];
}

function renderParagraph(p: TextPara): string {
  const algn = p.align ?? "l";
  const spcBef = p.spaceBeforePt ? `<a:spcBef><a:spcPts val="${Math.round(p.spaceBeforePt * 100)}"/></a:spcBef>` : "";
  const spcAft = p.spaceAfterPt ? `<a:spcAft><a:spcPts val="${Math.round(p.spaceAfterPt * 100)}"/></a:spcAft>` : "";
  const lnSpc = p.lineSpacingPct ? `<a:lnSpc><a:spcPct val="${Math.round(p.lineSpacingPct * 1000)}"/></a:lnSpc>` : "";
  const runsXml = p.runs
    .map((r) => {
      const sz = Math.round(r.sizePt * 100);
      const b = r.bold ? ' b="1"' : ' b="0"';
      const i = r.italic ? ' i="1"' : "";
      const face = xmlEscape(r.font ?? "PingFang SC");
      return `<a:r><a:rPr lang="zh-CN" sz="${sz}"${b}${i} dirty="0"><a:solidFill><a:srgbClr val="${hex(r.color)}"/></a:solidFill><a:latin typeface="${face}"/><a:ea typeface="${face}"/></a:rPr><a:t>${xmlEscape(r.text)}</a:t></a:r>`;
    })
    .join("");
  return `<a:p><a:pPr algn="${algn}">${lnSpc}${spcBef}${spcAft}</a:pPr>${runsXml}<a:endParaRPr lang="zh-CN" sz="1200"/></a:p>`;
}

function renderShape(opts: BoxOpts): string {
  const prst = opts.rounded ? "roundRect" : "rect";
  const avLst = opts.rounded
    ? `<a:avLst><a:gd name="adj" fmla="val ${opts.radiusAdj ?? 6000}"/></a:avLst>`
    : "<a:avLst/>";
  const fillXml = opts.fill
    ? `<a:solidFill><a:srgbClr val="${hex(opts.fill)}"/></a:solidFill>`
    : "<a:noFill/>";
  const lineXml = opts.border
    ? `<a:ln w="${Math.round((opts.borderPt ?? 1) * 12700)}"><a:solidFill><a:srgbClr val="${hex(opts.border)}"/></a:solidFill></a:ln>`
    : "<a:ln><a:noFill/></a:ln>";

  const lIns = emu(opts.padX ?? 0.14);
  const tIns = emu(opts.padY ?? 0.1);
  const anchor = opts.anchor ?? "t";
  const bodyParas = opts.paragraphs && opts.paragraphs.length > 0
    ? opts.paragraphs.map(renderParagraph).join("")
    : "<a:p><a:endParaRPr lang=\"zh-CN\"/></a:p>";

  return `<p:sp>
    <p:nvSpPr>
      <p:cNvPr id="${opts.id}" name="${xmlEscape(opts.name)}"/>
      <p:cNvSpPr/>
      <p:nvPr/>
    </p:nvSpPr>
    <p:spPr>
      <a:xfrm>
        <a:off x="${emu(opts.x)}" y="${emu(opts.y)}"/>
        <a:ext cx="${emu(opts.w)}" cy="${emu(opts.h)}"/>
      </a:xfrm>
      <a:prstGeom prst="${prst}">${avLst}</a:prstGeom>
      ${fillXml}
      ${lineXml}
    </p:spPr>
    <p:txBody>
      <a:bodyPr wrap="square" lIns="${lIns}" tIns="${tIns}" rIns="${lIns}" bIns="${tIns}" anchor="${anchor}"/>
      <a:lstStyle/>
      ${bodyParas}
    </p:txBody>
  </p:sp>`;
}

function renderCircle(id: number, name: string, x: number, y: number, d: number, fill: string, text?: string, textColor = "#ffffff"): string {
  const paras = text
    ? renderParagraph({
        align: "ctr",
        runs: [{ text, sizePt: 11, color: textColor, bold: true }],
      })
    : "<a:p/>";
  return `<p:sp>
    <p:nvSpPr>
      <p:cNvPr id="${id}" name="${xmlEscape(name)}"/>
      <p:cNvSpPr/>
      <p:nvPr/>
    </p:nvSpPr>
    <p:spPr>
      <a:xfrm>
        <a:off x="${emu(x)}" y="${emu(y)}"/>
        <a:ext cx="${emu(d)}" cy="${emu(d)}"/>
      </a:xfrm>
      <a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>
      <a:solidFill><a:srgbClr val="${hex(fill)}"/></a:solidFill>
      <a:ln><a:noFill/></a:ln>
    </p:spPr>
    <p:txBody>
      <a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="ctr"/>
      <a:lstStyle/>
      ${paras}
    </p:txBody>
  </p:sp>`;
}

function renderPicture(id: number, name: string, rId: string, x: number, y: number, w: number, h: number): string {
  return `<p:pic>
    <p:nvPicPr>
      <p:cNvPr id="${id}" name="${xmlEscape(name)}"/>
      <p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr>
      <p:nvPr/>
    </p:nvPicPr>
    <p:blipFill>
      <a:blip r:embed="${rId}"/>
      <a:stretch><a:fillRect/></a:stretch>
    </p:blipFill>
    <p:spPr>
      <a:xfrm>
        <a:off x="${emu(x)}" y="${emu(y)}"/>
        <a:ext cx="${emu(w)}" cy="${emu(h)}"/>
      </a:xfrm>
      <a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 4000"/></a:avLst></a:prstGeom>
    </p:spPr>
  </p:pic>`;
}

// ============================================================================
// Slide Layout Composers
// ============================================================================

function buildSlideShapes(
  slide: Slide,
  theme: DeckThemeSpec,
  index: number,
  total: number,
  deckTitle: string,
  imageRelId?: string,
): string {
  const shapes: string[] = [];
  let nextId = 2;
  const uid = () => nextId++;
  const headFont = theme.id === "editorial" || theme.id === "forest" || theme.id === "sand" ? "Georgia" : "Helvetica Neue";
  const bodyFont = "PingFang SC";

  // Top 4px accent bar
  shapes.push(
    renderShape({
      id: uid(),
      name: "TopAccentBar",
      x: 0,
      y: 0,
      w: SLIDE_W_IN,
      h: 0.08,
      fill: theme.accent,
      padX: 0,
      padY: 0,
    }),
  );

  const addFooter = () => {
    shapes.push(
      renderShape({
        id: uid(),
        name: "FooterRule",
        x: 0.7,
        y: 6.95,
        w: 11.93,
        h: 0.015,
        fill: theme.border,
        padX: 0,
        padY: 0,
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "FooterTitle",
        x: 0.7,
        y: 7.0,
        w: 8.5,
        h: 0.35,
        padX: 0,
        padY: 0,
        anchor: "ctr",
        paragraphs: [
          {
            runs: [{ text: deckTitle, sizePt: 10, color: theme.muted, font: bodyFont }],
          },
        ],
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "FooterPage",
        x: 10.6,
        y: 7.0,
        w: 2.03,
        h: 0.35,
        padX: 0,
        padY: 0,
        anchor: "ctr",
        paragraphs: [
          {
            align: "r",
            runs: [{ text: `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`, sizePt: 10, color: theme.muted, bold: true, font: bodyFont }],
          },
        ],
      }),
    );
  };

  const addHeader = (maxW = 11.93): number => {
    let cursorY = 0.45;
    if (slide.eyebrow) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "Eyebrow",
          x: 0.7,
          y: cursorY,
          w: maxW,
          h: 0.34,
          padX: 0,
          padY: 0,
          paragraphs: [
            {
              runs: [{ text: slide.eyebrow.toUpperCase(), sizePt: 11, color: theme.accent, bold: true, font: bodyFont }],
            },
          ],
        }),
      );
      cursorY += 0.36;
    }
    shapes.push(
      renderShape({
        id: uid(),
        name: "Title",
        x: 0.7,
        y: cursorY,
        w: maxW,
        h: 0.82,
        padX: 0,
        padY: 0,
        paragraphs: [
          {
            lineSpacingPct: 112,
            runs: [{ text: slide.title, sizePt: 29, color: theme.ink, bold: true, font: headFont }],
          },
        ],
      }),
    );
    cursorY += 0.84;
    if (slide.subtitle) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "Subtitle",
          x: 0.7,
          y: cursorY,
          w: maxW,
          h: 0.52,
          padX: 0,
          padY: 0,
          paragraphs: [
            {
              lineSpacingPct: 120,
              runs: [{ text: slide.subtitle, sizePt: 14, color: theme.muted, font: bodyFont }],
            },
          ],
        }),
      );
      cursorY += 0.58;
    } else {
      cursorY += 0.16;
    }
    return cursorY;
  };

  if (slide.layout === "hero") {
    const hasImg = Boolean(imageRelId);
    const contentW = hasImg ? 7.4 : 11.4;
    if (slide.eyebrow) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "HeroEyebrow",
          x: 0.8,
          y: 1.25,
          w: 4.5,
          h: 0.42,
          fill: theme.accentSoft,
          rounded: true,
          radiusAdj: 24000,
          padX: 0.18,
          padY: 0.05,
          anchor: "ctr",
          paragraphs: [
            {
              runs: [{ text: slide.eyebrow.toUpperCase(), sizePt: 11, color: theme.accent, bold: true, font: bodyFont }],
            },
          ],
        }),
      );
    }
    shapes.push(
      renderShape({
        id: uid(),
        name: "HeroTitle",
        x: 0.8,
        y: 1.9,
        w: contentW,
        h: 2.1,
        padX: 0,
        padY: 0,
        paragraphs: [
          {
            lineSpacingPct: 112,
            runs: [{ text: slide.title, sizePt: 42, color: theme.ink, bold: true, font: headFont }],
          },
        ],
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "HeroDivider",
        x: 0.8,
        y: 4.18,
        w: 1.4,
        h: 0.07,
        fill: theme.accent,
        padX: 0,
        padY: 0,
      }),
    );
    if (slide.subtitle) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "HeroSubtitle",
          x: 0.8,
          y: 4.45,
          w: contentW,
          h: 1.25,
          padX: 0,
          padY: 0,
          paragraphs: [
            {
              lineSpacingPct: 130,
              runs: [{ text: slide.subtitle, sizePt: 18, color: theme.muted, font: bodyFont }],
            },
          ],
        }),
      );
    }
    if (slide.meta) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "HeroMeta",
          x: 0.8,
          y: 6.15,
          w: contentW,
          h: 0.45,
          padX: 0,
          padY: 0,
          paragraphs: [
            {
              runs: [{ text: slide.meta, sizePt: 12, color: theme.muted, bold: true, font: bodyFont }],
            },
          ],
        }),
      );
    }
    if (hasImg && imageRelId) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "HeroImgFrame",
          x: 8.55,
          y: 1.1,
          w: 4.1,
          h: 5.3,
          fill: theme.surface,
          border: theme.border,
          rounded: true,
          padX: 0,
          padY: 0,
        }),
      );
      shapes.push(renderPicture(uid(), "HeroVisual", imageRelId, 8.7, 1.25, 3.8, 5.0));
    }
    addFooter();
  } else if (slide.layout === "bullets") {
    const hasImg = Boolean(imageRelId);
    const bodyY = addHeader(hasImg ? 7.6 : 11.93);
    const items = (slide.items ?? []).slice(0, 6);
    const areaW = hasImg ? 7.6 : 11.93;
    const availH = 6.72 - bodyY;
    const gap = 0.16;
    const rowH = Math.min(1.15, (availH - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length));

    items.forEach((item, i) => {
      const y = bodyY + i * (rowH + gap);
      shapes.push(
        renderShape({
          id: uid(),
          name: `BulletCard_${i + 1}`,
          x: 0.7,
          y,
          w: areaW,
          h: rowH,
          fill: theme.surface,
          border: theme.border,
          rounded: true,
          radiusAdj: 6000,
          padX: 0.65,
          padY: 0.1,
          anchor: "ctr",
          paragraphs: [
            {
              spaceAfterPt: item.detail ? 3 : 0,
              runs: [{ text: item.heading, sizePt: 15, color: theme.ink, bold: true, font: bodyFont }],
            },
            ...(item.detail
              ? [{ runs: [{ text: item.detail, sizePt: 12.5, color: theme.muted, font: bodyFont }] }]
              : []),
          ],
        }),
      );
      shapes.push(renderCircle(uid(), `BulletNum_${i + 1}`, 0.86, y + (rowH - 0.36) / 2, 0.36, theme.accent, String(i + 1), theme.accentInk));
    });

    if (hasImg && imageRelId) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "BulletImgFrame",
          x: 8.65,
          y: 1.0,
          w: 3.98,
          h: 5.65,
          fill: theme.surface,
          border: theme.border,
          rounded: true,
          padX: 0,
          padY: 0,
        }),
      );
      shapes.push(renderPicture(uid(), "SlideVisual", imageRelId, 8.8, 1.15, 3.68, 5.35));
    }
    addFooter();
  } else if (slide.layout === "two-column" || slide.layout === "comparison") {
    const bodyY = addHeader();
    const isComparison = slide.layout === "comparison";
    const cardH = 6.72 - bodyY;
    const colW = 5.76;
    const cols = [
      {
        x: 0.7,
        title: slide.leftTitle || (isComparison ? "Before" : "Left"),
        points: (slide.leftPoints ?? []).slice(0, 6),
        fill: theme.surface,
        rule: isComparison ? theme.muted : theme.accent,
        border: theme.border,
      },
      {
        x: 6.87,
        title: slide.rightTitle || (isComparison ? "After" : "Right"),
        points: (slide.rightPoints ?? []).slice(0, 6),
        fill: isComparison ? theme.surfaceAlt : theme.surface,
        rule: theme.accent,
        border: isComparison ? theme.accent : theme.border,
      },
    ];

    cols.forEach((col, cIdx) => {
      shapes.push(
        renderShape({
          id: uid(),
          name: `ColCard_${cIdx + 1}`,
          x: col.x,
          y: bodyY,
          w: colW,
          h: cardH,
          fill: col.fill,
          border: col.border,
          borderPt: isComparison && cIdx === 1 ? 1.5 : 1,
          rounded: true,
          radiusAdj: 4500,
          padX: 0.28,
          padY: 0.28,
          paragraphs: [
            {
              spaceAfterPt: 12,
              runs: [{ text: col.title, sizePt: 18, color: cIdx === 1 && isComparison ? theme.accent : theme.ink, bold: true, font: headFont }],
            },
            ...col.points.map((pt) => ({
              spaceAfterPt: 10,
              lineSpacingPct: 125,
              runs: [
                { text: "•  ", sizePt: 14, color: col.rule, bold: true, font: bodyFont },
                { text: pt, sizePt: 13.5, color: theme.ink, font: bodyFont },
              ],
            })),
          ],
        }),
      );
      shapes.push(
        renderShape({
          id: uid(),
          name: `ColRule_${cIdx + 1}`,
          x: col.x + 0.28,
          y: bodyY + 0.04,
          w: 1.4,
          h: 0.06,
          fill: col.rule,
          padX: 0,
          padY: 0,
        }),
      );
    });
    addFooter();
  } else if (slide.layout === "stat-grid") {
    const bodyY = addHeader();
    const stats = (slide.stats ?? []).slice(0, 4);
    const count = Math.max(1, stats.length);
    const gap = 0.26;
    const cardW = (11.93 - gap * (count - 1)) / count;
    const cardH = Math.min(3.9, 6.65 - bodyY);
    const topY = bodyY + Math.max(0, (6.65 - bodyY - cardH) / 2);

    stats.forEach((st, i) => {
      const x = 0.7 + i * (cardW + gap);
      shapes.push(
        renderShape({
          id: uid(),
          name: `StatCard_${i + 1}`,
          x,
          y: topY,
          w: cardW,
          h: cardH,
          fill: theme.surface,
          border: theme.border,
          rounded: true,
          radiusAdj: 5500,
          padX: 0.26,
          padY: 0.28,
          anchor: "ctr",
          paragraphs: [
            {
              spaceAfterPt: 10,
              runs: [{ text: st.value, sizePt: count <= 3 ? 42 : 34, color: theme.accent, bold: true, font: headFont }],
            },
            {
              spaceAfterPt: 8,
              runs: [{ text: st.label, sizePt: 14, color: theme.ink, bold: true, font: bodyFont }],
            },
            ...(st.note
              ? [
                  {
                    lineSpacingPct: 125,
                    runs: [{ text: st.note, sizePt: 11.5, color: theme.muted, font: bodyFont }],
                  },
                ]
              : []),
          ],
        }),
      );
      shapes.push(
        renderShape({
          id: uid(),
          name: `StatAccent_${i + 1}`,
          x: x + 0.26,
          y: topY + 0.12,
          w: 0.7,
          h: 0.06,
          fill: theme.accent,
          padX: 0,
          padY: 0,
        }),
      );
    });
    addFooter();
  } else if (slide.layout === "timeline") {
    const bodyY = addHeader();
    const steps = (slide.steps ?? []).slice(0, 5);
    const count = Math.max(1, steps.length);
    const gap = 0.22;
    const cardW = (11.93 - gap * (count - 1)) / count;
    const lineY = bodyY + 0.45;

    // Connecting horizontal line
    shapes.push(
      renderShape({
        id: uid(),
        name: "TimelineTrack",
        x: 0.7 + cardW / 2,
        y: lineY,
        w: Math.max(0.2, 11.93 - cardW),
        h: 0.04,
        fill: theme.border,
        padX: 0,
        padY: 0,
      }),
    );

    steps.forEach((st, i) => {
      const x = 0.7 + i * (cardW + gap);
      const circleX = x + cardW / 2 - 0.28;
      shapes.push(renderCircle(uid(), `StepDot_${i + 1}`, circleX, lineY - 0.26, 0.56, theme.accent, String(i + 1), theme.accentInk));
      shapes.push(
        renderShape({
          id: uid(),
          name: `StepCard_${i + 1}`,
          x,
          y: lineY + 0.55,
          w: cardW,
          h: Math.max(2.2, 6.65 - (lineY + 0.55)),
          fill: theme.surface,
          border: theme.border,
          rounded: true,
          radiusAdj: 5500,
          padX: 0.2,
          padY: 0.22,
          paragraphs: [
            {
              spaceAfterPt: 4,
              runs: [{ text: st.step.toUpperCase(), sizePt: 10, color: theme.accent, bold: true, font: bodyFont }],
            },
            {
              spaceAfterPt: 8,
              runs: [{ text: st.title, sizePt: 15, color: theme.ink, bold: true, font: headFont }],
            },
            {
              lineSpacingPct: 125,
              runs: [{ text: st.detail, sizePt: 11.5, color: theme.muted, font: bodyFont }],
            },
          ],
        }),
      );
    });
    addFooter();
  } else if (slide.layout === "chart-bars") {
    const bodyY = addHeader();
    const bars = (slide.bars ?? []).slice(0, 6);
    const maxVal = Math.max(1, ...bars.map((b) => b.value));
    const availH = 6.65 - bodyY;
    const rowH = Math.min(0.95, availH / Math.max(1, bars.length));
    const labelW = 3.5;
    const trackX = 0.7 + labelW + 0.2;
    const trackW = 6.7;
    const valueX = trackX + trackW + 0.2;

    bars.forEach((bar, i) => {
      const y = bodyY + i * rowH + 0.08;
      const ratio = Math.max(0.06, Math.min(1, bar.value / maxVal));
      shapes.push(
        renderShape({
          id: uid(),
          name: `BarLabel_${i + 1}`,
          x: 0.7,
          y,
          w: labelW,
          h: rowH - 0.14,
          padX: 0,
          padY: 0,
          anchor: "ctr",
          paragraphs: [
            {
              runs: [{ text: bar.label, sizePt: 13.5, color: theme.ink, bold: true, font: bodyFont }],
            },
            ...(bar.note
              ? [{ runs: [{ text: bar.note, sizePt: 10, color: theme.muted, font: bodyFont }] }]
              : []),
          ],
        }),
      );
      // Track
      shapes.push(
        renderShape({
          id: uid(),
          name: `BarTrack_${i + 1}`,
          x: trackX,
          y: y + (rowH - 0.5) / 2,
          w: trackW,
          h: 0.36,
          fill: theme.surfaceAlt,
          rounded: true,
          radiusAdj: 24000,
          padX: 0,
          padY: 0,
        }),
      );
      // Fill
      shapes.push(
        renderShape({
          id: uid(),
          name: `BarFill_${i + 1}`,
          x: trackX,
          y: y + (rowH - 0.5) / 2,
          w: Math.max(0.35, trackW * ratio),
          h: 0.36,
          fill: theme.accent,
          rounded: true,
          radiusAdj: 24000,
          padX: 0,
          padY: 0,
        }),
      );
      // Value label
      shapes.push(
        renderShape({
          id: uid(),
          name: `BarValue_${i + 1}`,
          x: valueX,
          y,
          w: 1.35,
          h: rowH - 0.14,
          padX: 0,
          padY: 0,
          anchor: "ctr",
          paragraphs: [
            {
              align: "r",
              runs: [{ text: bar.display || String(bar.value), sizePt: 16, color: theme.accent, bold: true, font: headFont }],
            },
          ],
        }),
      );
    });
    addFooter();
  } else if (slide.layout === "quote") {
    if (slide.eyebrow) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "QuoteEyebrow",
          x: 1.2,
          y: 0.9,
          w: 10.9,
          h: 0.35,
          padX: 0,
          padY: 0,
          paragraphs: [
            {
              runs: [{ text: slide.eyebrow.toUpperCase(), sizePt: 11, color: theme.accent, bold: true, font: bodyFont }],
            },
          ],
        }),
      );
    }
    shapes.push(
      renderShape({
        id: uid(),
        name: "QuoteMark",
        x: 1.15,
        y: 1.25,
        w: 1.2,
        h: 1.1,
        padX: 0,
        padY: 0,
        paragraphs: [
          {
            runs: [{ text: "“", sizePt: 72, color: theme.accent, bold: true, font: "Georgia" }],
          },
        ],
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "QuoteText",
        x: 1.2,
        y: 2.1,
        w: 10.9,
        h: 2.9,
        padX: 0,
        padY: 0,
        anchor: "ctr",
        paragraphs: [
          {
            lineSpacingPct: 130,
            runs: [{ text: slide.quote || slide.title, sizePt: 27, color: theme.ink, italic: true, font: headFont }],
          },
        ],
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "QuoteRule",
        x: 1.2,
        y: 5.25,
        w: 1.2,
        h: 0.06,
        fill: theme.accent,
        padX: 0,
        padY: 0,
      }),
    );
    shapes.push(
      renderShape({
        id: uid(),
        name: "QuoteAttribution",
        x: 1.2,
        y: 5.45,
        w: 10.9,
        h: 0.9,
        padX: 0,
        padY: 0,
        paragraphs: [
          {
            spaceAfterPt: 4,
            runs: [{ text: slide.attribution || "", sizePt: 15, color: theme.ink, bold: true, font: bodyFont }],
          },
          ...(slide.role
            ? [{ runs: [{ text: slide.role, sizePt: 12, color: theme.muted, font: bodyFont }] }]
            : []),
        ],
      }),
    );
    addFooter();
  } else if (slide.layout === "closing") {
    shapes.push(
      renderShape({
        id: uid(),
        name: "ClosingCard",
        x: 0.9,
        y: 0.95,
        w: 11.53,
        h: 5.55,
        fill: theme.surface,
        border: theme.border,
        rounded: true,
        radiusAdj: 4000,
        padX: 0.7,
        padY: 0.6,
        anchor: "ctr",
        paragraphs: [
          ...(slide.eyebrow
            ? [
                {
                  align: "ctr" as const,
                  spaceAfterPt: 12,
                  runs: [{ text: slide.eyebrow.toUpperCase(), sizePt: 12, color: theme.accent, bold: true, font: bodyFont }],
                },
              ]
            : []),
          {
            align: "ctr" as const,
            spaceAfterPt: 14,
            lineSpacingPct: 115,
            runs: [{ text: slide.title, sizePt: 36, color: theme.ink, bold: true, font: headFont }],
          },
          ...(slide.subtitle
            ? [
                {
                  align: "ctr" as const,
                  spaceAfterPt: 22,
                  lineSpacingPct: 130,
                  runs: [{ text: slide.subtitle, sizePt: 16, color: theme.muted, font: bodyFont }],
                },
              ]
            : []),
          ...(slide.contact
            ? [
                {
                  align: "ctr" as const,
                  runs: [{ text: slide.contact, sizePt: 12, color: theme.muted, font: bodyFont }],
                },
              ]
            : []),
        ],
      }),
    );
    if (slide.cta) {
      shapes.push(
        renderShape({
          id: uid(),
          name: "ClosingCta",
          x: 3.4,
          y: 5.2,
          w: 6.53,
          h: 0.68,
          fill: theme.accent,
          rounded: true,
          radiusAdj: 24000,
          padX: 0.25,
          padY: 0.08,
          anchor: "ctr",
          paragraphs: [
            {
              align: "ctr",
              runs: [{ text: slide.cta, sizePt: 14, color: theme.accentInk, bold: true, font: bodyFont }],
            },
          ],
        }),
      );
    }
    addFooter();
  }

  // If an image is attached to a layout that doesn't natively reserve an image column (e.g. stat-grid/timeline/etc.), place a clean corner frame on bottom-right
  if (imageRelId && slide.layout !== "hero" && slide.layout !== "bullets") {
    shapes.push(renderPicture(uid(), "SlideAccentVisual", imageRelId, 10.65, 0.36, 1.98, 1.2));
  }

  return shapes.join("\n");
}

// ============================================================================
// OOXML Static Parts
// ============================================================================

function buildThemeXml(theme: DeckThemeSpec): string {
  const dk1 = theme.isDark ? "FFFFFF" : hex(theme.ink);
  const lt1 = theme.isDark ? hex(theme.bg) : "FFFFFF";
  const dk2 = hex(theme.muted);
  const lt2 = hex(theme.surface);
  const acc = hex(theme.accent);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="SlideCraft_${xmlEscape(theme.id)}">
  <a:themeElements>
    <a:clrScheme name="SlideCraft">
      <a:dk1><a:srgbClr val="${dk1}"/></a:dk1>
      <a:lt1><a:srgbClr val="${lt1}"/></a:lt1>
      <a:dk2><a:srgbClr val="${dk2}"/></a:dk2>
      <a:lt2><a:srgbClr val="${lt2}"/></a:lt2>
      <a:accent1><a:srgbClr val="${acc}"/></a:accent1>
      <a:accent2><a:srgbClr val="2563EB"/></a:accent2>
      <a:accent3><a:srgbClr val="16A34A"/></a:accent3>
      <a:accent4><a:srgbClr val="D97706"/></a:accent4>
      <a:accent5><a:srgbClr val="7C3AED"/></a:accent5>
      <a:accent6><a:srgbClr val="0891B2"/></a:accent6>
      <a:hlink><a:srgbClr val="${acc}"/></a:hlink>
      <a:folHlink><a:srgbClr val="${dk2}"/></a:folHlink>
    </a:clrScheme>
    <a:fontScheme name="SlideCraft">
      <a:majorFont>
        <a:latin typeface="Helvetica Neue"/>
        <a:ea typeface="PingFang SC"/>
        <a:cs typeface="Helvetica Neue"/>
      </a:majorFont>
      <a:minorFont>
        <a:latin typeface="Helvetica Neue"/>
        <a:ea typeface="PingFang SC"/>
        <a:cs typeface="Helvetica Neue"/>
      </a:minorFont>
    </a:fontScheme>
    <a:fmtScheme name="SlideCraft">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="19050"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
        <a:ln w="25400"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>
      </a:lnStyleLst>
      <a:effectStyleLst>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
        <a:effectStyle><a:effectLst/></a:effectStyle>
      </a:effectStyleLst>
      <a:bgFillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
      </a:bgFillStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;
}

function buildSlideMasterXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
  <p:sldLayoutIdLst>
    <p:sldLayoutId id="2147483649" r:id="rId1"/>
  </p:sldLayoutIdLst>
</p:sldMaster>`;
}

function buildSlideLayoutXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sldLayout xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" type="blank" preserve="1">
  <p:cSld name="Blank">
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sldLayout>`;
}

function buildNotesMasterXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notesMaster xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
    </p:spTree>
  </p:cSld>
  <p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>
</p:notesMaster>`;
}

function buildNotesSlideXml(notesText: string): string {
  const lines = (notesText || "").split(/\r?\n/);
  const paras = lines
    .map((line) => `<a:p><a:r><a:rPr lang="zh-CN" sz="1200"/><a:t>${xmlEscape(line)}</a:t></a:r></a:p>`)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:notes xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:sp>
        <p:nvSpPr>
          <p:cNvPr id="2" name="Notes Placeholder"/>
          <p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr>
          <p:nvPr><p:ph type="body" idx="1"/></p:nvPr>
        </p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="685800" y="4343400"/><a:ext cx="5486400" cy="4114800"/></a:xfrm>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/>
          <a:lstStyle/>
          ${paras || "<a:p/>"}
        </p:txBody>
      </p:sp>
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:notes>`;
}

function buildSlideXml(slide: Slide, theme: DeckThemeSpec, index: number, total: number, deckTitle: string, imageRelId?: string): string {
  const shapesXml = buildSlideShapes(slide, theme, index, total, deckTitle, imageRelId);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:bg>
      <p:bgPr>
        <a:solidFill><a:srgbClr val="${hex(theme.bg)}"/></a:solidFill>
        <a:effectLst/>
      </p:bgPr>
    </p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      ${shapesXml}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>`;
}

export type MediaResolver = (imageUrl?: string) => { bytes: Uint8Array; mime: string } | null;

export function buildPptx(deck: Deck, resolveMedia?: MediaResolver): Uint8Array {
  const enc = new TextEncoder();
  const theme = DECK_THEMES[deck.theme] ?? DECK_THEMES.editorial;
  const entries: ZipEntryInput[] = [];
  const addXml = (name: string, xml: string) => entries.push({ name, data: enc.encode(xml) });

  const slides = deck.slides.length > 0 ? deck.slides : [];
  const slideOverrides: string[] = [];
  const notesOverrides: string[] = [];
  const presSlideIds: string[] = [];
  const presSlideRels: string[] = [];

  let imageCounter = 0;

  slides.forEach((slide, i) => {
    const num = i + 1;
    slideOverrides.push(
      `<Override PartName="/ppt/slides/slide${num}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
    );
    notesOverrides.push(
      `<Override PartName="/ppt/notesSlides/notesSlide${num}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesSlide+xml"/>`,
    );
    const presRelId = `rId${num + 2}`;
    presSlideIds.push(`<p:sldId id="${256 + i}" r:id="${presRelId}"/>`);
    presSlideRels.push(
      `<Relationship Id="${presRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${num}.xml"/>`,
    );

    let imgRelId: string | undefined;
    let imgRelXml = "";
    const media = resolveMedia ? resolveMedia(slide.imageUrl) : null;
    if (media && media.bytes.length > 0) {
      imageCounter++;
      const ext = media.mime.includes("jpeg") || media.mime.includes("jpg") ? "jpg" : "png";
      const mediaFile = `image${imageCounter}.${ext}`;
      entries.push({ name: `ppt/media/${mediaFile}`, data: media.bytes, store: true });
      imgRelId = "rId3";
      imgRelXml = `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${mediaFile}"/>`;
    }

    addXml(`ppt/slides/slide${num}.xml`, buildSlideXml(slide, theme, i, slides.length, deck.title, imgRelId));
    addXml(
      `ppt/slides/_rels/slide${num}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide" Target="../notesSlides/notesSlide${num}.xml"/>
  ${imgRelXml}
</Relationships>`,
    );

    addXml(`ppt/notesSlides/notesSlide${num}.xml`, buildNotesSlideXml(slide.notes));
    addXml(
      `ppt/notesSlides/_rels/notesSlide${num}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="../notesMasters/notesMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="../slides/slide${num}.xml"/>
</Relationships>`,
    );
  });

  // [Content_Types].xml
  addXml(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>
  <Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>
  <Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>
  <Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.notesMaster+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
  ${slideOverrides.join("\n  ")}
  ${notesOverrides.join("\n  ")}
</Types>`,
  );

  // _rels/.rels
  addXml(
    "_rels/.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`,
  );

  // docProps
  const nowIso = new Date().toISOString();
  addXml(
    "docProps/core.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${xmlEscape(deck.title)}</dc:title>
  <dc:creator>Slide Craft</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${xmlEscape(deck.createdAt || nowIso)}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${xmlEscape(deck.updatedAt || nowIso)}</dcterms:modified>
</cp:coreProperties>`,
  );

  addXml(
    "docProps/app.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>Slide Craft</Application>
  <Slides>${slides.length}</Slides>
  <Notes>${slides.length}</Notes>
  <PresentationFormat>Widescreen</PresentationFormat>
</Properties>`,
  );

  // ppt/presentation.xml & rels
  addXml(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldMasterIdLst>
    <p:sldMasterId id="2147483648" r:id="rId1"/>
  </p:sldMasterIdLst>
  <p:notesMasterIdLst>
    <p:notesMasterId r:id="rId2"/>
  </p:notesMasterIdLst>
  <p:sldIdLst>
    ${presSlideIds.join("\n    ")}
  </p:sldIdLst>
  <p:sldSz cx="${SLIDE_W_EMU}" cy="${SLIDE_H_EMU}"/>
  <p:notesSz cx="6858000" cy="9144000"/>
</p:presentation>`,
  );

  addXml(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="slideMasters/slideMaster1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesMaster" Target="notesMasters/notesMaster1.xml"/>
  ${presSlideRels.join("\n  ")}
</Relationships>`,
  );

  // Masters, layout, theme
  addXml("ppt/slideMasters/slideMaster1.xml", buildSlideMasterXml());
  addXml(
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
  );

  addXml("ppt/slideLayouts/slideLayout1.xml", buildSlideLayoutXml());
  addXml(
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideMaster" Target="../slideMasters/slideMaster1.xml"/>
</Relationships>`,
  );

  addXml("ppt/notesMasters/notesMaster1.xml", buildNotesMasterXml());
  addXml(
    "ppt/notesMasters/_rels/notesMaster1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/theme" Target="../theme/theme1.xml"/>
</Relationships>`,
  );

  addXml("ppt/theme/theme1.xml", buildThemeXml(theme));

  return createZip(entries);
}
