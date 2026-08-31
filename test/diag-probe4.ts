/** diag-probe4.ts — isolate: rounded modules only vs custom eyes only. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });

  // Render solid-rounded but save intermediates: probe the timing pattern row
  // (row 6) — rounded modules must still form a readable alternating line.
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const ctx = v.canvas.getContext("2d");
  const quietPx = 4 * 24;
  // timing row 6: sample module centers along the row
  const y = quietPx + 6 * 24 + 12;
  const line: string[] = [];
  for (let c = 8; c < 21; c++) {
    const d = ctx.getImageData(quietPx + c * 24 + 12, y, 1, 1).data;
    const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
    line.push(lum < 128 ? "#" : ".");
  }
  console.log("timing row 6 (cols 8-20):", line.join(""));

  // format info strip row 8
  const y8 = quietPx + 8 * 24 + 12;
  const line8: string[] = [];
  for (let c = 0; c < 9; c++) {
    const d = ctx.getImageData(quietPx + c * 24 + 12, y8, 1, 1).data;
    const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
    line8.push(lum < 128 ? "#" : ".");
  }
  console.log("format row 8 (cols 0-8): ", line8.join(""));

  // finder ring probe: top-left eye outer ring at row 0
  const y0 = quietPx + 0 * 24 + 12;
  const line0: string[] = [];
  for (let c = 0; c < 7; c++) {
    const d = ctx.getImageData(quietPx + c * 24 + 12, y0, 1, 1).data;
    const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
    line0.push(lum < 128 ? "#" : ".");
  }
  console.log("finder row 0 (cols 0-6):  ", line0.join(""));
}
main().catch((e) => { console.error(e); process.exit(1); });
