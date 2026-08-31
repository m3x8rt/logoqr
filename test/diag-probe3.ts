/** diag-probe3.ts — bisect renderer features: eyes-only vs modules-only vs full. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });

  // 1. solid-square render via renderer (known OK) — baseline
  const v1 = await renderLogoQR(m, { style: "solid-square", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const d1 = decode(v1.canvas);
  console.log("renderer solid-square:", d1);

  // 2. solid-rounded (rounded modules + custom eyes)
  const v2 = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const d2 = decode(v2.canvas);
  console.log("renderer solid-rounded:", d2);

  // 3. gradient-rounded (gradient + liquid + custom eyes, no glow)
  const v3 = await renderLogoQR(m, { style: "gradient-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const d3 = decode(v3.canvas);
  console.log("renderer gradient-rounded:", d3);
}

function decode(canvas: any): string {
  const ctx = canvas.getContext("2d");
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const res = jsQR(new Uint8ClampedArray(img.data), canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
  return res ? (res.data === "https://example.com" ? "OK" : `WRONG ${res.data}`) : "FAIL";
}
main().catch((e) => { console.error(e); process.exit(1); });
