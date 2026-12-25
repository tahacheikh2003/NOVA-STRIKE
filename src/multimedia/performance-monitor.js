import { frameMetrics } from '../performance/metrics.js';
import { statistics } from './quality-metrics.js';
export class PerformanceMonitor {
  constructor(limit = 600) { this.limit = limit; this.reset(); }
  reset() { this.intervals = []; this.renderTimes = []; this.processing = []; this.last = null; }
  frame(now) { if (this.last !== null && now > this.last) this.push(this.intervals, now - this.last); this.last = now; }
  push(list, value) { if (Number.isFinite(value)) { list.push(value); if (list.length > this.limit) list.shift(); } }
  snapshot() { return { frame: frameMetrics(this.intervals), sceneCpu: statistics(this.renderTimes), processingCpu: statistics(this.processing) }; }
}
