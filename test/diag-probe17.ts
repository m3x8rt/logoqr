/** diag-probe17.ts — bisect: is it the rounded MODULES near the moat, or the moat shadow? */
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

  // L: solid-rounded + logo, then re-draw the 8 "lost" modules as flat squares in ink
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c2 = createCanvas(v.canvas.width, v.canvas.height);
  const ctx2 = c2.getContext("2d");
  ctx2.drawImage(v.canvas, 0, 0);
  ctx2.fillStyle = palette.ink;
  const lost: [number, number][] = [[11, 11], [11, 12], [11, 16], [13, 16], [14, 11], [16, 11], [16, 15], [16, 16]];
  for (const [r, c] of lost) {
    ctx2.fillRect(quietPx + c * modulePx, quietPx + r * modulePx, modulePx, modulePx);
  }
  console.log("L rounded + logo + restored modules:", decode(c2));

  // M: solid-rounded + logo, moat drawn WITHOUT shadow (patch renderer? approximate:
  // paint light over the shadow ring outside the moat, 1.5 modules wide)
  const v3 = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c3 = createCanvas(v3.canvas.width, v3.canvas.height);
  const ctx3 = c3.getContext("2d");
  ctx3.drawImage(v3.canvas, 0, 0);
  const cx = quietPx + ((lz.x0 + lz.x1) / 2) * modulePx;
  const cy = quietPx + ((lz.y0 + lz.y1) / 2) * modulePx;
  const moatHalf = ((lz.x1 - lz.x0) / 2 + 1.4) * modulePx;
  const outer = moatHalf + modulePx * 1.6;
  ctx3.fillStyle = "#fbfbf8";
  // ring around moat
  ctx3.fillRect(cx - outer, cy - outer, outer * 2, outer * 2);
  ctx3.fillStyle = "#ffffff";
  ctx3.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2);
  console.log("M rounded + logo, shadow ring flattened:", decode(c3));
}
main().catch((e) => { console.error(e); process.exit(1); });
