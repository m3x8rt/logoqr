/**
 * matrix.ts — QR matrix generation + reserved-zone bookkeeping.
 *
 * Uses `qrcode` (node-qrcode) for the actual Reed-Solomon/mask/version work;
 * this module adds: logo excision zone computation and zone classification
 * (finder / timing / alignment / data) so the renderer can style zones
 * differently without breaking decodability.
 */
import QRCode from "qrcode";

export type ModuleGrid = boolean[][]; // [row][col], true = dark

export interface ZoneMap {
  finder: boolean[][];
  timing: boolean[][];
  alignment: boolean[][];
  format: boolean[][];
  data: boolean[][];
  logo: boolean[][];
}

export interface QRMatrix {
  size: number;          // modules per side (incl. quiet zone? NO — pure matrix)
  modules: ModuleGrid;   // true = dark
  zones: ZoneMap;
  version: number;
  ecc: "L" | "M" | "Q" | "H";
  /** logo excision: centered square [x0,y0,x1,y1) in module coords, or null */
  logoZone: { x0: number; y0: number; x1: number; y1: number } | null;
}

export interface MatrixOptions {
  text: string;
  ecc?: "L" | "M" | "Q" | "H";
  /** excise a centered square for logo placement (recommended with ECC H) */
  withLogo?: boolean;
  /** logo zone fraction of matrix size per side (default 1/9 ≈ 0.111) */
  logoFraction?: number;
}

/**
 * Build the QR matrix. We render via toDataURL? No — we use the internal
 * `create()` which gives us the module bitmatrix directly.
 */
export function buildMatrix(opts: MatrixOptions): QRMatrix {
  const ecc = opts.ecc ?? "H";
  const qr = QRCode.create(opts.text, { errorCorrectionLevel: ecc });
  const size = qr.modules.size;
  const data: Uint8Array = qr.modules.data;

  const modules: ModuleGrid = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) row.push(!!data[r * size + c]);
    modules.push(row);
  }

  const version = qr.version;
  const zones = classifyZones(size, version, modules);

  let logoZone: QRMatrix["logoZone"] = null;
  if (opts.withLogo) {
    const frac = opts.logoFraction ?? 1 / 9;
    const side = Math.max(4, Math.round(size * frac));
    // keep it odd-centered: prefer an even zone aligned to module parity —
    // standard practice is centered square, we snap to even bounds for
    // symmetric rendering.
    const c0 = Math.floor((size - side) / 2);
    logoZone = { x0: c0, y0: c0, x1: c0 + side, y1: c0 + side };
    // excised modules are treated as light (they'll be covered by the moat)
    for (let r = logoZone.y0; r < logoZone.y1; r++) {
      for (let c = logoZone.x0; c < logoZone.x1; c++) {
        modules[r][c] = false;
        zones.logo[r][c] = true;
      }
    }
  }

  return { size, modules, zones, version, ecc, logoZone };
}

/** finder pattern origins (top-left corner of each 7x7 finder) */
export function finderOrigins(size: number): [number, number][] {
  return [[0, 0], [0, size - 7], [size - 7, 0]];
}

function classifyZones(size: number, version: number, modules: ModuleGrid): ZoneMap {
  const mk = () => Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const zones: ZoneMap = { finder: mk(), timing: mk(), alignment: mk(), format: mk(), data: mk(), logo: mk() };

  // finders: 3 corners, 7x7 + separator handled by renderer styling
  for (const [r0, c0] of finderOrigins(size)) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < size && cc < size) zones.finder[rr][cc] = true;
      }
    }
  }

  // timing: row 6 and col 6 (between finders)
  for (let i = 0; i < size; i++) {
    zones.timing[6][i] = true;
    zones.timing[i][6] = true;
  }

  // format info: row 8 / col 8 strips near finders
  for (let i = 0; i < 9; i++) {
    zones.format[8][i] = true;
    zones.format[i][8] = true;
  }
  // second copy: col 8 rows size-8..size-1 and row 8 cols size-8..size-1
  for (let i = 1; i <= 8; i++) {
    zones.format[size - i][8] = true;
    zones.format[8][size - i] = true;
  }

  // alignment patterns: 5x5 at standard centers (version-dependent).
  // Version 1 has none. Compute from the QR spec table.
  const centers = alignmentCenters(version);
  for (const [r, c] of centers) {
    // skip ones overlapping finders
    if ((r <= 8 && c <= 8) || (r <= 8 && c >= size - 9) || (r >= size - 9 && c <= 8)) continue;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const rr = r + dr, cc = c + dc;
        if (rr >= 0 && rr < size && cc >= 0 && cc < size) zones.alignment[rr][cc] = true;
      }
    }
  }

  // data: everything else
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!zones.finder[r][c] && !zones.timing[r][c] && !zones.alignment[r][c] &&
          !zones.format[r][c] && !zones.logo[r][c]) {
        zones.data[r][c] = true;
      }
    }
  }
  return zones;
}

/** QR spec alignment pattern center coordinates by version (1..40). */
export function alignmentCenters(version: number): [number, number][] {
  // table from ISO/IEC 18004; positions for versions 2..40
  const table: Record<number, number[]> = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
    11: [6, 30, 54], 12: [6, 32, 58], 13: [6, 34, 62],
    14: [6, 26, 46, 66], 15: [6, 26, 48, 70], 16: [6, 26, 50, 74],
    17: [6, 30, 54, 78], 18: [6, 30, 56, 82], 19: [6, 30, 58, 86],
    20: [6, 34, 62, 90],
    21: [6, 28, 50, 72, 94], 22: [6, 26, 50, 74, 98], 23: [6, 30, 54, 78, 102],
    24: [6, 28, 54, 80, 106], 25: [6, 32, 58, 84, 110], 26: [6, 30, 58, 86, 114],
    27: [6, 34, 62, 90, 118],
    28: [6, 26, 50, 74, 98, 122], 29: [6, 30, 54, 78, 102, 126],
    30: [6, 26, 52, 78, 104, 130], 31: [6, 30, 56, 82, 108, 134],
    32: [6, 34, 60, 86, 112, 138], 33: [6, 30, 58, 86, 114, 142],
    34: [6, 34, 62, 90, 118, 146],
    35: [6, 30, 54, 78, 102, 126, 150], 36: [6, 24, 50, 76, 102, 128, 154],
    37: [6, 28, 54, 80, 106, 132, 158], 38: [6, 32, 58, 84, 110, 136, 162],
    39: [6, 26, 54, 82, 110, 138, 166], 40: [6, 28, 56, 84, 112, 140, 168],
  };
  const pos = table[version] ?? [];
  const out: [number, number][] = [];
  for (const r of pos) for (const c of pos) out.push([r, c]);
  return out;
}
