/**
 * cli.ts — minimal CLI: url + logo -> verified PNG(s) + preview.html gallery.
 *
 * Usage:
 *   npx tsx src/cli.ts --url https://example.com --logo ./pcclogo.jpg --out ./out
 *   npx tsx src/cli.ts --url ... --logo ... --style gradient-rounded
 *   npx tsx src/cli.ts --url ... --logo ... --all --ecc H --module-px 24
 */
import { parseArgs } from "node:util";
import { mkdir, writeFile } from "node:fs/promises";
import { generateLogoQR, STYLE_LADDER, type QRStyle } from "./index.js";

function isStyle(s: string): s is QRStyle {
  return (STYLE_LADDER as string[]).includes(s);
}

async function main() {
  const { values } = parseArgs({
    options: {
      url: { type: "string", default: "https://example.com" },
      logo: { type: "string", default: "./pcclogo.jpg" },
      out: { type: "string", default: "./out" },
      ecc: { type: "string", default: "H" },
      "module-px": { type: "string", default: "24" },
      style: { type: "string" },
      all: { type: "boolean", default: false },
    },
  });

  const url = values.url!;
  const logo = values.logo!;
  const outDir = values.out!;
  const eccRaw = (values.ecc ?? "H").toUpperCase();
  const ecc = (["L", "M", "Q", "H"].includes(eccRaw) ? eccRaw : "H") as "L" | "M" | "Q" | "H";
  const modulePx = Math.max(4, parseInt(values["module-px"] ?? "24", 10) || 24);

  let styles: QRStyle[] | undefined;
  if (values.style) {
    if (!isStyle(values.style)) {
      console.error(`✗ unknown style "${values.style}". Valid: ${STYLE_LADDER.join(", ")}`);
      process.exit(2);
    }
    styles = [values.style];
  } else if (!values.all) {
    // default: run the ladder, emit only the best
    styles = STYLE_LADDER;
  } // --all -> full ladder with every PNG written (handled below)

  await mkdir(outDir, { recursive: true });

  console.log(`→ palette from ${logo}`);
  const out = await generateLogoQR({ text: url, logoPath: logo, ecc, modulePx, styles });
  const { palette, variants, best } = out;
  console.log(`  ink=${palette.ink} accent=${palette.accent} light=${palette.light}`);
  console.log(`→ matrix ${out.matrixSize}x${out.matrixSize} (v${out.version}, ECC ${ecc})`);

  const toWrite = values.all ? variants : best ? [best] : [variants[variants.length - 1]];
  const rows: string[] = [];
  for (const v of variants) {
    const mark = v.verify.ok ? "✓ verified" : `✗ ${v.verify.error ?? "failed"}`;
    console.log(`  ${v.style.padEnd(24)} ${mark}`);
    if (toWrite.includes(v)) {
      const file = `qr-${v.style}.png`;
      await writeFile(`${outDir}/${file}`, await v.canvas.encode("png"));
      rows.push(
        `<div class="card ${v.verify.ok ? "ok" : "bad"}"><img src="${file}" alt="${v.style}">` +
        `<p><b>${v.style}</b> — ${v.verify.ok ? "verified" : `unverified (${mark})`}</p></div>`,
      );
    }
  }

  const html = `<!doctype html><meta charset="utf-8"><title>QR gallery — ${url}</title>
<style>body{font-family:ui-sans-serif,system-ui;background:#0f1115;color:#e8e8ee;padding:24px}
h1{font-size:18px}.grid{display:flex;flex-wrap:wrap;gap:16px}
.card{background:#1a1d24;border-radius:12px;padding:12px;width:340px}
.card img{width:100%;image-rendering:pixelated;border-radius:8px}
.card.ok{outline:2px solid #2ecc71}.card.bad{outline:2px solid #e74c3c}
p{font-size:13px;margin:8px 0 0}</style>
<h1>Logo QR — ${url}</h1><div class="grid">${rows.join("\n")}</div>`;
  await writeFile(`${outDir}/preview.html`, html);

  if (!best) {
    console.error("✗ no style variant verified — ladder exhausted (spec.md §6b).");
    process.exit(1);
  }
  console.log(`✓ best: ${best.style} → ${outDir}/qr-${best.style}.png`);
  console.log(`  gallery: ${outDir}/preview.html`);
}

main().catch((e) => { console.error(e); process.exit(1); });
