/**
 * diag-probe30.ts — periksa cakupan piksel pola finder pada varian render.
 * Finder pattern yang benar: ring 7x7 dengan tepi gelap 1 modul, putih 1 modul,
 * pupil 3x3 gelap di tengah. Kita hitung rasio gelap per modul di area finder.
 */
import { generateLogoQR } from "../src/index.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });
  const v = out.variants.find((x) => x.style === "solid-rounded")!;

  const ctx = v.canvas.getContext("2d");
  const img = ctx.getImageData(0, 0, v.canvas.width, v.canvas.height);
  const d = img.data;
  const W = v.canvas.width;
  const mp = v.modulePx; // 24
  const quiet = 4 * mp;

  function lumAt(px: number, py: number): number {
    const i = (py * W + px) * 4;
    return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }

  // Sampel pusat tiap modul di finder kiri-atas (7x7)
  console.log("Finder TL (solid-rounded) — luminance per module center:");
  for (let r = 0; r < 7; r++) {
    let row = "";
    for (let c = 0; c < 7; c++) {
      const px = quiet + c * mp + mp / 2;
      const py = quiet + r * mp + mp / 2;
      const lum = lumAt(Math.round(px), Math.round(py));
      row += lum < 128 ? "X" : ".";
    }
    console.log("  " + row);
  }

  // Expected finder pattern:
  // XXXXXXX
  // X.....X
  // X.XXX.X
  // X.XXX.X
  // X.XXX.X
  // X.....X
  // XXXXXXX

  // Cek sudut modul (0,0) area — bagian tepi luar ring
  console.log(`corner pixel (3,3) lum: ${lumAt(quiet + 3, quiet + 3).toFixed(1)}`);
  console.log(`edge pixel (mp-3, 3) lum: ${lumAt(quiet + mp - 3, quiet + 3).toFixed(1)}`);

  // Sekarang uji decode rotasi langsung pada varian ini
  for (const deg of [4, 8, 12]) {
    const w = v.canvas.width;
    const pad = Math.round(w * 0.25);
    const W2 = w + pad * 2;
    const rot = createCanvas(W2, W2);
    const rc = rot.getContext("2d");
    rc.fillStyle = "#ffffff";
    rc.fillRect(0, 0, W2, W2);
    rc.translate(W2 / 2, W2 / 2);
    rc.rotate((deg * Math.PI) / 180);
    rc.translate(-w / 2, -w / 2);
    rc.drawImage(v.canvas, 0, 0);
    const img2 = rc.getImageData(0, 0, W2, W2);
    const res = jsQR(new Uint8ClampedArray(img2.data), W2, W2, { inversionAttempts: "dontInvert" });
    console.log(`rotate ${deg}°: ${res ? "OK: " + res.data : "FAIL"}`);
  }

  // Uji decode JPEG pada varian ini
  for (const q of [0.8, 0.55]) {
    const jpegBuf = await v.canvas.encode("jpeg", q);
    const img3 = createCanvas(v.canvas.width, v.canvas.height);
    const ctx3 = img3.getContext("2d");
    const decoded = await (await import("@napi-rs/canvas")).loadImage(jpegBuf);
    ctx3.drawImage(decoded as any, 0, 0);
    const data3 = ctx3.getImageData(0, 0, img3.width, img3.height);
    const res = jsQR(new Uint8ClampedArray(data3.data), img3.width, img3.height, { inversionAttempts: "dontInvert" });
    console.log(`jpeg q=${q}: ${res ? "OK: " + res.data : "FAIL"}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
