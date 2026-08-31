/**
 * renderer.ts — paint a QRMatrix onto a canvas with logo-driven styling.
 *
 * Style ladder (see spec.md §6b): each step is a *style* demotion; the logo is
 * present in every step. jsQR verification (verify.ts) drives which step ships.
 *
 * Cool-factor features, in descending ladder order:
 *   1. connected "liquid" modules, logo-palette gradient, custom rounded eyes,
 *      accent halo behind the logo moat, radial background tint
 *   2. same minus halo/tint
 *   3. solid ink + rounded modules
 *   4. solid ink + square modules (safest)
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";
import type { Canvas, SKRSContext2D } from "@napi-rs/canvas";
import type { QRMatrix } from "./matrix.js";
import type { Palette } from "./palette.js";

export type QRStyle =
  | "gradient-rounded-glow" // ladder 1 — liquid dots + gradient + halo
  | "gradient-rounded"      // ladder 2 — liquid dots + gradient
  | "solid-rounded"         // ladder 3 — solid ink + rounded modules
  | "solid-square";         // ladder 4 — solid ink + squares (safest)

export const STYLE_LADDER: QRStyle[] = [
  "gradient-rounded-glow",
  "gradient-rounded",
  "solid-rounded",
  "solid-square",
];

export interface RenderOptions {
  style: QRStyle;
  palette: Palette;
  logoPath?: string;
  /** master render resolution: px per module (default 24) */
  modulePx?: number;
  /** quiet zone in modules (spec: >= 4) */
  quietModules?: number;
  /** override ink (contrast floor rule, spec §5.4) */
  inkOverride?: string;
  /** light module / background color */
  lightColor?: string;
}

export interface RenderedVariant {
  style: QRStyle;
  canvas: Canvas;
  modulePx: number;
  width: number;
  height: number;
}

const LIGHT_DEFAULT = "#fbfbf8";
const INK_DEFAULT = "#111318";

/* ------------------------------------------------------------------ */
/* path helpers                                                        */
/* ------------------------------------------------------------------ */

