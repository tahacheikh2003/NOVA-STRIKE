import Phaser from '../lib/phaser.js';
import { makeCanvas, copyFrame, encodeImage, downloadBlob } from './frame-capture.js';
import { readSceneState } from './scene-state.js';
import { DEFAULTS, normalizeSettings } from './foveated/resolution-zones.js';
import { resolveFocus, pointerFocus, TemporalRegions } from './foveated/focus-controller.js';
import { AdaptiveController } from './foveated/adaptive-controller.js';
import { FoveatedRenderer } from './foveated/foveated-renderer.js';
import { PerformanceMonitor } from './performance-monitor.js';
import { semanticRegions, buildImportanceMap } from './roi/importance-map.js';
import { runCompression } from './roi/comparison-runner.js';
import { decodePackage } from './roi/tile-encoder.js';
import { benchmark, exportJson, toCsv } from './benchmark/benchmark-runner.js';
import { AdvancedLab } from './ui/advanced-lab.js';
import { LabDemoScene } from './lab-demo-scene.js';

export class ExperimentManager {
  constructor(game) {
    this.game = game; this.settings = { ...DEFAULTS }; this.mouse = { x: .5, y: .5 };
    this.monitor = new PerformanceMonitor(); this.temporal = new TemporalRegions(); this.adaptive = new AdaptiveController();
    this.source = makeCanvas(); this.roiSource = makeCanvas(); this.isOpen = false; this.previewHz = 10;
    this.frameId = 0; this.job = 0; this.lastPreview = 0; this.frozen = false; this.dirty = true; this.demoStep = -1;
    this.history = { radius: [], samples: [] }; this.benchResults = []; this.pulses = []; this.previousProjectiles = new Set();
    this.beforeRender = () => { this.renderStart = performance.now(); this.monitor.frame(this.renderStart); };
    this.afterRender = () => {
      const now = performance.now(); this.monitor.push(this.monitor.renderTimes, now - (this.renderStart || now));
      if (!this.isOpen || this.benchmarking || this.encoding || this.frozen && !this.dirty || now - this.lastPreview < 1000 / this.previewHz && !this.dirty) return;
      this.update(now);
    };
    this.key = event => {
      if (event.code === 'KeyL' && !event.repeat && !event.target.closest?.('input,select,textarea')) {
        event.preventDefault();
        if (this.isOpen && this.ui.expandedGeometry) this.returnToNormalGame();
        else this.isOpen ? this.close() : this.open();
      }
    };
    this.launch = document.createElement('button'); this.launch.id = 'advanced-lab-launch'; this.launch.textContent = 'Foveation & ROI Labs';
    this.launch.addEventListener('click', () => this.open()); document.body.append(this.launch);
    document.addEventListener('keydown', this.key);
    const attach = () => {
      this.game.events.on(Phaser.Core.Events.PRE_RENDER, this.beforeRender);
      this.game.renderer.on(Phaser.Renderer.Events.POST_RENDER, this.afterRender);
      this.game.scene.add('LabDemoScene', LabDemoScene, false);
    };
    if (game.renderer) attach(); else game.events.once(Phaser.Core.Events.READY, attach);
    game.events.once(Phaser.Core.Events.DESTROY, () => this.destroy());
  }
  currentScene() {
    for (const key of ['LabDemoScene', 'GameScene']) {
      const scene = this.game.scene.keys[key];
      if (scene?.sys.settings.visible && (scene.sys.isActive() || scene.sys.isPaused())) return scene;
    }
    return null;
  }
  open() {
    if (this.isOpen) return;
    this.game.performanceBenchmark?.close();
    this.isOpen = true; this.frozen = false; this.dirty = true; this.monitor.reset(); this.temporal.reset(); this.adaptive.reset();
    this.renderer = new FoveatedRenderer(); this.ui = new AdvancedLab(this); this.launch.hidden = true;
    if (!this.currentScene()) this.startDemo();
  }
  close() {
    if (!this.isOpen) return;
    this.cancel(); this.restoreBenchmark?.(); this.exitDemo(); this.isOpen = false;
    this.ui.destroy(); this.ui = null; this.renderer.destroy(); this.renderer = null;
    this.source.width = this.source.height = this.roiSource.width = this.roiSource.height = 1;
    this.state = this.roiState = null; this.clearCompression(); this.temporal.reset(); this.pulses = [];
    this.previousProjectiles.clear(); this.previousHealth = null; this.launch.hidden = false;
  }
  returnToNormalGame() {
    const existingGame = this.demoActive ? this.demoPrevious?.scene.sys.settings.key === 'GameScene' : this.currentScene()?.sys.settings.key === 'GameScene';
    // Starting normal play replaces the menu instead of scheduling it to resume after close.
    if (!existingGame && this.demoActive) this.demoPrevious = null;
    this.close();
    if (!existingGame) { this.game.scene.stop('MenuScene'); this.game.scene.start('GameScene'); }
  }
  startDemo() {
    if (this.demoActive) return;
    const previous = this.currentScene() || this.game.scene.keys.MenuScene;
    this.demoPrevious = previous ? { scene: previous, visible: previous.sys.settings.visible, active: previous.sys.isActive(), paused: previous.sys.isPaused(), sleeping: previous.sys.isSleeping() } : null;
    if (previous) { previous.input.keyboard?.resetKeys(); if (previous.sys.isActive()) previous.scene.pause(); previous.scene.setVisible(false); }
    this.game.scene.start('LabDemoScene'); this.demoActive = true; this.demoStep = 0;
    this.frozen = false; this.temporal.reset(); this.ui?.status('Controlled deterministic scenario. Arrow keys and Space remain playable; no collisions or game-over interruption in this isolated demo. Normal game difficulty is unchanged.');
    this.ui?.$('[data-demo-step]').replaceChildren(document.createTextNode('Lab walkthrough 1/4 · Original method'));
  }
  exitDemo() {
    if (!this.demoActive) return;
    this.game.scene.stop('LabDemoScene'); this.demoActive = false;
    const previous = this.demoPrevious;
    if (previous) {
      previous.scene.scene.setVisible(previous.visible);
      previous.scene.input.keyboard?.resetKeys();
      if (previous.active) previous.scene.scene.resume();
    }
    this.demoPrevious = null; this.temporal.reset();
  }
  pointer(event, canvas) { this.mouse = pointerFocus(event, canvas); this.dirty = true; }
  setSettings(patch) { this.settings = normalizeSettings({ ...this.settings, ...patch }); this.dirty = true; }
  update(now) {
    const dt = this.lastPreview ? now - this.lastPreview : 100; this.lastPreview = now;
    const scene = this.currentScene();
    if (!scene && !this.state) return;
    if (!this.frozen && scene) {
      copyFrame(this.game.canvas, this.source); const state = readSceneState(scene, this.source);
      if (this.state?.scene !== state.scene || this.state?.width !== state.width || this.state?.height !== state.height) this.temporal.reset();
      const player = state.player;
      if (player && this.previousHealth != null && player.health < this.previousHealth) this.pulses.push({ id: 'health-event', x: player.x, y: player.y, radius: state.width * .14, weight: 1, expires: now + 650 });
      this.previousHealth = player?.health ?? null;
      const projectiles = state.objects.filter(o => o.type === 'projectile');
      if (player && projectiles.some(o => !this.previousProjectiles.has(o.id) && o.vy < 0)) this.pulses.push({ id: 'shoot-event', x: player.x, y: player.y - state.height * .07, radius: state.width * .08, weight: .9, expires: now + 300 });
      this.previousProjectiles = new Set(projectiles.map(o => o.id)); this.pulses = this.pulses.filter(p => p.expires > now);
      state.regions = this.temporal.update([...state.regions, ...this.pulses], dt, this.settings.temporalMs);
      this.state = state; this.frameId++;
    }
    if (!this.state) return;
    if (this.settings.tracking === 'adaptive') {
      const intervals = this.monitor.intervals;
      this.settings = normalizeSettings(this.adaptive.update(intervals.at(-1) || this.settings.targetMs, now, this.settings)); this.ui.sync(this.settings);
    }
    this.focus = resolveFocus(this.settings.tracking, this.state, this.mouse, this.settings.prediction);
    const totalStart = performance.now();
    if (this.ui.tab === 'foveation') {
      for (const [geometry, target] of this.ui.outputs) {
        if (this.ui.expandedGeometry && geometry !== this.ui.expandedGeometry) continue;
        const result = this.renderer.render(this.source, target, { ...this.settings, geometry }, this.focus, this.state);
        this.ui.modeStat(geometry, result); if (geometry === this.settings.geometry || geometry === this.ui.expandedGeometry) this.lastEstimate = result;
      }
      this.monitor.push(this.monitor.processing, performance.now() - totalStart);
    }
    this.history.radius.push(this.settings.inner); this.history.samples.push(this.lastEstimate?.samples || this.source.width * this.source.height);
    for (const list of Object.values(this.history)) if (list.length > 120) list.shift();
    if (!this.lastMetricsUi || now - this.lastMetricsUi >= 250) { this.lastMetricsUi = now; this.ui.liveMetrics(this.monitor.snapshot(), this.settings, this.adaptive, this.frameId, this.state); }
    if (this.ui.tab === 'benchmark') {
      this.ui.chart('interval', this.monitor.intervals.slice(-120)); this.ui.chart('fps', this.monitor.intervals.slice(-120).map(v => 1000 / v));
      this.ui.chart('radius', this.history.radius); this.ui.chart('samples', this.history.samples);
    }
    this.dirty = false;
  }
  cancel() { this.task?.abort(); this.task = null; this.job++; this.restoreBenchmark?.(); this.restoreBenchmark = null; this.restoreEncoding?.(); this.restoreEncoding = null; }
  suspendSnapshotScene() {
    const scene = this.currentScene(), active = scene?.sys.isActive(), visible = scene?.sys.settings.visible;
    let restored = false; this.encoding = true;
    const restore = () => {
      if (restored) return; restored = true; this.encoding = false;
      if (scene) { scene.scene.setVisible(visible); scene.input.keyboard?.resetKeys(); if (active) scene.scene.resume(); }
      this.monitor.reset(); this.dirty = true;
    };
    this.restoreEncoding = restore;
    if (scene) { scene.input.keyboard?.resetKeys(); if (active) scene.scene.pause(); scene.scene.setVisible(false); }
    return restore;
  }
  clearCompression() {
    this.compression?.rows.forEach(row => { row.canvas.width = row.canvas.height = 1; });
    this.compression = null;
  }
  captureROI() {
    if (!this.state || this.source.width < 2) throw new Error('Wait for a clean game frame first');
    this.cancel(); copyFrame(this.source, this.roiSource); this.roiState = structuredClone(this.state); this.roiFrameId = this.frameId;
    this.clearCompression(); this.ui.captured(this.roiSource, this.roiFrameId);
  }
  async compress() {
    if (!this.roiState) this.captureROI();
    this.cancel(); const job = this.job, task = new AbortController(); this.task = task;
    const source = copyFrame(this.roiSource), options = this.ui.roiOptions();
    const restore = this.suspendSnapshotScene();
    const manual = this.manual || { x: source.width * .3, y: source.height * .55, w: source.width * .4, h: source.height * .3 };
    const importance = buildImportanceMap(source.width, source.height, semanticRegions(this.roiState, options.strategy, manual, options.padding));
    try {
      const result = await runCompression(source, importance, { ...options, signal: task.signal }, text => { if (this.isOpen && this.job === job) this.ui.status(text); });
      if (task.signal.aborted || this.job !== job || !this.isOpen) { result.rows.forEach(row => { row.canvas.width = row.canvas.height = 1; }); return; }
      this.clearCompression(); this.compression = result; this.ui.showCompression(result); this.task = null;
    } finally { restore(); if (this.restoreEncoding === restore) this.restoreEncoding = null; source.width = source.height = 1; }
  }
  async runBenchmark(quick = false) {
    if (!this.state) throw new Error('Wait for a clean frame');
    this.cancel(); const job = this.job, task = new AbortController(); this.task = task;
    const source = copyFrame(this.source), state = structuredClone(this.state), settings = { ...this.settings }, focus = { ...this.focus };
    const benchRenderer = new FoveatedRenderer(); benchRenderer.optimized = this.renderer.optimized;
    const scene = this.currentScene(), active = scene?.sys.isActive(), visible = scene?.sys.settings.visible;
    let restored = false; this.benchmarking = true;
    const restore = () => {
      if (restored) return; restored = true; this.benchmarking = false;
      if (scene) { scene.scene.setVisible(visible); scene.input.keyboard?.resetKeys(); if (active) scene.scene.resume(); }
    };
    this.restoreBenchmark = restore;
    if (scene) { if (active) scene.scene.pause(); scene.scene.setVisible(false); }
    const bounded = (selector, lo, hi) => Math.max(lo, Math.min(hi, Number(this.ui.$(selector).value) || lo));
    const options = quick ? { warmup: .15, seconds: .5, trials: 1 } : { warmup: bounded('#bench-warmup',0,30), seconds: bounded('#bench-seconds',.1,120), trials: Math.round(bounded('#bench-trials',1,10)) };
    try {
      const rows = await benchmark(benchRenderer, source, state, settings, focus, { ...options, signal: task.signal, stress: this.ui.$('#bench-stress').checked,
        progress: text => { if (this.isOpen && this.job === job) this.ui.status(text); } });
      if (this.isOpen && this.job === job) {
        this.benchResults = rows; this.benchState = { frameId: this.frameId, state, focus, settings, options, processingPath: benchRenderer.optimized ? 'optimized' : 'baseline' };
        this.ui.showBenchmark(rows); this.ui.status('Measured benchmark complete. CPU compositing cost and theoretical sample reduction are reported separately.');
      }
    } finally { benchRenderer.destroy(); restore(); if (this.restoreBenchmark === restore) this.restoreBenchmark = null; source.width = source.height = 1; }
  }
  inventory() {
    return this.game.textures.getTextureKeys().filter(key => !key.startsWith('__') && this.game.textures.get(key).source.some(s => s.image?.currentSrc || s.image?.src)).map(key => {
      const texture = this.game.textures.get(key); return { key, frames: texture.getFrameNames().length,
        sources: texture.source.map(s => ({ width: s.width, height: s.height, resolution: s.resolution, url: s.image?.currentSrc || s.image?.src || null })) };
    });
  }
  results() {
    const rows = this.compression?.rows.map(r => ({ kind: r.kind, bytes: r.bytes, metadataBytes: r.metadataBytes ?? 0, payloadBytes: r.payloadBytes ?? r.bytes,
      encodeMs: r.encodeMs, decodeMs: r.decodeMs, metrics: r.metrics, quality: r.kind === 'tiled' ? r.uniform : r.quality ?? null, qualities: r.kind === 'roi' ? r.qualities : null,
      matched: r.matched ?? null, deviation: r.deviation ?? null, psnrDeviation: r.psnrDeviation ?? null, pngRatio: r.pngRatio, rawRgbRatio: r.rawRgbRatio })) || [];
    return { version: 1, timestamp: new Date().toISOString(), browser: navigator.userAgent, renderer: 'Phaser.CANVAS', pipeline: 'Full-HD source + post-processing visual simulation; CPU wall time, no GPU measurements',
      processingPath: this.renderer?.optimized === false ? 'Original reference passes' : 'Optimized bounded Canvas passes', settings: this.settings, sourceFrameId: this.frameId, logical: this.state ? [this.state.logicalWidth, this.state.logicalHeight] : null,
      physical: [this.source.width, this.source.height], assets: this.inventory(), performance: this.monitor.snapshot(),
      theoretical: this.lastEstimate ? { samples: this.lastEstimate.samples, reduction: this.lastEstimate.reduction, fractions: this.lastEstimate.fractions, method: this.lastEstimate.method } : null,
      roi: this.compression ? { frameId: this.roiFrameId, width: this.compression.width, height: this.compression.height, mode: this.compression.mode,
        target: this.compression.target, tolerance: this.compression.tolerance, pngBytes: this.compression.png.size, rawRgbBytes: this.compression.rawRgbBytes, semanticFractions: this.compression.importance.fractions,
        rows, elapsedMs: this.compression.elapsedMs } : null,
      benchmark: { conditions: this.benchState || null, results: this.benchResults } };
  }
  async importPackage(file) {
    if (!file) return;
    this.cancel(); const job = this.job, task = new AbortController(); this.task = task;
    const restore = this.suspendSnapshotScene();
    try { const result = await decodePackage(file, { signal: task.signal }); if (!this.isOpen || this.job !== job) { result.canvas.width = result.canvas.height = 1; return; }
      this.clearCompression(); this.roiState = null;
      this.ui.all('[data-roi-canvas]').forEach(c => { c.width = c.height = 1; });
      this.ui.$('[data-roi-results]').textContent = ''; this.ui.$('[data-roi-areas]').textContent = 'Imported reconstruction. Regional quality cannot be calculated without the matching uncompressed reference.';
      copyFrame(result.canvas, this.ui.$('[data-roi-canvas="roi"]')); this.ui.status(`Decoded ${file.name} independently: ${result.canvas.width}×${result.canvas.height} · ${file.size} total bytes · ${result.decodeMs.toFixed(2)} ms. No uncompressed reference was used.`);
      result.canvas.width = result.canvas.height = 1; this.task = null; }
    catch (error) { if (this.isOpen && this.job === job) this.ui?.status(`Decode ${error.name === 'AbortError' ? 'cancelled' : 'failed: ' + error.message}`); }
    finally { restore(); if (this.restoreEncoding === restore) this.restoreEncoding = null; }
  }
  async action(action) {
    try {
      if (action === 'close') return this.close();
      if (action === 'home') { this.close(); return this.game.navigation.home(); }
      if (action === 'normal-game') return this.returnToNormalGame();
      if (action === 'reset') { this.settings = { ...DEFAULTS }; this.adaptive.reset(); this.temporal.reset(); this.ui.sync(this.settings); this.ui.buildComparisons(); this.dirty = true; }
      else if (action === 'freeze') { this.frozen = !this.frozen; this.ui.$('[data-action="freeze"]').textContent = this.frozen ? 'Resume live source' : 'Freeze experiment source'; this.ui.status(this.frozen ? `Source #${this.frameId} frozen. Normal gameplay continues behind this experiment.` : 'Live clean-frame capture resumed.'); }
      else if (action === 'capture') this.captureROI();
      else if (action === 'compress') await this.compress();
      else if (action === 'benchmark' || action === 'quick-bench') await this.runBenchmark(action === 'quick-bench');
      else if (action === 'cancel') { this.cancel(); this.ui.status('Operation cancelled; current source and game state preserved.'); }
      else if (action === 'demo' || action === 'restart-demo') { this.startDemo(); this.game.scene.keys.LabDemoScene.resetDemo?.(); this.demoStep = -1; await this.guide(1); }
      else if (action === 'reset-demo') { if (!this.demoActive) this.startDemo(); this.game.scene.keys.LabDemoScene.resetDemo?.(); this.frozen = false; this.temporal.reset(); }
      else if (action === 'next' || action === 'previous') await this.guide(action === 'next' ? 1 : -1);
      else if (action === 'fullscreen') await this.ui.root.requestFullscreen?.();
      else if (action === 'json') downloadBlob(new Blob([exportJson(this.results())], { type: 'application/json' }), 'nova-lab-results.json');
      else if (action === 'csv') {
        const compression = this.results().roi?.rows || [];
        const blank = {type:null,mode:null,trial:null,frameId:null,width:null,height:null,cpuMeanMs:null,cpuMedianMs:null,cpuP95Ms:null,cpuMinMs:null,cpuMaxMs:null,frameMeanMs:null,rafFps:null,theoreticalSamples:null,theoreticalReduction:null,bytes:null,metadataBytes:null,quality:null,qualities:null,globalMse:null,globalPsnr:null,roiMse:null,roiPsnr:null,mediumPsnr:null,backgroundMse:null,backgroundPsnr:null,encodeWallMs:null,decodeWallMs:null,pngRatio:null,rawRgbRatio:null,matched:null,deviation:null};
        const rows = [...this.benchResults.map(r=>({...blank,type:'benchmark',mode:r.geometry,trial:r.trial,frameId:this.benchState?.frameId,width:r.width,height:r.height,cpuMeanMs:r.cpu.mean,cpuMedianMs:r.cpu.median,cpuP95Ms:r.cpu.p95,cpuMinMs:r.cpu.min,cpuMaxMs:r.cpu.max,frameMeanMs:r.interval.mean,rafFps:r.interval.fps,theoreticalSamples:r.theoretical.samples,theoreticalReduction:r.theoretical.reduction})),
          ...compression.map(r=>({...blank,type:'compression',mode:r.kind,frameId:this.roiFrameId,width:this.compression.width,height:this.compression.height,bytes:r.bytes,metadataBytes:r.metadataBytes,quality:r.quality,qualities:r.qualities?JSON.stringify(r.qualities):null,globalMse:r.metrics.global.mse,globalPsnr:r.metrics.global.psnr,roiMse:r.metrics.high.mse,roiPsnr:r.metrics.high.psnr,mediumPsnr:r.metrics.medium.psnr,backgroundMse:r.metrics.background.mse,backgroundPsnr:r.metrics.background.psnr,encodeWallMs:r.encodeMs,decodeWallMs:r.decodeMs,pngRatio:r.pngRatio,rawRgbRatio:r.rawRgbRatio,matched:r.matched,deviation:r.deviation}))];
        downloadBlob(new Blob([toCsv(rows)],{type:'text/csv'}),'nova-lab-results.csv');
      } else if (action === 'package') { const row=this.compression?.rows.find(r=>r.kind==='roi'); if(!row)throw new Error('Run a compression comparison first'); downloadBlob(row.blob,'nova-roi.nsroi'); }
      else if (action === 'reconstruction') { const row=this.compression?.rows.find(r=>r.kind==='roi');if(!row)throw new Error('Run a comparison first');downloadBlob(await encodeImage(row.canvas,'image/png'),'nova-reconstruction-preview.png'); }
      else if (action === 'original') { if(!this.roiState)this.captureROI();downloadBlob(await encodeImage(this.roiSource,'image/png'),'nova-original-frame.png'); }
      else if (action === 'screenshot') {
        const entries=[...this.ui.outputs.values()].filter(c=>c.width>1);if(!entries.length)throw new Error('Open Foveated Rendering first');
        const canvas=makeCanvas(entries[0].width*entries.length,entries[0].height);entries.forEach((c,i)=>canvas.getContext('2d').drawImage(c,i*c.width,0));
        downloadBlob(await encodeImage(canvas,'image/png'),'nova-foveation-comparison.png');canvas.width=canvas.height=1;
      }
    } catch (error) { if(this.isOpen && !(error.name==='AbortError' && this.task))this.ui.status(error.name==='AbortError'?'Operation cancelled.':`Experiment error: ${error.message}`); }
  }
  async guide(direction) {
    if (!this.demoActive) this.startDemo(); this.demoStep = Math.max(0, Math.min(3, this.demoStep + direction));
    const labels=['Original method','Foveation · move player / pointer','ROI coding · frozen frame','Measured comparison & methodology'];
    this.ui.$('[data-demo-step]').textContent=`Lab walkthrough ${this.demoStep+1}/4 · ${labels[this.demoStep]}`;
    if(this.demoStep===0){this.setSettings({geometry:'uniform'});this.ui.showTab('foveation');}
    if(this.demoStep===1){this.setSettings({geometry:'radial',tracking:'player',heatmap:true,boundaries:true});this.ui.showTab('foveation');}
    if(this.demoStep===2){this.ui.showTab('roi');this.captureROI();await this.compress();}
    if(this.demoStep===3){this.ui.showTab('benchmark');this.ui.status('Use the quick benchmark, then compare actual bytes/ROI PSNR and measured CPU costs. Source scene savings have not been measured.');}
    this.ui.sync(this.settings);this.ui.buildComparisons();this.dirty=true;
  }
  destroy() { this.close(); document.removeEventListener('keydown',this.key);this.launch.remove();this.game.events.off(Phaser.Core.Events.PRE_RENDER,this.beforeRender);this.game.renderer?.off(Phaser.Renderer.Events.POST_RENDER,this.afterRender); }
}
export function installAdvancedLab(game) {
  const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./ui/advanced-lab.css',import.meta.url).href;document.head.append(link);
  game.advancedLab=new ExperimentManager(game);
}
