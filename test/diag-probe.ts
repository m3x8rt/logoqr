/** diag-probe.ts — sample a coarse grid of pixels from each variant canvas. */
import { generateLogoQR } from "../src/index.js";

async function main(): Promise<void> {
  const out = await generateLogoQR({ text: "https://example.com", logoPath: "./pcclogo.jpg", modulePx: 24 });
  for (const v of out.variants) {
    const ctx = v.canvas.getContext("2d");
    const w = v.canvas.width;
    const samples: string[] = [];
    for (let fy = 0.1; fy <= 0.9; fy += 0.2) {
      const row: string[] = [];
      for (let fx = 0.1; fx <= 0.9; fx += 0.2) {
        const d = ctx.getImageData(Math.round(w * fx), Math.round(w * fy), 1, 1).data;
        const lum = Math.round(0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]);
        row.push(lum > 160 ? "L" : lum < 80 ? "D" : "m");
      }
      samples.push(row.join(" "));
    }
    console.log(`${v.style}:\n${samples.join("\n")}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
