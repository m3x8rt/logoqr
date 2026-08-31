/** control-decode.ts — baseline: plain QR from node-qrcode must decode via jsQR. */
import { createCanvas } from "@napi-rs/canvas";
import QRCode from "qrcode";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const qr = QRCode.create("https://example.com", { errorCorrectionLevel: "H" });
  const size = qr.modules.size;
  const W = 600;
  const c = createCanvas(W, W);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, W);
  const m = W / (size + 8);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < size; r++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.data[r * size + col]) {
        ctx.fillRect((col + 4) * m, (r + 4) * m, m + 1, m + 1);
      }
    }
  }
  const img = ctx.getImageData(0, 0, W, W);
  const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
  console.log("plain control decode:", res ? (res.data === "https://example.com" ? "OK" : `WRONG ${res.data}`) : "FAIL");
}

main().catch((e) => { console.error(e); process.exit(1); });
