# Experimental methodology

## Controlled source and current assets

The clean frame is copied at renderer POST_RENDER, before legacy core postrender filters. CSS filters and DOM dashboard overlays are excluded. The source always uses current loaded textures; runtime exports list source URLs, source dimensions and frame counts. `CURRENT_ASSETS.json` fingerprints the inspected assets. Historical PNG/JPEG/MSE/PSNR figures are not current measurements.

All comparison cards use exactly one source canvas/object snapshot per preview update. Freezing preserves that reference while the game continues unless an isolated analysis temporarily suspends the scene. ROI capture creates its own frozen reference that cannot be changed by subsequent live frames. The same semantic masks are used for every compressed reconstruction. Scene objects are mapped through restored camera transforms and actual physical-to-logical ratios, not hardcoded CSS or old sprite dimensions.

## Resolution experiments

Select geometry separately from tracking. Begin with discrete vertical 35/35/30%, scales 1/.5/.25, then enable smoothing and compare. Move the player for player-relative and directional modes. Gameplay-aware uses semantic objects, incoming velocities, health changes, new shots and effects; it has no eye-tracker data. Test focus near all boundaries. HUD copies are restored after overlays.

The theoretical model is midpoint quadrature with clipped edge cells. It estimates visible physical area and squared linear sampling density; it does not measure rendering work. Actual live frame intervals include the entire application. Preview CPU is separately timed and includes masks, downsampling, compositing and educational overlays. All-six view comparisons add work.

## Encoding experiments

Capture once; select automatic/player/player+enemies/manual/combined masks and padding. Inspect semantic versus encoded-tile coverage. Run uniform JPEG, uniform tiled and ROI tiled on the same reference. Use actual Blob sizes; ROI package includes required metadata. Record PNG and raw RGB references separately. Do not compare captures from different times.

For selected qualities, use the explicit q controls. For equal-byte experiments, select a budget and preserve the configured high/middle ROI qualities while searching background quality; uniform controls search their own global quality. A result is matched only within ±5% of the target. For equal-ROI-quality experiments, match uniform controls to the ROI-coded high-priority PSNR within ±0.5 dB. Empty or infinite target ROI PSNR cannot be searched and is reported as an experiment error. Bounded searches can return unmatched results.

Actual encoding/decoding runs asynchronously. During snapshot analysis the source scene and live preview are temporarily suspended and later restored, including on cancel. This isolates encoding from unnecessary live HD rendering and prevents source contamination. Exported reconstruction PNG bytes are never used as encoded ROI package bytes.

## Performance protocol

Use controlled demo reset or capture a reproducible reference. Full settings: 2 seconds warm-up, 10 seconds measurement, three trials for each of the six geometries. Quick classroom setting: .15 seconds warm-up, .5 seconds measurement, one trial. Each geometry runs separately on the same frozen HD source/state/focus/settings. Disable comparison drawing and all overlays. Original scene update/rendering is temporarily paused/hidden and restored after the run.

`performance.now()` brackets each post-processing render; report CPU wall-time mean, median, p95, min and max. rAF intervals/FPS are independently collected and include scheduling. Source scene rendering is excluded from isolated processing timings. The optional CPU stress control is explicitly labeled and included in every measured mode. No artificial sleep is inserted to manufacture adaptive behavior or improvement.

Record timestamp, browser, renderer, logical/physical dimensions, asset inventory, preview settings, source frame ID, focus, visible object snapshot, warm-up/measurement/trials and stress setting. Export JSON and CSV. Run on the classroom computer, repeat after warm-up, avoid unrelated applications, and disclose thermal/background/browser limitations. Headless results are validation measurements, not performance guarantees.

## Validation

Run `node --test tests/multimedia.test.mjs`. Known cases include identical images; black versus white; empty masks; highest-priority overlapping masks; partial edge tiles; focus/corridor clipping; pointer borders; temporal smoothing; bounded adaptation; infeasible budgets.

Browser tests exercise menu entry, same-frame identity, tracking/movement, all geometries, current-asset JPEG payloads, independent package reconstruction, error/tile views, actual exports, quick benchmark cancellation and repeated scene transitions. Original game regression tests verify movement, shooting, respawning, pause, old image experiments and HD dimensions. See the implementation report for executed results and limitations.
