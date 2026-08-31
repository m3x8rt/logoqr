/**
 * decode.test.ts — jsQR round-trip + robustness stress tests.
 *
 * Run: npx tsx test/decode.test.ts
 * Exit 0 = all pass. This is the spec.md §9 definition-of-done gate.
 */
import { generateLogoQR } from "../src/index.js";
import { verifyCanvas } from "../src/verify.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import jsQR from "jsqr";
import { mkdir, writeFile } from "node:fs/promises";

const URL_TEXT = "https://example.com";

let failures = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`  ${ok ? "✓" : "✗"} ${name}${ok || !detail ? "" : ` — ${detail}`}`);
  if (!ok) failures++;
}

async function main(): Promise<void> {
  /* ---------- 1. ladder round-trip on the real logo ---------- */
  console.log("pcclogo.jpg — full ladder");
  const out = await generateLogoQR({ text: URL_TEXT, logoPath: "./pcclogo.jpg", modulePx: 24 });
  for (const v of out.variants) {
    check(v.style, v.verify.ok, v.verify.error);
  }
  if (!out.best) {
    console.error("✗ no verified variant — aborting remaining tests");
    process.exit(1);
  }
  const best = out.best;

  /* ---------- 2. decode robustness at small scales ---------- */
  console.log("robustness — downscale (scanner realism)");
  for (const s of [0.15, 0.1, 0.075]) {
    const r = verifyCanvas(best.canvas, URL_TEXT, [s]);
    check(`scale ${s}`, r.ok, r.error);
  }

/* ---------- 3. rotation tolerance ---------- */
console.log("robustness — rotation");
for (const deg of [4, 8, 12]) {
  // oversized canvas so corners (finder eyes) are NOT cropped by rotation —
  // a real scanner sees the whole code.
  const w = best.canvas.width;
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
  check(`rotate ${deg}°`, !!res && res.data === URL_TEXT, res ? `decoded: ${res.data}` : "no decode");
}

  /* ---------- 4. JPEG compression tolerance ---------- */
  console.log("robustness — jpeg re-encode");
  for (const v of out.variants) {
    for (const q of [0.8, 0.55]) {
      const jpegBuf = await v.canvas.encode("jpeg", q);
      const img = createCanvas(v.canvas.width, v.canvas.height);
      const ctx = img.getContext("2d");
      const decoded = await loadImage(jpegBuf);
      ctx.drawImage(decoded as any, 0, 0);
      const data = ctx.getImageData(0, 0, img.width, img.height);
      const res = jsQR(new Uint8ClampedArray(data.data), img.width, img.height, { inversionAttempts: "dontInvert" });
      check(`${v.style} jpeg q=${q}`, !!res && res.data === URL_TEXT, res ? `decoded: ${res.data}` : "no decode");
    }
  }

  /* ---------- 5. generality: second, synthetic logo ---------- */
  console.log("generality — synthetic logo");
  {
    // draw a fake two-tone logo: circle + triangle
    const s = 256;
    const logoCanvas = createCanvas(s, s);
    const lc = logoCanvas.getContext("2d");
    lc.fillStyle = "#0b6e4f";
    lc.beginPath();
    lc.arc(s / 2, s / 2, s * 0.42, 0, Math.PI * 2);
    lc.fill();
    lc.fillStyle = "#ffb703";
    lc.beginPath();
    lc.moveTo(s * 0.2, s * 0.85);
    lc.lineTo(s * 0.5, s * 0.25);
    lc.lineTo(s * 0.8, s * 0.85);
    lc.closePath();
    lc.fill();
    const png = await logoCanvas.encode("png");
    await mkdir("./test/fixtures", { recursive: true });
    await writeFile("./test/fixtures/synthetic-logo.png", png);

    const gen2 = await generateLogoQR({ text: URL_TEXT, logoPath: "./test/fixtures/synthetic-logo.png", modulePx: 24 });
    if (!gen2.best) {
      check("synthetic logo decodes", false, "no verified variant");
    } else {
      check(`synthetic logo decodes (${gen2.best.style})`, true);
      check(
        "synthetic palette pulled from logo",
        gen2.palette.ink.toLowerCase() !== "#111318",
        `ink=${gen2.palette.ink} accent=${gen2.palette.accent}`,
      );
    }
  }

  /* ---------- summary ---------- */
  console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILURE(S)`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
