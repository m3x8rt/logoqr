/** diag-probe2.ts — decode the pure matrix rendered as plain squares (renderer bypass). */
import { buildMatrix } from "../src/matrix.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });
  const modulePx = 24;
  const quiet = 4;
  const W = (m.size + quiet * 2) * modulePx;
  const canvas = createCanvas(W, W);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, W);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (m.modules[r][c]) ctx.fillRect((c + quiet) * modulePx, (r + quiet) * modulePx, modulePx + 1, modulePx + 1);
    }
  }
  const img = ctx.getImageData(0, 0, W, W);
  const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
  console.log("excised-matrix plain render:", res ? (res.data === url ? "OK" : `WRONG ${res.data}`) : "FAIL");
}
main().catch((e) => { console.error(e); process.exit(1); });
