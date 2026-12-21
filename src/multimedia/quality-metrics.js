export function qualityMetrics(original, decoded, mask) {
  if (original.length !== decoded.length || original.length % 4) throw new Error('RGBA dimensions differ');
  if (mask && mask.length !== original.length / 4) throw new Error('Mask dimensions differ');
  const errors = [0, 0, 0, 0], counts = [0, 0, 0, 0];
  for (let p = 0, i = 0; i < original.length; p++, i += 4) {
    let error = 0; for (let c = 0; c < 3; c++) error += (original[i + c] - decoded[i + c]) ** 2;
    errors[0] += error; counts[0] += 3;
    if (mask) { const group = mask[p] === 2 ? 1 : mask[p] === 1 ? 2 : 3; errors[group] += error; counts[group] += 3; }
  }
  const metric = i => ({ components: counts[i], mse: counts[i] ? errors[i] / counts[i] : null,
    psnr: !counts[i] ? null : errors[i] === 0 ? Infinity : 10 * Math.log10(255 ** 2 / (errors[i] / counts[i])) });
  return { global: metric(0), high: metric(1), medium: metric(2), background: metric(3) };
}
export function statistics(values) {
  if (!values.length) return { count: 0, mean: null, median: null, p95: null, min: null, max: null, fps: null };
  const sorted = [...values].sort((a, b) => a - b), mean = values.reduce((a, b) => a + b, 0) / values.length;
  const n = sorted.length;
  return { count: n, mean, median: n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2,
    p95: sorted[Math.ceil(n * .95) - 1], min: sorted[0], max: sorted[n - 1], fps: 1000 / mean };
}
