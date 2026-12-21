# Five-minute presentation demo

The larger university presentation can introduce the theory for about 15 minutes, followed by this controlled live demonstration. Start the project locally and let assets finish loading. Do not open index.html directly as a file URL.

## 0:00–0:40 — Baseline

1. Click **ADVANCED MULTIMEDIA LAB** on the main menu (or L while playing).
2. If opened from the menu, the controlled scenario starts automatically. **Controlled demo** also suspends the existing normal game without changing its difficulty or progress.
3. Click **Restart demo** and **Reset scenario**. The fixed scenario uses the repository's current HD background, player, five enemies, eight incoming projectiles, HUD and an animated effect; the player remains playable with arrows/Space and has no collision/game-over interruption in this dedicated scene.
4. Step 1 selects Uniform. Explain logical coordinates versus physical HD backing pixels. Original source is shared by all views.

## 0:40–2:00 — Foveation

1. Click **Next demo step**. Radial player focus and the heatmap are enabled.
2. Select fixed, player, mouse, adaptive and predictive tracking. Mouse is simulated gaze, not eye tracking.
3. Compare Vertical (bottom 35%, middle 35%, top 30%) with Player-Relative Vertical. Move Up/Down so the high band visibly follows.
4. Select Directional, then Gameplay-Aware. Point out forward corridor, nearby enemies, incoming projectiles and multiple temporally smoothed regions.
5. Toggle hard/smooth transitions, boundaries and heatmap. The legend is cyan high, amber middle, blue low.
6. Optionally enable **Compare all six** briefly; disclose its extra processing cost. Return to two views for smooth operation.
7. Distinguish theoretical sample reduction from measured CPU cost. This is full-HD-source post-processing, so GPU/source-scene savings have not been demonstrated.

## 2:00–3:40 — Real ROI encoding

1. Click **Next demo step** to capture and encode a frozen clean frame.
2. Wait for tile progress to finish. The source scenario is temporarily suspended during snapshot analysis and restored afterwards.
3. Show Original, Uniform JPEG, Uniform Tiled control, ROI reconstruction and semantic map. Zoom is synchronized. Scroll a magnified ship region across panels.
4. Explain semantic ROI coverage versus encoded tile coverage. Total .nsroi bytes include metadata.
5. Compare actual bytes, ROI/global/background PSNR and encoding/decode time. Highlight any regression rather than assuming ROI always wins.
6. If time allows, select Equal total byte budget and a realistic target near the observed package sizes. Wait for the bounded search. An infeasible target displays UNMATCHED.
7. Download the package, then use **Decode saved package** to show reconstruction without the original pixels. A reconstructed PNG is only a preview.

## 3:40–4:40 — Measured analysis

1. Click **Next demo step**, then **Quick benchmark**.
2. This freezes one source, suspends scene rendering, disables comparison draws/overlays, and times each geometry separately.
3. Explain actual CPU mean/p95 and rAF intervals versus theoretical sample reduction. More post-processing may mean slower results; that is a valid observation.
4. Export JSON and CSV. The export records browser, dimensions, current texture inventory, settings and benchmark conditions.

## 4:40–5:00 — Conclusion and restore

1. Open Theory & Methodology. Foveation allocates spatial sampling; ROI allocates compression quality/data.
2. State that this is Canvas visual simulation and tiled JPEG ROI, not true variable-rate shading or native JPEG 2000 ROI coding.
3. Close the lab (or L). The original menu/game and prior scene pause/visibility state return.

## Offline and recovery

All assets, code and experiments are local. Only external scholarly-reference links need internet. Use **Cancel** for long operations, fewer preview views, 3–6 Hz preview, and 256-pixel tiles on slower machines. Use Quick rather than the multi-minute full benchmark. Reset scenario for repeatability. Reload the local page if Web Audio was suspended by browser policy, then interact once. Do not substitute historical result numbers when encoding or timing fails; explain the limitation and use a previously exported measurement labeled with its timestamp and conditions.
