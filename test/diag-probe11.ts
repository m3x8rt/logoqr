/** diag-probe11.ts — bisect: rounded modules only (no custom eyes, no logo). */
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

  // A: with logo, square eyes (solid-square) — known OK
  const mA = buildMatrix({ text: url, ecc: "H", withLogo: true });
  const vA = await renderLogoQR(mA, { style: "solid-square", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("A solid-square + logo:", decode(vA.canvas));

  // B: NO logo, solid-rounded (rounded modules + custom eyes)
  const mB = buildMatrix({ text: url, ecc: "H", withLogo: false });
  const vB = await renderLogoQR(mB, { style: "solid-rounded", palette, modulePx: 24 });
  console.log("B solid-rounded, no logo:", decode(vB.canvas));

  // C: NO logo, solid-square (pure baseline through renderer)
  const vC = await renderLogoQR(mB, { style: "solid-square", palette, modulePx: 24 });
  console.log("C solid-square, no logo:", decode(vC.canvas));
}
main().catch((e) => { console.error(e); process.exit(1); });
