import Phaser from '../lib/phaser.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.json('animations_json', 'assets/data/animations.json');
    this.load.json('hd_texture_metadata', 'assets/data/hd-textures.json');
  }

  create() {
    this.scene.start('PreloadScene');
  }
}
