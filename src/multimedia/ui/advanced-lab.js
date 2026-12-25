import { GEOMETRIES, TRACKING, DEFAULTS } from '../foveated/resolution-zones.js';
import { copyFrame, makeCanvas } from '../frame-capture.js';
import { paintImportance } from '../roi/importance-map.js';

export const LABELS = { uniform: 'Uniform Rendering', radial: 'Radial Foveation', vertical: 'Vertical Foveation',
  'player-vertical': 'Player-Relative Vertical', directional: 'Directional Foveation', 'gameplay-aware': 'Gameplay-Aware Foveation' };
const fmt = (n, digits = 2) => n == null ? 'N/A' : n === Infinity ? '∞' : Number(n).toFixed(digits);
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const slider = (key, label, min, max, step = .01) => `<label>${label}<output data-value="${key}"></output><input type="range" data-setting="${key}" min="${min}" max="${max}" step="${step}" value="${DEFAULTS[key]}"></label>`;
const check = (key, label) => `<label class="check"><input type="checkbox" data-setting="${key}" ${DEFAULTS[key] ? 'checked' : ''}>${label}</label>`;
export class AdvancedLab {
  constructor(manager) {
    this.manager = manager; this.abort = new AbortController(); this.outputs = new Map(); this.tab = 'foveation'; this.zoomSync = false;
    this.root = document.createElement('section'); this.root.id = 'advanced-lab'; this.root.setAttribute('aria-label', 'Advanced Multimedia Lab');
    this.root.innerHTML = `
      <header><div><small>NOVA STRIKE · MULTIMEDIA ENGINEERING</small><h1>Advanced Multimedia Lab</h1></div>
      <div class="header-actions"><button data-action="demo">Controlled demo</button><button data-action="reset-demo">Reset scenario</button><button data-action="fullscreen">Fullscreen</button><button data-action="close">Back</button><button data-action="home">Home</button></div></header>
      <div class="play-toolbar" hidden><div><b data-play-title></b><small>Live Canvas visual simulation · arrows move · Space shoots · P pauses normal gameplay</small></div><button data-action="toggle-play-uniform">Show original</button><button data-action="fullscreen">Fullscreen</button><button data-action="back-lab">Back to lab</button><button data-action="normal-game">Normal game</button></div>
      <div class="method-label">Foveated Rendering — Visual Simulation <span>Canvas post-processing · full-HD scene rendered first · no GPU savings claimed</span></div>
      <nav>${[['foveation','04 Foveated Rendering'],['roi','05 ROI Encoding'],['benchmark','Processing Analysis'],['theory','Theory & Methodology']].map(([key,label])=>`<button data-tab="${key}">${label}</button>`).join('')}</nav>
      <div class="demo-guide"><b data-demo-step>Live experiment</b><span>Arrow keys move · Space shoots · P pauses normal gameplay. Mouse focus is a gaze simulation, not eye tracking.</span><button data-action="previous">Previous</button><button data-action="next">Next lab step</button><button data-action="restart-demo">Restart lab walkthrough</button></div>
      <p class="status" role="status" aria-live="polite">Waiting for a clean frame…</p>
      <section data-panel="foveation" class="workspace">
        <aside><h2>Spatial distribution</h2><label>Canvas processing path<select id="lab-processing"><option value="optimized">Optimized bounded passes</option><option value="baseline">Original reference passes</option></select></label>
          <label>Geometry<select data-setting="geometry">${GEOMETRIES.map(v=>`<option value="${v}">${LABELS[v]}</option>`).join('')}</select></label>
          <label>Focus tracking<select data-setting="tracking">${TRACKING.map(v=>`<option value="${v}">${v === 'mouse' ? 'Mouse (simulated gaze)' : v === 'adaptive' ? 'Adaptive · player focus' : v}</option>`).join('')}</select></label>
          <p class="hint">Tracking and geometry are independent. Static vertical zones ignore focus; player-relative vertical uses the selected focus position. Corridors point upward, along shooting direction.</p>
          <fieldset><legend>Resolution scales · linear</legend>${slider('high','High',.25,1)}${slider('middle','Middle',.125,1)}${slider('peripheral','Peripheral',.0625,.75,.0125)}</fieldset>
          <fieldset><legend>Radial geometry</legend>${slider('inner','Inner radius · min dimension',.03,.6)}${slider('outer','Outer radius · min dimension',.08,1)}</fieldset>
          <fieldset><legend>Vertical coverage · normalized to 100%</legend>${slider('bottom','Bottom / high band',.05,.9)}${slider('middleCoverage','Middle band',.05,.9)}${slider('top','Top / peripheral band',.05,.9)}</fieldset>
          <fieldset><legend>Directional corridor</legend>${slider('corridorWidth','Width · frame width',.02,1)}${slider('corridorLength','Length · frame height',.05,1.2)}${slider('forwardOffset','Forward offset · frame height',-.2,.4)}${slider('transition','Transition width · min dimension',.005,.3,.005)}</fieldset>
          <fieldset><legend>Temporal & predictive controls</legend>${slider('temporalMs','Priority smoothing · ms',30,1000,10)}${slider('prediction','Prediction horizon · seconds',0,.5,.01)}
          <label>Adaptive frame budget · ms<input data-setting="targetMs" type="number" min="4" max="100" step=".1" value="16.67"></label>
          ${slider('minInner','Adaptive minimum radius',.02,.2)}${slider('maxInner','Adaptive maximum radius',.15,.5)}${slider('minPeripheral','Adaptive minimum peripheral scale',.0625,.25,.0125)}${slider('maxPeripheral','Adaptive maximum peripheral scale',.25,.75,.0125)}</fieldset>
          ${check('smooth','Smooth spatial transitions')}${check('heatmap','Resolution heatmap · cyan high / amber middle / blue low')}${check('boundaries','Zone boundaries')}${check('marker','Focus marker')}${check('protectHud','Keep HUD at full resolution')}
          <label class="check"><input id="lab-all" type="checkbox">Compare all six geometries · additional work</label>
          <label>Preview frequency<select id="lab-rate"><option>3</option><option>6</option><option selected>10</option><option>20</option></select>Hz</label>
          <button data-action="freeze">Freeze experiment source</button><button data-action="reset">Reset settings</button>
        </aside><main><div class="metrics" data-live-metrics></div><p class="hint">All views share one clean source frame and object-state snapshot. Side-by-side previews add CPU work. The sample model is theoretical; timings below are measured CPU wall time, not GPU time.</p><div class="comparisons" data-comparisons></div><p class="hint" data-frame-label></p></main>
      </section>
      <section data-panel="roi" hidden><div class="toolbar"><button data-action="capture">Capture clean frame</button>
        <label>ROI strategy<select id="roi-strategy"><option value="automatic">Automatic objects</option><option value="player">Player only + HUD</option><option value="player-enemies">Player and enemies + HUD</option><option value="manual">Manual rectangle + HUD</option><option value="combined">Automatic + manual</option></select></label>
        <label>Tile size<select id="roi-tile"><option>64</option><option selected>128</option><option>256</option></select></label>
        <label>High q<input id="roi-high" type="number" min=".02" max="1" step=".05" value=".95"></label>
        <label>Middle q<input id="roi-middle" type="number" min=".02" max="1" step=".05" value=".6"></label>
        <label>Background q<input id="roi-low" type="number" min=".02" max="1" step=".05" value=".15"></label>
        <label>Uniform q<input id="roi-uniform" type="number" min=".02" max="1" step=".05" value=".5"></label>
        <label>Comparison<select id="roi-mode"><option value="settings">Selected qualities</option><option value="budget">Equal total byte budget · ±5%</option><option value="roi-psnr">Equal ROI PSNR · ±0.5 dB</option></select></label>
        <label>Budget · KiB<input id="roi-budget" type="number" min="1" max="10000" value="100"></label><label>Byte tolerance · %<input id="roi-tolerance" type="number" min=".1" max="50" step=".1" value="5"></label>
        <label>Object padding · physical px<input id="roi-padding" type="number" min="0" max="200" value="12"></label>
        <button data-action="compress">Run comparison</button><button data-action="cancel">Cancel</button></div>
        <p class="hint">Snapshot-based real browser JPEG encoding. Draw a manual ROI on the original frame. HUD protection is retained. Package bytes include the JPEG payloads AND required metadata. This is tiled JPEG ROI coding, not native JPEG 2000 ROI coding.</p>
        <div class="toolbar"><label>Synchronized zoom<input id="roi-zoom" type="range" min="1" max="4" step=".25" value="1"></label><label class="check"><input id="roi-error" type="checkbox">Show ROI reconstruction error heatmap</label><label class="check"><input id="roi-tiles" type="checkbox">Show encoding tile boundaries</label>
        <button data-action="package">Download ROI package</button><button data-action="reconstruction">Reconstruction PNG</button><button data-action="original">Original PNG</button>
        <label>Decode saved package<input id="roi-import" type="file" accept=".nsroi,application/x-nova-roi"></label></div>
        <div class="roi-views">${[['original','Original clean frame'],['uniform','Uniform JPEG'],['tiled','Uniform tiled JPEG control'],['roi','ROI-coded reconstruction'],['map','Semantic importance map']].map(([key,label])=>`<article><h3>${label}</h3><div class="zoom-scroll"><canvas data-roi-canvas="${key}"></canvas></div></article>`).join('')}</div>
        <p class="hint" data-roi-areas></p><div class="table-scroll" data-roi-results></div>
      </section>
      <section data-panel="benchmark" hidden><h2>Isolated post-processing benchmark</h2><p>The source frame and semantic state are frozen once. Modes run separately; comparison previews and scene rendering are disabled during the measurement. These CPU timings describe Canvas compositing, not true multi-resolution scene rendering or GPU execution.</p>
        <div class="toolbar"><label>Warm-up · seconds<input id="bench-warmup" type="number" min="0" max="30" value="2"></label><label>Measurement · seconds<input id="bench-seconds" type="number" min=".1" max="120" value="10"></label><label>Trials<input id="bench-trials" type="number" min="1" max="10" value="3"></label><label class="check"><input id="bench-stress" type="checkbox">Optional CPU stress · included in timing</label><button data-action="quick-bench">Quick benchmark</button><button data-action="benchmark">Run benchmark</button><button data-action="cancel">Cancel</button><button data-action="json">Export JSON</button><button data-action="csv">Export CSV</button><button data-action="screenshot">Export comparison PNG</button></div>
        <div class="charts"><article><h3>Live game frame interval · ms</h3><canvas data-chart="interval" width="480" height="140"></canvas></article><article><h3>Live FPS · reciprocal frame interval</h3><canvas data-chart="fps" width="480" height="140"></canvas></article><article><h3>Focus radius · normalized</h3><canvas data-chart="radius" width="480" height="140"></canvas></article><article><h3>Theoretical samples · not measured work</h3><canvas data-chart="samples" width="480" height="140"></canvas></article><article><h3>Encoded bytes · current frame</h3><canvas data-chart="bytes" width="480" height="140"></canvas></article><article><h3>ROI / background PSNR · dB</h3><canvas data-chart="psnr" width="480" height="140"></canvas></article><article><h3>Encoding / decoding · ms</h3><canvas data-chart="codec" width="480" height="140"></canvas></article></div>
        <div class="table-scroll" data-bench-results></div>
      </section>
      <section data-panel="theory" hidden class="theory"><h2>Spatial resolution and spatial compression are different experiments</h2>
        <div class="theory-grid"><article><h3>Foveation</h3><p>Visual acuity decreases away from fixation. Radial foveation models that idea; vertical and directional modes are engineering quality-allocation strategies. Player, mouse and predictive tracking are attention heuristics, not eye tracking. Gameplay-aware regions use object bounds, projectile motion, health changes and visible events.</p><p><b>Here: a Canvas visual simulation.</b> The original scene is rendered at full resolution first. Offscreen downsampled layers and masks then demonstrate spatial quality allocation. A true optimized renderer would need low-resolution scene passes and cropped high-resolution passes before final compositing; that path is not implemented.</p></article>
        <article><h3>Theoretical model</h3><p>N<sub>uniform</sub> = W × H<br>N<sub>estimated</sub> = Σ<sub>visible cells</sub> area × scale²<br>Reduction = 100 × (1 − N<sub>estimated</sub>/N<sub>uniform</sub>)</p><p>Areas are evaluated inside the visible frame using a 24-physical-pixel midpoint grid with clipped edge cells. Overlapping regions use the maximum quality once. Smooth transitions integrate scale², not just the three nominal zone values. HUD restoration, interpolation, overlapping compositing passes and source rendering add real work outside this idealized model.</p></article>
        <article><h3>Vertical and directional strategies</h3><p>Vertical defaults: bottom 35% at 100% linear scale, middle 35% at 50%, top 30% at 25%. Player-relative bands translate with the selected focus. A forward corridor extends upward toward shooting and approaching enemies. Smooth spatial boundaries and exponential temporal priority smoothing limit flicker.</p><p>Geometry and tracking are separate controls. The static vertical mode intentionally ignores focus position.</p></article>
        <article><h3>ROI coding and fair comparison</h3><p>Each tile is actually JPEG-encoded, stored with metadata, decoded and reconstructed. Separate uniform JPEG and uniform-tiled controls expose container and tile overhead. All methods use the same frozen clean frame and semantic masks.</p><p>MSE = Σ(RGB error²)/number of RGB components.<br>PSNR = 10 log₁₀(255²/MSE).<br>MSE = 0 → PSNR = ∞. Empty regions → N/A.</p><p>Searches use measured bytes or measured ROI PSNR, with bounded iterations. An unmatched budget or quality target remains visibly unmatched. ROI coding is not guaranteed to outperform uniform JPEG.</p></article></div>
        <h3>Interpretation and references</h3><p>Frame intervals include browser scheduling and overall application work. CPU durations use performance.now(); they are not GPU utilization. Full-HD pixel processing can add overhead. Benchmark the target classroom computer.</p><p><a href="https://www.microsoft.com/en-us/research/publication/foveated-3d-graphics/" target="_blank" rel="noreferrer">Guenter et al., Foveated 3D Graphics (2012), DOI 10.1145/2366145.2366183</a> · <a href="https://www.itu.int/rec/T-REC-T.800" target="_blank" rel="noreferrer">ITU-T T.800, Annex H — native JPEG 2000 ROI coding</a>. Runtime experiments work offline; reference links require internet.</p>
      </section>`;
    document.body.append(this.root);
    this.bind(); this.sync(manager.settings); this.showTab('foveation'); this.buildComparisons();
  }
  $(selector) { return this.root.querySelector(selector); }
  all(selector) { return [...this.root.querySelectorAll(selector)]; }
  bind() {
    const signal = this.abort.signal;
    this.root.addEventListener('click', event => {
      const tab = event.target.closest('[data-tab]')?.dataset.tab; if (tab) this.showTab(tab);
      const enlarge = event.target.closest('[data-enlarge]')?.dataset.enlarge;
      if (enlarge) { this.setPlayView(enlarge); return; }
      const action = event.target.closest('[data-action]')?.dataset.action;
      if (action === 'back-lab') { this.setPlayView(null); return; }
      if (action === 'toggle-play-uniform') { this.setPlayView(this.expandedGeometry === 'uniform' ? this.playBaseGeometry : 'uniform'); return; }
      if (action) this.manager.action(action);
    }, { signal });
    this.root.addEventListener('input', event => {
      const key = event.target.dataset.setting;
      if (key) {
        const value = event.target.type === 'checkbox' ? event.target.checked : event.target.tagName === 'SELECT' ? event.target.value : Number(event.target.value);
        this.manager.setSettings({ [key]: value }); this.sync(this.manager.settings);
        if (key === 'geometry') this.buildComparisons();
      }
      if (event.target.id === 'roi-zoom') this.all('[data-roi-canvas]').forEach(c => { c.style.width = `${Number(event.target.value) * 100}%`; });
    }, { signal });
    this.$('#lab-processing').addEventListener('change', event => { this.manager.renderer.optimized = event.target.value === 'optimized'; this.manager.dirty = true; }, { signal });
    this.$('#lab-all').addEventListener('change', () => this.buildComparisons(), { signal });
    this.$('#lab-rate').addEventListener('change', event => { this.manager.previewHz = Number(event.target.value); }, { signal });
    this.root.addEventListener('keydown', event => {
      if (event.code === 'Escape' && this.expandedGeometry) { event.preventDefault(); event.stopPropagation(); this.setPlayView(null); return; }
      if (event.target.matches('input,select')) event.stopPropagation();
    }, { signal });
    this.root.addEventListener('keyup', event => { if (event.target.matches('input,select')) event.stopPropagation(); }, { signal });
    this.$('#roi-error').addEventListener('change', () => this.showCompression(this.manager.compression), { signal });
    this.$('#roi-tiles').addEventListener('change', () => this.showCompression(this.manager.compression), { signal });
    this.$('#roi-import').addEventListener('change', event => this.manager.importPackage(event.target.files[0]), { signal });
    this.all('.zoom-scroll').forEach(panel => panel.addEventListener('scroll', () => {
      if (this.zoomSync) return; this.zoomSync = true;
      this.all('.zoom-scroll').forEach(other => { if (other !== panel) { other.scrollTop = panel.scrollTop; other.scrollLeft = panel.scrollLeft; } });
      requestAnimationFrame(() => { this.zoomSync = false; });
    }, { signal }));
    const original = this.$('[data-roi-canvas="original"]'); let start;
    const point = event => { const b = original.getBoundingClientRect(); return { x: Math.max(0, Math.min(original.width, (event.clientX - b.left) / b.width * original.width)), y: Math.max(0, Math.min(original.height, (event.clientY - b.top) / b.height * original.height)) }; };
    original.addEventListener('pointerdown', event => { start = point(event); original.setPointerCapture(event.pointerId); }, { signal });
    original.addEventListener('pointerup', event => {
      if (!start) return; const end = point(event); this.manager.manual = { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), w: Math.abs(end.x - start.x), h: Math.abs(end.y - start.y) }; start = null;
      this.$('#roi-strategy').value = 'combined'; this.status('Manual ROI recorded. Run comparison to encode this region.');
    }, { signal });
  }
  showTab(tab) { if (this.expandedGeometry) this.setPlayView(null); this.tab = tab; this.manager.dirty = true; this.all('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab; }); this.all('[data-tab]').forEach(b => b.classList.toggle('selected', b.dataset.tab === tab)); }
  setPlayView(geometry) {
    if (geometry && !this.outputs.has(geometry)) return;
    const wasExpanded = !!this.expandedGeometry;
    if (geometry && !wasExpanded) {
      this.playBaseGeometry = geometry === 'uniform' ? this.manager.settings.geometry : geometry;
      this.savedPreviewHz = this.manager.previewHz; this.savedScroll = this.root.scrollTop; this.savedFocus = document.activeElement;
    }
    this.expandedGeometry = geometry || null;
    this.root.classList.toggle('play-view', !!geometry);
    this.$('.play-toolbar').hidden = !geometry;
    this.all('[data-preview]').forEach(card => card.classList.toggle('expanded-preview', card.dataset.preview === geometry));
    if (geometry) {
      this.$('[data-play-title]').textContent = LABELS[geometry];
      const toggle = this.$('[data-action="toggle-play-uniform"]');
      toggle.hidden = this.playBaseGeometry === 'uniform' || !this.outputs.has(this.playBaseGeometry);
      toggle.textContent = geometry === 'uniform' ? 'Show processed' : 'Show original';
      this.manager.previewHz = 60; this.manager.frozen = false;
      this.$('[data-action="freeze"]').textContent = 'Freeze experiment source';
      this.root.scrollTop = 0;
      this.outputs.get(geometry).focus({ preventScroll: true });
      this.status('Live enlarged play view. Esc returns to the lab; L returns to normal gameplay.');
    } else if (wasExpanded) {
      this.manager.previewHz = this.savedPreviewHz;
      this.root.scrollTop = this.savedScroll;
      if (this.savedFocus?.isConnected) this.savedFocus.focus({ preventScroll: true });
    }
    this.manager.dirty = true;
  }
  sync(settings) {
    this.all('[data-setting]').forEach(control => { const value = settings[control.dataset.setting]; if (control.type === 'checkbox') control.checked = !!value; else control.value = control.type === 'number' ? Number(Number(value).toFixed(2)) : value; });
    this.all('[data-value]').forEach(output => { const key = output.dataset.value; output.textContent = key === 'temporalMs' ? `${fmt(settings[key],0)} ms` : key === 'prediction' ? `${fmt(settings[key])} s` : `${fmt(settings[key] * 100,1)}%`; });
  }
  buildComparisons() {
    if (this.expandedGeometry) this.setPlayView(null);
    this.manager.dirty = true;
    this.outputs.clear(); const all = this.$('#lab-all').checked;
    const geometries = all ? GEOMETRIES : [...new Set(['uniform', this.manager.settings.geometry])];
    this.$('[data-comparisons]').classList.toggle('six', all);
    this.$('[data-comparisons]').innerHTML = geometries.map(g => `<article data-preview="${g}"><div class="preview-heading"><h3>${LABELS[g]}</h3><button data-enlarge="${g}">Enlarge &amp; play</button></div><canvas data-output="${g}" tabindex="0" aria-label="${LABELS[g]} game preview"></canvas><p data-stat="${g}"></p></article>`).join('');
    this.all('[data-output]').forEach(canvas => {
      this.outputs.set(canvas.dataset.output, canvas);
      canvas.addEventListener('pointermove', event => this.manager.pointer(event, canvas), { signal: this.abort.signal });
      canvas.addEventListener('pointerdown', () => canvas.focus(), { signal: this.abort.signal });
    });
  }
  status(text) { this.$('.status').textContent = text; }
  liveMetrics(data, settings, adaptive, frameId, state) {
    const entries = [['Current / average FPS', fmt(data.frame.currentFps,1)+' / '+fmt(data.frame.fps,1)], ['1% low FPS',fmt(data.frame.low1Fps,1)], ['Frame drops / stability CV',data.frame.drops+' / '+fmt(data.frame.stabilityCv)+'%'], ['Frame mean / p95', `${fmt(data.frame.mean)} / ${fmt(data.frame.p95)} ms`], ['Frame median / min / max', `${fmt(data.frame.median)} / ${fmt(data.frame.min)} / ${fmt(data.frame.max)} ms`], ['Full-scene render CPU', `${fmt(data.sceneCpu.mean)} ms`], ['Preview processing CPU', `${fmt(data.processingCpu.mean)} ms`], ['Physical / logical', `${state.width}×${state.height} / ${state.logicalWidth}×${state.logicalHeight}`], ['Output pixels / GPU timer', `${(state.width*state.height).toLocaleString()} / unavailable`]];
    this.$('[data-live-metrics]').innerHTML = entries.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('');
    this.$('[data-frame-label]').textContent = `Source frame #${frameId} · ${state.scene} · ${state.objects.length} visible semantic objects · ${settings.tracking === 'adaptive' ? adaptive.action : 'No adaptive changes'} · gameplay attention is not eye tracking.`;
  }
  modeStat(geometry, result) {
    const e = this.$(`[data-stat="${geometry}"]`); if (!e) return;
    e.textContent = `Theoretical: ${fmt(result.reduction,1)}% sample reduction · ${Math.round(result.samples).toLocaleString()} / ${result.uniform.toLocaleString()} samples. Area high/middle/low: ${result.fractions.map(v=>fmt(v*100,1)).join(' / ')}%. Measured preview CPU: ${fmt(result.processingMs)} ms.`;
  }
  roiOptions() {
    const number = (id, min, max) => Math.max(min, Math.min(max, Number(this.$(id).value) || min));
    const high = number('#roi-high',.02,1), middle = Math.min(high,number('#roi-middle',.02,1));
    return { strategy: this.$('#roi-strategy').value, tileSize: number('#roi-tile',64,256), qualities: [Math.min(middle,number('#roi-low',.02,1)),middle,high], quality: number('#roi-uniform',.02,1), mode: this.$('#roi-mode').value, target: number('#roi-budget',1,10000)*1024, tolerance: number('#roi-tolerance',.1,50)/100, padding: number('#roi-padding',0,200) };
  }
  captured(source, frameId) { copyFrame(source,this.$('[data-roi-canvas="original"]')); this.status(`Clean frame #${frameId} captured at ${source.width}×${source.height}. Compression uses only this frozen reference.`); }
  showCompression(result) {
    if (!result) return;
    for (const row of result.rows) copyFrame(row.canvas,this.$(`[data-roi-canvas="${row.kind}"]`));
    paintImportance(this.$('[data-roi-canvas="map"]'),result.importance);
    if (this.$('#roi-error').checked) {
      const source = this.manager.roiSource, decoded = result.rows.find(r=>r.kind==='roi').canvas, target = this.$('[data-roi-canvas="roi"]');
      const a = source.getContext('2d').getImageData(0,0,source.width,source.height).data, b = decoded.getContext('2d').getImageData(0,0,source.width,source.height).data;
      const ctx = target.getContext('2d'), image = ctx.createImageData(source.width,source.height);
      for(let i=0;i<a.length;i+=4){const error=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3; image.data[i]=Math.min(255,error*5);image.data[i+1]=Math.min(255,error*1.5);image.data[i+2]=30;image.data[i+3]=255;}ctx.putImageData(image,0,0);
    }
    if(this.$('#roi-tiles').checked) for(const key of ['roi','tiled']){
      const canvas=this.$(`[data-roi-canvas="${key}"]`),ctx=canvas.getContext('2d');ctx.strokeStyle='#68f2dc';ctx.lineWidth=1;
      for(const tile of result.rows.find(r=>r.kind===key).partition.tiles)ctx.strokeRect(tile.x+.5,tile.y+.5,tile.w-1,tile.h-1);
    }
    const roi = result.rows.find(r=>r.kind==='roi');
    this.$('[data-roi-areas]').textContent = `Semantic high/middle/background: ${result.importance.fractions.slice().reverse().map(v=>fmt(v*100,2)).join(' / ')}%. Encoded tile coverage: ${roi.partition.fractions.slice().reverse().map(v=>fmt(v*100,2)).join(' / ')}%. Original PNG: ${result.png.size.toLocaleString()} bytes. Raw RGB: ${result.rawRgbBytes.toLocaleString()} bytes (separate reference). Error view: mean absolute RGB error ×5 on red, ×1.5 on green, clamped.`;
    this.$('[data-roi-results]').innerHTML = `<table><thead><tr>${['Method','Actual bytes','Metadata bytes','PNG ratio / reduction','Raw RGB ratio','Global MSE / PSNR','ROI MSE / PSNR','Middle PSNR','Background PSNR','Encode / decode ms','Target match'].map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${result.rows.map(r=>`<tr><td>${r.kind}</td><td>${r.bytes.toLocaleString()}</td><td>${r.metadataBytes??0}</td><td>${fmt(r.pngRatio)}× / ${fmt(r.pngReduction)}%</td><td>${fmt(r.rawRgbRatio)}×</td><td>${fmt(r.metrics.global.mse)} / ${fmt(r.metrics.global.psnr)}</td><td>${fmt(r.metrics.high.mse)} / ${fmt(r.metrics.high.psnr)}</td><td>${fmt(r.metrics.medium.psnr)}</td><td>${fmt(r.metrics.background.psnr)}</td><td>${fmt(r.encodeMs)} / ${fmt(r.decodeMs)}</td><td>${result.mode==='settings'?'Different selected qualities':r.matched?'Matched':`UNMATCHED ${r.deviation!=null?fmt(r.deviation*100)+'%':fmt(r.psnrDeviation)+' dB'}`}</td></tr>`).join('')}</tbody></table>`;
    this.chart('bytes',result.rows.map(r=>r.bytes)); this.chart('psnr',result.rows.map(r=>r.metrics.high.psnr),result.rows.map(r=>r.metrics.background.psnr));
    this.chart('codec',result.rows.map(r=>r.encodeMs),result.rows.map(r=>r.decodeMs));
  }
  showBenchmark(rows) {
    this.$('[data-bench-results]').innerHTML = `<table><thead><tr>${['Geometry','Trial','CPU mean','CPU median','CPU p95','CPU min / max','rAF FPS','Frame interval p95','Theoretical reduction'].map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr><td>${LABELS[r.geometry]}</td><td>${r.trial}</td><td>${fmt(r.cpu.mean)} ms</td><td>${fmt(r.cpu.median)} ms</td><td>${fmt(r.cpu.p95)} ms</td><td>${fmt(r.cpu.min)} / ${fmt(r.cpu.max)}</td><td>${fmt(r.interval.fps,1)}</td><td>${fmt(r.interval.p95)} ms</td><td>${fmt(r.theoretical.reduction,1)}%</td></tr>`).join('')}</tbody></table>`;
  }
  chart(name, values, second = []) {
    const canvas = this.$(`[data-chart="${name}"]`); if (!canvas) return;
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height, all=[...values,...second].filter(Number.isFinite), max=Math.max(...all,1);
    ctx.fillStyle='#081729';ctx.fillRect(0,0,w,h);ctx.fillStyle='#aec7dc';ctx.font='12px Arial';ctx.fillText(`0 — ${fmt(max)} · cyan first series / amber second`,10,18);
    [values,second].forEach((series,j)=>{ctx.strokeStyle=j?'#ffbd66':'#43e1d1';ctx.lineWidth=2;ctx.beginPath();series.forEach((v,i)=>{const x=12+i/(Math.max(1,series.length-1))*(w-24),y=h-12-(Number.isFinite(v)?v:0)/max*(h-40);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();});
  }
  destroy() { if (this.expandedGeometry) this.setPlayView(null); this.abort.abort(); this.all('canvas').forEach(c=>{c.width=c.height=1;}); this.root.remove(); this.outputs.clear(); }
}
