# NOVA-STRIKE — Independent Demonstration Guide

Run and present the project without developer assistance. Suggested duration: **nine minutes**, excluding setup and optional long encodes. Developers: **Taha al Cheikh; Mostafa Esber**. [Project overview](README.md) · [Release validation and measurements](docs/RELEASE_VALIDATION.md).

## A. Quick start

### Required software

- Desktop browser with JavaScript, Canvas 2D, Web Audio and browser JPEG/PNG codecs; recorded tests used Chromium headless on Windows.
- Keyboard and mouse.
- Python 3 or another static HTTP server.
- Node.js 18+ only for tests. No npm installation is needed for the application.

### Download and launch

Use the extracted submission folder or an existing checkout. To obtain another copy manually later, download the repository ZIP or run:

~~~sh
git clone https://github.com/tahacheikh2003/NOVA-STRIKE.git
cd NOVA-STRIKE
~~~

These are evaluator instructions; final preparation did not access the remote repository.

Inside the folder containing index.html, run:

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

Windows alternative: py -3 -m http.server 8000 --bind 127.0.0.1. On macOS/Linux use python3. Open **http://127.0.0.1:8000/**, wait for the menu and click the page to unlock audio. Keep the terminal open; stop with Ctrl+C. Do not use file://.

Optional unit tests in another terminal:

~~~sh
npm test
~~~

Expected: 10 passed, 0 failed. There is no build step. [Optional browser-test setup](tests/validation/README.md).

## B. Complete controls

### Keyboard

Click the canvas/preview before gameplay input. After editing a form field, click the preview again. X/R/C/Q/J/M/B/V/P apply in **normal GameScene**, not the isolated Lab demo.

| Key | Action |
| --- | --- |
| Four arrows | Move; combine axes for diagonals |
| Space | Shoot; hold while moving |
| P | Pause/resume physics, timers, tweens and sampled playback; show PAUSED overlay |
| X | Factors 1 → 2 → 4 → 8 → 1; fourth press restores original |
| R | Red → green → blue → original; fourth press restores full color |
| C | Grayscale → negative → original; third press restores normal display |
| Q | Console table for JPEG .9/.5/.1, MSE and PSNR |
| J | Four downloads: Original_PNG.png, JPEG_High.jpg, JPEG_Medium.jpg, JPEG_Low.jpg; Console size table |
| M | Switch synthetic/original shooting sound; initially synthetic |
| B | Cycle 8 kHz/8 bit, 3 kHz/2 bit, 44.1 kHz/16 bit; log parameters |
| V | Toggle waveform; shoot in synthesis mode to draw/update it |
| L | Open/close Lab; from enlarged view return directly to normal game |
| Esc | From enlarged view return to dashboard |

### Mouse and interface

| Interface | Action |
| --- | --- |
| Play Game / Controls and Instructions | Begin/resume normal round / display all controls |
| Multimedia Laboratories | Five numbered image, compression, audio, foveation and ROI entries |
| Laboratories 04 / 05 or floating Foveation & ROI Labs | Advanced Lab; from menu it starts a controlled scenario |
| Lab tabs | Foveated Rendering, ROI Coding, Processing Analysis, Theory & Methodology |
| Geometry / Focus tracking | Independent spatial distribution and tracking selection |
| Resolution / radial / vertical / corridor controls | Scales, radii, normalized coverage, width/length/offset/transition |
| Temporal / predictive / adaptive controls | Smoothing, prediction horizon, target frame budget and adaptive limits |
| Smooth / heatmap / boundaries / marker / Keep HUD | Visualize zones and preserve source-resolution HUD |
| Compare all six / Preview frequency | Shared-source six-way view; 3/6/10/20 Hz preview updates |
| Freeze experiment source / Reset settings | Freeze comparison input only / restore defaults |
| Controlled demo / Reset scenario | Suspend current scene and use isolated repeatable scenario / reset positions and animations |
| Previous / Next lab step / Restart lab walkthrough | Four-step sequence: uniform, radial, ROI encode, benchmark tab; Quick benchmark still needs a click |
| Enlarge & play | Expand selected canvas, focus keyboard, resume source, target 60 Hz |
| Show original / Show processed | Switch enlarged view without restarting; absent when only uniform selected |
| Back to lab / Normal game / Close lab | Dashboard / same normal round or new round from menu demo / prior scene |
| Fullscreen | Request browser fullscreen; independent from enlargement |
| Mouse over preview | Move focus only in Mouse (simulated gaze) mode; no eye tracking |
| Capture clean frame | Capture reference pixels and semantic state for ROI |
| ROI strategy / Object padding | Automatic, player, player/enemies, manual or combined; HUD remains protected |
| Drag on Original | Define manual rectangle; choose Manual/Combined and rerun |
| Tile size / q fields | 64/128/256 pixels; high/middle/background/uniform JPEG qualities |
| Comparison / Budget / Tolerance | Selected qualities, equal bytes or equal ROI PSNR; target/tolerance |
| Run comparison / Cancel | Encode/decode/measure / abort and restore scene |
| Synchronized zoom / scroll | Scale and align ROI comparison views |
| Error heatmap / tile boundaries | Reconstruction error / JPEG tile grid |
| Download ROI package / Reconstruction PNG / Original PNG | Save .nsroi / reconstructed view / reference image |
| Decode saved package | Independent .nsroi reconstruction; no reference-dependent metrics |
| Warm-up / Measurement / Trials | Configure isolated benchmark |
| Quick benchmark / Run benchmark / CPU stress | Short preset / configured run / optional timed extra CPU work |
| Export JSON / CSV / comparison PNG | Save actual conditions/results or comparison image |

