import { makeCanvas, encodeImage, decodeImage } from '../frame-capture.js';
import { qualityMetrics } from '../quality-metrics.js';
import { encodeTiles, decodePackage } from './tile-encoder.js';

async function uniform(source, quality) {
  const start = performance.now(), blob = await encodeImage(source, 'image/jpeg', quality);
  return { blob, quality, encodeMs: performance.now() - start, kind: 'uniform' };
}
async function reconstruct(encoded) {
  if (encoded.kind !== 'uniform') return decodePackage(encoded.blob);
  const start = performance.now(), image = await decodeImage(encoded.blob), canvas = makeCanvas(image.width, image.height);
  try { canvas.getContext('2d').drawImage(image, 0, 0); } finally { image.close?.(); }
  return { canvas, decodeMs: performance.now() - start };
}
export async function searchBytes(encode, target, { iterations = 6, tolerance = .05, signal } = {}) {
  let lo = .02, hi = 1, best = null;
  for (let i = 0; i < iterations + 2; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const q = i === 0 ? lo : i === 1 ? hi : (lo + hi) / 2, result = await encode(q);
    const deviation = (result.blob.size - target) / target;
    if (!best || Math.abs(deviation) < Math.abs(best.deviation)) best = { ...result, deviation, matched: Math.abs(deviation) <= tolerance };
    if (best.matched) break;
    if (i >= 2) { if (deviation > 0) hi = q; else lo = q; }
  }
  return best;
}
export async function runCompression(source, importance, options, progress = () => {}) {
  const started = performance.now(), { signal, tileSize = 128, qualities = [.15, .6, .95], quality = .5, mode = 'settings', target = 100 * 1024, tolerance = .05 } = options;
  const original = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, source.width, source.height).data;
  const png = await encodeImage(source, 'image/png');
  const encode = async (kind, q) => {
    progress(`Encoding ${kind} · q ${q.toFixed(3)} …`);
    if (kind === 'uniform') return uniform(source, q);
    return { ...await encodeTiles(source, importance, { tileSize, signal, qualities: kind === 'roi' ? [Math.min(q, qualities[1]), qualities[1], qualities[2]] : qualities, uniform: kind === 'tiled' ? q : null,
      progress: (done, total) => progress(`Encoding ${kind}: tile ${done}/${total} · q ${q.toFixed(3)} …`) }), kind };
  };
  let roi, single, tiled;
  if (mode === 'budget') {
    single = await searchBytes(q => encode('uniform', q), target, { signal, tolerance });
    tiled = await searchBytes(q => encode('tiled', q), target, { signal, tolerance });
    roi = await searchBytes(q => encode('roi', q), target, { signal, tolerance });
  } else {
    roi = await encode('roi', qualities[0]);
    single = await encode('uniform', quality); tiled = await encode('tiled', quality);
  }
  const evaluate = async encoded => {
    progress(`Decoding ${encoded.kind} and measuring current-frame RGB errors …`);
    const decoded = await reconstruct(encoded), pixels = decoded.canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, source.width, source.height).data;
    return { ...encoded, ...decoded, metrics: qualityMetrics(original, pixels, importance.mask), bytes: encoded.blob.size,
      rawRgbBytes: source.width * source.height * 3, pngBytes: png.size, pngRatio: png.size / encoded.blob.size,
      rawRgbRatio: source.width * source.height * 3 / encoded.blob.size, pngReduction: 100 * (1 - encoded.blob.size / png.size) };
  };
  let roiResult = await evaluate(roi), uniformResult, tiledResult;
  if (mode === 'roi-psnr') {
    const targetPsnr = roiResult.metrics.high.psnr;
    if (targetPsnr === null || !Number.isFinite(targetPsnr)) throw new Error('A finite high-priority ROI PSNR is needed for a quality-matched comparison');
    const match = async kind => {
      let lo = .02, hi = 1, best;
      for (let i = 0; i < 7; i++) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const q = (lo + hi) / 2, value = await evaluate(await encode(kind, q));
        value.psnrDeviation = value.metrics.high.psnr - targetPsnr;
        value.matched = Math.abs(value.psnrDeviation) <= .5;
        if (!best || Math.abs(value.psnrDeviation) < Math.abs(best.psnrDeviation)) {
          if (best) best.canvas.width = best.canvas.height = 1;
          best = value;
        } else value.canvas.width = value.canvas.height = 1;
        if (best.matched) break;
        if (value.psnrDeviation > 0) hi = q; else lo = q;
      }
      return best;
    };
    uniformResult = await match('uniform'); tiledResult = await match('tiled'); roiResult.matched = true;
  } else { uniformResult = await evaluate(single); tiledResult = await evaluate(tiled); }
  progress('Comparison complete. All methods used the same captured frame and semantic masks.');
  return { rows: [uniformResult, tiledResult, roiResult], png, importance,
    rawRgbBytes: source.width * source.height * 3, elapsedMs: performance.now() - started,
    mode, target, tolerance, targetRoiPsnr: roiResult.metrics.high.psnr, width: source.width, height: source.height };
}
