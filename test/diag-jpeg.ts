/** diag-jpeg.ts — decode each variant after JPEG round-trip + pixel probes. */
import { generateLogoQR } from "../src/index.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import jsQR from "jsqr";

async function main(): Promise<void> {
  const url = "https://example.com";
  const out = await generateLogoQR({ text: url, logoPath: "./pcclogo.jpg", modulePx: 24 });

  for (const v of out.variants) {
    // 1. as-is decode
    const ctx0 = v.canvas.getContext("2d");
    const img0 = ctx0.getImageData(0, 0, v.canvas.width, v.canvas.height);
    const r0 = jsQR(new Uint8ClampedArray(img0.data), v.canvas.width, v.canvas.height, { inversionAttempts: "dontInvert" });

    // 2. jpeg round-trip decode
    const buf = await v.canvas.encode("jpeg", 0.8);
    const loaded = await loadImage(buf);
    const probe = createCanvas(v.canvas.width, v.canvas.height);
    const pc = probe.getContext("2d");
    pc.drawImage(loaded as any, 0, 0);
    const img1 = pc.getImageData(0, 0, probe.width, probe.height);
    const r1 = jsQR(new Uint8ClampedArray(img1.data), probe.width, probe.height, { inversionAttempts: "dontInvert" });

    // 3. pixel probes: a data module that should be DARK and a light gap.
    // Probe the center of the code, off the logo zone: matrix center row/col area.
    const w = v.canvas.width;
    const darkProbe = pc.getImageData(Math.round(w * 0.30), Math.round(w * 0.30), 1, 1).data;
    const lightProbe = pc.getImageData(Math.round(w * 0.30), Math.round(w * 0.335), 1, 1).data;

    console.log(
      `${v.style}: as-is=${r0 ? "OK" : "FAIL"} jpeg=${r1 ? "OK" : "FAIL"}`,
      `darkPx=[${darkProbe[0]},${darkProbe[1]},${darkProbe[2]}]`,
      `lightPx=[${lightProbe[0]},${lightProbe[1]},${lightProbe[2]}]`,
    );
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
