const ids = new WeakMap(); let nextId = 1;
export function objectId(object) { if (!ids.has(object)) ids.set(object, nextId++); return ids.get(object); }
export function physicalBounds(object, scene, width, height, padding = 0) {
  if (!object.getBounds) return null;
  const b = object.getBounds(), c = scene.cameras.main, m = c.matrix;
  const sx = width / scene.scale.width, sy = height / scene.scale.height;
  const scrollX = c.scrollX * (object.scrollFactorX ?? 1), scrollY = c.scrollY * (object.scrollFactorY ?? 1);
  const points = [[b.x, b.y], [b.right, b.y], [b.x, b.bottom], [b.right, b.bottom]].map(([x, y]) => ({
    x: (m.a * (x - scrollX) + m.c * (y - scrollY) + m.e) * sx,
    y: (m.b * (x - scrollX) + m.d * (y - scrollY) + m.f) * sy,
  }));
  const x = Math.max(0, Math.min(...points.map(p => p.x)) - padding), y = Math.max(0, Math.min(...points.map(p => p.y)) - padding);
  const right = Math.min(width, Math.max(...points.map(p => p.x)) + padding), bottom = Math.min(height, Math.max(...points.map(p => p.y)) + padding);
  return right > x && bottom > y ? { x, y, w: right - x, h: bottom - y } : null;
}
export function readSceneState(scene, canvas, padding = 12) {
  const width = canvas.width, height = canvas.height, objects = [], hud = [], regions = [];
  let player = null;
  for (const o of scene.children.list) {
    if (!o.active || !o.visible || o.alpha === 0) continue;
    const name = o.constructor.name, key = o.texture?.key || '', custom = o.getData?.('labType');
    let type = name === 'Player' ? 'player' : name.endsWith('Enemy') || custom === 'enemy' ? 'enemy'
      : key === 'bullet' || custom === 'projectile' ? 'projectile'
      : name === 'Lives' || name === 'Score' || o.type === 'Text' || custom === 'hud' ? 'hud'
      : o.depth >= 9 || /destroy/.test(key) ? 'effect' : null;
    if (!type) continue;
    const bounds = physicalBounds(o, scene, width, height, type === 'hud' ? 6 : padding);
    if (!bounds) continue;
    const x = bounds.x + bounds.w / 2, y = bounds.y + bounds.h / 2;
    const vx = (o.body?.velocity.x || o.getData?.('labVx') || 0) * width / scene.scale.width, vy = (o.body?.velocity.y || o.getData?.('labVy') || 0) * height / scene.scale.height;
    const item = { id: objectId(o), type, bounds, x, y, vx, vy, health: o.healthComponent?.life ?? null };
    objects.push(item);
    if (type === 'player') player = item;
    if (type === 'hud') hud.push(bounds);
  }
  for (const o of objects) {
    if (o.type === 'hud') continue;
    const distance = player ? Math.hypot(o.x - player.x, o.y - player.y) / height : .5;
    const incoming = o.type === 'projectile' && o.vy > 0;
    const weight = o.type === 'player' || incoming ? 1 : o.type === 'effect' ? .65 : Math.max(.45, 1 - distance * .6);
    regions.push({ id: o.id, x: o.x, y: o.y,
      radius: Math.hypot(o.bounds.w, o.bounds.h) / 2 + Math.min(width, height) * (incoming ? .035 : .02), weight });
  }
  return { width, height, logicalWidth: scene.scale.width, logicalHeight: scene.scale.height, player, objects, hud, regions,
    scene: scene.sys.settings.key, shootingDirection: { x: 0, y: -1 } };
}
