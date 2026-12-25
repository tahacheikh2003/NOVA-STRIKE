# Extended local validation

Run from the project root with Node.js 18+. No application dependencies are required. Browser tests need an independently available Playwright/Playwright Core installation and Chromium; no dependency was added to package.json.

PowerShell example using an existing installation:

~~~powershell
$env:PLAYWRIGHT_MODULE = 'C:/path/to/node_modules/playwright-core'
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE = 'C:/path/to/chrome.exe'
node tests/validation/hd.cjs
node tests/validation/gameplay.cjs
node tests/validation/enlarge.cjs
node tests/validation/lab.cjs
node tests/validation/screenshots.cjs
~~~

If Playwright is already resolvable normally, omit PLAYWRIGHT_MODULE. If its bundled browser is installed, omit PLAYWRIGHT_CHROMIUM_EXECUTABLE. runtime.cjs provides this optional tool selection; no machine-specific paths are checked in.

These suites fulfill browser routes from current project files without contacting external services. They inject test-only game references into the served main.js response; production files are unchanged. Some deterministic assertions stop the game loop, advance it manually and temporarily disable random collisions to isolate movement; gameplay.cjs separately exercises actual registered collision callbacks and natural enemy spawning. Screenshots are actual renders, including a labeled controlled demo.

- hd.cjs: backing/world dimensions, assets, movement, diagonals, boundaries, firing, pause, X/R/C/Q/J, export sizes, death/respawn, resize.
- gameplay.cjs: enemy spawn/movement/fire, real overlaps/damage/score/level/boss, sampled audio state, game over.
- enlarge.cjs: selected-only preview, keyboard, original/processed, all modes, Esc/L/Normal game, pointer/resize, same Player instance, menu-demo transition.
- lab.cjs: all geometries/trackers, shared frozen source, actual native-resolution ROI encoding/import/export, bounded search, isolated benchmarks/cancel and scene restoration. Rate-search functional cases use a labeled 225 × 320 downsample of the current frame; they are not HD performance measurements.
- screenshots.cjs: actual menu/control/mode/ROI/dashboard/enlarged screenshots and a separate .5 s warm-up / 2 s / 2-trial-per-mode measurement. It overwrites docs/screenshots and presentation-results.json with the current run.

Other suites also overwrite their named docs/validation evidence files. Keep exports together with their conditions; results vary across runs and browsers.

The existing smoke test can use normal HTTP (start Python server first):

~~~sh
npm run test:browser
~~~

For sandboxed execution with blocked localhost sockets:

~~~powershell
$env:NOVA_OFFLINE_BROWSER = '1'
npm run test:browser
~~~

The optional Playwright environment variables apply to this smoke test too. All browser tests must finish without page errors. Human listening and native browser fullscreen are separate manual checks.

Final-release checks: node tests/validation/render-equivalence.cjs verifies pixels/cache use; release.cjs checks navigation and the 24-mode/stress functional matrix; measure-release.cjs records the longer 48-run matrix and actual GameScene paired draw profile. The latter overwrites docs/release results/screenshots and takes several minutes.
