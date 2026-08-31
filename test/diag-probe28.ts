/** diag-probe28.ts — whiten ONLY the 3 false-dark modules in solid-rounded+logo. */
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

  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c = createCanvas(v.canvas.width, v.canvas.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(v.canvas, 0, 0);
  ctx.fillStyle = "#fbfbf8";
  for (const [r, col] of [[11, 13], [16, 13], [16, 14]] as [number, number][]) {
    ctx.fillRect(quietPx + col * modulePx, quietPx + r * modulePx, modulePx, modulePx);
  }
  console.log("rounded + logo, 3 false-dark whitened:", decode(c));
}
main().catch((e) => { console.error(e); process.exit(1); });
