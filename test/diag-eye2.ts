/** diag-eye2.ts — probe eye regions with quiet-zone offset applied. */
import { generateLogoQR } from "../src/index.js";

function lum(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const mp = 24;
  const quietPx = 4 * mp; // quiet zone offset
  for (const v of out.variants) {
    const w = v.canvas.width;
    const img = v.canvas.getContext("2d").getImageData(0, 0, w, w).data;
    const sample = (mx: number, my: number): number => {
      // mx,my in module coords relative to the FINDER origin (quiet zone added)
      const i = (Math.round(quietPx + my * mp) * w + Math.round(quietPx + mx * mp)) * 4;
      return Math.round(lum(img[i], img[i + 1], img[i + 2]));
    };
    // pupil: rounded rect at (2,2) size 3x3 modules -> center (3.5, 3.5)
    const pupil = sample(3.5, 3.5);
    // ring top band: (3.5, 0.5); ring left band: (0.5, 3.5)
    const ringTop = sample(3.5, 0.5);
    const ringLeft = sample(0.5, 3.5);
    // outer corner tip (0.2, 0.2) — inside the rounded corner arc region
    const corner = sample(0.2, 0.2);
    console.log(
      `${v.style.padEnd(24)} pupil=${pupil} ringTop=${ringTop} ringLeft=${ringLeft} corner=${corner}`,
    );
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
