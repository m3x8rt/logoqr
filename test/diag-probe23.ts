/** diag-probe23.ts — gradient endpoint luminance: ink #020201 -> accent #d9ab04 swatch. */
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

const c = createCanvas(400, 100);
const ctx = c.getContext("2d");
const g = ctx.createLinearGradient(0, 0, 400, 100);
g.addColorStop(0, "#020201");
g.addColorStop(1, "#d9ab04");
ctx.fillStyle = g;
ctx.fillRect(0, 0, 400, 100);
for (const x of [10, 100, 200, 300, 390]) {
  const d = ctx.getImageData(x, 50, 1, 1).data;
  const lum = Math.round(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]);
  console.log(`x=${x}: rgb=[${d[0]},${d[1]},${d[2]}] lum=${lum}`);
}
console.log("accent #d9ab04 luminance:", Math.round(0.2126 * 0xd9 + 0.7152 * 0xab + 0.0722 * 0x04));
