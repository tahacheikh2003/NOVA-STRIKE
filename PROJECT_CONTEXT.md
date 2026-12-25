# NOVA STRIKE — permanent project context

## Final rendering/navigation release (2026-12-25)

Current release: [RELEASE_VALIDATION.md](docs/RELEASE_VALIDATION.md), [benchmark data](docs/release/benchmark-results.json) and [DEMO_GUIDE.md](DEMO_GUIDE.md). Navigation is now a DOM main menu with five named laboratories, dedicated performance benchmark and nine-step guide. Original gameplay/assets/HD configuration remain unchanged. Optimized full-quality background composite reuse is the default, with Original baseline selectable; foveation has bounded passes and a selectable preserved reference compositor. All nine background frames and 12 hard/smooth mode cases matched exactly. The complete 48-run measured matrix and actual GameScene profile show lower average CPU time and FPS gains, with relative stability regressions explicitly documented. GPU execution/utilization remains unmeasured. Prior audit notes below are historical stages; use the release report for current code-change and validation scope.


Final local validation: 2026-12-25. See [FINAL_VALIDATION_REPORT.md](docs/FINAL_VALIDATION_REPORT.md) for current test evidence and limitations; [DEMO_GUIDE.md](DEMO_GUIDE.md) is the maintained evaluator walkthrough. This preparation changes documentation/tests only; all production source and 39 assets remain byte-identical to the audited baseline. Local branch main, baseline commit 0c3b3d8. Enlarge & Play is present and browser-tested. Developers in submission documentation: Taha al Cheikh; Mostafa Esber. Supervisor/provenance gaps are explicitly recorded. No remote Git operation or commit was performed.

2026-12-21 UI addition: each foveation comparison card has **Enlarge & play**. It shows one live, aspect-preserving HD preview, focuses keyboard controls, resumes a frozen source, and targets 60 Hz preview updates while rendering only that selected preview. Actual cadence depends on measured processing cost. **Show original / Show processed** switches views without changing gameplay. **Back to lab / Esc** restores the dashboard, scroll position and prior preview rate. **Normal game / L** closes the enlarged experiment and returns to the existing normal game; if entered through the menu's controlled demo, it starts normal GameScene. No gameplay, asset or renderer files are changed by this addition.

Updated: 2026-12-25. Runtime implementation notes below originate from 2026-12-21; final validation and documentation are linked above. This file describes the inspected local repository, not an earlier workspace copy.

## University context and history

NOVA STRIKE — Beyond the Galaxy is a JavaScript/Phaser 3 multimedia engineering game by Mostafa Esber and Taha al Cheikh, Lebanese University, Faculty of Engineering, Multimedia Technology. The original playable shooter demonstrates digital image processing, audio synthesis, compression, image quality, spatial sampling, animation and event-synchronized multimedia.

Earlier work enabled vertical player movement using the existing movement/input components, normalized diagonal acceleration, retained world bounds, and reset both axes on respawn. The HD visual update introduced independent source-pixel density and logical sprite sizes. The current developer-provided assets are authoritative. Never restore older images from historical copies, overwrite current images, or infer frame dimensions from old screenshots.

## Current runtime and asset source of truth

- Local ES modules, Phaser 3.80.1, explicitly `Phaser.CANVAS`, Arcade Physics and Web Audio; no backend or remote runtime dependency.
- Logical world and camera: 450 × 640. HD scale: 3. Observed backing canvas: 1350 × 1920. Always read runtime canvas dimensions.
- `src/rendering/hd-rendering.js` scales only the rendering matrix, restores it after each camera render, increases text resolution, and applies source-resolution metadata without changing sprite sizes or physics bodies.
- `assets/data/assets.json` is the actual loader configuration. `assets/data/hd-textures.json` defines logical dimensions and source resolutions. Active images currently load from `assets/images/hd/`; older `foozle/` and `piiixl/` resources remain preserved.
- `docs/CURRENT_ASSETS.json` records every existing asset's path, byte length and SHA-256 at inspection. No asset file was edited or added by the advanced-lab implementation. Update this manifest after intentional future asset replacements.

Inspected active image sizes (source pixels, not logical sprite sizes):

| Asset | Source dimensions | Loader frame dimensions / notes |
| --- | --- | --- |
| bg1 / bg2 / bg3 | 5760 × 4050 each | 1920 × 1350, nine frames each |
| space | 2160 × 3840 | Page background |
| ship | 768 × 192 | 192 × 192, four damage states; logical 48 × 48 |
| ship_engine | 192 × 192 | Logical 48 × 48 |
| ship_engine_thruster | 576 × 192 | Three 192 × 192 frames |
| scout / fighter | 256 × 256 each | Logical 64 × 64 |
| scout_engine / fighter_engine | 2560 × 256 each | Ten 256 × 256 frames |
| scout_destroy | 2560 × 256 | Ten frames |
| fighter_destroy | 2304 × 256 | Nine frames |
| bullet | 512 × 128 | Four 128 × 128 frames; logical 32 × 32 |

