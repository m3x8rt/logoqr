/** diag-probe13.ts — isolate logo moat vs rounded modules in the D failure. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas } from "@napi-rs/canvas";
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

  // D1: solid-rounded + logo (current failing case)
  const vD = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
  console.log("D solid-rounded + logo:", decode(vD.canvas));

  // D2: solid-rounded + logo, then paint the logo region flat white (remove logo image, keep moat)
  const c2 = createCanvas(vD.canvas.width, vD.canvas.height);
  const c2ctx = c2.getContext("2d");
  c2ctx.drawImage(vD.canvas, 0, 0);
  const lz = m.logoZone;
  const quietPx = 4 * 24;
  const cx = quietPx + ((lz.x0 + lz.x1) / 2) * 24;
  const cy = quietPx + ((lz.y0 + lz.y1) / 2) * 24;
  const moatHalf = ((lz.x1 - lz.x0) / 2 + 1.4) * 24;
  c2ctx.fillStyle = "#ffffff";
  c2ctx.fillRect(cx - moatHalf, cy - moatHalf, moatHalf * 2, moatHalf * 2);
  console.log("D2 rounded + moat, logo blanked:", decode(c2));

  // D3: solid-rounded + logo, but flatten ENTIRE canvas onto white (kill any alpha)
  const c3 = createCanvas(vD.canvas.width, vD.canvas.height);
  const c3ctx = c3.getContext("2d");
  c3ctx.fillStyle = "#ffffff";
  c3ctx.fillRect(0, 0, c3.width, c3.height);
  c3ctx.drawImage(vD.canvas, 0, 0);
  console.log("D3 rounded + logo, flattened:", decode(c3));

  // alpha census on D
  const dD = vD.canvas.getContext("2d").getImageData(0, 0, vD.canvas.width, vD.canvas.height).data;
  let transparent = 0;
  for (let i = 3; i < dD.length; i += 4) if (dD[i] < 255) transparent++;
  console.log("D transparent/partial alpha px:", transparent);
}
main().catch((e) => { console.error(e); process.exit(1); });
