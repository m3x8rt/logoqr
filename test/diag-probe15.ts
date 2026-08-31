/** diag-probe15.ts — bisect the +logo failure: is it the moat or the logo image? */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import jsQR from "jsqr";
import { writeFile } from "node:fs/promises";

function decode(canvas: any): string {
  const ctx = canvas.getContext("2d");
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const res = jsQR(new Uint8ClampedArray(img.data), canvas.width, canvas.height, { inversionAttempts: "dontInvert" });
  return res ? (res.data === "https://example.com" ? "OK" : `WRONG ${res.data}`) : "FAIL";
}

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  const url = "https://example.com";
  const m = buildMatrix({ text: url, ecc: "H", withLogo: true });
  const modulePx = 24;
  const quietPx = 4 * modulePx;
  const lz = m.logoZone!;
  const cx = quietPx + ((lz.x0 + lz.x1) / 2) * modulePx;
  const cy = quietPx + ((lz.y0 + lz.y1) / 2) * modulePx;
  const moatHalf = ((lz.x1 - lz.x0) / 2 + 1.4) * modulePx;

  // H: solid-rounded + logo, then paint the LOGO IMAGE area flat white (moat stays)
  const vH = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const cH = createCanvas(vH.canvas.width, vH.canvas.height);
  const hCtx = cH.getContext("2d");
  hCtx.drawImage(vH.canvas, 0, 0);
  hCtx.fillStyle = "#ffffff";
  hCtx.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2);
  console.log("H rounded + moat, logo blanked:", decode(cH));

  // I: solid-rounded + logo, paint ONLY the moat frame ring (outer 0.5 module of moat) white
  const vI = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const cI = createCanvas(vI.canvas.width, vI.canvas.height);
  const iCtx = cI.getContext("2d");
  iCtx.drawImage(vI.canvas, 0, 0);
  iCtx.fillStyle = "#ffffff";
  const innerHalf = moatHalf - modulePx * 0.5;
  // four strips forming a frame around the moat edge
  iCtx.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf - innerHalf); // top
  iCtx.fillRect(cx - moatHalf, cy + innerHalf, moatHalf * 2, moatHalf - innerHalf); // bottom
  iCtx.fillRect(cx - moatHalf, cy - innerHalf, moatHalf - innerHalf, innerHalf * 2); // left
  iCtx.fillRect(cx + innerHalf, cy - innerHalf, moatHalf - innerHalf, innerHalf * 2); // right
  console.log("I rounded, moat frame whitened:", decode(cI));

  // J: dump moat region as PNG for visual inspection
  const crop = createCanvas(Math.ceil(moatHalf * 2), Math.ceil(moatHalf * 2));
  crop.getContext("2d").drawImage(vI.canvas, cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2, 0, 0, crop.width, crop.height);
  await writeFile("./test/moat-crop.png", await crop.encode("png"));

  // K: how far does the moat shadow reach? probe pixels just outside moat
  const vK = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const kCtx = vK.canvas.getContext("2d");
  for (const off of [0, 6, 12, 24]) {
    const d = kCtx.getImageData(Math.round(cx + moatHalf + off), Math.round(cy), 1, 1).data;
    console.log(`right of moat +${off}px: rgb=[${d[0]},${d[1]},${d[2]}]`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
