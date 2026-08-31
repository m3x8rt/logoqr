/** diag-probe16.ts — confirm: rounded no-logo OK vs rounded+logo FAIL → moat is the culprit. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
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

  const mNo = buildMatrix({ text: url, ecc: "H", withLogo: false });
  const mYes = buildMatrix({ text: url, ecc: "H", withLogo: true });

  const vNo = await renderLogoQR(mNo, { style: "solid-rounded", palette, modulePx: 24 });
  console.log("rounded, no logo:", decode(vNo.canvas));

  const vYes = await renderLogoQR(mYes, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("rounded + logo:", decode(vYes.canvas));

  // And square + logo (the control that works):
  const vSq = await renderLogoQR(mYes, { style: "solid-square", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("square + logo:", decode(vSq.canvas));
}
main().catch((e) => { console.error(e); process.exit(1); });
