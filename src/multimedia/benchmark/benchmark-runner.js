import { GEOMETRIES } from '../foveated/resolution-zones.js';
import { statistics } from '../quality-metrics.js';
import { makeCanvas } from '../frame-capture.js';

const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
export async function benchmark(renderer, source, state, settings, focus, { warmup = 2, seconds = 10, trials = 3, signal, progress = () => {}, stress = false } = {}) {
  const target = makeCanvas(source.width, source.height), results = [];
  try {
    for (const geometry of GEOMETRIES) for (let trial = 1; trial <= trials; trial++) {
      const times = [], intervals = []; let estimate, last = null;
      progress(`${geometry} · trial ${trial}/${trials} · warm-up ${warmup}s, measurement ${seconds}s`);
      const start = performance.now(), end = start + (warmup + seconds) * 1000;
      while (performance.now() < end) {
        if (signal?.aborted) throw new DOMException('Benchmark cancelled', 'AbortError');
        await frame();
        if (signal?.aborted) throw new DOMException('Benchmark cancelled', 'AbortError');
        const now = performance.now(), cpuStart = performance.now();
        estimate = renderer.render(source, target, { ...settings, geometry, heatmap: false, marker: false, boundaries: false }, focus, state, state.regions, false);
        if (stress) { let sum = 0; for (let k = 0; k < 150000; k++) sum += Math.sin(k); target.stressChecksum = sum; }
        const cpu = performance.now() - cpuStart;
        if (now - start >= warmup * 1000) { times.push(cpu); if (last !== null) intervals.push(now - last); }
        last = now;
      }
      results.push({ geometry, trial, cpu: statistics(times), interval: statistics(intervals), theoretical: { samples: estimate.samples, reduction: estimate.reduction },
        width: source.width, height: source.height, warmup, seconds, stress,
        pipeline: 'Frozen current-asset frame → Canvas post-process → composite. Original scene render excluded; not GPU timing.' });
    }
    return results;
  } finally { target.width = target.height = 1; }
}
export function exportJson(value) {
  return JSON.stringify(value, (key, item) => item === Infinity ? 'Infinity' : item === -Infinity ? '-Infinity' : item, 2);
}
export function toCsv(rows) {
  if (!rows.length) return '';
  const keys = Object.keys(rows[0]), cell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return [keys.map(cell).join(','), ...rows.map(row => keys.map(key => cell(row[key])).join(','))].join('\r\n');
}