function roundedRectSubpath(
  ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number,
): void {
  // adds a rounded-rect subpath to the CURRENT path (no beginPath)
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function roundedRectPath(
  ctx: SKRSContext2D, x: number, y: number, w: number, h: number, r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function circlePath(ctx: SKRSContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ */
/* main render                                                         */
/* ------------------------------------------------------------------ */

export async function renderLogoQR(m: QRMatrix, opts: RenderOptions): Promise<RenderedVariant> {
  const modulePx = opts.modulePx ?? 24;
  const quiet = opts.quietModules ?? 4;
  const quietPx = quiet * modulePx;
  const width = (m.size + quiet * 2) * modulePx;

  const canvas = createCanvas(width, width);
  const ctx = canvas.getContext("2d");

  const light = opts.lightColor ?? LIGHT_DEFAULT;
  const ink = opts.inkOverride ?? opts.palette.ink ?? INK_DEFAULT;
  const accent = opts.palette.accent;

  const style = opts.style;
  const useGradient = style === "gradient-rounded-glow" || style === "gradient-rounded";
  const useGlow = style === "gradient-rounded-glow";
  const useSquares = style === "solid-square";

  /* --- background (flat light, plus soft radial tint on ladder-1) --- */
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, width);
  if (useGlow) {
    const g = ctx.createRadialGradient(width / 2, width / 2, width * 0.1, width / 2, width / 2, width * 0.75);
    g.addColorStop(0, `${accent}14`);
    g.addColorStop(1, `${accent}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, width);
  }

  /* --- halo behind logo moat (ladder 1 only) --- */
  if (useGlow && m.logoZone) {
    const lz = m.logoZone;
    const cx = quietPx + ((lz.x0 + lz.x1) / 2) * modulePx;
    const cy = quietPx + ((lz.y0 + lz.y1) / 2) * modulePx;
    const r = ((lz.x1 - lz.x0) / 2 + 2.2) * modulePx;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.25, cx, cy, r);
    halo.addColorStop(0, `${accent}38`);
    halo.addColorStop(1, `${accent}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  /* --- ink fill: gradient or solid --- */
  if (useGradient) {
    const g = ctx.createLinearGradient(0, 0, width, width);
    g.addColorStop(0, ink);
    g.addColorStop(1, accent);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = ink;
  }

  /* --- data / timing / alignment / format modules --- */
  const pad = useSquares ? 0 : modulePx * 0.08;
  const inset = modulePx * 0.5; // module center offset
  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (!m.modules[r][c]) continue;
      if (m.zones.finder[r][c]) continue; // eyes drawn separately
      if (m.zones.logo[r][c]) continue;   // excised for the moat
      const x = quietPx + c * modulePx;
      const y = quietPx + r * modulePx;
      if (useSquares) {
        ctx.fillRect(x, y, modulePx + 0.5, modulePx + 0.5);
      } else {
        // "liquid" style: connected neighbor-aware blobs
        const right = isDark(m, r, c + 1);
        const down = isDark(m, r + 1, c);
        const left = isDark(m, r, c - 1);
        const up = isDark(m, r - 1, c);
        const radius = modulePx * 0.32;

        if (!right && !down && !left && !up) {
          // isolated module -> dot
          circlePath(ctx, x + inset, y + inset, modulePx * 0.42);
          ctx.fill();
        } else {
          // rounded square that merges with dark neighbors:
          // shrink the edge facing a dark neighbor so the blobs connect.
          const shrinkL = left ? pad * 0 : pad;
          const shrinkR = right ? 0 : pad;
          const shrinkU = up ? 0 : pad;
          const shrinkD = down ? 0 : pad;
          const rr = Math.min(
            radius,
            (right || left) ? modulePx * 0.18 : radius,
            (up || down) ? modulePx * 0.18 : radius,
          );
          roundedRectPath(
            ctx,
            x + shrinkL, y + shrinkU,
            modulePx - shrinkL - shrinkR + (right ? pad : 0) + (left ? pad : 0),
            modulePx - shrinkU - shrinkD + (down ? pad : 0) + (up ? pad : 0),
            rr,
          );
          ctx.fill();
        }
      }
    }
  }

  /* --- finder patterns (custom eyes) --- */
  drawFinders(ctx, m, quietPx, modulePx, ink, accent, useGradient, useSquares);

  /* --- logo moat + logo --- */
  if (m.logoZone && opts.logoPath) {
    await drawLogo(ctx, m, quietPx, modulePx, light, opts.logoPath);
  }

  return { style, canvas, modulePx, width, height: width };
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

function isDark(m: QRMatrix, r: number, c: number): boolean {
  if (r < 0 || c < 0 || r >= m.size || c >= m.size) return false;
  if (m.zones.finder[r][c]) return false; // eyes are separate geometry
  if (m.zones.logo[r][c]) return false;   // moat area is light
  return m.modules[r][c];
}

function drawFinders(
  ctx: SKRSContext2D,
  m: QRMatrix,
  quietPx: number,
  modulePx: number,
  ink: string,
  accent: string,
  gradient: boolean,
  squares: boolean,
): void {
  const origins: [number, number][] = [[0, 0], [0, m.size - 7], [m.size - 7, 0]];
  for (const [r0, c0] of origins) {
    const x = quietPx + c0 * modulePx;
    const y = quietPx + r0 * modulePx;
    const size = 7 * modulePx;

    // per-eye gradient (subtle): ink at outer corner -> accent at center
    if (gradient) {
      const g = ctx.createLinearGradient(x, y, x + size, y + size);
      g.addColorStop(0, ink);
      g.addColorStop(1, accent);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = ink;
    }

    // Outer corner radius must stay within ~1 module: anything larger shears
    // the arc diagonally across the corner modules, leaving them <30% covered
    // (structurally broken finder pattern that jsQR cannot lock onto).
    // The radius must also stay under modulePx so the arc never reaches past
    // the first module's midline: at 1.1*modulePx the corner tip triangle
    // (between the arc and the box corner) is left unpainted, breaking the
    // finder corner. 0.95*modulePx keeps the tip covered.
    const outerR = squares ? 0 : modulePx * 0.95;
    // outer ring: fill the frame band (outer rounded rect minus inner hole)
    // with the 'evenodd' fill rule. Stroking a centerline rounded-rect misses
    // the corner tips (the wedge between the arc and the box corner), which
    // structurally damages the finder pattern; an evenodd band fill covers
    // the full 1-module-thick frame and stays fully opaque.
    ctx.beginPath();
    roundedRectSubpath(ctx, x, y, size, size, outerR);
    roundedRectSubpath(
      ctx, x + modulePx, y + modulePx, size - 2 * modulePx, size - 2 * modulePx,
      Math.max(0, outerR - modulePx),
    );
    ctx.fill("evenodd");

    // pupil (3x3 center)
    if (gradient) {
      const g = ctx.createLinearGradient(x, y, x + size, y + size);
      g.addColorStop(0, accent);
      g.addColorStop(1, ink);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = ink;
    }
    const pupilR = squares ? 0 : modulePx * 0.9;
    roundedRectPath(ctx, x + 2 * modulePx, y + 2 * modulePx, 3 * modulePx, 3 * modulePx, pupilR);
    ctx.fill();
  }
}

async function drawLogo(
  ctx: SKRSContext2D,
  m: QRMatrix,
  quietPx: number,
  modulePx: number,
  moatColor: string,
  logoPath: string,
): Promise<void> {
  const lz = m.logoZone!;
  const cx = quietPx + ((lz.x0 + lz.x1) / 2) * modulePx;
  const cy = quietPx + ((lz.y0 + lz.y1) / 2) * modulePx;
  // moat extends 1.4 modules beyond the excised zone per side
  const moatHalf = ((lz.x1 - lz.x0) / 2 + 1.4) * modulePx;
  const moatSize = moatHalf * 2;

  // white moat with soft shadow — the contrast island
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = modulePx * 0.9;
  ctx.shadowOffsetY = modulePx * 0.18;
  ctx.fillStyle = moatColor;
  roundedRectPath(ctx, cx - moatHalf, cy - moatHalf, moatSize, moatSize, modulePx * 1.3);
  ctx.fill();
  ctx.restore();

  // logo image, fit with padding, rounded clip
  const img = await loadImage(logoPath);
  const pad = modulePx * 0.55;
  const avail = moatSize - pad * 2;
  const scale = Math.min(avail / img.width, avail / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  const ix = cx - w / 2;
  const iy = cy - h / 2;

  ctx.save();
  roundedRectPath(ctx, ix, iy, w, h, modulePx * 0.5);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, ix, iy, w, h);
  ctx.restore();
}
