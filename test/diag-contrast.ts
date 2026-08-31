/** diag-contrast.ts — measure per-variant ink/light pixel luminance at full scale. */
import { generateLogoQR } from "../src/index.js";

function lum(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  for (const v of out.variants) {
    const w = v.canvas.width;
    const img = v.canvas.getContext("2d").getImageData(0, 0, w, w).data;
    // sample the four finder corner interiors (should be pure ink)
    const probes: [number, number][] = [
      [12 * 24, 12 * 24],               // top-left pupil center
      [12 * 24, (w - 12 * 24) - 1],     // bottom-left
      [(w - 12 * 24) - 1, 12 * 24],     // top-right
    ];
    const lums = probes.map(([x, y]) => {
      const i = (y * w + x) * 4;
      return Math.round(lum(img[i], img[i + 1], img[i + 2]));
    });
    // background sample (quiet zone)
    const bi = (10 * 24) * w + 10 * 24 * 0 + 4; // quiet zone corner
    const bgLum = Math.round(lum(img[bi], img[bi + 1], img[bi + 2]));
    console.log(`${v.style.padEnd(24)} pupil lums=${lums.join(",")} bg=${bgLum}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
