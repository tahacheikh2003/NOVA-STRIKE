# NOVA-STRIKE — Beyond the Galaxy

A browser-based arcade space shooter and multimedia engineering laboratory built with JavaScript and Phaser 3. Playable gameplay provides a practical setting for image sampling, color processing, compression, image-quality measurement, audio synthesis, spatial quality allocation and region-of-interest encoding.

**For evaluators: [Independent demonstration guide — setup, complete controls, nine-minute walkthrough and troubleshooting](DEMO_GUIDE.md).**

[Final release validation report](docs/RELEASE_VALIDATION.md) · [Measured release results](docs/release/benchmark-results.json) · [Experimental methodology](docs/EXPERIMENTAL_METHODOLOGY.md)

## Academic context

Developed for Multimedia Technology at the Lebanese University, Faculty of Engineering. Objectives are to connect multimedia theory to observable experiments, compare quality against encoded size, demonstrate spatial and temporal sampling, and distinguish theoretical models from actual processing cost.

- **Developers:** Taha al Cheikh; Mostafa Esber.
- **Academic supervisor:** not identified in available project records. The authors should add the official name before academic submission.
- **Validated baseline:** local branch main, commit 0c3b3d83b92837159e3253bdf612fffad6e26d1a, plus the uncommitted final-release changes documented in the report. package.json contains no semantic version; no release number is implied.

## Actual application screenshots

All images below are real Chromium captures of the current local application. Measurements visible in screenshots describe that capture session only.

| Main menu | Normal gameplay |
| --- | --- |
| ![NOVA-STRIKE menu](docs/release/menu.png) | ![HD gameplay](docs/screenshots/gameplay.png) |

| Multimedia controls | Enlarge & Play |
| --- | --- |
| ![Five multimedia laboratories](docs/release/laboratories.png) | ![Enlarged playable experiment](docs/screenshots/enlarge-play.png) |

![Uniform and vertical foveation comparison](docs/screenshots/foveation-vertical.png)

| ROI visualization | Performance dashboard |
| --- | --- |
| ![ROI reconstruction and importance map](docs/screenshots/roi-visualization.png) | ![Performance dashboard](docs/screenshots/performance-dashboard.png) |

More captures: [radial](docs/screenshots/foveation-radial.png), [player-relative vertical](docs/screenshots/foveation-player-vertical.png), [directional](docs/screenshots/foveation-directional.png), [gameplay-aware](docs/screenshots/foveation-gameplay-aware.png), [ROI results](docs/screenshots/roi-results.png), [benchmark results](docs/screenshots/benchmark-results.png).

## Gameplay

Move in four directions, combine horizontal and vertical movement for diagonals, and shoot approaching scouts and fighters. The player has three lives and four health points per life. Scouts award 100 points, fighters 200 and the boss 500. Level 2 starts at 1,000 points; level 3 at 2,500. Spawn intervals shorten with progression; a boss appears after reaching level 2. Death resets movement and respawns the player after 1.5 seconds while lives remain. The last life leads to Game Over; reload for a new session.

The world remains 450 × 640 logical units. HD presentation uses a portrait 1350 × 1920 backing canvas with Phaser.CANVAS. Source-image pixels remain independent from logical sprite sizes and physics bodies.

## Technology stack

| Technology | Implementation |
| --- | --- |
| JavaScript ES modules | Scenes, reusable input/movement/weapon/health/collision components |
| Phaser 3.80.1, bundled locally | Canvas rendering, Arcade Physics, animation and keyboard input |
| HTML, CSS, Canvas 2D | Lab interface, image processing, masks and compositing |
| Web Audio API | Existing sampled playback and synthesized shooting experiment |
| Browser JPEG/PNG codecs | Actual encoding, decoding and reconstructed-image metrics |
| Node.js 18+ | Built-in unit runner; optional browser automation |
| Python 3 / static HTTP server | Local delivery; no application backend |

