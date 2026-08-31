/** control2.ts — decode the rendered canvas AS-IS (no transform) to isolate. */
import { generateLogoQR } from "../src/index.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  for (const v of out.variants) {
    const { width: w, height: h } = v.canvas;
    const ctx = v.canvas.getContext("2d");
    const img = ctx.getImageData(0, 0, w, h);
    const res = jsQR(new Uint8ClampedArray(img.data), w, h, { inversionAttempts: "dontInvert" });
    console.log(`${v.style} as-is:`, res ? (res.data === url ? "OK" : `WRONG ${res.data}`) : "FAIL");
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