Future replacements may have different sizes: inspect the loader and actual texture inventory again. Every new lab view, encoding operation, benchmark and demo uses the currently loaded textures/clean game canvas. No historical compression or PSNR measurements are used as current results.

## Existing architecture and preserved features

`src/main.js` starts Boot → Preload → Menu → Game. Scenes instantiate player/enemies, event bus, health, collider, weapon and spawning components. Player/enemy root containers and bullet sprites expose bounds; HUD includes Score, Lives and Text objects. AudioManager handles prerecorded effects, FM synthesis, quality changes and waveform visualization.

Controls verified in current source: arrows move, Space shoots; X pixelates, R isolates RGB, C applies image filters, J exports PNG/JPEG variants, Q calculates MSE/PSNR, M switches synthetic/original audio, V toggles waveform, B changes sampling/quantization, P pauses/resumes. New L opens/closes Advanced Lab without conflicts.

The audio quality modes remain 44100 Hz/16-bit, 8000 Hz/8-bit and 3000 Hz/2-bit. FM parameters remain carrier 900 Hz, modulator 120 Hz, modulation index 5, duration 0.15 seconds, with an exponential envelope. Theoretical PCM bitrate = sample rate × bit depth × channels. AudioBuffer samples are Float32; their storage is not the theoretical PCM bit depth. The lab does not modify audio, enemy AI, weapons, score, levels, physics or collisions.

## Advanced lab integration

Only two existing source files are changed: `main.js` installs the manager; `menu-scene.js` adds Advanced Multimedia Lab and slightly repositions the four main-menu buttons. Existing gameplay and experiment source files remain byte-identical.

New modules are under `src/multimedia/`:

- `experiment-manager.js`: capture cadence, lifecycle, settings, experiment jobs/cancellation, scene suspension/restoration, demo navigation, exports.
- `frame-capture.js`: reusable canvases, clean copying, real asynchronous image encoding/decoding and downloads.
- `scene-state.js`: visible object collection and world/camera-to-physical bounds conversion.
- `quality-metrics.js`, `performance-monitor.js`: RGB MSE/PSNR, measured CPU wall time and browser frame intervals.
- `foveated/`: spatial geometry, focus tracking, adaptive control, temporal priority tracking and compositing.
- `roi/`: semantic masks, tile priorities, JPEG encoding, a self-contained package decoder and fair comparisons.
- `benchmark/`: sequential same-source timing, statistics, JSON and CSV.
- `ui/`: responsive DOM dashboard and scoped CSS; overlays never become source pixels.
- `lab-demo-scene.js`: an isolated deterministic controlled scenario using current textures and the real Player component, without collisions/game-over interruptions. Normal game difficulty is untouched.

The clean source is copied from the renderer's POST_RENDER event, after the HD camera matrix restoration and before the game's legacy core `postrender` pixelation/RGB callbacks. CSS filters do not alter captured pixel data. Existing settings are never toggled to obtain a reference. When the lab closes, the original scene, visibility and pause status are restored. No second independent game is used for comparisons.

## Foveation: geometry separate from tracking

Geometries:

1. Uniform: native clean source, pixel-identical baseline.
2. Radial: high inner region, middle annulus, peripheral region; configurable radii and hard/smooth boundaries.
3. Vertical: bottom 35% at 1.0, middle 35% at 0.5, top 30% at 0.25 by default. Coverages normalize to 100%; all scales are configurable.
4. Player-relative vertical: a high-quality horizontal band centered on the selected focus, with a surrounding middle band. It moves with vertical player focus and is clipped to the visible frame.
5. Directional: a forward/upward high-quality corridor and a protected player-centered focus. Width, length, transition width, peripheral scale and forward offset are configurable.
6. Gameplay-aware: corridor plus multiple attention regions for player, nearby enemies, incoming projectiles, visible effects, health changes and newly appearing player shots. Maximum quality wins in overlaps. Temporal exponential smoothing eases regions in/out. This is gameplay attention estimation, never actual eye tracking.

Tracking strategies: fixed center, player, mouse (simulated gaze), adaptive player tracking, and predictive player tracking. Static vertical intentionally ignores focus. The other geometries can be combined with the selected tracker. Mouse conversion accounts for CSS dimensions and borders. Predictive focus clamps to visible bounds.

