// Generates the topographic contour backgrounds used behind the whole site.
// Deterministic (seeded), so re-running produces the same art.
// Outputs a desktop landscape pair (topo-light/dark.svg) and a mobile portrait
// pair (topo-light/dark-mobile.svg) with tighter, more identifiable contours.
import fs from "node:fs";
import path from "node:path";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Compact closed polyline (integer coords, 96 samples — sub-pixel smooth at 1px hairline).
function closedCurvePath(points) {
  const [firstX, firstY] = points[0].map((value) => Math.round(value));
  let d = `M${firstX} ${firstY}`;
  for (let i = 1; i < points.length; i += 1) {
    const [x, y] = points[i].map((value) => Math.round(value));
    d += `L${x} ${y}`;
  }
  return `${d}Z`;
}

function contourRing({ cx, cy, radius, squishX, squishY, rotation, phases, wobble }) {
  const samples = 96;
  const cosR = Math.cos(rotation);
  const sinR = Math.sin(rotation);
  const points = [];
  for (let i = 0; i < samples; i += 1) {
    const theta = (i / samples) * Math.PI * 2;
    // Low harmonics only: higher orders read as rough kinks at hairline width.
    const shape =
      1
      + wobble * Math.sin(2 * theta + phases[0])
      + wobble * 0.62 * Math.sin(3 * theta + phases[1])
      + wobble * 0.3 * Math.sin(4 * theta + phases[2]);
    const rx = radius * squishX * shape;
    const ry = radius * squishY * shape;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const x = cx + rx * cosT * cosR - ry * sinT * sinR;
    const y = cy + rx * cosT * sinR + ry * sinT * cosR;
    points.push([x, y]);
  }
  return closedCurvePath(points);
}

function peakCluster(rng, { cx, cy, rings, baseRadius, ringStep, squishX, squishY, rotation }) {
  const drift = () => rng() * Math.PI * 2;
  const phaseSpeed = 0.12 + rng() * 0.1;
  const phases = [drift(), drift(), drift(), drift()];
  const wobble = 0.07 + rng() * 0.05;
  const paths = [];
  for (let ring = 0; ring < rings; ring += 1) {
    const radius = baseRadius + ring * ringStep;
    const ringPhases = phases.map((phase, index) => phase + ring * phaseSpeed * (index + 1) * 0.55);
    const ringWobble = wobble * (0.85 + ring * 0.03);
    paths.push({
      d: contourRing({ cx, cy, radius, squishX, squishY, rotation, phases: ringPhases, wobble: ringWobble }),
      index: ring,
    });
  }
  return paths;
}

const themes = {
  light: { stroke: "#757a72", minorOpacity: 0.15, majorOpacity: 0.3 },
  dark: { stroke: "#c6cabf", minorOpacity: 0.085, majorOpacity: 0.17 },
};

// Desktop landscape: wide clusters across a 1600x1000 canvas.
const desktopMap = {
  width: 1600,
  height: 1000,
  seed: 20261224,
  clusters: [
    { cx: 330, cy: 210, rings: 12, baseRadius: 26, ringStep: 34, squishX: 1.62, squishY: 1.0, rotation: -0.35 },
    { cx: 1230, cy: 330, rings: 11, baseRadius: 22, ringStep: 37, squishX: 1.38, squishY: 1.0, rotation: 0.52 },
    { cx: 690, cy: 950, rings: 12, baseRadius: 30, ringStep: 36, squishX: 1.52, squishY: 1.02, rotation: 0.12 },
    { cx: 1540, cy: 890, rings: 8, baseRadius: 20, ringStep: 33, squishX: 1.3, squishY: 1.0, rotation: -0.9 },
  ],
};

// Mobile portrait: compact tight-ringed clusters on a 800x1200 canvas, placed so
// any phone-width slice (a `cover` crop shows ~555px of width) catches full bullseyes.
const mobileMap = {
  width: 800,
  height: 1200,
  seed: 20261225,
  clusters: [
    { cx: 210, cy: 220, rings: 12, baseRadius: 12, ringStep: 21, squishX: 1.5, squishY: 1.0, rotation: -0.3 },
    { cx: 610, cy: 430, rings: 11, baseRadius: 12, ringStep: 22, squishX: 1.35, squishY: 1.0, rotation: 0.5 },
    { cx: 250, cy: 780, rings: 13, baseRadius: 13, ringStep: 21, squishX: 1.45, squishY: 1.02, rotation: 0.15 },
    { cx: 590, cy: 1070, rings: 10, baseRadius: 12, ringStep: 22, squishX: 1.3, squishY: 1.0, rotation: -0.75 },
  ],
};

function buildSvg({ width, height, seed, clusters }, { stroke, minorOpacity, majorOpacity }) {
  const rng = mulberry32(seed);
  const parts = [];
  for (const cluster of clusters) {
    const rings = peakCluster(rng, cluster);
    for (const ring of rings) {
      const isIndex = ring.index % 4 === 3;
      parts.push(
        `<path d="${ring.d}" fill="none" stroke="${stroke}" stroke-width="1" opacity="${isIndex ? majorOpacity : minorOpacity}"/>`,
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice">${parts.join("")}</svg>`;
}

const outDir = path.join(process.cwd(), "public");
for (const [name, theme] of Object.entries(themes)) {
  fs.writeFileSync(path.join(outDir, `topo-${name}.svg`), buildSvg(desktopMap, theme));
  fs.writeFileSync(path.join(outDir, `topo-${name}-mobile.svg`), buildSvg(mobileMap, theme));
}
console.log("Wrote desktop and mobile topo backgrounds to public/");
