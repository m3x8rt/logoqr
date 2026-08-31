/** diag-probe8.ts — geometry math check for the eye ring stroke. */
// Ring: rounded rect at centerline, radius rr = outerR - ringMid.
// outerR = 2.1 * modulePx = 50.4px (modulePx=24); ringMid = 12px → rr = 38.4px.
// Stroke spans from rr - lineWidth/2 to rr + lineWidth/2 radially at corners:
//   inner arc radius = 38.4 - 12 = 26.4px from centerline arc center
// The corner arc center sits at (rx + rw - rrad, ry + rrad) etc.
// Outer extent of the stroke at the corner = distance from arc center to
//   outermost stroke edge = rr + lineWidth/2 = 38.4 + 12 = 50.4px = outerR. ✓
// So the OUTER edge of the stroke exactly touches the ideal 7x7 outer boundary
// at the corner arc — but the CORNER MODULE TIP (the square corner of the
// 7x7 box) lies OUTSIDE the arc: distance from arc center to the box corner
// = sqrt((rrad - (rw/2 - ...)) ... simpler: box corner is at distance
//   sqrt(rrad² + rrad²) - no. Let's just measure: the arc center for the
//   top-right corner is at (x + size - rrad_from_outer...) — the geometry is
//   that a rounded rect with radius R inscribes the box corner only if
//   R <= half the side. With R = 38.4 on a 168px-wide box (7*24), the corner
//   arc center is 38.4 from each edge; the box corner is at
//   sqrt(38.4² + 38.4²) = 54.3px from the arc center, while the stroke only
//   reaches 50.4px → the tip region (54.3 - 50.4 = 3.9px sliver) is unpainted,
//   PLUS the whole wedge between the arc and the box corner is unpainted.
// That wedge is exactly the missing ~72% of each corner module.

const modulePx = 24;
const size = 7 * modulePx;          // 168
const outerR = 2.1 * modulePx;      // 50.4 (intended outer corner radius)
const ringMid = modulePx / 2;       // 12
const rr = outerR - ringMid;        // 38.4 centerline radius
const strokeOuter = rr + modulePx / 2;   // 50.4
const cornerDist = Math.SQRT2 * rr;      // distance from arc center to box corner

console.log("box size:", size);
console.log("centerline radius rr:", rr);
console.log("stroke outer radius:", strokeOuter);
console.log("box corner distance from arc center:", cornerDist.toFixed(1));
console.log("unpainted wedge at tip:", (cornerDist - strokeOuter).toFixed(1), "px");
console.log("=> corner modules only ~28% covered: confirmed geometry bug");

// Fix: the ring must FILL the frame band between the outer 7x7 boundary and
// the inner 5x5 hole — i.e., fill outer rounded rect, then punch the inner
// hole with 'evenodd' fill rule (still fully opaque background), NOT stroke.
console.log("\nfix: fill outer rounded rect + inner hole via 'evenodd' path fill");
