/** diag-rot.ts — diagnose rotation failures with per-angle detail. */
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
  console.log(`source canvas: ${w}x${w}`);

  for (const deg of [4, 8, 12]) {
    for (const padFrac of [0.25, 0.5]) {
      const pad = Math.round(w * padFrac);
      const W = w + pad * 2;
      const rot = createCanvas(W, W);
      const rc = rot.getContext("2d");
      rc.fillStyle = "#ffffff";
      rc.fillRect(0, 0, W, W);
      rc.translate(W / 2, W / 2);
      rc.rotate((deg * Math.PI) / 180);
      rc.translate(-w / 2, -w / 2);
      rc.drawImage(best.canvas, 0, 0);
      const img = rc.getImageData(0, 0, W, W);
      const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
      const resInv = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "attemptEverything" });
      console.log(
        `deg=${deg} pad=${padFrac} W=${W}: dontInvert=${res ? "OK" : "no"} attemptEverything=${resInv ? "OK" : "no"}`,
      );
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
