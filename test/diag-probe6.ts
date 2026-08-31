/** diag-probe6.ts — probe eye corners: rounded ring coverage vs square. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const ctx = v.canvas.getContext("2d");
  const quietPx = 4 * 24;

  // Top-left eye: probe corners at multiple offsets within corner modules
  const probes: [string, number, number][] = [
    ["corner(0,0) center", 12, 12],
    ["corner(0,0) +3,+3", 15, 15],
    ["corner(0,0) +6,+6", 18, 18],
    ["corner(6,6) center", 6 * 24 + 12, 6 * 24 + 12],
    ["corner(6,6) -3,-3", 6 * 24 + 9, 6 * 24 + 9],
    ["edge(0,3) center", 3 * 24 + 12, 12],
    ["edge(3,0) center", 12, 3 * 24 + 12],
  ];
  for (const [name, px, py] of probes) {
    const x = quietPx + px, y = quietPx + py;
    const d = ctx.getImageData(x, y, 1, 1).data;
    const lum = Math.round(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]);
    console.log(`${name}: lum=${lum} rgb=[${d[0]},${d[1]},${d[2]}]`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
