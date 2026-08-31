/** diag-probe9.ts — minimal evenodd band fill sanity check on skia canvas. */
import { createCanvas } from "@napi-rs/canvas";

const c = createCanvas(200, 200);
const ctx = c.getContext("2d");
ctx.fillStyle = "#ffffff";
ctx.fillRect(0, 0, 200, 200);
ctx.fillStyle = "#000000";

// outer square + inner square subpath, evenodd
ctx.beginPath();
ctx.rect(20, 20, 160, 160);
ctx.moveTo(60, 60);
ctx.rect(60, 60, 80, 80);
ctx.fill("evenodd");

const inside = ctx.getImageData(30, 30, 1, 1).data;      // band: should be dark
const hole = ctx.getImageData(100, 100, 1, 1).data;      // hole: should be light
console.log("band rgb:", inside[0], inside[1], inside[2], "| hole rgb:", hole[0], hole[1], hole[2]);

// now the rounded version with arcTo subpaths
const c2 = createCanvas(200, 200);
const ctx2 = c2.getContext("2d");
ctx2.fillStyle = "#ffffff";
ctx2.fillRect(0, 0, 200, 200);
ctx2.fillStyle = "#000000";
ctx2.beginPath();
function rr(x: number, y: number, w: number, h: number, r: number): void {
  ctx2.moveTo(x + r, y);
  ctx2.lineTo(x + w - r, y);
  ctx2.arcTo(x + w, y, x + w, y + r, r);
  ctx2.lineTo(x + w, y + h - r);
  ctx2.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx2.lineTo(x + r, y + h);
  ctx2.arcTo(x, y + h, x, y + h - r, r);
  ctx2.lineTo(x, y + r);
  ctx2.arcTo(x, y, x + r, y, r);
  ctx2.closePath();
}
rr(20, 20, 160, 160, 40);
rr(44, 44, 112, 112, 28);
ctx2.fill("evenodd");
const band2 = ctx2.getImageData(30, 100, 1, 1).data;
const corner2 = ctx2.getImageData(24, 24, 1, 1).data;
const hole2 = ctx2.getImageData(100, 100, 1, 1).data;
console.log("rounded band rgb:", band2[0], "| corner rgb:", corner2[0], "| hole rgb:", hole2[0]);
