/** diag-probe10.ts — luminance histogram of full canvas for rounded vs square. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });

  for (const style of ["solid-square", "solid-rounded", "gradient-rounded"] as const) {
    const v = await renderLogoQR(m, { style, palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
    const ctx = v.canvas.getContext("2d");
    const w = v.canvas.width;
    const img = ctx.getImageData(0, 0, w, w).data;
    let dark = 0, mid = 0, light = 0;
    for (let i = 0; i < img.length; i += 4) {
      const lum = 0.2126 * img[i] + 0.7152 * img[i + 1] + 0.0722 * img[i + 2];
      if (lum < 80) dark++;
      else if (lum < 160) mid++;
      else light++;
    }
    const total = w * w;
    console.log(
      `${style}: dark=${(dark / total * 100).toFixed(1)}% mid=${(mid / total * 100).toFixed(1)}% light=${(light / total * 100).toFixed(1)}%`,
    );
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
