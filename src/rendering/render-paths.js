// Optional full-quality Canvas optimization. No source assets, physics or animations change.
export class RenderPaths {
  constructor(game) {
    this.game = game; this.mode = 'optimized'; this.records = new Map();
    this.prepare = (scene, camera) => this.attach(scene, camera);
    const ready = () => game.renderer.on('render', this.prepare);
    if (game.renderer) ready(); else game.events.once('ready', ready);
    game.events.once('destroy', () => this.destroy());
  }
  setMode(mode) { this.mode = mode === 'optimized' ? mode : 'baseline'; }
  attach(scene, camera) {
    if (!['GameScene','LabDemoScene','RenderBenchmarkScene'].includes(scene.sys.settings.key)) return;
    const backgrounds = scene.children.list.slice(0, 3);
    if (!backgrounds.every((o,i) => o.texture?.key === 'bg' + (i+1))) return;
    let record = this.records.get(scene);
    if (record && record.sources[0] !== backgrounds[0]) { this.release(scene); record = null; }
    if (!record) {
      const canvas = document.createElement('canvas');
      record = { sources: backgrounds, originals: backgrounds.map(o=>o.renderCanvas), canvas, signature: null, rebuilds: 0, hits: 0 };
      this.records.set(scene, record);
      backgrounds.forEach((object,index) => {
        object.renderCanvas = (renderer, sprite, cam, parent) => {
          // Fall back for unsupported camera/object states instead of changing their appearance.
          const supported = this.mode === 'optimized' && !parent && cam.alpha === 1 && cam.x===0 && cam.y===0 && cam.width===this.game.scale.width && cam.height===this.game.scale.height && cam.backgroundColor.color===0 && this.game.config.backgroundColor.color===0 && !cam.renderToTexture && !cam.mask && !cam.scrollX && !cam.scrollY && cam.zoom === 1 && !cam.rotation && backgrounds.every(o=>o.visible && o.alpha===.7 && !o.mask && !o.isCropped && !o.flipX && !o.flipY && o.blendMode===0);
          if (!supported) return record.originals[index].call(object,renderer,sprite,cam,parent);
          cam.addToRenderList(sprite);
          if (index) return;
          const w=this.game.canvas.width,h=this.game.canvas.height,m=cam.matrix;
          const signature=[w,h,m.a,m.b,m.c,m.d,m.e,m.f,...backgrounds.flatMap(o=>[o.frame.name,o.x,o.y,o.rotation,o.scaleX,o.scaleY,o.displayOriginX,o.displayOriginY])].join(',');
          if (record.signature !== signature) {
            if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;
            const ctx=canvas.getContext('2d'),previous=renderer.currentContext;
            ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
            renderer.currentContext=ctx;
            try { for(const bg of backgrounds) renderer.batchSprite(bg,bg.frame,cam); }
            finally { renderer.currentContext=previous; }
            record.signature=signature;record.rebuilds++;
          } else record.hits++;
          const ctx=renderer.currentContext;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(canvas,0,0);ctx.restore();
        };
      });
      scene.events.once('shutdown',()=>this.release(scene));
    }
  }
  release(scene) { const r=this.records.get(scene);if(!r)return;r.sources.forEach((o,i)=>{o.renderCanvas=r.originals[i];});r.canvas.width=r.canvas.height=1;this.records.delete(scene); }
  destroy() { this.game.renderer?.off('render',this.prepare);for(const scene of this.records.keys())this.release(scene); }
}
