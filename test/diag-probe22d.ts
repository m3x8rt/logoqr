/** diag-probe22d.ts — gradient failure bisect: which element uses the gradient? */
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
  const m = buildMatrix({ text: url, ecc: "H", withLogo: false });

  // R: gradient-rounded, but repaint all dark modules with SOLID ink (keep gradient eyes)
  const v = await renderLogoQR(m, { style: "gradient-rounded", palette, modulePx: 24 });
  const c = createCanvas(v.canvas.width, v.canvas.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(v.canvas, 0, 0);
  ctx.fillStyle = palette.ink;
  for (let r = 0; r < m.size; r++) {
    for (let col = 0; col < m.size; col++) {
      if (!m.modules[r][col] || m.zones.finder[r][col]) continue;
      ctx.fillRect(4 * 24 + col * 24, 4 * 24 + r * 24, 24, 24);
    }
  }
  console.log("R gradient eyes + solid modules:", decode(c));

  // S: probe gradient module luminance at the accent end (bottom-right area)
  const ctx0 = v.canvas.getContext("2d");
  const w = v.canvas.width;
  console.log("gradient luminance samples (top-left -> bottom-right diagonal):");
  for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const d = ctx0.getImageData(Math.round(w * f), Math.round(w * f), 1, 1).data;
    const lum = Math.round(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]);
    console.log(`  f=${f}: rgb=[${d[0]},${d[1]},${d[2]}] lum=${lum}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
