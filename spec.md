# spec.md — Logo QR Code Generator

> **Agent context.** Read this before touching the code. It explains *why* things are the
> way they are, what "done" means, and which rules are hard.

---

## 1. Mission

Turn any logo (first-class citizen: `pcclogo.jpg`, a ~570 px JPEG) into a **decorated,
high-contrast QR code that scans reliably**, where the logo's own colors and shapes drive
the visual design. Ugly-but-scannable is a failure; beautiful-but-unscannable is a bigger
failure. Both must be true at once:

1. **Aesthetic:** the QR should look like a designed artifact — logo palette, gradient,
   rounded/dot modules, finder-eye treatment, subtle glow, logo moat.
2. **Verifiable scannability:** every emitted PNG must decode via **jsQR** in this repo's
   own test harness. If jsQR can't read it, the build fails — no exceptions.

## 2. Non-goals

- No web UI, no live editing, no server. CLI in → PNG out (+ a static `preview.html` gallery).
- No watermark-style logos that cover > 30% of the code area (hard aesthetic/scan tradeoff).
- No animated QRs, no frame/CTA text.

## 3. Tech stack (pinned, why each choice)

| Library | Role | Why this one |
|---|---|---|
| `qrcode` | QR matrix generation (RS/ECC, masking, version pick) | battle-tested, sync `create()`, exposes raw module matrix |
| `@napi-rs/canvas` | raster composition (gradients, rounded rects, glow, compositing) | prebuilt binaries, no native build pain on Windows |
| `jsqr` | **verification** (decodes the actual rendered PNG) | pure JS, deterministic, runs in CI |
| `tsx` | run TS directly | zero build step |

TypeScript everywhere. No build pipeline; `tsx` runs everything.

## 4. Architecture

```
src/
  palette.ts     — extract dominant colors from logo (k-means on downscaled pixels)
  matrix.ts      — QR matrix + reserved zones (finder/timing/logo moat)
  renderer.ts    — module painter: eyes, gradient, rounded/dot/square, glow, logo moat
  verify.ts      — jsQR round-trip decode of the final canvas
  cli.ts         — arg parsing, style ladder, gallery generation
  index.ts       — programmatic API (generateLogoQR)
test/
  decode.test.ts — jsQR round-trip on every style variant
```

Data flow: `logo → palette → matrix(+moat) → renderer → verify → PNG | fallback style`.

## 5. QR correctness rules (HARD)

1. **ECC level H** always (30% damage recovery) — logo excision eats into this budget.
2. **Logo excision zone:** only inside the central area. Max excision = `1/9` of module
   count per side (standard practice for H). The finder patterns (3 corners) are
   **never** touched.
3. **Timing patterns** (row/col 6) must remain intact and high-contrast.
4. **Module contrast:** dark modules ≥ 2.0× luminance difference vs. light modules and vs.
   background. jsQR binarizes at a global threshold — gradients must keep darks below
   ~35% luminance and lights above ~65%.
5. **Quiet zone ≥ 4 modules** on all sides (spec + scanner robustness).
6. **Version auto-pick:** smallest version that fits the payload at ECC H. Shorter URLs →
   fewer modules → bigger logo → prettier.

## 6. Visual rules (SOFT, tuned by verify ladder)

- Colors: extracted from logo, 2-stop gradient across the module field, plus a dark
  "ink" color for eyes/timing (must pass rule 4).
- Module shapes: rounded squares (radius ~0.3 module) for data; circles for dots style.
- Eyes: custom-drawn finder patterns — outer ring + inner dot, ink color, rounded.
- Glow: soft drop-shadow in logo accent color behind the module field.
- Logo moat: white rounded-rect moat around the excised logo (contrast island), logo
  drawn at ~92% of moat, ~4% padding, rounded-clip.

## 6b. Fallback ladder (verify-driven)

`renderer` emits a candidate; `verify` decodes it. If decode fails, demote one step:

1. gradient + rounded modules + custom eyes + glow + logo
2. gradient + rounded modules + custom eyes (no glow)
3. solid ink + rounded modules + custom eyes
4. solid ink + square modules + custom eyes
5. solid ink + square modules + standard eyes (safest)

The ladder is *style* demotion only — logo excision is never re-added once removed; if
even step 5 fails, the tool errors loudly (bad payload/logo combo, not a silent ugly QR).

## 7. CLI

```
npx tsx src/cli.ts --url https://example.com --logo ./pcclogo.jpg --out ./out
npx tsx src/cli.ts --url ... --style dots|rounded|square --ecc H --margin 4
```

- `--out` writes: `<out>/qr-<style>.png` (1200px master), `preview.html` gallery.
- Exit 1 if no style in the ladder verifies.

## 8. Verification harness

`test/decode.test.ts`:

- for each style variant: render → `verify.ts` → expect decoded text == input URL.
- jsQR binarization quirk: jsQR needs a **grayscale** buffer; the harness renders at
  600 px decode resolution (scanner-realistic) and feeds RGBA→gray. If a style passes at
  1200 px but fails at 600 px, treat the 600 px result as authoritative.

## 9. Definition of done

- `npx tsx src/cli.ts --url https://example.com --logo ./pcclogo.jpg --out ./out` produces
  `qr-dots.png` + `preview.html`, both verified by `test/decode.test.ts`.
- `preview.html` shows all ladder variants side-by-side with per-variant verify status.
- Second logo (`test/fixtures/synthetic-logo.png`) also verifies — proves generality.
- No silent fallback: the CLI prints which ladder step was used.

## 10. Key decisions log

- **D1:** k-means palette (k=5, 64px thumb) beats histogram binning for JPEG logos with
  gradients. 
- **D2:** logo excision uses the **centered square** heuristic: `modules*1/9` per side.
  Fancy contour-aware excision was rejected: marginal gain, high complexity, and it
  breaks the "any logo" generality goal.
- **D3:** jsQR is the verify oracle (not zbar/opencv) — pure JS, no native deps, fast
  enough for a 5-step ladder × 2 resolutions.
- **D4:** `@napi-rs/canvas` over `skia-canvas`/`canvas` — prebuilt for win32-x64, no
  GTK/vc-redist requirements.
- **D5:** fallback ladder demotes *style* first, never *content* — logo stays until the
  end; a QR that loses the logo defeats the mission.
