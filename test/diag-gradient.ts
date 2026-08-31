/** diag-gradient.ts — probe the actual gradient ink colors used per variant. */
import { extractPalette } from "../src/palette.js";
import { buildMatrix } from "../src/matrix.js";

async function main(): Promise<void> {
  const palette = await extractPalette("./pcclogo.jpg");
  console.log("palette:", JSON.stringify(palette.colors.map((c) => ({ hex: c.hex, weight: +c.weight.toFixed(2) }))));
  console.log("ink:", palette.ink, "accent:", palette.accent, "light:", palette.light);

  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  console.log("matrix size:", m.size, "version:", m.version, "logoZone:", m.logoZone);
}
main().catch((e) => { console.error(e); process.exit(1); });
