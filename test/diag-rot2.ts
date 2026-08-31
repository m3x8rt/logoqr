/** diag-rot2.ts — is rotation failing because of interpolation blur? Try nearest-neighbor + higher res. */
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

  // sanity: unrotated decode at pad 0.25
  {
    const pad = Math.round(w * 0.25);
    const W = w + pad * 2;
    const c = createCanvas(W, W);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, W);
    ctx.drawImage(best.canvas, pad, pad);
    const img = ctx.getImageData(0, 0, W, W);
    const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
    console.log(`unrotated pad=0.25: ${res ? "OK" : "no decode"}`);
  }

  for (const deg of [4, 8, 12]) {
    const pad = Math.round(w * 0.25);
    const W = w + pad * 2;
    const rot = createCanvas(W, W);
    const rc = rot.getContext("2d");
    rc.imageSmoothingEnabled = false; // nearest-neighbor: crisp module edges
    rc.fillStyle = "#ffffff";
    rc.fillRect(0, 0, W, W);
    rc.translate(W / 2, W / 2);
    rc.rotate((deg * Math.PI) / 180);
    rc.translate(-w / 2, -w / 2);
    rc.drawImage(best.canvas, 0, 0);
    const img = rc.getImageData(0, 0, W, W);
    const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
    console.log(`deg=${deg} nearest: ${res ? "OK" : "no decode"}`);
    if (res) console.log(`  decoded: ${res.data}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
