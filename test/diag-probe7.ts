/** diag-probe7.ts — estimate corner module coverage: count dark pixels in each corner module cell. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const ctx = v.canvas.getContext("2d");
  const quietPx = 4 * 24;

  // count dark pixels inside each corner module of the top-left eye
  for (const [r, c] of [[0, 0], [0, 6], [6, 0], [6, 6], [0, 3], [3, 0]] as [number, number][]) {
    const x0 = quietPx + c * 24, y0 = quietPx + r * 24;
    const cell = ctx.getImageData(x0, y0, 24, 24).data;
    let dark = 0;
    for (let i = 0; i < cell.length; i += 4) {
      const lum = 0.2126 * cell[i] + 0.7152 * cell[i + 1] + 0.0722 * cell[i + 2];
      if (lum < 128) dark++;
    }
    console.log(`module(${r},${c}): dark px = ${dark}/576 (${Math.round((dark / 576) * 100)}%)`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