## C. Guided nine-minute demonstration

Open Developer Tools **Console** before starting (usually Ctrl+Shift+J on Windows). Q/J/audio parameters appear there. Allow multiple downloads. Restore toggles after each experiment.

### 0:00–0:45 — Normal baseline

1. Click Play Game. Click canvas, move with arrows and Left+Up, then shoot with Space.
2. Observe enemies, bullets, score/lives and damage. Press P, observe PAUSED, then P again.
3. Concept: animation, input, physics and event-synchronized sound. Baseline is normal full-quality rendering. There are no Lab metrics yet; do not invent an FPS observation.

### 0:45–2:00 — Spatial sampling and color

1. Press P to stay safe. Press X four times slowly: coarse blocks increase, then original returns. Read Resolution Factor Console entries.
2. Press R four times: red, green, blue, original. Explain zeroed RGB channels.
3. Press C three times: grayscale, negative, original. Explain display-only CSS filtering.
4. Compare with the restored baseline visually. These controls do not themselves report GPU savings or quality scores.

### 2:00–3:00 — JPEG and quantitative quality

1. With original appearance restored, press Q. Wait for three Console rows: .9/.5/.1 JPEG quality, MSE, PSNR.
2. Press J once; allow four downloads. Read encoded sizes; inspect JPEG_Low against Original_PNG if time permits.
3. Concept: lossy compression, file size and reconstruction error. Higher PSNR means less RGB error against the same reference. Lower quality generally shows more artifacts; use the measured numbers rather than a promised ranking.

### 3:00–3:40 — Existing audio experiment

1. P resumes gameplay. Initial shooting mode is synthetic. Press V and shoot: waveform appears.
2. Press B and shoot, repeat twice to cycle sample rates/bit depths. Read Console parameters and listen on the classroom computer.
3. Press M and shoot for original recording; M restores synthesis, V hides waveform.
4. Concept: FM-style synthesis, envelope, temporal sampling and quantization. No audio-quality metric is implemented; listening is qualitative.

### 3:40–4:05 — Controlled comparison

1. Press L, click Controlled demo, then Reset scenario. Current normal scene is suspended; controlled scene has no collision/game-over interruption.
2. Select Geometry: Uniform Rendering and Focus tracking: player.
3. Observe physical/logical size, frame interval and CPU cards. Freeze experiment source for identical-frame comparisons.
4. Concept: fair source/state comparison. Freeze affects experiment input only; normal gameplay can continue underneath when using the real game rather than the demo.

### 4:05–5:40 — All geometries and tracking strategies

| Select / do | Expected appearance and concept | Metrics / baseline comparison |
| --- | --- | --- |
| Radial, heatmap, boundaries | High quality around focus; lower quality away | Estimated samples/reduction vs actual preview CPU; uniform on left |
| fixed → player → mouse → adaptive → predictive | Center; ship; mouse; feedback-controlled quality; velocity extrapolation | Adaptive needs sustained frame-budget feedback; predictive differences require movement |
| Return player; Vertical | Bottom 35% high, middle 35% middle, top 30% peripheral | Linear scales 1/.5/.25; sample model uses scale² |
| Resume live source; Player-Relative Vertical; click preview, Up/Down | High band follows ship vertically | Static vertical ignored ship; player-relative follows selected focus |
| Directional; adjust width/length/offset | Upward corridor follows ship | Estimated area/sample change; actual CPU remains separately measured |
| Gameplay-Aware | Multiple smooth regions around relevant objects/events | Overlap counted once; priority heuristic, not eye tracking |

