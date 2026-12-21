import { makeCanvas, resizeCanvas, encodeImage, decodeImage } from '../frame-capture.js';
import { partitionTiles } from './importance-map.js';
const MAGIC = new TextEncoder().encode('NSROI001');
export async function encodeTiles(source, importance, { tileSize = 128, qualities = [.15, .6, .95], signal, uniform = null, progress = () => {} } = {}) {
  const start = performance.now(), partition = partitionTiles(source.width, source.height, tileSize, importance.mask);
  const payloads = [], records = [], buffers = Array.from({ length: Math.min(4, partition.tiles.length) }, () => makeCanvas());
  let next = 0, done = 0, failure;
  try {
    const results = await Promise.allSettled(buffers.map(async canvas => {
      while (next < partition.tiles.length) {
        if (failure) throw failure;
        if (signal?.aborted) throw new DOMException('Experiment cancelled', 'AbortError');
        const i = next++, tile = partition.tiles[i]; resizeCanvas(canvas, tile.w, tile.h);
        try {
          canvas.getContext('2d').drawImage(source, tile.x, tile.y, tile.w, tile.h, 0, 0, tile.w, tile.h);
          const quality = uniform ?? qualities[tile.priority], blob = await encodeImage(canvas, 'image/jpeg', quality);
          payloads[i] = blob; records[i] = { ...tile, quality, bytes: blob.size }; done++;
          if (done === 1 || done % 16 === 0 || done === partition.tiles.length) progress(done, partition.tiles.length);
        } catch (error) { failure = error; throw error; }
      }
    }));
    const rejected = results.find(result => result.status === 'rejected'); if (rejected) throw rejected.reason;
  } finally { buffers.forEach(canvas => { canvas.width = canvas.height = 1; }); }
  const metadata = new TextEncoder().encode(JSON.stringify({ version: 1, width: source.width, height: source.height, tileSize, records }));
  const prefix = new Uint8Array(12); prefix.set(MAGIC); new DataView(prefix.buffer).setUint32(8, metadata.length, true);
  const blob = new Blob([prefix, metadata, ...payloads], { type: 'application/x-nova-roi' });
  return { blob, encodeMs: performance.now() - start, payloadBytes: payloads.reduce((n, b) => n + b.size, 0), metadataBytes: 12 + metadata.length,
    partition, qualities: [...qualities], uniform };
}
export async function decodePackage(input, { signal } = {}) {
  const start = performance.now(), buffer = input instanceof ArrayBuffer ? input : await input.arrayBuffer();
  if (buffer.byteLength < 12 || new TextDecoder().decode(new Uint8Array(buffer, 0, 8)) !== 'NSROI001') throw new Error('Invalid ROI package');
  const length = new DataView(buffer).getUint32(8, true);
  if (length > buffer.byteLength - 12) throw new Error('Truncated ROI metadata');
  const metadata = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 12, length)));
  const { width, height, tileSize, records, version } = metadata;
  if (version !== 1 || !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 || width * height > 33554432
    || !Number.isInteger(tileSize) || tileSize <= 0 || !Array.isArray(records)) throw new Error('Unsupported ROI metadata');
  const expected = partitionTiles(width, height, tileSize, new Uint8Array(width * height)).tiles;
  if (records.length !== expected.length) throw new Error('Missing ROI tiles');
  const canvas = makeCanvas(width, height), ctx = canvas.getContext('2d'); let offset = 12 + length;
  for (let i = 0; i < records.length; i++) {
    if (signal?.aborted) { canvas.width = canvas.height = 1; throw new DOMException('Decode cancelled', 'AbortError'); }
    const r = records[i], e = expected[i];
    if (['x', 'y', 'w', 'h'].some(k => r[k] !== e[k]) || !Number.isInteger(r.bytes) || r.bytes <= 0 || offset + r.bytes > buffer.byteLength) throw new Error('Invalid ROI tile');
    const image = await decodeImage(new Blob([buffer.slice(offset, offset + r.bytes)], { type: 'image/jpeg' }));
    try { if (image.width !== r.w || image.height !== r.h) throw new Error('ROI payload dimensions differ'); ctx.drawImage(image, r.x, r.y); }
    finally { image.close?.(); }
    offset += r.bytes;
  }
  if (offset !== buffer.byteLength) throw new Error('Unexpected ROI package bytes');
  return { canvas, metadata, decodeMs: performance.now() - start };
}
