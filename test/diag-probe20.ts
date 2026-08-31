/** diag-probe20.ts — final isolation: rounded render + repaint ALL matrix-dark modules as squares. */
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

  // Q: rounded + logo, repaint every matrix-dark non-finder non-logo module as a full square
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const c = createCanvas(v.canvas.width, v.canvas.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(v.canvas, 0, 0);
  ctx.fillStyle = palette.ink;
  let repainted = 0;
  for (let r = 0; r < m.size; r++) {
    for (let col = 0; col < m.size; col++) {
      if (!m.modules[r][col] || m.zones.finder[r][col] || m.zones.logo[r][col]) continue;
      ctx.fillRect(quietPx + col * modulePx, quietPx + r * modulePx, modulePx, modulePx);
      repainted++;
    }
  }
  console.log("repainted modules:", repainted);
  console.log("Q rounded + logo + all modules repainted:", decode(c));
}
main().catch((e) => { console.error(e); process.exit(1); });
