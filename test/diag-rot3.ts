/** diag-rot3.ts — sanity: decode the source canvas directly (no pad, no rotation). */
import { generateLogoQR } from "../src/index.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const best = out.best;
  if (!best) {
    console.error("no verified variant");
    process.exit(1);
  }
  const w = best.canvas.width;
  const img = best.canvas.getContext("2d").getImageData(0, 0, w, w);
  const res = jsQR(new Uint8ClampedArray(img.data), w, w, { inversionAttempts: "dontInvert" });
  console.log(`direct source decode: ${res ? `OK (${res.data})` : "no decode"}`);

  // copy to a padded white canvas with drawImage at integer offset, decode
  const pad = Math.round(w * 0.25);
  const W = w + pad * 2;
  const c = createCanvas(W, W);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, W);
  ctx.drawImage(best.canvas, pad, pad);
  const img2 = ctx.getImageData(0, 0, W, W);
  const res2 = jsQR(new Uint8ClampedArray(img2.data), W, W, { inversionAttempts: "dontInvert" });
  console.log(`padded copy decode: ${res2 ? `OK (${res2.data})` : "no decode"}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
