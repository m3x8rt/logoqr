/** diag-probe14.ts — probe the moat edge: which modules does the moat + shadow cover? */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: url(), ecc: "H", withLogo: true });
  const lz = m.logoZone;
  // moat covers x0-1.4 .. x1+1.4 modules → modules x0-2..x1+1 partially
  console.log("logoZone:", lz);

  for (const style of ["solid-square", "solid-rounded"] as const) {
    const v = await renderLogoQR(m, { style, palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
    const ctx = v.canvas.getContext("2d");
    const quietPx = 4 * 24;
    // Sample a horizontal strip through the moat center row: modules lz.x0-3 .. lz.x1+3
    const cy = quietPx + ((lz.y0 + lz.y1) / 2) * 24 + 12;
    const line: string[] = [];
    for (let c = lz.x0 - 3; c <= lz.x1 + 3; c++) {
      const d = ctx.getImageData(quietPx + c * 24 + 12, cy, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      line.push(lum < 128 ? "#" : ".");
    }
    console.log(`${style} moat strip (x0-3..x1+3):`, line.join(""));

    // vertical strip through moat center column
    const cx = quietPx + ((lz.x0 + lz.x1) / 2) * 24 + 12;
    const vline: string[] = [];
    for (let r = lz.y0 - 3; r <= lz.y1 + 3; r++) {
      const d = ctx.getImageData(cx, quietPx + r * 24 + 12, 1, 1).data;
      const lum = 0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2];
      vline.push(lum < 128 ? "#" : ".");
    }
    console.log(`${style} moat vertical:`, vline.join(""));
  }
}
function url(): string { return "https://example.com"; }
main().catch((e) => { console.error(e); process.exit(1); });
