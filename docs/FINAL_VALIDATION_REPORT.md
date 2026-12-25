# Final local validation and publication preparation

Historical pre-release audit. The current navigation/rendering release is documented in [RELEASE_VALIDATION.md](RELEASE_VALIDATION.md); the evidence below describes the earlier unmodified-runtime validation stage.

Date: **2026-12-25 (Asia/Beirut)**. All work was local. No remote repository, GitHub authentication, fetch/pull/push, commit, branch/configuration/history change, publishing or deployment was performed. The repository URL is a documented destination only.

## Identified project and initial audit

- Authoritative local checkout: D:/Year5/Multimedia/Mon travail/phaser-3-space-shooter-2a2969ba2d233deac31054c56a52deea2362561d. The previously mentioned direct Multimedia path no longer exists. A separate nested extraction also exists; it was not modified or used as the source of truth.
- Branch: **main**. HEAD: **0c3b3d83b92837159e3253bdf612fffad6e26d1a**, subject NOVA STRIKE - Multimedia Engineering Project, dated 2026-12-21 08:52:05 +0200. The local history contains one commit; no local tags. No package semantic version is declared.
- Initial working tree: clean, verified with an explicit git -C path after an initial sandbox/current-directory status error. Remote origin configuration was read locally only.
- Inspected 104 existing files, including 66 text/config/source/doc files; local file hashes were captured before edits. All 39 assets were inventoried. Filesystem parent/project instruction files were checked; none found.
- Enlarge & Play is confirmed directly in experiment-manager.js, advanced-lab.js and advanced-lab.css, then exercised in Chromium. It supports selected-only drawing, original/processed toggle, Esc/back, L/Normal game and same-round restoration.
- Architecture: index.html → bundled Phaser → src/main.js; Boot/Preload/Menu/GameScene plus isolated LabDemoScene; reusable input/movement/weapon/health/collision/spawn components; separate Canvas simulation, ROI encoder/decoder, performance monitor and DOM Lab UI.
- Phaser 3.80.1 is confirmed in the bundled runtime. Canvas is explicit in main.js. Runtime backing canvas 1350 × 1920 and logical/camera/world size 450 × 640 were checked.
- package.json has test and test:browser scripts, no dependencies/devDependencies and no build script. Node v24.15.0, npm 12.0.2 and Python 3.13.0 were available. Node 18+ is declared; Node 18 itself was not separately tested.

## Findings and corrections

No confirmed runtime bug required a gameplay or multimedia-algorithm change. All production source, renderer, assets, animations, loader configuration, audio and LICENSE remain byte-identical to the initial local baseline.

Documentation corrections:

1. Replaced tutorial-only README, obsolete horizontal-only controls, unrelated issue/discussion links and old external demo claims with verified NOVA-STRIKE documentation and actual local screenshots.
2. Added root DEMO_GUIDE.md with independent setup, full controls, nine-minute sequence, expected output/metrics, baseline comparisons, troubleshooting and checklist. Existing docs/DEMO_GUIDE.md redirects to the maintained guide.
3. Documented all six geometries, five tracking strategies, Enlarge & Play, actual tiled-JPEG ROI and performance metrics. Clearly separated theoretical sample reduction, CPU timings and unmeasured GPU performance.
4. Put Taha al Cheikh before Mostafa Esber in new project documentation as requested. Existing in-game credits were preserved. Supervisor name remains explicitly unverified.
5. Documented licensing evidence and missing provenance instead of inventing terms for current HD art or third-party files.
6. Expanded .gitignore for optional dependencies, local validation cache, automation reports, logs and local environment files; actual documentation screenshots/results remain tracked candidates.

Validation tooling changes:

- Existing tests/browser-smoke.mjs now supports an existing Playwright module/browser path and optional local-file transport; ordinary HTTP remains its default. It remains optional, with no package dependency added.
- Added tests/validation suites for deterministic movement/image tests, actual gameplay collisions, enlargement, full Lab integration and screenshots. Environment-specific tool paths are supplied at execution, not committed.
- Added baseline hashes, actual measurements, exported sample package/JSON/CSV, screenshots and this report. Historical implementation reports/results remain dated historical evidence; they were not overwritten with invented current results.

