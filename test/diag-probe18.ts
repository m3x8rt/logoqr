/** diag-probe18.ts — confirm shadow-bleed hypothesis and find the minimal fix. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

function decode(canvas: any): string {
  const ctx = canvas.getContext("2d");
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const res = jsQR(new Uint8ClampedArray(img.data), canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
  return res ? (res.data === "https://example.com" ? "OK" : `WRONG ${res.data}`) : "FAIL";
}

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const url = "https://example.com";
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });
  const modulePx = 24;
  const quietPx = 4 * modulePx;
  const lz = m.logoZone!;
  const cx = quietPx + ((lz.x0 + lz.x1) / 2) * modulePx;
  const cy = quietPx + ((lz.y0 + lz.y1) / 2) * modulePx;
  const moatHalf = ((lz.x1 - lz.x0) / 2 + 1.4) * modulePx;

  // N: shadow ring flattened (light) + lost modules restored
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c = createCanvas(v.canvas.width, v.canvas.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(v.canvas, 0, 0);
  const outer = moatHalf + modulePx * 1.6;
  ctx.fillStyle = "#fbfbf8";
  ctx.fillRect(cx - outer, cy - outer, outer * 2, outer * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2);
  ctx.fillStyle = palette.ink;
  for (const [r, cc] of [[11, 11], [11, 12], [11, 16], [13, 16], [14, 11], [16, 11], [16, 15], [16, 16]] as [number, number][]) {
    ctx.fillRect(quietPx + cc * modulePx, quietPx + r * modulePx, modulePx, modulePx);
  }
  console.log("N shadow flattened + modules restored:", decode(c));

  // O: only shadow ring flattened, modules NOT restored (M repeated at quiet=4)
  const v2 = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c2 = createCanvas(v2.canvas.width, v2.canvas.height);
  const ctx2 = c2.getContext("2d");
  ctx2.drawImage(v2.canvas, 0, 0);
  ctx2.fillStyle = "#fbfbf8";
  ctx2.fillRect(cx - outer, cy - outer, outer * 2, outer * 2);
  ctx2.fillStyle = "#ffffff";
  ctx2.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2);
  console.log("O shadow flattened only:", decode(c2));

  // P: probe which modules the shadow darkens — scan modules adjacent to moat
  const ctx0 = v.canvas.getContext("2d");
  console.log("shadow-affected modules (matrix-dark, render-mid 80..160):");
  for (let r = 0; r < m.size; r++) {
    for (let cc = 0; cc < m.size; cc++) {
      if (!m.modules[r][cc] || m.zones.finder[r][cc] || m.zones.logo[r][cc]) continue;
      const d = ctx0.getImageData(quietPx + cc * modulePx + 12, quietPx + r * modulePx + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      if (lum >= 80 && lum < 160) console.log(`  (${r},${cc}) lum=${Math.round(lum)}`);
    }
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
