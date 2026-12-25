const fs=require('fs');const data=JSON.parse(fs.readFileSync('docs/release/benchmark-results.json'));const profile=JSON.parse(fs.readFileSync('docs/release/actual-game-profile.json'));const mean=a=>a.reduce((n,v)=>n+v,0)/a.length;const f=n=>Number.isFinite(n)?n.toFixed(2):'N/A';
const modes=['baseline','uniform','radial','vertical','player-vertical','directional','gameplay-aware','optimized'];let table='';const summary=[];
for(const stress of ['normal','medium','high']){const base=data.rows.filter(r=>r.stress===stress&&r.mode==='baseline'),bCpu=mean(base.map(r=>r.cpu.mean)),bFps=mean(base.map(r=>r.frame.fps)),bFrame=mean(base.map(r=>r.frame.mean)),bCv=mean(base.map(r=>r.frame.stabilityCv));for(const mode of modes){const rows=data.rows.filter(r=>r.stress===stress&&r.mode===mode),cpu=mean(rows.map(r=>r.cpu.mean)),fps=mean(rows.map(r=>r.frame.fps)),frame=mean(rows.map(r=>r.frame.mean)),cv=mean(rows.map(r=>r.frame.stabilityCv));const item={stress,mode,cpu,fps,low1:mean(rows.map(r=>r.frame.low1Fps)),p95:mean(rows.map(r=>r.frame.p95)),cv,model:mean(rows.map(r=>r.theoreticalReduction)),cpuReduction:100*(bCpu-cpu)/bCpu,frameReduction:100*(bFrame-frame)/bFrame,fpsImprovement:100*(fps/bFps-1),stabilityChange:100*(bCv-cv)/bCv};summary.push(item);table+='| '+[stress,mode,f(cpu),f(fps),f(item.low1),f(item.p95),f(cv),f(item.cpuReduction)+'%',f(item.frameReduction)+'%',f(item.fpsImprovement)+'%',f(item.model)+'%'].join(' | ')+' |\n';}}
const game=profile.rows.map(r=>({...r,mean:mean(r.times)}));const gameBaseline=mean(game.filter(r=>r.mode==='baseline').map(r=>r.mean)),gameOptimized=mean(game.filter(r=>r.mode==='optimized').map(r=>r.mean));const diagnosis=game.filter(r=>r.mode==='optimized').map(r=>{const hit=[],miss=[];r.times.forEach((v,i)=>(i===0||Math.floor(i*8/60)!==Math.floor((i-1)*8/60)?miss:hit).push(v));return {trial:r.trial,hitMean:mean(hit),rebuildMean:mean(miss),hitCount:hit.length,rebuildCount:miss.length};});fs.writeFileSync('docs/release/summary.json',JSON.stringify({aggregation:'Arithmetic mean of the two per-trial means; percentages recomputed from these aggregates. Raw UI exports also include paired per-trial deltas.',rows:summary,actualGame:{baselineCpu:gameBaseline,optimizedCpu:gameOptimized,reduction:100*(gameBaseline-gameOptimized)/gameBaseline},cacheRebuildDiagnosis:diagnosis},null,2));
const report=`# NOVA-STRIKE final release validation

Validated locally on 2026-12-25. No GitHub/remote access, authentication, commit, branch/configuration/history modification, upload or deployment occurred. Local branch main and HEAD 0c3b3d83b92837159e3253bdf612fffad6e26d1a remain unchanged. There is no declared semantic package version.

## Scope and preservation

The existing project was inspected before implementation. Pre-release file hashes are [baseline.json](release/baseline.json); the initial tree already contained the earlier documentation/validation work. The source assets are authoritative. All 39 assets, original gameplay object/component code, GameScene, config.js, the HD renderer/texture metadata, quality equations, ROI codecs and audio code remain unchanged. The main menu/navigation and equivalent rendering internals are the authorized changes. [Change manifest](release/change-manifest.json) lists the exact files changed or added relative to this release's initial snapshot; [preservation evidence](release/preservation.json) records hashes.

Original rendering remains selectable: game renderer Original baseline delegates to the original Phaser sprite renderer. The pre-existing HD rendering module is untouched. The original foveated compositor is preserved byte-for-byte as src/multimedia/foveated/foveated-renderer-baseline.js and is selectable as Original reference passes. Optimized full quality is the default normal-game path. No engine migration or major gameplay architecture change was needed.

## Navigation and guided demonstration

The modern menu retains NOVA-STRIKE's dark space/cyan identity and current art. Sections: Play Game, Multimedia Laboratories, Performance Benchmark, Guided Demo, Controls and Instructions. Laboratories are numbered by purpose: 01 Image Sampling & Color; 02 Compression & Image Quality; 03 Audio Sampling & Synthesis; 04 Foveated Rendering; 05 ROI Encoding. Existing experiment keys remain unchanged and appear in instructions, rather than serving as ambiguous navigation names.

Back and Home are explicit. Home suspends/hides an existing normal round; Play resumes the same Player instance. The nine-step Guided Demo includes an Open this step action. The Advanced Lab retains its controlled scenario and four-step lab walkthrough, all six geometries, five trackers, ROI, Processing Analysis and Enlarge & Play.

## Profiling and justified optimizations

Phaser's actual Canvas renderer and Sprite.renderCanvas/batchSprite paths were inspected. The baseline draws all three full-resolution background layers on every frame, although animation frames change at 8 Hz. Large rotated/scaled alpha draws dominated observed synchronous draw time. The original foveated compositor also drew two full-frame quality layers and masks after rendering a full-resolution source.

1. **Background composite reuse:** preserve the exact original rendering of the three layers into one opaque 1350 × 1920 offscreen composite. Reuse it until frame, transform, camera or output dimensions change. Rebuild with the original batchSprite implementation. A single backing-size cache costs approximately 9.9 MiB per applicable scene, excluding browser internals. Unsupported camera/object states fall back to original rendering. Objects/animation timing, world/camera size, output resolution and sprites remain intact. Cache resources and sprite callbacks restore on scene shutdown.
2. **Equivalent Lab compositing:** cache unchanged quality fields and clip the middle/high passes to their nonzero mask support, with interpolation padding. Preserve existing quality equations, transition behavior, overlaps and exact HUD restoration. Buffers/ImageData are reused. The reference path remains available.
3. **UI work:** throttle Lab metric-card DOM updates to 250 ms while retaining render/frame samples. No original image/audio/quality/ROI algorithm was changed.

No quality reduction, artificial delays, fake stuttering or intentionally inefficient baseline was introduced. Foveated modes remain visual post-processing; blur does not reduce original source-scene rendering or establish GPU savings.

## Dedicated rendering benchmark

An optional RenderBenchmarkScene uses the current background, Player and sprite assets. This isolated scene changes rendering workload without altering normal-game difficulty/AI/collisions. It is a rendering-throughput experiment, not a full AI/physics gameplay benchmark.

- Eight modes: Original Baseline, Uniform, Radial, Vertical, Player-Relative Vertical, Directional, Gameplay-Aware and Optimized Full-Quality Canvas.
- Actual visible sprite stresses: Normal 24, Medium 120, High 360, plus the same backgrounds/player/HUD. No artificial CPU delay loop is used for these levels.
- Fixed seed 0x4e4f5641 and deterministic frame-index replay: one logical 1/60 step per rendered frame, with original background frames advanced at 8 frames per 60 logical steps. All modes receive the same per-frame scene recipe, asset/workload counts and output dimensions. Slower modes render a shorter prefix within the same time window. This does not claim identical real-time animation speed under overload.
- Automatic runs disable keyboard injection, reset replay/keys/projectiles, use equal configured warm-up/measurement durations and alternate mode order across trials. Actual elapsed time can exceed the nominal window by a final uninterruptible frame; each row records elapsedMs.
- Real-time switching and automatic comparison are separate options. Back/Home/cancel restore input, previous scene/pause/visibility and rendering path. The Canvas draw/readback instrumentation is restored after close.
- Default UI: 1 s warm-up, 3 s measurement, 2 trials per mode at selected stress; optionally all stresses. Final recorded matrix: .5 s warm-up, 3 s measurement, 2 trials, all three stresses = 48 measured combinations.

Hardware conditions mean the same browser/process/machine/session and workload settings. OS scheduling, thermal behavior, background load and GPU driver behavior were not locked. [Environment](release/environment.json) records OS-reported CPU/memory information. No hardware-utilization percentage is inferred.

## Metrics and limitations

Current FPS = 1000/latest interval. Average FPS = 1000/mean interval. 1% low FPS = 1000/mean of slowest ceil(1%) frame intervals. Drops count intervals >25 ms for the 60 Hz target. Stability CV = frame-time standard deviation/mean ×100, lower is more regular relative to mean. Synchronous render + compositing CPU wall time is measured with performance.now(). These are durations, not CPU utilization.

Canvas output pixels (2,592,000), readback pixel counts and drawImage call counts are observed. Internal rasterized pixel work and GPU execution/utilization are unavailable. A zero readback count is not a claim of zero rendering work. The sample model is separately area × scale²; optimized full-quality rendering has zero theoretical resolution reduction even though it eliminates repeated compositing work.

Percentage CPU/frame reductions compare the matching baseline. FPS change compares measured FPS. Raw exports include paired per-trial values; the summary below uses arithmetic means of per-trial means, with percentages recomputed from those aggregates. Negative values are measured regressions. Small interval counts limit 1% low/p95 inference; these short runs support local observations, not statistical guarantees.

For external investigation, record the same workload in browser Developer Tools Performance, inspect rendering/GPU tracks where supported, and use platform GPU tools for hardware counters. Record exact browser, machine, stress, dimensions, duration and tracing overhead. Do not substitute frame rate, Canvas wall time or sample estimates for GPU utilization.

## Measured results

Source: [benchmark-results.json](release/benchmark-results.json), timestamp ${data.date}; [summary.json](release/summary.json). Same current assets and 1350 × 1920 output. Windows headless Chromium. All table figures are actual observations rounded to two decimals.

| Stress | Mode | CPU ms | FPS | 1% low FPS | Frame p95 ms | Stability CV % | CPU reduction | Frame reduction | FPS change | Model reduction |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
${table}

**Interpretation:** full-quality background reuse reduced measured average CPU time and increased average FPS in all tested stress levels. Foveated post-processing still adds substantial cost; its theoretical sample reduction does not offset full-source rendering/compositing in this pipeline. Uniform post-processing is distinct from Original Baseline because it includes source copying/compositing.

**Stability regression and investigation:** optimized relative CV did not improve consistently, and some low-tail/p95 observations regressed. Periodic composite rebuilding contributes peaks. In the paired actual GameScene profile, optimized cache-hit steps averaged ${f(mean(diagnosis.map(r=>r.hitMean)))} ms, versus ${f(mean(diagnosis.map(r=>r.rebuildMean)))} ms for rebuild steps (104 hits and 16 rebuilds per 120-step trial). These groups follow the known frame-change sequence; the raw times are retained. OS/headless scheduling adds further variability. Caching all nine full-resolution composites could avoid repeated rebuilds after warm-up but adds roughly 89 MiB per scene, compared with the current 9.9 MiB bound; that memory tradeoff was not adopted. The release claims lower mean render overhead and measured throughput gains, not universal smoothness, 60 FPS or improved CV. Longer classroom measurements remain necessary.

## Actual GameScene comparison

[actual-game-profile.json](release/actual-game-profile.json) separately exercises the actual existing GameScene, with physics/actors paused to keep state identical and the same 120-frame background replay in both paths. Each path has 20 warm-up steps; order reverses in trial 2. This measures full game.step synchronous CPU wall time, not interactive gameplay FPS.

Mean of the two trial means: Original ${f(gameBaseline)} ms; Optimized ${f(gameOptimized)} ms; CPU reduction ${f(100*(gameBaseline-gameOptimized)/gameBaseline)}%. No gameplay FPS is extrapolated from those CPU numbers.

## Validation results

- Unit tests: 10/10 passed (nine existing mathematical tests plus benchmark-metric/seed/negative-improvement cases).
- Syntax: all source/test JavaScript is checked; final count and failures are in release/validation-summary.json.
- Build: not applicable; package.json has no build script or application dependencies. Existing bundled Phaser is used; no dependency was added.
- Pixel equivalence: all nine background animation frames exactly match original RGBA output. All six foveation geometries match for both hard and smooth settings (12 cases). Cache hits/rebuilds confirm the optimized path was exercised. [render-equivalence.json](release/render-equivalence.json).
- Navigation: five labs, Home/Back, guided steps, benchmark modes/stresses, deterministic settings/counters, cancel/cleanup, keyboard locking and same-player restoration passed. A very short trial can honestly report N/A FPS if fewer than two frames occur; no sample is invented.
- Gameplay: four directions/diagonals, speed cap/damping/bounds, shooting, actual enemy/projectile collisions, health/lives, score/level/boss, death/respawn/game over and pause/audio state passed with the optimized default path.
- Existing image/audio labs: X/R/C/Q/J, native image exports, M/B/V/Space controls, clean capture and pause restoration passed. ROI native-resolution encode/decode/package import/export, regional metrics and bounded search tests passed. Search edge cases use a separately labeled reduced current-frame fixture.
- Enlarge & Play: all modes, original/processed, Esc, Normal game/L, focus/resize and original round restoration passed.
- Existing browser smoke and original Processing Analysis paths passed. Final source image/audio hashes remain unchanged.
- Confirmed new-feature shutdown issue: closing a frozen benchmark after a queued resume could update a destroyed Player body. Added lifecycle guard and explicit replay reset; final measurement/photo/close flow completed without page errors. Test helpers were updated for the authorized DOM menu navigation. An initial short-test assumption about FPS samples was corrected to validate truthful N/A results instead of demanding fake samples.

Direct localhost navigation remains blocked by the execution sandbox, as documented in the previous audit. Browser tests use intercepted local-file responses with no external requests. Human audio listening, other browsers/mobile, native fullscreen permissions, GPU timing, and long statistically robust classroom trials remain unverified.

## Presentation and reproducibility

[Final_Performance_Benchmark.png](presentation/Final_Performance_Benchmark.png) and [SVG](presentation/Final_Performance_Benchmark.svg) are 1920 × 1080. They use real current-asset screenshots and the High-stress measured table from this run. Colors, typography hierarchy, background circles and rounded panels follow the supplied Regional MSE & PSNR reference, retained locally as presentation/reference-style.svg. Its historical numbers are not reused. The editable SVG retains native text and table values. No PowerPoint application check or GPU measurement is claimed.

Reproduce with an existing optional Playwright toolchain: node tests/validation/measure-release.cjs, then node docs/presentation/build-slide.cjs. The former overwrites release measurements and takes several minutes; regenerate report/slide after rerunning. README and DEMO_GUIDE include exact launch commands and independent demonstration steps. Source/current artwork licensing gaps and supervisor-name uncertainty from the earlier audit remain documented.

## Launch

From the folder containing index.html: python -m http.server 8000 --bind 127.0.0.1. Open http://127.0.0.1:8000/. Windows alternative: py -3; macOS/Linux: python3. npm test runs unit tests. No installation/build command is necessary. No remote Git operation was executed.
`;
fs.writeFileSync('docs/RELEASE_VALIDATION.md',report);
