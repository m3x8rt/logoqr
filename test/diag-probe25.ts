/** diag-probe25.ts — ink luminance sweep: which colors still decode? */
import { buildMatrix } from "../src/matrix.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });
  const modulePx = 24;
  const quiet = 4;
  const W = (m.size + quiet * 2) * modulePx;

  const inks: [string, string][] = [
    ["#000000", "black"],
    ["#111318", "near-black"],
    ["#554d04", "dark olive (lum~80)"],
    ["#8a7a10", "olive (lum~120)"],
    ["#d9ab04", "accent gold (lum~169)"],
  ];
  for (const [hex, name] of inks) {
    const canvas = createCanvas(W, W);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fbfbf8";
    ctx.fillRect(0, 0, W, W);
    ctx.fillStyle = hex;
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (m.modules[r][c]) ctx.fillRect((c + quiet) * modulePx, (r + quiet) * modulePx, modulePx + 1, modulePx + 1);
      }
    }
    const img = ctx.getImageData(0, 0, W, W);
    const res = jsQR(new Uint8ClampedArray(img.data), W, W, { inversionAttempts: "dontInvert" });
    console.log(`${name} ${hex}:`, res ? (res.data === url ? "OK" : "WRONG") : "FAIL");
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