Adaptive control uses measured smoothed frame intervals, a configurable target, sustained thresholds, 2-second cooldown, and bounded radius/peripheral-scale changes. It does not fabricate delays or FPS. Optional benchmark CPU stress is explicitly labeled and included in timings.

The default preview is two views at 10 Hz. Comparing all six is optional and adds work. Canvases/mask buffers are reused. Per-frame getImageData is not used by foveation; only small mask ImageData is updated. HUD areas are restored from the clean full-resolution source.

## Scientific status and limitations

The implementation is **Foveated Rendering — Visual Simulation**. The complete game scene is still rendered in full HD before processing. There is no true multi-resolution scene renderer, measured GPU saving or GPU utilization claim. A real optimized path would require low-resolution scene passes and cropped high-resolution passes, with correct alpha/particle/HUD composition; changing the existing HD Canvas pipeline would risk original functionality and is deliberately not done here.

The sample model integrates visible-cell area × linear scale² using 24-physical-pixel midpoint quadrature. Partial edge cells are clipped; each cell is counted once using maximum priority. Curved boundaries and small regions have numerical discretization error. Smooth transitions integrate their actual intermediate scale values. This is not an exact analytic area computation or a measurement of actual compositing passes. The default discrete vertical fractions without HUD override give 54.375% theoretical reduction; HUD protection and smoothing change it.

Actual measurements separately include live game frame intervals, FPS, mean/median/p95/min/max, full-scene CPU wall time, and preview processing CPU time. They are not GPU execution times. A preview may cost more than uniform rendering. Browser scheduling, thermal state and headless execution affect results.

## Compression and quality

Snapshot-only reference by default. The same frozen frame and semantic masks feed uniform JPEG, uniform-tiled JPEG control and ROI-prioritized tiles. Strategies: automatic, player, player+enemies, manual rectangle, combined; HUD stays high-priority. High priority overrides middle; background is remaining area. Encoding tile coverage is reported separately from semantic ROI coverage.

Actual `toBlob` JPEG bytes are packaged with a versioned UTF-8 JSON header, dimensions, tile coordinates, partial edge sizes, priorities, qualities and payload lengths. The independent decoder reads only this package and reconstructs the frame, using ImageBitmap with Image fallback and cleanup. Total bytes include metadata and the 12-byte prefix. Reconstructed PNG is a preview, not the compressed package size.

Comparisons: selected qualities; measured equal-byte search with ±5% tolerance; measured equal-ROI-PSNR search with ±0.5 dB tolerance. Searches are bounded. Infeasible targets remain UNMATCHED. ROI budget search varies peripheral quality while retaining configured middle/high quality. ROI coding can lose on total size or image quality; the dashboard does not suppress regressions.

RGB metrics compare all three color components consistently. Identical images produce MSE 0 / PSNR Infinity; black versus white produces MSE 65025 / PSNR 0 dB; empty masks show N/A. Global, high-priority, middle and background metrics share identical semantic masks across methods. PNG-based and raw-RGB-based compression ratios are named separately.

Snapshot encoding and isolated benchmarks temporarily suspend/hide the source scene and suspend live preview capture, then restore its prior state on completion, failure or cancellation. This prevents unnecessary full-HD preview work competing with asynchronous encoding. Benchmark source scene rendering is excluded from measured compositing CPU durations and explicitly disclosed.

## Benchmark, exports, presentation

Normal benchmark: 2-second warm-up, 10-second measurement, three trials per geometry; controls are configurable. Quick benchmark: .15-second warm-up, .5-second measurement, one trial. A source frame/object-state snapshot/focus/settings is shared by all modes. Overlays and side-by-side preview draws are disabled. JSON includes conditions, source/frame IDs, asset inventory, browser and dimensions. CSV includes actual timing and codec measurements. PNG, original PNG, reconstruction PNG and the encoded .nsroi package are separately downloadable.

Guided demo: original method → foveation → ROI snapshot comparison → measured analysis. Previous/Next/Restart, deterministic scenario reset, fullscreen and close are available. See `docs/DEMO_GUIDE.md`.

## Tests, completion and remaining work

See `tests/multimedia.test.mjs`, browser-validation artifacts, and `docs/IMPLEMENTATION_REPORT.md` for executed checks and actual measured values. Run `node --test tests/multimedia.test.mjs` for pure functions. Original regression checks cover the existing game as well as the advanced lab.

Remaining optional work: true multi-resolution scene rendering, instrumented GPU timing, actual eye-tracker integration, SSIM, weighted distortion, rate-distortion sweeps and a hybrid compression/rendering experiment. These are not represented as implemented. Benchmark performance on the actual classroom computer before presentation. Remote reference links require internet, but all runtime experiments and assets are local.
