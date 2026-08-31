/**
 * palette.ts — extract a small set of dominant colors from a logo image.
 *
 * k-means (k=5) on a 64px thumbnail, seeded k-means++ for stability.
 * Returns colors sorted by cluster weight, darkest-first for ink selection.
 */
import { loadImage, createCanvas } from "@napi-rs/canvas";

export interface Palette {
  /** dominant colors, sorted by weight desc */
  colors: { hex: string; weight: number; rgb: [number, number, number] }[];
  /** darkest significant color — used for ink (eyes/timing) */
  ink: string;
  /** lightest significant color — used for moat / light modules if needed */
  light: string;
  /** most saturated mid-tone — used for gradient / glow accents */
  accent: string;
}

function toHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function luminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function saturation(r: number, g: number, b: number): number {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
}

/** squared euclidean distance in RGB */
function d2(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

export async function extractPalette(logoPath: string, k = 5): Promise<Palette> {
  const img = await loadImage(logoPath);
  const thumb = 64;
  const canvas = createCanvas(thumb, thumb);
  const ctx = canvas.getContext("2d");
  // cover-fit the logo into the thumb (logos are usually square-ish)
  const scale = Math.max(thumb / img.width, thumb / img.height);
  const w = img.width * scale, h = img.height * scale;
  ctx.drawImage(img, (thumb - w) / 2, (thumb - h) / 2, w, h);
  const data = ctx.getImageData(0, 0, thumb, thumb).data;

  // collect opaque-enough pixels (alpha > 200); JPEGs are all 255
  const px: [number, number, number][] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 200) px.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (px.length === 0) throw new Error(`no opaque pixels in ${logoPath}`);

  // --- k-means++ seeding ---
  const centers: [number, number, number][] = [px[Math.floor(Math.random() * px.length)]];
  while (centers.length < k) {
    const dists = px.map((p) => Math.min(...centers.map((c) => d2(p, c))));
    const total = dists.reduce((a, b) => a + b, 0);
    // pure-random pick weighted by dist² (k-means++); deterministic fallback if total=0
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < dists.length; i++) { r -= dists[i]; if (r <= 0) { idx = i; break; } }
    centers.push(px[idx]);
  }

  // --- Lloyd iterations ---
  const assign = new Array<number>(px.length).fill(0);
  for (let iter = 0; iter < 12; iter++) {
    let moved = false;
    for (let i = 0; i < px.length; i++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dd = d2(px[i], centers[c]);
        if (dd < bd) { bd = dd; best = c; }
      }
      if (assign[i] !== best) { assign[i] = best; moved = true; }
    }
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < px.length; i++) {
      const s = sums[assign[i]];
      s[0] += px[i][0]; s[1] += px[i][1]; s[2] += px[i][2]; s[3]++;
    }
    for (let c = 0; c < centers.length; c++) {
      if (sums[c][3] > 0) {
        centers[c] = [sums[c][0] / sums[c][3], sums[c][1] / sums[c][3], sums[c][2] / sums[c][3]];
      }
    }
    if (!moved && iter > 2) break;
  }

  // --- weights ---
  const counts = centers.map(() => 0);
  for (const a of assign) counts[a]++;
  const entries = centers
    .map((c, i) => ({ rgb: c, weight: counts[i] / px.length }))
    .filter((e) => e.weight > 0.02) // drop micro-clusters (anti-aliasing noise)
    .sort((a, b) => b.weight - a.weight);

  if (entries.length === 0) throw new Error("palette extraction produced no significant clusters");

  // --- role assignment ---
  // ink: darkest significant color, but ensure it's dark ENOUGH for scanner contrast.
  // If the logo is all-light (rare), fall back to near-black ink.
  const byLum = [...entries].sort((a, b) =>
    luminance(...a.rgb) - luminance(...b.rgb));
  const darkest = byLum[0];
  const inkLum = luminance(...darkest.rgb);
  const ink = inkLum < 90 ? toHex(...darkest.rgb) : "#111318";

  const lightest = byLum[byLum.length - 1];
  const light = luminance(...lightest.rgb) > 160 ? toHex(...lightest.rgb) : "#ffffff";

  // accent: most saturated non-ink entry (or the dominant color if all are muted)
  const mid = entries.filter((e) => e !== darkest && e !== lightest);
  const accentSrc = mid.length
    ? mid.reduce((a, b) => (saturation(...b.rgb) > saturation(...a.rgb) ? b : a))
    : entries[0];
  const accent = toHex(...accentSrc.rgb);

  return {
    colors: entries.map((e) => ({ hex: toHex(...e.rgb), weight: e.weight, rgb: e.rgb })),
    ink, light, accent,
  };
}
