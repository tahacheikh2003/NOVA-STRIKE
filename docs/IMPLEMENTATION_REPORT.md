# Advanced Multimedia Lab — implementation report

Validated 2026-12-20. Updated the existing project without changing any current image, sound, sprite sheet, loader asset configuration or HD texture metadata. 39 existing asset files are byte-identical to the inspection baseline; the HD rendering module is unchanged.

## Integration and files

Modified existing files:
- README.md
- src/main.js
- src/scenes/menu-scene.js

Added implementation/test/context files:
- package.json
- PROJECT_CONTEXT.md
- src/multimedia/benchmark/benchmark-runner.js
- src/multimedia/experiment-manager.js
- src/multimedia/foveated/adaptive-controller.js
- src/multimedia/foveated/focus-controller.js
- src/multimedia/foveated/foveated-renderer.js
- src/multimedia/foveated/resolution-zones.js
- src/multimedia/frame-capture.js
- src/multimedia/lab-demo-scene.js
- src/multimedia/performance-monitor.js
- src/multimedia/quality-metrics.js
- src/multimedia/roi/comparison-runner.js
- src/multimedia/roi/importance-map.js
- src/multimedia/roi/tile-encoder.js
- src/multimedia/scene-state.js
- src/multimedia/ui/advanced-lab.css
- src/multimedia/ui/advanced-lab.js
- tests/browser-smoke.mjs
- tests/multimedia.test.mjs

Documentation: PROJECT_CONTEXT.md; README additions; docs/CURRENT_ASSETS.json; docs/ADVANCED_MULTIMEDIA_THEORY.md; docs/EXPERIMENTAL_METHODOLOGY.md; docs/DEMO_GUIDE.md; this report; docs/VALIDATION_RESULTS.json.

Existing game-scene.js, player, input/movement components, enemy classes, weapons, health, collisions, score, lives, audio and HD rendering source are unchanged. Main installs the lab; Menu gains a fourth entry and button spacing. No backend/build/runtime package dependency was introduced. package.json declares ES modules and dependency-free Node test scripts; optional browser smoke needs an existing Playwright developer installation.

## Implemented

- Six independent spatial geometries: uniform, radial, vertical, player-relative vertical, directional and gameplay-aware.
- Five focus strategies: fixed, player, mouse (simulated gaze), adaptive and predictive.
- Configurable scales, radial radii, vertical coverage, corridor dimensions/offset/transition, temporal smoothing, prediction, adaptive target/limits, overlays and preview cadence.
- Full-quality HUD copies, overlap-safe maximum-quality union, clipped visible-frame sample model and theoretical reduction separate from actual CPU/rAF measurements.
- Clean capture before legacy image processing; source and object snapshots shared across comparisons. No feedback into the game canvas or DOM overlays in the reference.
- Actual snapshot PNG/JPEG encoding, uniform tiled control, semantic priorities, manual/automatic ROI, partial edge tiles, four reusable asynchronous encoding buffers, a versioned independent package decoder, real total bytes, and regional RGB MSE/PSNR.
- Bounded same-byte searches (default ±5%, configurable) and same-ROI-PSNR searches (±0.5 dB), with explicitly unmatched targets.
- Responsive dashboard, synchronized ROI zoom/scroll, error/tile/importance views, live charts, actual exports, controlled demo and guided navigation.
- Sequential frozen-source benchmark, warm-up, repetitions, cancellation and restoration of scene state. Default 2s warm-up/10s measurement/3 trials; quick .15s/.5s/1 trial. All-six preview is optional; a frozen unchanged experiment no longer redraws repeatedly.

## Executed tests

Pure-function suite: 9 tests passed, 0 failed. It covers known metric values, masks/overlap, partial edge tiles, vertical default arithmetic, moving bands/corridors, clipped radial regions, spatial continuity, HUD priority, pointer borders and object-fit letterboxing, temporal smoothing, adaptive hysteresis/limits, statistics and infeasible byte targets.

Browser environment: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36

- PASS: Main menu lab entry launches controlled scenario with current HD assets
- PASS: Six geometries compare the same frozen HD source; uniform baseline is pixel-identical
- PASS: Fixed/player/mouse/adaptive/predictive tracking, moving vertical bands, pointer mapping and resize
- PASS: Actual PNG/JPEG/tiled/ROI encoding, regional metrics, full metadata bytes, independent package decoding, error and tile views
- PASS: Measured equal-byte and equal-ROI-PSNR searches; real infeasible budgets remain unmatched (current-asset reduced functional fixture)
- PASS: Repeated benchmark path: two measured trials for all six geometries on one shared frozen state
- PASS: Six isolated same-frame benchmarks record measured CPU/rAF data; cancellation restores scene
- PASS: JSON and CSV export include actual current-frame results and benchmark conditions
- PASS: Downloaded .nsroi package imports through UI without a reference; stale comparison metrics are cleared
- PASS: Repeated open/close restores menu without accumulating capture or legacy post-render listeners
- PASS: Clean capture excludes legacy RGB/pixelation/CSS effects; close/demo restores original pause/filter state; M/B/V/Space audio controls remain available