Toggle Smooth transitions, boundaries and heatmap; keep HUD enabled. Optionally Compare all six briefly, then uncheck it because it adds work.

Explain: the source is rendered full-resolution first, then Canvas layers are downsampled/composited. Theoretical reduction does not demonstrate less GPU work. Measured CPU can be worse than uniform.

### 5:40–6:10 — Enlarge and return

1. Select Radial/Directional, click Enlarge & play; move and shoot.
2. Show original, then Show processed: same round continues.
3. Esc restores dashboard. Enlarge again, then Normal game or L restores normal play.
4. Press L and Controlled demo again for the remaining experiments. Target preview is 60 Hz, not a guaranteed FPS. Aspect ratio is preserved; side space is expected for a portrait game.

### 6:10–7:50 — Real ROI encoding

1. ROI Coding → Capture clean frame. Automatic objects; Tile size 256 for speed; selected qualities; high .95, middle .6, background .15, uniform .5.
2. Run comparison. Wait for tile progress. Source rendering pauses temporarily and restores afterward; use Cancel if needed. On a slow machine this step may exceed the suggested time.
3. Scroll Original, Uniform JPEG, Uniform tiled control, ROI reconstruction and Semantic importance map. Enable tile boundaries/error map; zoom and align a ship across views.
4. Read actual bytes including metadata, global/ROI/background MSE and PSNR, semantic vs tile coverage, encode/decode milliseconds. Selected qualities are not a matched-rate comparison. ROI can improve ship quality while increasing total bytes.
5. Download ROI package; choose it under Decode saved package. Reconstruction succeeds without source pixels; old regional metrics clear. A reconstructed PNG is only a preview, not the package.
6. Optional: new capture, drag manual rectangle, select Manual/Combined and rerun. Or equal-byte target near actual observed sizes; UNMATCHED is valid if bounded search cannot meet target. Equal ROI PSNR tolerance is ±.5 dB.

### 7:50–8:45 — Dedicated rendering benchmark and export

1. Click Home, then Performance Benchmark. Choose Normal stress. Switch Original baseline and Optimized rendering while watching actual CPU/frame measurements.
2. For a short classroom sequence set warm-up .2 s, measurement 1 s, trials 1, all-stress unchecked. Run all modes. These short windows demonstrate the procedure; use longer defaults for reportable classroom results.
3. Discuss CPU mean/p95, average/1% low FPS, drops, stability CV and theoretical reduction separately. If a window has too few intervals, FPS can be N/A rather than fabricated.
4. Export results JSON. The separate Processing Analysis tab in the Advanced Lab retains its original frozen-source Quick benchmark and JSON/CSV exports.
5. For later robust collection use 1 s warm-up, 3 s measurement and 2 trials; all three stresses take about 192 seconds plus overhead. The final supplied dataset instead uses .5/3/2, all stresses.

### 8:45–9:00 — Interpret and restore

Back restores the prior scene. Open laboratory 04 → Theory & Methodology to explain spatial sampling vs ROI bit allocation, Canvas simulation vs GPU optimization and tiled JPEG vs native JPEG 2000 ROI. Home or Normal game restores normal navigation/play.


## Final release menu and optional controlled rendering benchmark

Use **Guided Demo** on the main menu for the integrated nine-step guide. Each step gives the exact technique/controls; Open this step navigates to normal gameplay, foveation, ROI or the dedicated benchmark. Previous/Next and Close guide remain accessible. Home returns to the menu without destroying a paused normal round; Play Game resumes it.

The five laboratories are: 01 Image Sampling & Color (X/R/C), 02 Compression & Image Quality (Q/J), 03 Audio Sampling & Synthesis (M/B/V/Space), 04 Foveated Rendering, 05 ROI Encoding. All prior controls remain valid. Laboratory 04 offers Original reference passes and Optimized bounded passes; both use the same quality model. Processing Analysis retains the former isolated post-processing benchmark.

For the dedicated game-rendering demonstration:

