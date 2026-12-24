// The shimmer on every .glow-pill (the header's Dashboard, Syndicate's Sign in; styled in globals.css).
//
// A light laps the pill's rim, but not at an even pace: it idles near the top, gathers speed, surges
// round the far side and slows back into the top, stretching out as it speeds up, with a teal light
// pulling ahead of its white core and a faint teal trail behind. The glass pill's light has no white core.
//
// Each frame is painted into one custom property on the pill, --glow-pill-light, as a conic gradient.
// The rim is sampled evenly by length and each sample's colour stop is placed at that point's angle from
// the centre, so the light keeps its length and its smooth falloff round the rounded ends and along the
// straight edges alike (a plain rotating conic gradient smears along the long edges of a wide pill and
// races round its ends). The pill's pseudo-elements draw the property: crisp in the rim and, as the glow,
// blurred behind the black face or, on the see-through glass one (.glow-pill-glass), through a soft band
// along the rim (glowMask). No child elements, because the sign-in script sets its button's textContent.
//
// Paused while off screen; with reduced motion, painted once, at rest.

type RGB = [number, number, number];

/** One lap of the rim. */
const LAP_MS = 5600;

// Pace through a lap, t in [0, 1): speed relative to the average, slowest (about 0.2) just after the
// lap begins and fastest (about 1.8) round the far side. position(t) is its integral: the share of the
// rim covered so far.
const K = 0.72;
const J = 0.22;
const speed = (t: number) => 1 - K * Math.cos(2 * Math.PI * t) - J * Math.sin(4 * Math.PI * t);
const position = (t: number) =>
  t - (K / (2 * Math.PI)) * Math.sin(2 * Math.PI * t) + (J / (4 * Math.PI)) * (Math.cos(4 * Math.PI * t) - 1);

/** Where the lap begins (and the light idles): a share of the rim, clockwise from top centre. */
const START = 0.95;

/** Rim samples per button height. */
const DENSITY = 14;

/** How far the glass pill's glow reaches past the rim, in px: .glow-pill-glass::before's inset in globals.css. */
const REACH = 8;

/**
 * The glass pill's glow mask for a w × h pill with corner radius r, as --glow-pill-glow (the black pill ignores it): a soft
 * band along the rim, mostly outside it. The light is a conic gradient, lit from the centre out, so
 * through this it lights the edge where the light is rather than a wedge of the see-through face. An
 * SVG, as a blurred stroke is a soft pill outline at any size.
 */
