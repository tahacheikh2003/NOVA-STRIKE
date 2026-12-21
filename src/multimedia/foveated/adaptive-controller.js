import { clamp } from './resolution-zones.js';
export class AdaptiveController {
  constructor() { this.reset(); }
  reset() { this.ema = null; this.high = 0; this.low = 0; this.lastChange = -Infinity; this.action = 'Stable'; }
  update(ms, now, settings) {
    this.ema = this.ema === null ? ms : this.ema * .9 + ms * .1;
    this.high = this.ema > settings.targetMs * 1.18 ? this.high + 1 : 0;
    this.low = this.ema < settings.targetMs * 1.03 ? this.low + 1 : 0;
    if (now - this.lastChange < 2000) return settings;
    let direction = this.high >= 20 ? -1 : this.low >= 60 ? 1 : 0;
    if (!direction) return settings;
    const next = { ...settings,
      inner: clamp(settings.inner + direction * .01, settings.minInner, settings.maxInner),
      peripheral: clamp(settings.peripheral + direction * .025, settings.minPeripheral, Math.min(settings.middle, settings.maxPeripheral)),
    };
    this.action = direction < 0 ? 'Reducing quality budget' : 'Restoring quality budget';
    this.lastChange = now; this.high = this.low = 0;
    return next;
  }
}
