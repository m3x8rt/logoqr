/** diag-styles.ts — decode each ladder variant directly (no pad, no rotation). */
import { generateLogoQR } from "../src/index.js";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  for (const v of out.variants) {
    const w = v.canvas.width;
    const img = v.canvas.getContext("2d").getImageData(0, 0, w, w);
    const res = jsQR(new Uint8ClampedArray(img.data), w, w, { inversionAttempts: "dontInvert" });
    console.log(`${v.style.padEnd(24)} verify.ok=${v.verify.ok} direct=${res ? `OK (${res.data})` : "no decode"}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