function glowMask(w: number, h: number, r: number): string {
  const W = w + 2 * REACH;
  const H = h + 2 * REACH;
  const out = 1.5; // the band's middle, this far outside the rim
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">` +
    `<filter id="b" filterUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><feGaussianBlur stdDeviation="2.5"/></filter>` +
    `<rect x="${REACH - out}" y="${REACH - out}" width="${w + 2 * out}" height="${h + 2 * out}" rx="${r + out}"` +
    ` fill="none" stroke="#000" stroke-width="5" filter="url(#b)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

// The site's --chart-1…3 (and white) as sRGB, read through a canvas so the light follows the tokens.
// The fallbacks are those tokens' current values.
function readPalette() {
  const style = getComputedStyle(document.documentElement);
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const read = (name: string, fallback: string): RGB => {
    if (!ctx) return hexRGB(fallback);
    ctx.fillStyle = fallback;
    ctx.fillStyle = style.getPropertyValue(name).trim() || fallback; // an unparsable value keeps the fallback
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b];
  };
  return {
    white: [255, 255, 255] as RGB,
    c1: read("--chart-1", "#53eafd"),
    c2: read("--chart-2", "#00b8db"),
    c3: read("--chart-3", "#0092b8"),
  };
}
type Palette = ReturnType<typeof readPalette>;

function hexRGB(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const bell = (x: number) => Math.exp(-x * x);

/**
 * The light at `d` button heights from the white core (positive is ahead), added into `out`.
 * `stretch` lengthens everything with speed; `lead` is how far ahead the teal light runs;
 * `core` is whether to draw the white core.
 */
function shade(d: number, stretch: number, lead: number, core: boolean, p: Palette, out: number[]) {
  const add = (k: number, c: RGB) => {
    out[0] += k * c[0];
    out[1] += k * c[1];
    out[2] += k * c[2];
  };
  if (core) add(bell(d / (0.22 * stretch)), p.white); // the hot core
  add(0.75 * bell(d / (0.6 * stretch)), p.c1); // its cyan fringe
  add(0.8 * bell((d - lead) / (0.75 * stretch)), p.c2); // the teal light ahead
  add(0.3 * bell((d + 1.1 * stretch) / (1.3 * stretch)), p.c3); // the faint trail behind
}

/** One frame: the light as a conic gradient for a w × h pill with corner radius r, at time t in the lap. */
function paint(w: number, h: number, r: number, t: number, core: boolean, p: Palette): string {
  const straight = w - 2 * r;
  const side = h - 2 * r;
  const rim = 2 * straight + 2 * side + 2 * Math.PI * r;
  const v = speed(t);
  const stretch = 0.65 + 0.35 * v;
  const lead = 0.45 + 0.65 * v;
  const at = ((((START + position(t)) % 1) + 1) % 1) * rim;

  // A point on the rim, `s` along it clockwise from top centre, as an angle from the centre in degrees
  // (0 at the top, clockwise), which is how conic-gradient places its stops.
  const half = straight / 2;
  const corner = (Math.PI / 2) * r;
  const angle = (s: number) => {
    let x: number;
    let y: number;
    let u = Math.min(s, rim - s); // the left side mirrors the right
    // what's left after each section of the right side: top, corner, side, corner, bottom
    if (u < half) [x, y] = [u, -h / 2];
    else if ((u -= half) < corner) [x, y] = [half + r * Math.sin(u / r), -side / 2 - r * Math.cos(u / r)];
    else if ((u -= corner) < side) [x, y] = [w / 2, -side / 2 + u];
    else if ((u -= side) < corner) [x, y] = [half + r * Math.cos(u / r), side / 2 + r * Math.sin(u / r)];
    else [x, y] = [half - (u - corner), h / 2];
    if (s > rim / 2) x = -x;
    return ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  };

  const n = Math.ceil((rim / h) * DENSITY);
  const colours: string[] = [];
  const lit: boolean[] = [];
  const degs: number[] = [];
  const c = [0, 0, 0];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * rim;
    degs.push(i === n ? 360 : angle(s));
    let d = (s - at) / h;
    const lap = rim / h;
    d -= Math.round(d / lap) * lap; // nearest way round
    c[0] = c[1] = c[2] = 0;
    shade(d, stretch, lead, core, p, c);
    const a = Math.min(1, Math.max(c[0], c[1], c[2]) / 255);
    lit.push(a > 0.004);
    // Light as colour + alpha, so it stays transparent where dark and reads as light over the face.
    colours.push(
      a > 0.004 ? `rgb(${c.map((x) => Math.round(Math.min(255, x) / a)).join(" ")} / ${a.toFixed(3)})` : "transparent",
    );
  }
  const stops: string[] = [];
  for (let i = 0; i <= n; i++) {
    if (i === 0 || i === n || lit[i] || lit[i - 1] || lit[i + 1]) stops.push(`${colours[i]} ${degs[i].toFixed(2)}deg`);
  }
  return `conic-gradient(${stops.join(",")})`;
}

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let palette: Palette | undefined;

function shimmer(el: HTMLElement) {
  let w = 0;
  let h = 0;
  let r = 0;
  const core = !el.classList.contains("glow-pill-glass");
  let visible = false;
  let raf = 0;

  const draw = (t: number) => {
    palette ??= readPalette();
    el.style.setProperty("--glow-pill-light", paint(w, h, r, t, core, palette));
  };
  const frame = (now: number) => {
    draw((now % LAP_MS) / LAP_MS);
    raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const run = visible && w > 0 && h > 0 && !reduce.matches;
    if (run && !raf) raf = requestAnimationFrame(frame);
    if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    if (reduce.matches && w > 0 && h > 0) draw(0);
  };

  new ResizeObserver(() => {
    w = el.offsetWidth;
    h = el.offsetHeight;
    // rounded-full computes to a huge radius: cap it at the pill's ends, as the browser does
    r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    if (w > 0 && h > 0) el.style.setProperty("--glow-pill-glow", glowMask(w, h, r));
    sync();
  }).observe(el);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(el);
  reduce.addEventListener("change", sync);
}

document.querySelectorAll<HTMLElement>(".glow-pill").forEach(shimmer);
