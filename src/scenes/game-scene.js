// @ts-nocheck

import { EnemySpawnerComponent } from '../components/spawners/enemy-spawner-component.js';
import Phaser from '../lib/phaser.js';
import { FighterEnemy } from '../objects/enemies/fighter-enemy.js';
import { ScoutEnemy } from '../objects/enemies/scout-enemy.js';
import { Player } from '../objects/player.js';
import * as CONFIG from '../config.js';
import { CUSTOM_EVENTS, EventBusComponent } from '../components/events/event-bus-component.js';
import { EnemyDestroyedComponent } from '../components/spawners/enemy-destroyed-component.js';
import { Score } from '../objects/ui/score.js';
import { Lives } from '../objects/ui/lives.js';
import { AudioManager } from '../objects/audio-manager.js';
import { BossEnemy } from '../objects/enemies/boss-enemy.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  preload() {
    this.load.pack('asset_pack', 'assets/data/assets.json');
  }

  create() {
    this.add.sprite(0, 0, 'bg1', 0).setOrigin(0, 1).setAlpha(0.7).setAngle(90).setScale(1 / 3).play('bg1');
    this.add.sprite(0, 0, 'bg2', 0).setOrigin(0, 1).setAlpha(0.7).setAngle(90).setScale(1 / 3).play('bg2');
    this.add.sprite(0, 0, 'bg3', 0).setOrigin(0, 1).setAlpha(0.7).setAngle(90).setScale(1 / 3).play('bg3');

    const eventBusComponent = new EventBusComponent();
    const player = new Player(this, eventBusComponent);

    // spawn enemies
    const scoutSpawner = new EnemySpawnerComponent(
      this,
      ScoutEnemy,
      {
        interval: CONFIG.ENEMY_SCOUT_GROUP_SPAWN_INTERVAL,
        spawnAt: CONFIG.ENEMY_SCOUT_GROUP_SPAWN_START,
      },
      eventBusComponent
    );
    const fighterSpawner = new EnemySpawnerComponent(
      this,
      FighterEnemy,
      {
        interval: CONFIG.ENEMY_FIGHTER_GROUP_SPAWN_INTERVAL,
        spawnAt: CONFIG.ENEMY_FIGHTER_GROUP_SPAWN_START,
      },
      eventBusComponent
    );
    new EnemyDestroyedComponent(this, eventBusComponent);

    // collisions for player and enemy groups
    this.physics.add.overlap(player, scoutSpawner.phaserGroup, (playerGameObject, enemyGameObject) => {
      if (!playerGameObject.active || !enemyGameObject.active) {
        return;
      }

      playerGameObject.colliderComponent.collideWithEnemyShip();
      enemyGameObject.colliderComponent.collideWithEnemyShip();
    });
    this.physics.add.overlap(player, fighterSpawner.phaserGroup, (playerGameObject, enemyGameObject) => {
      if (!playerGameObject.active || !enemyGameObject.active) {
        return;
      }

      playerGameObject.colliderComponent.collideWithEnemyShip();
      enemyGameObject.colliderComponent.collideWithEnemyShip();
    });
    eventBusComponent.on(CUSTOM_EVENTS.ENEMY_INIT, (gameObject) => {
      if (
    gameObject.constructor.name !== 'FighterEnemy' &&
    gameObject.constructor.name !== 'BossEnemy'
) {
    return;
}
      this.physics.add.overlap(player, gameObject.weaponGameObjectGroup, (playerGameObject, projectileGameObject) => {
        if (!playerGameObject.active || !projectileGameObject.active) {
          return;
        }

        gameObject.weaponComponent.destroyBullet(projectileGameObject);
        playerGameObject.colliderComponent.collideWithEnemyProjectile();
      });
    });

    // collisions for player weapons and enemy groups
    this.physics.add.overlap(
      scoutSpawner.phaserGroup,
      player.weaponGameObjectGroup,
      (enemyGameObject, projectileGameObject) => {
        if (!enemyGameObject.active || !projectileGameObject.active) {
          return;
        }

        player.weaponComponent.destroyBullet(projectileGameObject);
        enemyGameObject.colliderComponent.collideWithEnemyProjectile();
      }
    );
    this.physics.add.overlap(
      fighterSpawner.phaserGroup,
      player.weaponGameObjectGroup,
      (enemyGameObject, projectileGameObject) => {
        if (!enemyGameObject.active || !projectileGameObject.active) {
          return;
        }

        player.weaponComponent.destroyBullet(projectileGameObject);
        enemyGameObject.colliderComponent.collideWithEnemyProjectile();
      }
    );

    const score = new Score(this, eventBusComponent);
    let bossSpawned = false;
    this.events.on(Phaser.Scenes.Events.UPDATE, () => {

    if (this.currentLevel >= 2 && !bossSpawned && !this.physics.world.isPaused) {

        bossSpawned = true;

        const boss = new BossEnemy(
            this,
            this.scale.width / 2,
            -50
        );

        boss.init(eventBusComponent);
        boss.reset();

        this.physics.add.overlap(
            boss,
            player.weaponGameObjectGroup,
            (enemy, projectile) => {

                if (!enemy.active || !projectile.active) {
                    return;
                }

                player.weaponComponent.destroyBullet(projectile);
                boss.healthComponent.hit();
            }
        );
    }
});
    new Lives(this, eventBusComponent);
    new AudioManager(this, eventBusComponent);
    // Spatial Resolution and Pixelation
let resolutionMode = 0;
const factors = [1, 2, 4, 8];

const smallCanvas = document.createElement('canvas');
const smallCtx = smallCanvas.getContext('2d');

this.input.keyboard.on('keydown-X', () => {
  resolutionMode = (resolutionMode + 1) % 4;

  console.log('Resolution Factor:',
    factors[resolutionMode]);
});

const pixelation = () => {
  if (resolutionMode === 0) return;

  const canvas = this.game.canvas;
  const ctx = canvas.getContext('2d');

  const factor = factors[resolutionMode];

  smallCanvas.width = Math.floor(canvas.width / factor);
  smallCanvas.height = Math.floor(canvas.height / factor);

  smallCtx.drawImage(
    canvas, 0, 0,
    smallCanvas.width, smallCanvas.height
  );

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  ctx.drawImage(
    smallCanvas, 0, 0,
    canvas.width, canvas.height
  );

  ctx.restore();
};

this.game.events.on('postrender', pixelation);

this.events.once('shutdown', () => {
  this.game.events.off('postrender', pixelation);
});
    // RGB Channel Separation
let rgbMode = 0;

this.input.keyboard.on('keydown-R', () => {
  rgbMode = (rgbMode + 1) % 4;

  console.log('RGB Mode:', 
    ['Original', 'Red', 'Green', 'Blue'][rgbMode]);
});

const rgbProcessing = () => {
  if (rgbMode === 0) return;

  const canvas = this.game.canvas;
  const ctx = canvas.getContext('2d');

  const image = ctx.getImageData(
    0, 0, canvas.width, canvas.height
  );

  const pixels = image.data;

  for (let i = 0; i < pixels.length; i += 4) {
    if (rgbMode !== 1) pixels[i] = 0;
    if (rgbMode !== 2) pixels[i + 1] = 0;
    if (rgbMode !== 3) pixels[i + 2] = 0;
  }

  ctx.putImageData(image, 0, 0);
};

this.game.events.on('postrender', rgbProcessing);

this.events.once('shutdown', () => {
  this.game.events.off('postrender', rgbProcessing);
});
// MSE and PSNR Quality Analysis
this.input.keyboard.on('keydown-Q', async () => {

  const canvas = this.game.canvas;
  const w = canvas.width;
  const h = canvas.height;

  const original = canvas.getContext('2d')
    .getImageData(0, 0, w, h).data;

  const qualities = [0.9, 0.5, 0.1];

  const images = qualities.map(q =>
    canvas.toDataURL('image/jpeg', q)
  );

  const temp = document.createElement('canvas');
  temp.width = w;
  temp.height = h;

  const ctx = temp.getContext('2d');
  const results = [];

  for (let j = 0; j < qualities.length; j++) {

    const img = new Image();
    img.src = images[j];
    await img.decode();

    ctx.drawImage(img, 0, 0);

    const compressed =
      ctx.getImageData(0, 0, w, h).data;

    let error = 0;

    for (let i = 0; i < original.length; i += 4) {
      for (let c = 0; c < 3; c++) {
        error += Math.pow(
          original[i + c] - compressed[i + c], 2
        );
      }
    }

    const mse = error / (w * h * 3);
    const psnr = 10 * Math.log10(255 ** 2 / mse);

    results.push({
      Quality: qualities[j],
      MSE: mse.toFixed(4),
      'PSNR (dB)': psnr.toFixed(2)
    });
  }

  console.table(results);
});
// JPEG Compression Experiment
this.input.keyboard.on('keydown-J', () => {

  const canvas = this.game.canvas;

  const formats = [
    { name: 'Original_PNG', type: 'image/png' },
    { name: 'JPEG_High', type: 'image/jpeg', q: 0.9 },
    { name: 'JPEG_Medium', type: 'image/jpeg', q: 0.5 },
    { name: 'JPEG_Low', type: 'image/jpeg', q: 0.1 }
  ];

  const results = [];

  formats.forEach(format => {
    const url = canvas.toDataURL(
      format.type, format.q
    );

    const bytes = atob(url.split(',')[1]).length;

    results.push({
      Image: format.name,
      'Size (KB)': (bytes / 1024).toFixed(2)
    });

    const link = document.createElement('a');
    link.href = url;
    link.download = format.name +
      (format.type === 'image/png' ? '.png' : '.jpg');

    link.click();
  });

  console.table(results);
});
    // Digital Image Processing
let colorMode = 0;

const canvas = this.game.canvas;

const filters = [
  'none',
  'grayscale(100%)',
  'invert(100%)'
];

const modes = [
  'Original RGB',
  'Grayscale',
  'Negative'
];

this.input.keyboard.on('keydown-C', () => {
  colorMode = (colorMode + 1) % 3;

  canvas.style.filter = filters[colorMode];

  console.log('Image Mode: ' + modes[colorMode]);
});

this.events.once('shutdown', () => {
  canvas.style.filter = 'none';
});
    // Pause and Resume System
let isPaused = false;

const pauseText = this.add.text(
    this.scale.width / 2,
    this.scale.height / 2,
    'PAUSED\nPress P to Resume',
    {
        fontSize: '24px',
        color: '#ffffff',
        backgroundColor: '#000000',
        align: 'center',
        padding: { x: 15, y: 15 }
    }
).setOrigin(0.5).setDepth(1000).setVisible(false);

this.input.keyboard.on('keydown-P', () => {
    isPaused = !isPaused;

    if (isPaused) {
        this.physics.pause();
        this.sound.pauseAll();
        this.time.paused = true;
        this.tweens.pauseAll();
        pauseText.setVisible(true);
    } else {
        this.physics.resume();
        this.sound.resumeAll();
        this.time.paused = false;
        this.tweens.resumeAll();
        pauseText.setVisible(false);
    }
});
  }
}