There are **no application package dependencies, build step or required npm installation**. Phaser and all runtime assets are bundled. Runtime works offline; external reference links require internet. Optional browser automation requires a separately available Playwright installation and Chromium.

## Installation and launch

Use an extracted submission folder or existing checkout. Open a terminal inside the folder containing index.html:

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

On Windows, use py -3 instead of python if needed; on macOS/Linux, python3. Open **http://127.0.0.1:8000/**, wait for the menu and click **Play Game**. Keep the terminal open; Ctrl+C stops the server. Do not open index.html using file://. VS Code Live Server is an alternative; use its displayed URL.

## Complete keyboard controls

Click the canvas or Lab preview before gameplay keys; click it again after editing a form field.

| Control | Function |
| --- | --- |
| Left / Right / Up / Down | Move; combine axes for diagonal movement |
| Space | Shoot while stationary or moving |
| P | Pause/resume normal gameplay physics, timers, tweens and sampled playback |
| X | Cycle spatial resolution factors 1 → 2 → 4 → 8 → 1 |
| R | Cycle original → red-only → green-only → blue-only → original |
| C | Cycle original → CSS grayscale → CSS negative → original |
| Q | Log JPEG quality .9/.5/.1 RGB MSE and PSNR in Developer Tools Console |
| J | Download original PNG and high/medium/low JPEG snapshots; log encoded sizes |
| M | Toggle synthesized/original sampled shooting sound; initial mode is synthetic |
| B | Cycle synthesis sampling/quantization: 44,100 Hz/16 bit; 8,000 Hz/8 bit; 3,000 Hz/2 bit |
| V | Toggle synthesized waveform; shoot in synthetic mode to draw it |
| L / floating Foveation & ROI Labs | Open/close Lab; from enlarged play return to normal game |
| Enlarge & play | Expand one comparison canvas and focus gameplay input |
| Show original / Show processed | Switch enlarged uniform/processed view without changing the round |
| Esc / Back to lab | Restore comparison dashboard and prior preview rate |
| Normal game | Resume same normal round; from menu-controlled demo start normal GameScene |
| Mouse over preview | Set focus when Mouse (simulated gaze) tracking is selected |
| Drag on ROI Original | Define manual rectangle; select Manual/Combined and rerun |

