import { Navigation } from './navigation/menu-navigation.js';
import { RenderBenchmark } from './performance/render-benchmark.js';
import { RenderPaths } from './rendering/render-paths.js';
import Phaser from './lib/phaser.js';
import { installHdRendering } from './rendering/hd-rendering.js';
import { installAdvancedLab } from './multimedia/experiment-manager.js';
import { BootScene } from './scenes/boot-scene.js';
import { GameScene } from './scenes/game-scene.js';
import { PreloadScene } from './scenes/preload-scene.js';
import { MenuScene } from './scenes/menu-scene.js';

const game = new Phaser.Game({
  type: Phaser.CANVAS,
  roundPixels: false,
  pixelArt: false,
  antialias: true,
  callbacks: { postBoot: installHdRendering },
  scale: {
    parent: 'game-container',
    width: 450,
    height: 640,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    mode: Phaser.Scale.HEIGHT_CONTROLS_WIDTH,
  },
  backgroundColor: '#000000',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0, x: 0 },
      debug: false,
    },
  },
});

game.scene.add('BootScene', BootScene);
game.scene.add('PreloadScene', PreloadScene);
game.scene.add('GameScene', GameScene);
game.scene.add('MenuScene', MenuScene);
game.scene.start('BootScene');

game.renderPaths = new RenderPaths(game);
installAdvancedLab(game);
game.performanceBenchmark = new RenderBenchmark(game);
game.navigation = new Navigation(game);
const navigationStyle=document.createElement('link');navigationStyle.rel='stylesheet';navigationStyle.href=new URL('./navigation/navigation.css',import.meta.url).href;document.head.append(navigationStyle);
