# Phaser 3 - Space Shooter Game

![License](https://img.shields.io/badge/license-MIT-green)

A fun arcade space shooter built with [Phaser 3](https://github.com/photonstorm/phaser)!

This is the official code repository for the [Phaser 3 Game Tutorial - Space Shooter](https://www.youtube.com/playlist?list=PLmcXe0-sfoShHpVWLDW2gqsyH1UFRni_2) series available on YouTube.

## Demo

You can find a playable demo of the game on Itch.io here: [Demo](https://galemius.itch.io/phaser-3-space-shooter)

![Gameplay](/docs/demo.gif?raw=true 'Gameplay')

## Local Setup

This project is currently setup to require a very minimal amount of tools to run the web application. The main tools that are needed are:

- IDE (Integrated Development Environment), or any program you can use to edit code.
  - In the video tutorial series linked above, I use the [VS Code](https://code.visualstudio.com/), and this code base has some out of the box settings and extensions that are recommended for formatting and running the code.
- A local web server, this is needed due to browser security and how we are loading files with the Phaser 3 framework for our game.
  - You can use any local web server you are familiar with, however if you use VS Code, I recommend the following extension [LiveServer by Ritwick Dey](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer)

## How To Play

Currently, the only supported way to play the game is with a Keyboard.

### Controls

| Keys                        | Description                            |
| --------------------------- | -------------------------------------- |
| Arrow Keys (Left and Right) | Moves the players ship back and forth. |
| Spacebar                    | Fire main weapon.                      |

## Credits

This project would have not been possible without the use of some awesome assets created by some amazing artists! This project would not have been possible without the following people/resources:

| Asset            | Author  | Link                                                                    |
| ---------------- | ------- | ----------------------------------------------------------------------- |
| Player ship      | Foozle  | [Void Main Ship](https://foozlecc.itch.io/void-main-ship)               |
| Backgrounds      | Foozle  | [Void Environment Pack](https://foozlecc.itch.io/void-environment-pack) |
| Enemy ships      | Foozle  | [Void Fleet Pack](https://foozlecc.itch.io/void-fleet-pack-1)           |
| Sound Effects    | Ansimuz | [Warped Space Shooter](https://ansimuz.itch.io/warped-space-shooter)    |
| Space Background | Piiixl  | [Space Background](https://piiixl.itch.io/space)                        |

## Issues

For any issues you encounter, please open a new [GitHub Issue](https://github.com/devshareacademy/monster-tamer/issues) on this project.

## Questions, Comments, and Suggestions

If you have any questions, comments, or suggestions for future content, please feel free to open a new [GitHub Discussion](https://github.com/devshareacademy/phaser-3-spacer-shooter/discussions) on this project.


## Advanced Multimedia Lab (2026-12-20)

The current HD assets are preserved. Open **ADVANCED MULTIMEDIA LAB** on the main menu, click the floating **ADVANCED LAB · L** button, or press **L** while playing. Existing Start Game, Multimedia Lab and How to Play remain available.

Serve this folder with a local static server, for example:

```sh
python -m http.server 8000
```

Then open http://127.0.0.1:8000. VS Code Live Server also works. Do not launch the ES modules directly with a file URL. The browser application needs no backend, build step, remote API, npm install or online image assets.

### Features and controls

- Foveation geometries: Uniform, Radial, Vertical, Player-Relative Vertical, Directional, Gameplay-Aware.
- Separate fixed/player/mouse/adaptive/predictive focus tracking; configurable coverage/scales/radii/corridor/temporal smoothing, heatmap and boundaries.
- Default vertical coverage: bottom 35% at 1.0 scale, middle 35% at 0.5, top 30% at 0.25. HUD is protected by default.
- Same-clean-frame comparisons, frozen snapshots, theoretical sample estimates and separately measured CPU/frame timings.
- Real uniform JPEG, uniform tiled control and priority-based JPEG tiles. Actual encoded packages include metadata and decode without the original image.
- Same-byte and same-ROI-PSNR searches report unmatched targets honestly. PNG and raw-RGB reference ratios remain separate.
- Measured sequential benchmarks, CSV/JSON/PNG/package downloads, synchronized ROI zoom, error/tile views and independent package import.
- Controlled offline demonstration, deterministic scenario reset, guided four-step sequence and fullscreen. Normal gameplay difficulty is unchanged.

Original controls are preserved: arrows move, Space shoots, X spatial resolution, R RGB, C filters, J compression, Q MSE/PSNR, M synthetic/original audio, V waveform, B sampling/quantization, P pause/resume. The isolated controlled demo concentrates on visual experiments and player movement/shooting; the full legacy shortcuts remain in normal GameScene.

### Scientific labels and limitations

**Foveated Rendering — Visual Simulation:** the existing Canvas scene is rendered at full HD first, then offscreen images are downsampled/composited. Theoretical sample reduction is not measured scene-rendering/GPU savings. Actual post-processing can add substantial CPU cost. Comparing six views adds further work; lower preview Hz or use two views on slower machines.

The visible-area sample model uses 24-physical-pixel midpoint quadrature, clipped edge cells and a maximum-priority union. Curved/small regions have numerical approximation error. The tile-based JPEG experiment is not native JPEG 2000 ROI coding. Mouse/player/gameplay attention is not actual eye tracking. All current compression measurements are recalculated from captured frames; historical numbers are never installed as results.

Snapshot encoding and isolated benchmarks temporarily suspend/hide the source scene and stop preview capture; cancellation/completion restores its previous visibility and pause state. Encoding uses a bounded four-canvas asynchronous pool. Benchmarks record browser/environment/settings and do not claim GPU utilization.

### Testing and documentation

Optional pure-function tests require Node 18+ (Node 24 tested), with no external packages:

```sh
npm test
# equivalent: node --test tests/multimedia.test.mjs
```

With Playwright already available in the developer environment and the static server running, the optional browser smoke test is `npm run test:browser -- http://127.0.0.1:8000`. Runtime application dependencies remain zero; the smoke harness is not required to play or present the lab.

- [Permanent project context and current assets](PROJECT_CONTEXT.md)
- [Theory and formulas](docs/ADVANCED_MULTIMEDIA_THEORY.md)
- [Experimental methodology](docs/EXPERIMENTAL_METHODOLOGY.md)
- [Five-minute demo guide](docs/DEMO_GUIDE.md)
- [Implementation report and actual validation](docs/IMPLEMENTATION_REPORT.md)
- [Current asset fingerprints](docs/CURRENT_ASSETS.json)