1. Home → Performance Benchmark. Wait for the seeded current-asset scene. Arrows/Space are playable outside automatic runs. Stress changes draw workload only, never normal-game rules.
2. Choose Normal, Medium or High. Switch Original baseline and Optimized rendering. Watch current/average/1% low FPS, mean/p95 frame times, drops, CPU wall time and stability CV. Output stays 1350 × 1920 in both paths.
3. For automatic comparison set warm-up 1 s, measurement 3 s, 2 trials; optionally enable all three stress levels. Click Run all modes. Inputs disable while measurement runs. Cancel aborts and restores interactive mode. Back restores prior scene; Home restores menu.
4. Eight modes run on the same seeded fixed-step replay and per-stress workload. Trial order alternates. The full all-stress default is about 192 seconds plus rendering/scheduling overhead, so use the selected stress in a short classroom walkthrough.
5. Scroll to Measured trials and export JSON. Positive CPU/frame improvement means lower time; negative means regression. FPS improvement uses the corresponding paired baseline trial. Small sample counts limit 1% low interpretation.
6. Explain that optimized full-quality rendering reuses unchanged background composites. Foveation modes still add post-processing, even when model sample reduction is large. Pixel-identical cache validation and actual measurements are in docs/RELEASE_VALIDATION.md.
7. No GPU timer/utilization is available through this Canvas pipeline. For external investigation, record the same workload in browser Developer Tools Performance and platform GPU tools, retaining browser, hardware, duration and stress settings. Do not treat CPU wall time or theoretical samples as GPU utilization.

During normal gameplay, the bottom navigation renderer selector also switches Original baseline / Optimized full quality without changing the round. Back to lab/Esc and Normal game remain available in Enlarge & Play.

## D. Troubleshooting

| Symptom | Resolution |
| --- | --- |
| Blank page / module CORS | Use HTTP, not file://; index.html, src and assets must be siblings |
| Python unavailable | Try py -3 or python3, or VS Code Live Server |
| Directory listing / 404 | Serve the folder containing index.html; extracted ZIP may have extra nesting |
| Port occupied | Serve port 8001 and open http://127.0.0.1:8001/ |
| Slow initial loading | Wait for large local assets; inspect Console/Network for missing files |
| Old UI / no enlargement | Ctrl+F5; verify server root is current project, not historical copy |
| Keys do not move | Click canvas; release keys; form inputs consume arrows. Encoding/benchmark temporarily suspends scene |
| P/X/audio keys inactive in demo | Return to normal GameScene; controlled demo does not install those experiments |
| Q/J seem inactive | Open Console; wait for async Q; allow J multiple downloads |
| Silent playback | Click page, unmute tab/system, resume P, shoot; Web Audio needs a gesture |
| Heatmap obscures colors | Disable heatmap to see actual processed image |
| Small game / want to return | Enlarge & play; Esc/Back to lab for dashboard; Normal game/L for normal round |
| Lab slow | Two views, 3/6 Hz, 256-pixel tiles, Quick benchmark, fewer heavy tabs |
| ROI slow / scene paused | Wait for progress or Cancel; snapshot processing temporarily suspends drawing |
| UNMATCHED | Choose target near measured size; metadata/codec bounds may prevent match |
| Import lacks PSNR | Expected without matching original reference |
| npm build missing | Expected: no bundler/build; use HTTP server |
| Playwright unavailable | Unit tests still work; optional automation uses existing installation via PLAYWRIGHT_MODULE |
| Automated localhost denied | Sandbox restriction; NOVA_OFFLINE_BROWSER=1 enables local-file test transport. Regular desktop use should use local HTTP |
| Game Over | Reload; no dedicated restart button. Avoid manually restarting scenes in Console |
| Fullscreen denied | Enlarge still works; native fullscreen follows browser policy |

## E. Demonstration checklist

Before:

- [ ] Serve correct folder, open HTTP URL, wait for menu.
- [ ] Open Console; allow sound/multiple downloads; check speakers.
- [ ] Prepare controlled scenario; read Canvas-simulation limitation.
- [ ] Close heavy tabs and choose two preview views.

During:

- [ ] Movement, shooting, pause; restore X/R/C.
- [ ] Q/J tables/downloads; existing M/B/V audio experiment.
- [ ] Six geometries, five trackers, HUD and heatmap.
- [ ] Enlarge, switch baseline/processed, Esc, resume normal game.
- [ ] ROI capture, actual encode/decode, bytes/PSNR/overhead.
- [ ] Quick benchmark, export, distinguish model from CPU measurements.
- [ ] State limitations and restore prior scene.

After:

- [ ] Keep timestamped exports with machine/browser/settings.
- [ ] Stop server with Ctrl+C.
