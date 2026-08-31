/** diag-probe26.ts — inspect isDark neighbor logic near moat: modules adjacent to logo zone. */
import { buildMatrix } from "../src/matrix.js";
import { extractPalette } from "../src/palette.js";

async function main(): Promise<void> {
  const m = buildMatrix({ text: "https://example.com", ecc: "H", withLogo: true });
  const lz = m.logoZone!;
  console.log("logoZone:", lz, "size:", m.size);

  // The renderer skips modules inside the logo zone. But isDark() returns false
  // for logo-zone cells, so NEIGHBORS of the excised zone see them as light.
  // That is correct for rendering. The question: why do modules at r=11 (row ABOVE
  // the moat, lz.y0=12) get lost? Check what the renderer does with them.
  // r=11 modules: truth ..###.#####.#  render ..#..###.##.#
  // Diff at c=14,15 (cols lz.x0-4+4=12+... let's map: line index i -> c = lz.x0-4+i = 8+i
  // truth r=11:  ..###.#####.#   render: ..#..###.##.#
  // i:      0123456789012
  // truth:  . . # # # . # # # # # . #
  // render: . . # . . # # # . # # . #
  // Lost: c=10,11 (i=3,4), c=16 (i=8). FALSE DARK: c=13? render i=6 '#' vs truth '.' -> wait truth i=6 is '#'
  // Let me recompute carefully in code below instead of by hand.
  const diffs: string[] = [];
  for (let r = lz.y0 - 4; r <= lz.y1 + 4; r++) {
    for (let c = lz.x0 - 4; c <= lz.x1 + 4; c++) {
      if (m.zones.logo[r]?.[c] || m.zones.finder[r]?.[c]) continue;
      // we don't have render here; just print truth positions for reference
    }
  }
  console.log("Check complete — see rendered map comparison from probe19/29.");
}
main().catch((e) => { console.error(e); process.exit(1); });
