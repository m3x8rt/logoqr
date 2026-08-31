/** diag-probe22.ts — full-matrix diff of rounded+logo render vs excised matrix truth. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  const modulePx = 24;
  const quietPx = 4 * modulePx;

  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const ctx = v.canvas.getContext("2d");

  // full-map diff: rows 0..size-1 — mark M=matrix-dark & render-dark (ok),
  // X=matrix-dark & render-light (LOST), f=finder zone, o=logo zone
  console.log("full-matrix render map (X = matrix-dark but render-light = LOST):");
  let lost = 0;
  for (let r = 0; r < m.size; r++) {
    const line: string[] = [];
    for (let c = 0; c < m.size; c++) {
      if (m.zones.finder[r][c]) { line.push("·"); continue; }
      if (m.zones.logo[r][c]) { line.push("o"); continue; }
      const d = ctx.getImageData(quietPx + c * modulePx + 12, quietPx + r * modulePx + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      if (!m.modules[r][c]) { line.push(lum < 80 ? "?" : "."); continue; }
      if (lum >= 128) { line.push("X"); lost++; } else line.push("#");
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
  console.log("TOTAL LOST:", lost);
}
main().catch((e) => { console.error(e); process.exit(1); });
