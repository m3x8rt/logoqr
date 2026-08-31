/** diag-probe27h.ts — nondeterminism check: run generateLogoQR 5 times, print best style each time. */
import { generateLogoQR } from "../src/index.js";

async function main(): Promise<void> {
  for (let i = 0; i < 5; i++) {
    const out = await generateLogoQR({ text: "https://example.com", logoPath: "./pcclogo.jpg", modulePx: 24 });
    const statuses = out.variants.map((v) => `${v.style}:${v.verify.ok ? "OK" : "FAIL"}`).join(" ");
    console.log(`run ${i + 1}: best=${out.best?.style ?? "NONE"} | ${statuses}`);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
