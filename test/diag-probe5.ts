/** diag-probe5.ts — probe the finder geometry: ring coverage at module centers. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });

  for (const style of ["solid-square", "solid-rounded"] as const) {
    const v = await renderLogoQR(m, { style, palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
    const ctx = v.canvas.getContext("2d");
    const quietPx = 4 * 24;
    // For each module in the top-left 7x7 finder, sample at the module center.
    console.log(`${style} — top-left finder (7x7, # = dark):`);
    for (let r = 0; r < 7; r++) {
      const line: string[] = [];
      for (let c = 0; c < 7; c++) {
        const d = ctx.getImageData(quietPx + c * 24 + 12, quietPx + r * 24 + 12, 1, 1).data;
        const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
        line.push(lum < 128 ? "#" : ".");
      }
      console.log("  ", line.join(""));
    }
    // separator check: row 7 / col 7 around the eye must be light
    const sepRow: string[] = [];
    for (let c = 0; c < 8; c++) {
      const d = ctx.getImageData(quietPx + c * 24 + 12, quietPx + 7 * 24 + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      sepRow.push(lum < 128 ? "#" : ".");
    }
    console.log("  separator row 7 (cols 0-7):", sepRow.join(""));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