Legacy browser regression: 8 groups passed; no runtime errors. Additional gameplay checks passed for enemy spawning/movement/shooting, actual projectile collisions, player health, score, level progression, boss movement/shooting and music playback state. Original horizontal motion matched across 120 frames. Audio controls were exercised but audible quality was not manually assessed. No new browser JavaScript errors occurred.

## Recalculated native-HD compression example

Frozen current-asset frame #110, 1350 × 1920. Original PNG: 3443541 bytes. Raw RGB: 7776000 bytes. Tile size 128. Uniform JPEG q=.5; uniform tiles q=.5; ROI background/middle/high q=.15/.60/.95. The following is a selected-quality comparison, **not an equal-budget comparison**.

| Method | Actual bytes | Metadata bytes | Global MSE | Global PSNR dB | ROI PSNR dB | Background PSNR dB | Encode wall ms | Decode wall ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| uniform | 60270 | 0 | 6.82 | 39.79 | 35.38 | 42.76 | 31.80 | 25.80 |
| tiled | 198009 | 12269 | 6.84 | 39.78 | 35.37 | 42.75 | 702.10 | 215.80 |
| roi | 356702 | 12427 | 12.43 | 37.19 | 40.80 | 36.55 | 698.50 | 150.70 |

The ROI result can preserve important regions better while costing substantially more total bytes and degrading background/global quality. The uniform-tiled control exposes significant JPEG/header overhead. These are observed trade-offs, not guaranteed improvements. PNG-reference and raw-RGB-reference ratios are exported separately.

## Measured same-source quick benchmark example

Native physical frame 1350 × 1920; .15s warm-up/.5s measurement/one trial per geometry. Original scene rendering and side-by-side previews were excluded. CPU values time post-processing/compositing submission and execution visible to the browser timer; they are not GPU execution times.

| Geometry | CPU mean ms | CPU p95 ms | rAF FPS | Theoretical sample reduction |
| --- | ---: | ---: | ---: | ---: |
| uniform | 0.20 | 0.30 | 60.04 | 0.00% |
| radial | 44.22 | 47.80 | 18.32 | 80.09% |
| vertical | 44.96 | 45.70 | 17.87 | 51.86% |
| player-vertical | 45.49 | 47.00 | 17.75 | 53.29% |
| directional | 45.51 | 46.70 | 17.67 | 72.59% |
| gameplay-aware | 47.63 | 48.80 | 17.02 | 49.25% |

Post-processing overhead is substantial in this headless environment; sample reduction is not a measured FPS improvement. A separate 12-row run tested two trials per geometry at .05s warm-up/.25s measurement. Default long 2s/10s/3-trial configuration was not run to completion; its cancellation path was tested. Measure full-length trials on the classroom machine.

## Rate-control functional checks

225x320 downsample of the current captured HD asset frame; functional tests, not performance benchmark. This reduced test fixture is separate from the native-HD measurements above.

Measured byte target: 3777 bytes. uniform: 3792 bytes, matched; tiled: 17172 bytes, UNMATCHED; roi: 33863 bytes, UNMATCHED. All labels were checked against actual deviations. An impossible one-byte budget was unmatched for all methods.

ROI-PSNR target comparison: uniform: 33.24 dB (matched); tiled: 33.24 dB (matched); roi: 33.44 dB (matched). Reported matches satisfy the 0.5 dB tolerance.

## Limitations and remaining optional work

- This is **Foveated Rendering — Visual Simulation**. Full-HD source scene rendering still happens first. No genuine multi-resolution scene path, GPU timing/utilization or source-rendering saving is claimed.
- Visible-area/sample estimation uses 24-pixel midpoint quadrature, not exact analytic circle/union integration; smooth masks and curved/small regions have approximation error. Actual compositing passes and memory copies are additional work.
- Gameplay/mouse/player focus is attention estimation, not eye tracking. Player-relative and directional geometries use the selected focus strategy; static vertical ignores focus.
- Full-HD software Canvas processing can be expensive. Use two views or 3–6 Hz preview on slow machines. Headless timings are validation examples, not classroom performance guarantees.
- Tile-based JPEG ROI is not native JPEG 2000 ROI coding. Targets can be infeasible because quality floors, high-priority settings and tile/container overhead limit achievable rate.
- SSIM, weighted MSE, rate–distortion sweeps, hybrid coding/rendering and real eye tracking remain optional unimplemented extensions.
- All runtime assets/experiments are local. Only external scholarly-reference links require internet. A local static HTTP server is required for ES modules.

## Launch and five-minute demo

Run a static server in the project, e.g. python -m http.server 8000, then open http://127.0.0.1:8000. Choose Advanced Multimedia Lab or press L. Use Restart demo, then Next through baseline → foveation → ROI → measured analysis. Use Quick benchmark, export JSON/CSV, and close the lab to restore the original menu/game. See DEMO_GUIDE.md for timings and fallback instructions.
