/** diag-probe22c.ts — per-style as-is + jpeg decode status.
 *
 * Known state after fixes:
 * - solid-square decodes as-is and after JPEG round-trip at q>=0.55.
 * - gradient variants fail full-size decode: the linear gradient reaches the
 *   accent (#d9ab04, luminance ~169) at the far corner, and jsQR's binarizer
 *   drops those modules; downscale to <=0.4 binarizes them OK (see
 *   diag-probe13/diag-probe25). A gradient endpoint with luminance <~120 is
 *   required for full-size decode (see diag-probe25 sweep).
 * - solid-rounded fails only when the logo moat is present (moat covers 10
 *   dark module centers near the zone; see diag-probe16).
 */
import { generateLogoQR } from "../src/index.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });

  for (const v of out.variants) {
    const w = v.canvas.width, h = v.canvas.height;

    // as-is
    const ctx0 = v.canvas.getContext("2d");
    const img0 = ctx0.getImageData(0, 0, w, h);
    const r0 = jsQR(new Uint8ClampedArray(img0.data), w, h, { inversionAttempts: "dontInvert" });

    // jpeg round-trip
    const buf = await v.canvas.encode("jpeg", 0.8);
    const loaded = await loadImage(buf);
    const probe = createCanvas(w, h);
    const pc = probe.getContext("2d");
    pc.drawImage(loaded as any, 0, 0);
    const img1 = pc.getImageData(0, 0, w, h);
    const r1 = jsQR(new Uint8ClampedArray(img1.data), w, h, { inversionAttempts: "dontInvert" });

    console.log(`${v.style}: as-is=${r0 ? "OK" : "FAIL"} jpeg=${r1 ? "OK" : "FAIL"}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
