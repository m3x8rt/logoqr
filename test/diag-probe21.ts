/** diag-probe21.ts — repaint only modules near the moat to find the shadow damage radius. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";
import { renderLogoQR } from "../src/renderer.js";
import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";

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

  for (const radiusModules of [2, 3]) {
    const v = await renderLogoQR(m, { style: "solid-rounded", palette, logoPath: "./pcclogo.jpg", modulePx: 24 });
    const c = createCanvas(v.canvas.width, v.canvas.height);
    const ctx = c.getContext("2d");
    ctx.drawImage(v.canvas, 0, 0);
    ctx.fillStyle = palette.ink;
    let n = 0;
    for (let r = 0; r < m.size; r++) {
      for (let col = 0; col < m.size; col++) {
        if (!m.modules[r][col] || m.zones.finder[r][col] || m.zones.logo[r][col]) continue;
        const mx = quietPx + col * modulePx + modulePx / 2;
        const my = quietPx + r * modulePx + modulePx / 2;
        const dist = Math.max(Math.abs(mx - cx), Math.abs(my - cy)) - moatHalf;
        if (dist < radiusModules * modulePx) {
          ctx.fillRect(quietPx + col * modulePx, quietPx + r * modulePx, modulePx, modulePx);
          n++;
        }
      }
    }
    console.log(`radius=${radiusModules} modules: repainted ${n}, decode=${decode(c)}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
