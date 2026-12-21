import { contains } from '../foveated/resolution-zones.js';
export function semanticRegions(state, strategy = 'automatic', manual = null, padding = 0) {
  const regions = [];
  for (const o of state.objects) {
    if (o.type === 'hud' || strategy === 'automatic' || strategy === 'combined'
      || strategy === 'player' && o.type === 'player'
      || strategy === 'player-enemies' && ['player', 'enemy'].includes(o.type)) {
      const b = o.bounds;
      regions.push({ x: b.x - padding, y: b.y - padding, w: b.w + 2 * padding, h: b.h + 2 * padding, priority: o.type === 'effect' ? 1 : 2 });
    }
  }
  if (manual && ['manual', 'combined'].includes(strategy)) regions.push({ ...manual, priority: 2 });
  return regions;
}
export function buildImportanceMap(width, height, regions) {
  const mask = new Uint8Array(width * height), areas = [0, 0, 0];
  for (const r of regions) {
    const left = Math.max(0, Math.floor(r.x)), top = Math.max(0, Math.floor(r.y));
    const right = Math.min(width, Math.ceil(r.x + r.w)), bottom = Math.min(height, Math.ceil(r.y + r.h));
    for (let y = top; y < bottom; y++) for (let x = left; x < right; x++) {
      const i = y * width + x; mask[i] = Math.max(mask[i], r.priority);
    }
  }
  for (const value of mask) areas[value]++;
  return { width, height, mask, areas, fractions: areas.map(a => a / (width * height)) };
}
export function partitionTiles(width, height, size, mask) {
  if (!Number.isInteger(size) || size < 1) throw new Error('Invalid tile size');
  const tiles = [], areas = [0, 0, 0];
  for (let y = 0; y < height; y += size) for (let x = 0; x < width; x += size) {
    const w = Math.min(size, width - x), h = Math.min(size, height - y); let priority = 0;
    for (let yy = y; yy < y + h && priority < 2; yy++) for (let xx = x; xx < x + w; xx++) priority = Math.max(priority, mask[yy * width + xx]);
    tiles.push({ x, y, w, h, priority }); areas[priority] += w * h;
  }
  return { tiles, areas, fractions: areas.map(a => a / (width * height)) };
}
export function paintImportance(canvas, importance) {
  canvas.width = importance.width; canvas.height = importance.height;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(canvas.width, canvas.height);
  const colors = [[17, 38, 78], [245, 185, 65], [40, 235, 209]];
  for (let i = 0; i < importance.mask.length; i++) { const color = colors[importance.mask[i]]; image.data.set([...color, 255], i * 4); }
  ctx.putImageData(image, 0, 0);
}
