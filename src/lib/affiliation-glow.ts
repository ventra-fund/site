// The onboarding page's loading light: the site's grainy glow (GlareCard, DealFlow), screen-sized and
// faint, circling the viewport while /api/partner researches the broker's firm. When the firm is
// confirmed it spirals into the centre, widening and turning from blue to green, and rests there; any
// other ending fades it out. It draws on a fixed, full-viewport canvas behind the page (the caller's),
// whose WebGL context is made on the first start(). Without WebGL nothing shows, and the page's spinner
// and text carry the wait on their own. With reduced motion it doesn't circle: it sits in the centre,
// and on confirmation is drawn widened and green straight away.

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;

// DealFlow's light, which shades the same way from its first step to Funded.
const BLUE = hex("#3b82f6");
const GREEN = hex("#4ade80");
const STRENGTH = 0.2; // peak opacity before grain (the cards' 0.3 is a lot across a whole screen)
const CONFIRMED_STRENGTH = 0.3; // once green, which reads paler than the blue on white at the same opacity
const SIZE = 0.5; // where the glow has all but faded out, as a share of the viewport's shorter side
const GROW = 1.8; // how much wider it is once confirmed
const ORBIT = 0.28; // the orbit's half-width and half-height, as shares of the viewport's
const WOBBLE = 0.12; // how far the orbit strays from an ellipse, drifting lap to lap
const LAP_S = 8; // seconds per lap
const START_ANGLE = -Math.PI / 2; // first seen at the top, behind the heading, heading clockwise
const FADE_IN_MS = 800;
const FADE_OUT_MS = 500;
const CONFIRM_MS = 1600; // spiralling in, widening and turning green
const TAU = 2 * Math.PI;

const VERTEX = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

// The cards' spotlight: a gaussian falloff over grain fixed to the screen, one cell per CSS px, so the
// light moving over it lights different grains.
const FRAGMENT = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform vec2 u_res;       // canvas size, device px
  uniform float u_dpr;
  uniform vec2 u_centre;    // CSS px from the top-left
  uniform float u_radius;   // CSS px
  uniform float u_strength;
  uniform vec3 u_color;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / u_dpr;
    float d = distance(px, u_centre) / u_radius;
    float glow = exp(-3.0 * d * d);
    float grain = hash(floor(px));
    float a = u_strength * glow * (0.3 + 1.4 * grain);
    gl_FragColor = vec4(u_color * a, a);
  }
`;

const smooth = (t: number) => t * t * (3 - 2 * t);
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

export function affiliationGlow(canvas: HTMLCanvasElement) {
  // undefined until the first start(); null when WebGL isn't there (or was lost).
  let gl: WebGLRenderingContext | null | undefined;
  let u: Record<"res" | "dpr" | "centre" | "radius" | "strength" | "color", WebGLUniformLocation | null>;
  let dpr = 1;
  let width = 0; // viewport, CSS px
  let height = 0;

  // "orbit" while waiting, "confirm" once the firm is confirmed, "out" fading away, "off" when gone.
  let mode: "off" | "orbit" | "confirm" | "out" = "off";
  let still = false; // reduced motion: held in the centre
  let level = 0; // fade, 0..1
  let settle = 0; // the confirmation, 0..1
  let clock = 0; // seconds of orbit travelled
  let frame = 0;
  let last = 0;

  const setup = () => {
    const ctx = canvas.getContext("webgl", { antialias: false, depth: false });
    if (!ctx) return null;
    const compile = (type: number, source: string) => {
      const shader = ctx.createShader(type)!;
      ctx.shaderSource(shader, source);
      ctx.compileShader(shader);
      return shader;
    };
    const program = ctx.createProgram()!;
    ctx.attachShader(program, compile(ctx.VERTEX_SHADER, VERTEX));
    ctx.attachShader(program, compile(ctx.FRAGMENT_SHADER, FRAGMENT));
    ctx.linkProgram(program);
    if (!ctx.getProgramParameter(program, ctx.LINK_STATUS)) return null;
    ctx.useProgram(program);

    // One oversized triangle covers the whole canvas.
    ctx.bindBuffer(ctx.ARRAY_BUFFER, ctx.createBuffer());
    ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    const aPos = ctx.getAttribLocation(program, "a_pos");
    ctx.enableVertexAttribArray(aPos);
    ctx.vertexAttribPointer(aPos, 2, ctx.FLOAT, false, 0, 0);
    const uniform = (name: string) => ctx.getUniformLocation(program, `u_${name}`);
    u = {
      res: uniform("res"),
      dpr: uniform("dpr"),
      centre: uniform("centre"),
      radius: uniform("radius"),
      strength: uniform("strength"),
      color: uniform("color"),
    };

    new ResizeObserver(([entry]) => {
      dpr = Math.min(devicePixelRatio, 2);
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.viewport(0, 0, canvas.width, canvas.height);
      render(); // resizing clears the canvas, and a settled light has no loop to redraw it
    }).observe(canvas);

    canvas.addEventListener("webglcontextlost", () => {
      gl = null;
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.hidden = true;
    });
    return ctx;
  };

  const render = () => {
    if (!gl) return;
    if (level <= 0 || !width) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    const s = smooth(settle);
    const angle = START_ANGLE + (clock / LAP_S) * TAU;
    // Out on the orbit, which breathes in and out a little; drawn in to the centre as it settles.
    const reach = still ? 0 : (1 - s) * (1 + WOBBLE * Math.sin(1.7 * angle));
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform2f(
      u.centre,
      width / 2 + Math.cos(angle) * ORBIT * width * reach,
      height / 2 + Math.sin(angle) * ORBIT * height * reach,
    );
    gl.uniform1f(u.radius, SIZE * Math.min(width, height) * (1 + (GROW - 1) * s));
    gl.uniform1f(u.strength, (STRENGTH + (CONFIRMED_STRENGTH - STRENGTH) * s) * smooth(level));
    gl.uniform3f(u.color, ...(BLUE.map((c, i) => c + (GREEN[i] - c) * s) as Rgb));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const tick = (now: number) => {
    const dt = Math.min(now - last, 64);
    last = now;
    level = mode === "out" ? Math.max(0, level - dt / FADE_OUT_MS) : Math.min(1, level + dt / FADE_IN_MS);
    if (mode === "confirm") settle = Math.min(1, settle + dt / CONFIRM_MS);
    clock += (dt / 1000) * (1 - smooth(settle)); // the spin slows as it settles
    render();

    // Settled or gone: the canvas keeps showing the last frame, and the loop rests.
    const settled = mode === "confirm" && settle === 1 && level === 1;
    if (mode === "out" && level === 0) mode = "off";
    if (settled || mode === "off") {
      frame = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const run = () => {
    if (still) return render();
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  return {
    /** Fade in and start circling (again, after a failed attempt). */
    start() {
      if (gl === undefined) gl = setup();
      if (!gl) return;
      still = reducedMotion.matches;
      if (mode === "off") clock = 0;
      mode = "orbit";
      settle = 0;
      if (still) level = 1;
      run();
    },
    /** The firm was confirmed: spiral into the centre, widen and turn green, then rest there. */
    confirm() {
      if (!gl || mode === "off") return;
      mode = "confirm";
      if (still) settle = 1;
      run();
    },
    /** Any other ending: fade away. */
    stop() {
      if (!gl || mode === "off") return;
      mode = "out";
      if (still) {
        level = 0;
        mode = "off";
      }
      run();
    },
  };
}
