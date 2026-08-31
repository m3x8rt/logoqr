/** diag-probe19.ts — sample module centers around the moat: where exactly does the shadow bite? */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  const modulePx = 24;
  const quietPx = 4 * modulePx;
  const lz = m.logoZone!;

  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const ctx = v.canvas.getContext("2d");

  // Print a map of the region around the moat: rows lz.y0-4..lz.y1+4, cols lz.x0-4..lz.x1+4
  // matrix truth vs rendered luminance
  console.log("rendered map (# dark, + mid/shadow, . light) around moat:");
  for (let r = lz.y0 - 4; r <= lz.y1 + 4; r++) {
    const line: string[] = [];
    for (let c = lz.x0 - 4; c <= lz.x1 + 4; c++) {
      const d = ctx.getImageData(quietPx + c * modulePx + 12, quietPx + r * modulePx + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      line.push(lum < 80 ? "#" : lum < 160 ? "+" : ".");
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
  console.log("matrix truth (moat zone rows):");
  for (let r = lz.y0 - 4; r <= lz.y1 + 4; r++) {
    const line: string[] = [];
    for (let c = lz.x0 - 4; c <= lz.x1 + 4; c++) {
      if (m.zones.logo[r]?.[c]) line.push("O");
      else if (m.zones.finder[r]?.[c]) line.push("F");
      else line.push(m.modules[r][c] ? "#" : ".");
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
