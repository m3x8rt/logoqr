/** diag-probe29.ts — fresh render diff around moat after fixes (outerR 1.1 + evenodd). */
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

  console.log("render map around moat (# dark, + mid, . light):");
  for (let r = lz.y0 - 4; r <= lz.y1 + 4; r++) {
    const line: string[] = [];
    for (let c = lz.x0 - 4; c <= lz.x1 + 4; c++) {
      const d = ctx.getImageData(quietPx + c * modulePx + 12, quietPx + r * modulePx + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      line.push(lum < 80 ? "#" : lum < 160 ? "+" : ".");
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
  console.log("truth (O=logo zone):");
  for (let r = lz.y0 - 4; r <= lz.y1 + 4; r++) {
    const line: string[] = [];
    for (let c = lz.x0 - 4; c <= lz.x1 + 4; c++) {
      if (m.zones.logo[r]?.[c]) line.push("O");
      else line.push(m.modules[r][c] ? "#" : ".");
    }
    console.log(`  r=${String(r).padStart(2)} ${line.join("")}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
