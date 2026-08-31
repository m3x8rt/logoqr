/** diag-eye.ts — sample the actual eye geometry: 3x3 pupil center and ring band. */
import { generateLogoQR } from "../src/index.js";

function lum(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const mp = 24;
  for (const v of out.variants) {
    const w = v.canvas.width;
    const img = v.canvas.getContext("2d").getImageData(0, 0, w, w).data;
    // pupil: 3x3 module rect at (2,2)..(5,5) modules -> center at 3.5 modules
    const px = Math.round(3.5 * mp), py = Math.round(3.5 * mp);
    const pi = (py * w + px) * 4;
    const pupilLum = Math.round(lum(img[pi], img[pi + 1], img[pi + 2]));
    // ring band: 1-module frame, sample mid-edge of top band at (3.5, 0.5) modules
    const rx = Math.round(3.5 * mp), ry = Math.round(0.5 * mp);
    const ri = (ry * w + rx) * 4;
    const ringLum = Math.round(lum(img[ri], img[ri + 1], img[ri + 2]));
    // quiet-zone background
    const qi = (Math.round(2 * mp) * w + Math.round(2 * mp)) * 4;
    const bgLum = Math.round(lum(img[qi], img[qi + 1], img[qi + 2]));
    // corner coverage: sample (0.5, 0.5) module — outer corner tip
    const ci = (Math.round(0.5 * mp) * w + Math.round(0.5 * mp)) * 4;
    const cornerLum = Math.round(lum(img[ci], img[ci + 1], img[ci + 2]));
    console.log(
      `${v.style.padEnd(24)} pupil=${pupilLum} ring=${ringLum} corner=${cornerLum} bg=${bgLum}`,
    );
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
