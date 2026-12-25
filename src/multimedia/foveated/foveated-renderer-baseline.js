import { makeCanvas, resizeCanvas } from '../frame-capture.js';
import { buildField, normalizeSettings } from './resolution-zones.js';

export class FoveatedRenderer {
  constructor() {
    this.buffers = [makeCanvas(), makeCanvas(), makeCanvas()];
    this.layer = makeCanvas(); this.mask = makeCanvas(); this.heat = makeCanvas(); this.values = null;
  }
  render(source, target, settings, focus, state, regions = state.regions, decorate = true) {
    const start = performance.now(), w = source.width, h = source.height, s = normalizeSettings(settings);
    const field = buildField(w, h, focus, s, regions, state.hud, 24, this.values); this.values = field.values;
    resizeCanvas(target, w, h); const ctx = target.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    if (s.geometry === 'uniform') ctx.drawImage(source, 0, 0);
    else {
      const scales = [s.peripheral, s.middle, s.high];
      scales.forEach((scale, i) => {
        const buffer = resizeCanvas(this.buffers[i], Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
        const c = buffer.getContext('2d'); c.imageSmoothingEnabled = true; c.drawImage(source, 0, 0, buffer.width, buffer.height);
      });
      ctx.imageSmoothingEnabled = false; ctx.drawImage(this.buffers[0], 0, 0, w, h);
      resizeCanvas(this.layer, w, h); resizeCanvas(this.mask, field.cols, field.rows);
      const layer = this.layer.getContext('2d'), mask = this.mask.getContext('2d');
      if (!this.maskPixels || this.maskPixels.width !== field.cols || this.maskPixels.height !== field.rows) this.maskPixels = mask.createImageData(field.cols, field.rows);
      for (let pass = 1; pass <= 2; pass++) {
        const bytes = this.maskPixels.data;
        for (let i = 0; i < field.values.length; i++) {
          const q = field.values[i], lo = pass === 1 ? s.peripheral : s.middle, hi = pass === 1 ? s.middle : s.high;
          bytes[i * 4] = bytes[i * 4 + 1] = bytes[i * 4 + 2] = 255;
          bytes[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, (q - lo) / Math.max(1e-9, hi - lo))));
        }
        mask.putImageData(this.maskPixels, 0, 0);
        layer.setTransform(1, 0, 0, 1, 0, 0); layer.globalCompositeOperation = 'source-over'; layer.clearRect(0, 0, w, h);
        layer.imageSmoothingEnabled = false; layer.drawImage(this.buffers[pass], 0, 0, w, h);
        layer.globalCompositeOperation = 'destination-in'; layer.imageSmoothingEnabled = !!s.smooth; layer.drawImage(this.mask, 0, 0, field.cols * field.step, field.rows * field.step);
        layer.globalCompositeOperation = 'source-over'; ctx.drawImage(this.layer, 0, 0);
      }
    }
    if (decorate && s.geometry !== 'uniform') this.decorate(ctx, field, focus, state, regions);
    // Exact HUD restoration avoids relying on the mask-grid approximation around text edges.
    if (s.protectHud) for (const r of state.hud) ctx.drawImage(source, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
    return { ...field, processingMs: performance.now() - start };
  }
  decorate(ctx, field, focus, state, regions = state.regions) {
    const s = field.settings, w = field.width, h = field.height, unit = Math.min(w, h), x = focus.x * w, y = focus.y * h;
    ctx.save();
    if (s.heatmap) {
      resizeCanvas(this.heat, field.cols, field.rows); const heat = this.heat.getContext('2d');
      if (!this.heatPixels || this.heatPixels.width !== field.cols || this.heatPixels.height !== field.rows) this.heatPixels = heat.createImageData(field.cols, field.rows);
      const data = this.heatPixels.data;
      for (let i = 0; i < field.values.length; i++) {
        const q = field.values[i], high = q >= (s.high + s.middle) / 2, middle = q >= (s.middle + s.peripheral) / 2;
        data[i * 4] = high ? 40 : middle ? 245 : 40;
        data[i * 4 + 1] = middle ? 220 : 75; data[i * 4 + 2] = high ? 220 : middle ? 60 : 180; data[i * 4 + 3] = 105;
      }
      heat.putImageData(this.heatPixels, 0, 0); ctx.imageSmoothingEnabled = !!s.smooth; ctx.drawImage(this.heat, 0, 0, field.cols * field.step, field.rows * field.step);
    }
    ctx.lineWidth = Math.max(2, w / 500); ctx.strokeStyle = '#66f4e8'; ctx.setLineDash([w / 85, w / 120]);
    if (s.boundaries && s.geometry === 'radial') {
      for (const radius of [s.inner, s.outer]) { ctx.beginPath(); ctx.arc(x, y, radius * unit, 0, Math.PI * 2); ctx.stroke(); }
    } else if (s.boundaries && s.geometry.includes('vertical')) {
      const ys = s.geometry === 'vertical' ? [s.top * h, (s.top + s.middleCoverage) * h]
        : [y - (s.bottom + s.middleCoverage) * h / 2, y - s.bottom * h / 2, y + s.bottom * h / 2, y + (s.bottom + s.middleCoverage) * h / 2];
      for (const yy of ys) { if (yy < 0 || yy > h) continue; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(w, yy); ctx.stroke(); }
    } else if (s.boundaries && ['directional', 'gameplay-aware'].includes(s.geometry)) {
      const bottom = y - s.forwardOffset * h;
      ctx.strokeRect(x - s.corridorWidth * w / 2, bottom - s.corridorLength * h, s.corridorWidth * w, s.corridorLength * h);
      if (s.geometry === 'gameplay-aware') for (const r of regions) { ctx.globalAlpha = r.weight; ctx.beginPath(); ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2); ctx.stroke(); }
    }
    ctx.globalAlpha = 1; ctx.setLineDash([]);
    if (s.marker && s.geometry !== 'uniform') { ctx.strokeStyle = '#ffca67'; ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.lineTo(x + 15, y); ctx.moveTo(x, y - 15); ctx.lineTo(x, y + 15); ctx.stroke(); }
    ctx.restore();
  }
  destroy() { for (const c of [...this.buffers, this.layer, this.mask, this.heat]) { c.width = c.height = 1; } this.values = null; }
}
