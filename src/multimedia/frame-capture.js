export function makeCanvas(width = 1, height = 1) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; return canvas;
}
export function resizeCanvas(canvas, width, height) {
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  return canvas;
}
export function copyFrame(source, target = makeCanvas()) {
  resizeCanvas(target, source.width, source.height);
  const ctx = target.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(source, 0, 0); ctx.globalCompositeOperation = 'source-over'; return target;
}
export function encodeImage(canvas, type = 'image/jpeg', quality = .5) {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== type) reject(new Error(`${type} encoding is unavailable`)); else resolve(blob);
  }, type, quality));
}
export async function decodeImage(blob) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(blob); } catch { /* Image fallback also works in older browsers. */ }
  }
  const url = URL.createObjectURL(blob);
  try { const image = new Image(); image.src = url; await image.decode(); return image; }
  finally { URL.revokeObjectURL(url); }
}
export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  link.href = url; link.download = name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