Twenty actual screenshots and the raw validation evidence are included. Chromium-generated debug.log and the project-local npm cache are ignored temporary artifacts. The exact changed/new file list is [CHANGE_MANIFEST.json](validation/CHANGE_MANIFEST.json). Runtime/asset preservation is [PRESERVATION.json](validation/PRESERVATION.json).

## Validation results

| Check | Outcome | Evidence / scope |
| --- | --- | --- |
| Dependency inspection | PASS | No npm packages required; Phaser/assets present locally; no installation needed |
| npm --offline test | PASS | 9 tests, 0 failures; built-in Node runner |
| JavaScript syntax | PASS | All 51 source/test .js/.mjs/.cjs files checked using node --check |
| Asset pack paths | PASS | Every configured source file exists; all 39 asset hashes preserved |
| Build | NOT APPLICABLE | No build command or bundler exists; static ES modules run directly |
| Local server process | STARTED | Python HTTP server launched from authoritative project root, then stopped after validation |
| Direct HTTP localhost navigation | BLOCKED | Sandbox denied localhost sockets (ERR_NETWORK_ACCESS_DENIED; shell HTTP probe also denied) |
| Existing optional browser smoke | PASS with local transport | Same-source pixels, six geometries, five trackers, native ROI codec, benchmark, download, reopen |
| Movement/image regression | PASS | 8 check groups; arrows/diagonals/200 speed cap/damping/bounds, shoot, P, X/R/C/Q/J, 4 image sizes, death lock/respawn, resize/camera |
| Gameplay regression | PASS | Natural scout/fighter spawning, movement/fire; real bullet/enemy and enemy-bullet/player overlaps; health, score, level 2, boss movement/fire; audio pause/resume; three lives to Game Over |
| Enlarge & Play | PASS | 6 check groups; larger canvas/focus/input; selected-only processing; original/processed; all modes/back; pointer/resize; same player instance; L; menu demo → normal game |
| Advanced Lab | PASS | 11 check groups; six modes/five trackers; frozen common source; actual native-resolution PNG/JPEG/tiled/ROI; metrics/metadata; independent package decode/import; bounded searches; benchmark/export/cancel; repeated open/close and state restoration |
| Performance dashboard | PASS | Sizes, measured CPU/frame data and theoretical fields verified; six modes, quick and two-trial benchmark paths |
| Actual screenshots | PASS | Menu, controls, gameplay, all geometries, ROI, dashboard, benchmark and enlargement captured in Chromium |
| Browser exceptions / Console errors | PASS | No page errors in successful suites; collected image/Lab Console logs contain no error entries |
| Source/asset preservation | PASS | All src/** and assets/** matched pre-edit SHA-256 hashes |

Successful browser execution used current local project files fulfilled through Playwright routes. Test-only window references/manual clock stepping do not alter stored production source. Movement tests disable random collisions only to isolate controls; a separate suite exercises actual registered collisions. Raw evidence: [docs/validation](validation/).

The initial direct localhost smoke attempt failed because of sandbox networking, not a verified game bug. After enabling the documented local transport, the smoke test passed. No final application test remains failed. Unit/runtime tests are sample-based validation, not proof against every possible interaction.

### Not performed / remaining manual checks

- Human listening and subjective audio quality; automated tests checked existing playback/synthesis control state and absence of exceptions.
- Firefox, Safari, mobile/touch play, fullscreen user-permission behavior and cross-machine compatibility.
- Genuine GPU timing/utilization or source-scene work reduction; these are not implemented measurements.
- Full default 2 s/10 s/3-trial benchmark; quick and shorter repeated runs were executed instead.
- Native-resolution exhaustive equal-budget/PSNR search across all inputs. Bounded search correctness/infeasible outcomes were tested on a labeled 225 × 320 current-frame fixture, while real selected-quality compression/decoding/metrics were tested at 1350 × 1920.
- GitHub state, remote contents, hosted deployment and upstream licensing verification; remote access was explicitly prohibited.

## Measured results

These are actual **Windows headless Chromium 153.0.8010.12** observations, not predicted classroom performance. Source: [presentation-results.json](validation/presentation-results.json), timestamp 2026-12-24T22:38:37.081Z. Physical frame 1350 × 1920; logical world 450 × 640. Current assets, controlled scenario, player tracking, .5 s warm-up, 2 s measurement, 2 trials per geometry, no CPU stress, overlays disabled for benchmark. Scene rendering is suspended; source/state/focus are shared across modes. Timing is performance.now() CPU wall time; browser scheduling, headless execution and machine load affect results. High variation and short trials limit generalization.

| Geometry | CPU mean trial 1 (ms) | CPU mean trial 2 (ms) | CPU p95 trials 1 / 2 (ms) | Theoretical reduction |
| --- | --- | --- | --- | --- |
| uniform | 0.25 | 0.38 | 0.60 / 0.60 | 0.00% |
| radial | 127.26 | 97.92 | 150.90 / 116.50 | 80.23% |
| vertical | 103.03 | 54.18 | 136.20 / 81.10 | 51.86% |
| player-vertical | 50.74 | 67.84 | 67.00 / 84.10 | 53.83% |
| directional | 88.49 | 133.80 | 123.90 / 289.60 | 72.60% |
| gameplay-aware | 159.43 | 98.90 | 178.60 / 115.20 | 48.16% |

Per-trial sample counts, medians, extrema, rAF intervals and all settings are in JSON. Theoretical samples are an area × scale² model, not measured operations. The additional Canvas processing is slower than uniform in this environment. No GPU improvement is supported.

ROI measurement: one current clean reference, 256-pixel tiles, Automatic objects, uniform q=.5; ROI background/middle/high q=.15/.6/.95. Different selected qualities are not equal-byte or equal-quality matching. Metrics below use the same original RGB reference and semantic mask. Bytes include metadata.

| Method | Total bytes | Metadata bytes | Global PSNR (dB) | High-region PSNR (dB) | Encode / decode (ms) |
| --- | --- | --- | --- | --- | --- |
| uniform | 60,175 | 0 | 39.79 | 35.22 | 53.90 / 30.00 |
| tiled | 99,113 | 3,635 | 39.79 | 35.22 | 195.00 / 88.60 |
| roi | 310,193 | 3,686 | 38.44 | 40.69 | 280.30 / 67.00 |

In this frame ROI improved important-region PSNR but used more bytes than uniform JPEG. Preserve the uniform tiled control to expose overhead. A separate native 128-pixel-tile test and .nsroi round-trip are in [advanced-lab-test-results.json](validation/advanced-lab-test-results.json); do not mix its numbers with this table. Rate-search fixture results are [separately labeled](validation/advanced-lab-rate-control-tests.json).

## Documentation and publication readiness

README.md and root DEMO_GUIDE.md are complete for the verified implementation. Real captures are in docs/screenshots and use relative README links. Development context links to this audit. No asset was replaced or downgraded. The inherited MIT file remains intact.

Remaining submission information: official supervisor name; independent provenance/redistribution permissions for current HD art, retained Piiixl background and any packs not covered by supplied notices; missing separate Phaser notice. These are documented gaps, not fabricated licenses. Confirm them manually before public redistribution.

## Launch instructions

Open a terminal in the folder containing index.html:

~~~sh
python -m http.server 8000 --bind 127.0.0.1
~~~

Open http://127.0.0.1:8000/. Windows alternative: py -3; Linux/macOS: python3. Start Game for normal experiments; L or Advanced Multimedia Lab for the dashboard. Ctrl+C stops the server. npm test runs unit tests; there is no build command.

## Suggested manual Git steps — not executed

Suggested commit message: **docs: validate NOVA-STRIKE and prepare academic demo and publication**

Review [CHANGE_MANIFEST.json](validation/CHANGE_MANIFEST.json), then manually run in this checkout:

~~~sh
git status --short
git diff --check
git diff -- README.md DEMO_GUIDE.md .gitignore PROJECT_CONTEXT.md docs/DEMO_GUIDE.md tests/browser-smoke.mjs
git add README.md DEMO_GUIDE.md .gitignore PROJECT_CONTEXT.md docs/DEMO_GUIDE.md docs/FINAL_VALIDATION_REPORT.md docs/screenshots docs/validation tests/browser-smoke.mjs tests/validation
git diff --cached --stat
git commit -m "docs: validate NOVA-STRIKE and prepare academic demo and publication"
# Only when you choose to upload and after confirming asset rights:
git push origin main
~~~

No command in the staging/commit/upload sequence above was executed. No remote was accessed, no authentication requested and no Git configuration/history/branch was changed.
