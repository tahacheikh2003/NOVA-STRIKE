import { clamp } from './resolution-zones.js';

export function pointerFocus(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const sx = rect.width / (canvas.offsetWidth || rect.width || 1), sy = rect.height / (canvas.offsetHeight || rect.height || 1);
  const width = canvas.clientWidth * sx || rect.width, height = canvas.clientHeight * sy || rect.height;
  let left = rect.left + canvas.clientLeft * sx, top = rect.top + canvas.clientTop * sy;
  let imageWidth = width, imageHeight = height;
  if (canvas.width && canvas.height && typeof getComputedStyle === 'function' && getComputedStyle(canvas).objectFit === 'contain') {
    const scale = Math.min(width / canvas.width, height / canvas.height);
    imageWidth = canvas.width * scale; imageHeight = canvas.height * scale;
    left += (width - imageWidth) / 2; top += (height - imageHeight) / 2;
  }
  return { x: clamp((event.clientX - left) / imageWidth), y: clamp((event.clientY - top) / imageHeight) };
}
export function resolveFocus(tracking, state, pointer, prediction = .15) {
  if (tracking === 'mouse') return { x: clamp(pointer.x), y: clamp(pointer.y) };
  if (tracking === 'fixed' || !state.player) return { x: .5, y: .5 };
  const p = state.player;
  return { x: clamp(p.x / state.width + (tracking === 'predictive' ? p.vx * prediction / state.width : 0)),
    y: clamp(p.y / state.height + (tracking === 'predictive' ? p.vy * prediction / state.height : 0)) };
}
export class TemporalRegions {
  constructor() { this.regions = new Map(); }
  reset() { this.regions.clear(); }
  update(objects, dt, temporalMs = 220) {
    const alpha = 1 - Math.exp(-Math.min(1000, Math.max(0, dt)) / Math.max(1, temporalMs));
    const seen = new Set();
    for (const o of objects) {
      seen.add(o.id); const old = this.regions.get(o.id);
      if (!old) this.regions.set(o.id, { ...o, weight: o.weight * alpha });
      else {
        for (const k of ['x', 'y', 'radius', 'weight']) old[k] += (o[k] - old[k]) * alpha;
      }
    }
    for (const [id, r] of this.regions) {
      if (!seen.has(id)) r.weight *= 1 - alpha;
      if (r.weight < .005 && !seen.has(id)) this.regions.delete(id);
    }
    return [...this.regions.values()];
  }
}
