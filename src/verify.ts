/**
 * verify.ts — jsQR round-trip: decode a rendered canvas and compare payload.
 *
 * The decoder is the ONLY source of truth for "does this scan?". Every style
 * variant must pass here before it ships (see spec.md §6b).
 */
import jsQR from "jsqr";
import { createCanvas, Canvas } from "@napi-rs/canvas";

export interface VerifyResult {
  ok: boolean;
  decoded?: string;
  error?: string;
}

/**
 * Render the source canvas into a fresh canvas at a smaller scale (simulating
 * a phone camera / compressed share), then try to decode. Bilinear-ish
 * downsampling via drawImage approximates real-world capture better than
 * reading the source pixels directly.
 */
export function verifyCanvas(
  canvas: Canvas,
  expected: string,
  scales: number[] = [1, 0.5, 0.25],
): VerifyResult {
  for (const scale of scales) {
    const w = Math.max(64, Math.round(canvas.width * scale));
    const h = Math.max(64, Math.round(canvas.height * scale));
    const probe = createCanvas(w, h);
    const ctx = probe.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(canvas, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    const res = jsQR(new Uint8ClampedArray(img.data), w, h, {
      inversionAttempts: "dontInvert",
    });
    if (res) {
      if (res.data === expected) return { ok: true, decoded: res.data };
      return { ok: false, error: `decoded wrong payload: ${res.data}` };
    }
  }
  return { ok: false, error: "jsQR could not decode at any scale" };
}
