/** diag-probe22b.ts — mark BOTH error classes: X=dark lost, ?=false dark. */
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

  console.log("map: X=lost-dark ?=false-dark #ok-dark .ok-light o=logo ·=finder");
  let lost = 0, falseDark = 0;
  for (let r = 0; r < m.size; r++) {
    const line: string[] = [];
    for (let c = 0; c < m.size; c++) {
      const d = ctx.getImageData(quietPx + c * modulePx + 12, quietPx + r * modulePx + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      const renderDark = lum < 128;
      if (m.zones.finder[r][c]) { line.push(renderDark ? "E" : "·"); continue; }
      if (m.zones.logo[r][c]) { line.push(renderDark ? "!" : "o"); continue; }
      if (m.modules[r][c]) {
        if (!renderDark) { line.push("X"); lost++; } else line.push("#");
      } else {
        if (renderDark) { line.push("?"); falseDark++; } else line.push(".");
      }
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
  console.log(`LOST=${lost} FALSE_DARK=${falseDark}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
