/** debug-alpha.ts — locate transparent pixels + test flatten behavior */
import { generateLogoQR } from "../src/index.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
const url = "https://example.com";
const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
const best = out.best!;
const { width: w, height: h } = best.canvas;

// 1. alpha census on the raw canvas
const ctx = best.canvas.getContext("2d");
const data = ctx.getImageData(0, 0, w, h).data;
let transparent = 0, partial = 0;
const spots: [number, number][] = [];
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const a = data[(y * w + x) * 4 + 3];
    if (a === 0) { transparent++; if (spots.length < 8) spots.push([x, y]); }
    else if (a < 255) partial++;
  }
}
console.log(`transparent px: ${transparent}, partial: ${partial}`);
console.log("sample transparent spots:", spots.slice(0, 8));

// 2. deg=0 rotation harness (is the harness itself broken?)
for (const deg of [0, 4]) {
  const pad = Math.round(w * 0.25);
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
  console.log(`padded rotate ${deg}°:`, res ? (res.data === url ? "OK" : `WRONG ${res.data}`) : "FAIL");
}

// 3. jpeg flatten color test on solid-square (plainest variant)
const solid = out.variants.find((v) => v.style === "solid-square")!;
const jpegBuf = await solid.canvas.encode("jpeg", 0.8);
const { loadImage } = await import("@napi-rs/canvas");
const img2 = await loadImage(jpegBuf);
const probe = createCanvas(solid.canvas.width, solid.canvas.height);
const pc = probe.getContext("2d");
pc.drawImage(img2, 0, 0);
const d2 = pc.getImageData(0, 0, probe.width, probe.height).data;
// corner of top-left eye interior: quiet(4)+2 modules in, should be LIGHT
const px = (4 + 3) * 24 + 12;
const i = (px * probe.width + px) * 4;
console.log("eye-interior pixel after jpeg flatten [r,g,b,a]:", d2[i], d2[i + 1], d2[i + 2], d2[i + 3]);
}
main().catch((e) => { console.error(e); process.exit(1); });