X/R/C/Q/J/M/B/V/P are normal GameScene experiments, not controlled-demo shortcuts. Multimedia Laboratories lists five numbered laboratories. The image/compression/audio entries launch normal gameplay with instructions; foveation and ROI open the Advanced Lab. The [guide](DEMO_GUIDE.md#b-complete-controls) lists all interface settings, exports and mouse actions.

## Multimedia techniques

- **Spatial resolution:** X downsamples the current canvas then enlarges it with nearest-neighbor display.
- **Color processing:** R zeroes unselected channels; C applies display-only CSS grayscale/negative filters. CSS filtering is not baked into canvas pixels.
- **JPEG and quality:** J saves actual browser encodings. Q decodes JPEGs and computes RGB MSE and PSNR; results appear in the Console.
- **Audio:** the existing laser uses FM-style synthesis, a decaying envelope and uniform quantization. B changes generated sample rate/quantization, M selects the supplied recording, and V displays a sampled waveform.
- **Animation:** layered animated backgrounds, sprites, projectiles and event-triggered sound.

### Foveated Rendering — visual simulation

**The full-resolution scene is rendered first, then Canvas post-processing demonstrates spatial quality allocation. This is not GPU variable-rate shading or optimized multi-resolution scene rendering. No GPU performance gain is claimed.**

| Geometry | Distribution |
| --- | --- |
| Uniform | Full-quality baseline |
| Radial | High/middle/peripheral quality around selected focus |
| Vertical | Default bottom 35% at 100% linear scale; middle 35% at 50%; top 30% at 25% |
| Player-Relative Vertical | High-quality horizontal band follows selected focus; player tracking follows ship |
| Directional | Configurable upward forward corridor: width, length, transition, offset |
| Gameplay-Aware | Corridor plus multiple object/event regions with temporal priority smoothing |

Tracking is independent: **fixed, player, mouse, adaptive, predictive**. Mouse is simulated gaze; gameplay importance is a heuristic. Neither is eye tracking. Adaptive follows player and adjusts quality budgets from frame-interval feedback; predictive extrapolates player velocity.

The Lab supports discrete/smooth transitions, heatmaps, boundaries, focus markers, exact HUD restoration, frozen-source comparisons and six-view comparison. Overlap uses maximum quality once. Estimated samples integrate area × linear scale² on a 24-physical-pixel midpoint grid with clipped edge cells. Source rendering, compositing, masks, interpolation and HUD restoration add work outside this idealized model.

The optimized Lab renderer caches unchanged quality fields and bounds high/middle compositing to the mask support, retaining the same equations and pixels. Select Original reference passes to compare with the preserved implementation.

Enlarge & Play targets 60 Hz preview updates and renders only the selected preview; actual cadence depends on CPU cost. It preserves aspect ratio and resumes a frozen source. Esc restores the dashboard; native browser Fullscreen is a separate optional action.

### Region-of-interest encoding

One clean source frame and semantic snapshot feed real browser JPEG encoding. The image is partitioned into 64/128/256-pixel tiles with high/middle/background qualities. A custom **NSROI001 (.nsroi)** container includes metadata and JPEG payloads and decodes independently. This is tiled JPEG ROI coding, not native JPEG 2000 ROI coding.

Strategies are automatic objects, player + HUD, player/enemies + HUD, manual + HUD and combined. Compare single uniform JPEG, uniform tiled JPEG and ROI tiled JPEG. Policies are selected qualities, bounded equal-byte search and bounded equal-ROI-PSNR search. Infeasible targets remain UNMATCHED. Package bytes include metadata; semantic coverage and whole-tile coverage are distinct.

Metrics are global/high/middle/background RGB MSE/PSNR. Zero error gives infinite PSNR; empty masks give N/A. Error visualization, tile boundaries, synchronized zoom, image/package export and independent import are available. Snapshot encoding/import and isolated benchmarking temporarily suspend source drawing, then restore prior scene state.

## Performance and experimental results

Live cards report reciprocal mean frame interval (Game FPS), frame mean/p95/median/min/max, full-scene CPU render duration, preview processing CPU duration and physical/logical dimensions. They use CPU wall time and browser frame intervals, not GPU timers.

The isolated benchmark freezes one source/state, hides source rendering and disables comparison/decorations. Modes run separately. Default: 2 s warm-up, 10 s measurement, 3 trials per geometry; Quick: .15 s/.5 s/1 trial. Final preparation also measured .5 s warm-up, 2 s measurement, 2 trials. See the [actual measured tables and conditions](docs/RELEASE_VALIDATION.md#measured-results) and [release benchmark JSON](docs/release/benchmark-results.json).

The measurements show extra post-processing cost despite theoretical sample reductions. ROI may improve important-region PSNR while creating a larger file than uniform JPEG. Neither feature guarantees a performance or compression-ratio improvement.


## Final release navigation and rendering benchmark

The main menu now provides **Play Game**, **Multimedia Laboratories**, **Performance Benchmark**, **Guided Demo**, and **Controls and Instructions**. Back/Home are explicit controls. Five laboratories keep the existing content: 01 Image Sampling & Color, 02 Compression & Image Quality, 03 Audio Sampling & Synthesis, 04 Foveated Rendering, 05 ROI Encoding. Keyboard experiment shortcuts remain unchanged. Guided Demo presents nine concise steps and an Open this step action.

**Optimized full quality is the default game path. Original baseline / Optimized full quality** can be selected during normal play using the navigation control. The optimized path reuses an opaque full-resolution composite of the three background layers while their frames/transforms are unchanged, rebuilding when the existing 8 Hz animation changes. It adds one backing-size cache per active applicable scene, about 9.9 MiB at 1350 × 1920. All nine animation frames are pixel-identical in automated comparison. Unsupported camera/object states fall back to original sprite rendering. Output resolution, gameplay objects, original animation cadence and physics remain unchanged.

The dedicated Performance Benchmark uses the same current assets and a seeded frame-index replay, separate from normal-game difficulty. Choose **Normal (24), Medium (120), High (360)** visible stress sprites. Switch Original Baseline / Optimized in real time or run all eight modes: Original Baseline, Uniform, Radial, Vertical, Player-Relative Vertical, Directional, Gameplay-Aware, Optimized Full-Quality Canvas. All modes use 1350 × 1920 output, the same per-stress draw workload/seed, and equal configured time windows. Alternate trial order reduces systematic ordering bias. No delays or artificial baseline slowdown are introduced.

Default automatic run: 1 s warm-up and 3 s measurement, 2 trials per mode. Check all three stress levels for the full matrix. The final recorded run uses .5 s warm-up, 3 s measurement and 2 trials: 48 measured combinations. The scene replays one logical step per rendered frame; it measures rendering throughput with a controlled workload rather than complete enemy-AI/physics gameplay throughput. A separate paired actual GameScene draw profile is also recorded.

Dashboard definitions: average FPS = 1000 / mean interval; current FPS = 1000 / latest interval; 1% low = reciprocal mean of slowest ceil(1%) intervals; drops = intervals over 25 ms for a 60 Hz target; stability = frame-time coefficient of variation. CPU is synchronous rendering/compositing wall time. Actual output/readback pixel counts and drawImage call counts are observed. Internal rasterized pixels, CPU/GPU utilization and GPU execution time are unavailable. Improvements use paired same-stress trials and can be negative. Foveation still renders the full source first and its sample model remains theoretical.

See [complete release results and limitations](docs/RELEASE_VALIDATION.md), [raw benchmark](docs/release/benchmark-results.json), [actual-game profile](docs/release/actual-game-profile.json), and [final presentation PNG](docs/presentation/Final_Performance_Benchmark.png) / [SVG](docs/presentation/Final_Performance_Benchmark.svg). The slide matches the supplied Regional MSE & PSNR SVG palette and rounded-panel typography.

### Recorded final-release observations

| Rendering stress | Original CPU ms | Optimized CPU ms | CPU reduction | Original FPS | Optimized FPS |
| --- | --- | --- | --- | --- | --- |
| normal | 84.97 | 11.10 | 86.9% | 12.16 | 39.50 |
| medium | 85.54 | 16.07 | 81.2% | 9.29 | 15.87 |
| high | 106.54 | 15.44 | 85.5% | 5.00 | 8.60 |

Windows headless Chromium, .5 s warm-up, 3 s measurement, two trials per mode/stress. Figures are arithmetic means of trial means. Relative frame-time CV did not consistently improve; periodic cache rebuilding and scheduling still produce peaks. Foveation remained slower than the original full-resolution scene despite theoretical sample reductions. These are local observations, not GPU or universal FPS claims. The separate actual GameScene draw profile measured 82.74 ms versus 9.86 ms CPU wall time; it does not measure gameplay FPS.

## Architecture

~~~text
index.html                       Browser entry
src/main.js                      Game configuration and scene/Lab installation
src/scenes/                      Boot → Preload → Menu → GameScene
src/objects/                     Player, enemies/boss, score/lives, audio
src/components/                  Input, movement, weapon, health, collision, spawning
src/rendering/                   HD metadata, baseline and optional background composite reuse
 src/navigation/                 Menu, Home/Back and guided demonstration
 src/performance/                Seeded scene, performance dashboard and automatic benchmark
src/multimedia/                  Experiment manager, capture, metrics, controlled demo
  foveated/                      Quality fields, focus and Canvas compositing
  roi/                           Importance masks, package encoder/decoder, comparison
  benchmark/                     Timing and export
  ui/                            Lab DOM interface and CSS
assets/data/                     Asset pack, animation and HD metadata
assets/images/                   Current HD and retained original art
assets/audio/                    Existing recordings and license
assets/js/phaser.min.js           Bundled Phaser
src/lib/phaser.js                 Import bridge; src/types provides editor declarations
tests/                           Unit, optional smoke and extended browser suites
docs/screenshots/                Actual application captures
docs/validation/                 Current local audit and measurement evidence
DEMO_GUIDE.md                     Independent evaluator walkthrough
PROJECT_CONTEXT.md               Development and asset context
~~~

## Testing and validation

~~~sh
npm test
npm run test:browser
~~~

The first command uses Node's built-in runner and needs no installation: **10/10 passed**. The optional browser test expects a running local server and Playwright available separately. PLAYWRIGHT_MODULE selects an existing absolute module path; PLAYWRIGHT_CHROMIUM_EXECUTABLE selects a browser. NOVA_OFFLINE_BROWSER=1 enables test-only local-file route fulfillment when sandbox policy blocks localhost.

Extended suites and commands are in [tests/validation/README.md](tests/validation/README.md). Validation covered movement/diagonals/bounds, shooting, actual collisions, health/score/level/boss, death/respawn/game over, pause/audio state, all image/audio controls, six geometries/five trackers, ROI encoding/package round-trip, bounded searches, metrics, benchmark/cancel/export, clean capture and Enlarge & Play.

Source/test JavaScript is syntax-checked and configured asset paths exist. Chromium headless on Windows was tested through local-file request fulfillment because sandbox sockets denied localhost. Human listening, other browsers, mobile input, genuine GPU timing and the full default long benchmark were not evaluated. There is no build script. See the [release report](docs/RELEASE_VALIDATION.md) for separate passed/blocked/not-run evidence.

## Limitations

- Foveation adds full-frame post-processing; sample estimates do not prove frame-rate savings. More previews increase work.
- The canvas is portrait 1350 × 1920, not a 1920 × 1080 landscape game. Logical world remains 450 × 640.
- Codec quality parameters/timing vary by browser/machine. Independent JPEG headers and metadata can dominate tiled files; seams are possible.
- Q/J results use Console/downloads. Allow multiple downloads for J.
- Controlled demo is isolated without normal collisions/game over; normal-game shortcuts must be demonstrated in GameScene.
- Desktop keyboard play is implemented. Reload after Game Over; no dedicated restart button exists.
- GPU time and hardware utilization are unavailable through the Canvas API. Use browser Performance tools and platform GPU instrumentation for external measurements.

## Credits and licensing

The inherited code carries [MIT, copyright 2024 Dev Share Academy](LICENSE). Its tutorial foundation is acknowledged; the university project extends it. The code license does not automatically establish the rights to every bundled image.

| Material | Credit / local evidence |
| --- | --- |
| Base tutorial/code | Dev Share Academy; existing MIT notice preserved |
| Original ship/enemy/environment packs | Foozle; included [Readme](assets/images/foozle/Readme.txt) identifies Main Ship as commissioned from Baldur and CC0. It does not independently document every other pack |
| Existing recordings | Luis Zuno / Ansimuz; [supplied license](assets/audio/ansimuz/public-license.txt) permits use, modification and redistribution |
| Retained original page background | Piiixl, credited in inherited documentation; no separate local license found |
| Current HD art/sheets | Existing project-provided assets preserved byte-for-byte. Separate provenance/license record was not found; authors should confirm redistribution rights before publication |
| Phaser | Phaser contributors; bundled runtime identifies version 3.80.1. No separate third-party license notice was found locally; verify required notices before publication |

All source images and sound files remain unchanged. Gameplay, image/color/quality/audio algorithms and ROI coding are preserved. Menu navigation and equivalent Canvas rendering optimizations are the final-release changes. See [asset inventory](docs/CURRENT_ASSETS.json) and [current-session preservation hashes](docs/validation/baseline.json).
