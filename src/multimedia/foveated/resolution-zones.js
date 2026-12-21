export const GEOMETRIES = ['uniform', 'radial', 'vertical', 'player-vertical', 'directional', 'gameplay-aware'];
export const TRACKING = ['fixed', 'player', 'mouse', 'adaptive', 'predictive'];
export const DEFAULTS = Object.freeze({
  geometry: 'radial', tracking: 'player', inner: .16, outer: .38,
  high: 1, middle: .5, peripheral: .25, bottom: .35, middleCoverage: .35, top: .3,
  smooth: true, transition: .07, corridorWidth: .24, corridorLength: .55,
  forwardOffset: .04, prediction: .15, temporalMs: 220,
  heatmap: false, boundaries: true, marker: true, protectHud: true,
  targetMs: 1000 / 60, minInner: .07, maxInner: .25, minPeripheral: .125, maxPeripheral: .5,
});
export const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / Math.max(1e-9, b - a)); return t * t * (3 - 2 * t); };
export const contains = (r, x, y) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export function normalizeSettings(settings = {}) {
  const s = { ...DEFAULTS, ...settings };
  if (!GEOMETRIES.includes(s.geometry)) s.geometry = 'radial';
  if (!TRACKING.includes(s.tracking)) s.tracking = 'player';
  for (const key of ['high', 'middle', 'peripheral']) s[key] = clamp(+s[key], .0625, 1);
  s.middle = Math.min(s.high, s.middle); s.peripheral = Math.min(s.middle, s.peripheral);
  for (const key of ['bottom', 'middleCoverage', 'top']) s[key] = clamp(+s[key], 0, 1);
  const sum = s.bottom + s.middleCoverage + s.top || 1;
  for (const key of ['bottom', 'middleCoverage', 'top']) s[key] /= sum;
  s.inner = clamp(+s.inner, .01, .9); s.outer = clamp(+s.outer, s.inner + .01, 1.5);
  s.transition = clamp(+s.transition, .001, .5);
  s.corridorWidth = clamp(+s.corridorWidth, .02, 1);
  s.corridorLength = clamp(+s.corridorLength, .02, 1.5);
  s.forwardOffset = clamp(+s.forwardOffset, -.5, .5);
  s.temporalMs = clamp(+s.temporalMs, 1, 2000); s.prediction = clamp(+s.prediction, 0, 1);
  s.targetMs = clamp(+s.targetMs, 4, 100);
  s.minInner = clamp(+s.minInner, .01, .6); s.maxInner = clamp(+s.maxInner, s.minInner, .9);
  s.minPeripheral = clamp(+s.minPeripheral, .0625, s.middle);
  s.maxPeripheral = clamp(+s.maxPeripheral, s.minPeripheral, s.middle);
  return s;
}
function falloff(distance, transition, s) {
  if (distance <= 0) return s.high;
  if (!s.smooth) return distance < transition ? s.middle : s.peripheral;
  return s.peripheral + (s.high - s.peripheral) * (1 - smoothstep(0, transition, distance));
}
export function qualityAt(x, y, width, height, focus, settings, regions = [], hud = []) {
  const s = settings;
  if (s.geometry === 'uniform') return 1;
  if (s.protectHud && hud.some(r => contains(r, x, y))) return 1;
  const unit = Math.min(width, height), fx = focus.x * width, fy = focus.y * height;
  const transition = s.transition * unit;
  let q = s.peripheral;
  if (s.geometry === 'radial') {
    const d = Math.hypot(x - fx, y - fy), inner = s.inner * unit, outer = s.outer * unit;
    if (!s.smooth) q = d <= inner ? s.high : d <= outer ? s.middle : s.peripheral;
    else {
      q += (s.middle - s.peripheral) * (1 - smoothstep(outer - transition / 2, outer + transition / 2, d));
      q += (s.high - s.middle) * (1 - smoothstep(inner - transition / 2, inner + transition / 2, d));
    }
  } else if (s.geometry === 'vertical') {
    const upper = s.top * height, lower = (s.top + s.middleCoverage) * height;
    if (!s.smooth) q = y < upper ? s.peripheral : y < lower ? s.middle : s.high;
    else q += (s.middle - s.peripheral) * smoothstep(upper - transition / 2, upper + transition / 2, y)
      + (s.high - s.middle) * smoothstep(lower - transition / 2, lower + transition / 2, y);
  } else if (s.geometry === 'player-vertical') {
    const d = Math.abs(y - fy), inner = s.bottom * height / 2, outer = (s.bottom + s.middleCoverage) * height / 2;
    if (!s.smooth) q = d <= inner ? s.high : d <= outer ? s.middle : s.peripheral;
    else q += (s.middle - s.peripheral) * (1 - smoothstep(outer - transition / 2, outer + transition / 2, d))
      + (s.high - s.middle) * (1 - smoothstep(inner - transition / 2, inner + transition / 2, d));
  } else {
    // Up is the player's forward/shooting direction. Signed rectangle distance gives a corridor.
    const end = fy - s.forwardOffset * height, start = end - s.corridorLength * height;
    const dx = Math.max(0, Math.abs(x - fx) - s.corridorWidth * width / 2);
    const dy = Math.max(start - y, 0, y - end);
    q = falloff(Math.hypot(dx, dy), transition, s);
    q = Math.max(q, falloff(Math.hypot(x - fx, y - fy) - unit * .045, transition, s));
    if (s.geometry === 'gameplay-aware') {
      for (const r of regions) {
        const d = Math.hypot(x - r.x, y - r.y) - r.radius;
        const important = falloff(d, transition, s);
        q = Math.max(q, s.peripheral + (important - s.peripheral) * r.weight);
      }
    }
  }
  return clamp(q, s.peripheral, s.high);
}
export function buildField(width, height, focus, settings, regions = [], hud = [], step = 24, reuse) {
  const s = normalizeSettings(settings), cols = Math.ceil(width / step), rows = Math.ceil(height / step);
  const values = reuse?.length === cols * rows ? reuse : new Float32Array(cols * rows);
  let samples = 0; const areas = [0, 0, 0];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const w = Math.min(step, width - col * step), h = Math.min(step, height - row * step);
    const q = qualityAt(col * step + w / 2, row * step + h / 2, width, height, focus, s, regions, hud);
    values[row * cols + col] = q;
    const area = w * h;
    samples += area * q * q;
    areas[q >= (s.high + s.middle) / 2 ? 0 : q >= (s.middle + s.peripheral) / 2 ? 1 : 2] += area;
  }
  const uniform = width * height;
  return { width, height, cols, rows, step, values, areas, fractions: areas.map(a => a / uniform), uniform,
    samples, reduction: 100 * (1 - samples / uniform), settings: s,
    method: `Visible-frame ${step}px midpoint quadrature; max-priority union; clipped edge cells` };
}
