/** diag-probe12.ts — bisect: logo + rounded combination. */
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
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });

  // D: solid-rounded + logo (this failed before)
  const vD = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("D solid-rounded + logo:", decode(vD.canvas));

  // E: solid-rounded + logo but NO moat (pass a 1x1 transparent png? use logoPath but skip via no logoZone)
  // Instead: draw logo without moat by rendering rounded then drawing logo manually is complex —
  // test moat alone: square style + logo passed (already OK in A).
  // F: gradient-rounded + logo
  const vF = await renderLogoQR(m, { style: "gradient-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("F gradient-rounded + logo:", decode(vF.canvas));

  // G: solid-rounded + logo, bigger quiet zone (is the shadow bleeding into quiet zone?)
  const vG = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24, quietModules: 6 });
  console.log("G solid-rounded + logo, quiet=6:", decode(vG.canvas));
}
main().catch((e) => { console.error(e); process.exit(1); });
