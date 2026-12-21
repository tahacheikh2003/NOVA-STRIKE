# Advanced multimedia theory and implementation

## Spatial rendering resolution

Foveated graphics allocate higher sampling density around a focus and lower density elsewhere. The original research context uses gaze-dependent visual acuity; this application instead offers fixed, mouse, player, adaptive and predictive focus heuristics. Mouse/player/gameplay attention must not be called eye tracking.

Radial distance: `d = sqrt((x − fx)^2 + (y − fy)^2)`. Inner/outer boundaries select scales 1, .5 and .25 by default. Smoothstep interpolates quality near boundaries. Static vertical uses configurable top/middle/bottom boundaries. Player-relative vertical translates a high-quality band with the player's focus. Directional uses distance from an upward corridor; gameplay-aware adds multiple weighted regions. Maximum quality over overlapping regions prevents double-counting. Temporal smoothing uses `alpha = 1 − exp(−dt/tau)` and interpolates position, radius and weight; retiring regions decay rather than disappear abruptly.

The renderer draws a low-resolution offscreen image, overlays a middle layer and a higher layer through spatial masks, then restores full-quality HUD rectangles. It reuses buffers and never reads full-frame pixel data on every preview update. It is a post-processing visual simulation: source scene rendering has already happened at full resolution.

## Sample model and clipping

For nominal piecewise regions: `N = W H (a_high s_high² + a_mid s_mid² + a_low s_low²)`.

For smooth quality: `N ≈ Σ area(cell) × quality(cell center)²`. `Reduction = 100 (1 − N / (W H))`.

The implemented 24-pixel quadrature covers the physical visible frame, clips edge cells and evaluates maximum quality once per cell. It therefore handles offscreen circle portions and overlapping attention regions without summing complete circles. It has numerical error at curved/small boundaries and is labeled accordingly. It does not count real passes, memory copies, mask compositing, interpolation or full-resolution source rendering. Without smoothing or HUD protection, default static vertical reduces the idealized sample count by 54.375%.

True multi-resolution rendering would draw the original scene at low resolution and only draw high-resolution cropped regions before composition. The existing Canvas renderer's HD transformations, alpha effects, animation and legacy pixel filters make that a separate architecture project. This update does not replace the renderer or claim source rendering savings.

## Compression quality and ROI coding

Foveation changes spatial sampling. ROI coding changes encoded data allocation. Browser JPEG quality is global for each encoded image; it is not a native per-region control. Our experiment independently JPEG-encodes tiles, selecting quality according to a semantic priority map. It includes a uniform-tiled control to expose tile overhead.

NSROI001 package: 8-byte ASCII magic, 4-byte little-endian UTF-8 header length, JSON metadata, then JPEG payloads in record order. Metadata contains version, width, height, tile size and records `{x,y,w,h,priority,quality,bytes}`. Total encoded size is prefix + UTF-8 metadata + every JPEG payload. Decoder validates coverage, bounds, payload lengths, dimensions and trailing bytes. A reconstruction does not need the original pixels.

This is not JPEG 2000 ROI coding. T.800 Annex H describes native ROI coding within the JPEG 2000 coding system. A PNG of our reconstructed image is only a preview and must not be reported as the ROI compressed payload.

## Quality metrics

`MSE = Σ_RGB(original − decoded)² / (3 × selected pixels)`.

`PSNR = 10 log10(255²/MSE)`; exact equality gives Infinity. No selected pixels gives N/A. Alpha is not included. Global, high/middle-priority and background metrics use the same semantic masks in every comparison, not each method's inflated encoding tile map.

PNG ratio = original PNG bytes / encoded bytes. Raw RGB ratio = `W H × 3` / encoded bytes. These references must remain separately labeled. Size reductions can be negative. There is no guarantee ROI wins.

## Fair rate–distortion comparisons

Equal-budget searches measure actual bytes at each attempted quality. Tiled comparisons include all metadata. Selected results must fall within the displayed ±5% tolerance to be called matched; otherwise they are UNMATCHED. Equal-ROI-PSNR search instead targets the ROI-coded high-priority PSNR within ±0.5 dB. Search iteration limits and quality floors can make targets unattainable. Encoding/decode durations describe the selected candidates; end-to-end experiment time includes searching and evaluation.

## Sources

- Brian Guenter, Mark Finch, Steven Drucker, Desney Tan, John Snyder. *Foveated 3D Graphics*. ACM Transactions on Graphics / SIGGRAPH Asia, 2012. DOI: [10.1145/2366145.2366183](https://doi.org/10.1145/2366145.2366183). [Microsoft Research primary publication page](https://www.microsoft.com/en-us/research/publication/foveated-3d-graphics/).
- [ITU-T Recommendation T.800](https://www.itu.int/rec/T-REC-T.800), *Information technology — JPEG 2000 image coding system: Core coding system*, Annex H (coding of images with regions of interest). [2019 published text](https://www.itu.int/rec/dologin_pub.asp?id=T-REC-T.800-201906-S!!PDF-E&lang=e&type=items).
