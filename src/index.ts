/**
 * index.ts — pipeline orchestrator: logo + url -> verified decorated QR PNG.
 *
 * Renders the full style ladder (spec.md §6b), verifies every variant with
 * jsQR, and picks the best variant that decodes. The logo is present in every
 * ladder step; demotion affects *style*, never logo presence.
 */
import { extractPalette, type Palette } from "./palette.js";
import { buildMatrix } from "./matrix.js";
import { renderLogoQR, STYLE_LADDER, type QRStyle, type RenderedVariant } from "./renderer.js";
import { verifyCanvas, type VerifyResult } from "./verify.js";

export { STYLE_LADDER };
export type { QRStyle };

export interface GenerateOptions {
  text: string;
  logoPath: string;
  ecc?: "L" | "M" | "Q" | "H";
  modulePx?: number;
  quietModules?: number;
  /** force a specific style; skip the ladder when provided */
  style?: QRStyle;
  /** styles to try instead of the full ladder (subset, used by --style-all) */
  styles?: QRStyle[];
}

export interface GenerateOutput {
  palette: Palette;
  matrixSize: number;
  version: number;
  variants: (RenderedVariant & { verify: VerifyResult })[];
  /** first variant (in ladder order) whose verify.ok is true */
  best: (RenderedVariant & { verify: VerifyResult }) | null;
}

export async function generateLogoQR(opts: GenerateOptions): Promise<GenerateOutput> {
  const palette = await extractPalette(opts.logoPath);
  const styles: QRStyle[] = opts.style
    ? [opts.style]
    : (opts.styles && opts.styles.length > 0 ? opts.styles : STYLE_LADDER);

  const matrix = buildMatrix({
    text: opts.text,
    ecc: opts.ecc ?? "H",
    withLogo: true,
  });

  const variants: (RenderedVariant & { verify: VerifyResult })[] = [];
  for (const style of styles) {
    const rendered = await renderLogoQR(matrix, {
      style,
      palette,
      logoPath: opts.logoPath,
      modulePx: opts.modulePx,
      quietModules: opts.quietModules,
    });
    const verify = verifyCanvas(rendered.canvas, opts.text);
    variants.push({ ...rendered, verify });
  }

  const best = variants.find((v) => v.verify.ok) ?? null;
  return {
    palette,
    matrixSize: matrix.size,
    version: matrix.version,
    variants,
    best,
  };
}
