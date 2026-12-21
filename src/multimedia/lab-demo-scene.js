import Phaser from '../lib/phaser.js';
import { Player } from '../objects/player.js';
import { EventBusComponent, CUSTOM_EVENTS } from '../components/events/event-bus-component.js';

export class LabDemoScene extends Phaser.Scene {
  constructor() { super({ key: 'LabDemoScene' }); }
  create() {
    this.clock = 0; this.demoObjects = [];
    ['bg1', 'bg2', 'bg3'].forEach(key => {
      const background = this.add.sprite(0, 0, key, 0).setOrigin(0, 1).setAlpha(.7).setAngle(90);
      background.setDisplaySize(this.scale.height, this.scale.width).play(key);
    });
    const events = new EventBusComponent(); this.player = new Player(this, events); events.emit(CUSTOM_EVENTS.PLAYER_SPAWN);
    this.player.body.reset(this.scale.width * .5, this.scale.height * .78);
    for (let i = 0; i < 5; i++) {
      const enemy = this.add.sprite(65 + i * 78, 120 + (i % 2) * 100, i % 2 ? 'fighter' : 'scout').setData('labType', 'enemy');
      this.demoObjects.push({ enemy, x: enemy.x, y: enemy.y, phase: i * 1.7 });
    }
    this.shots = Array.from({ length: 8 }, (_, i) => this.add.sprite(60 + (i % 4) * 105, 80 + i * 60, 'bullet', 0).setFlipY(true).setScale(.8).setData('labType', 'projectile').setData('labVy', 110));
    this.add.text(12, 12, 'DEMO · LEVEL 2', { fontSize: '18px', color: '#67e8f9' }).setDepth(1000);
    this.add.text(this.scale.width / 2, 36, '1200', { fontSize: '20px', color: '#ffaf65' }).setOrigin(.5).setDepth(1000);
    this.add.text(this.scale.width / 2, 64, 'CONTROLLED SCENARIO · NO GAME OVER', { fontSize: '10px', color: '#c2d8ed' }).setOrigin(.5).setDepth(1000);
    for (let i = 0; i < 3; i++) this.add.image(18 + i * 22, this.scale.height - 20, 'ship', 0).setScale(.6).setData('labType', 'hud');
    this.particle = this.add.circle(340, 330, 10, 0xffb44b, .8).setDepth(10);
    this.events.once('shutdown', () => events.removeAllListeners());
  }
  resetDemo() {
    if (!this.player?.body) return;
    this.clock = 0; this.player.body.reset(this.scale.width * .5, this.scale.height * .78);
    this.player.healthComponent.reset(); this.player.weaponGameObjectGroup.getChildren().forEach(b => b.disableBody(true, true));
    this.demoObjects.forEach(o => o.enemy.setPosition(o.x, o.y));
    this.shots.forEach((b, i) => b.setPosition(60 + (i % 4) * 105, i * 81 % this.scale.height));
    const resetAnimations = objects => objects.forEach(o => {
      if (o.anims?.currentAnim) o.anims.play(o.anims.currentAnim.key, false);
      if (o instanceof Phaser.GameObjects.Container) resetAnimations(o.list);
    });
    resetAnimations(this.children.list);
  }
  update(time, dt) {
    this.clock += dt; const t = this.clock / 1000;
    this.demoObjects.forEach(o => o.enemy.setPosition(o.x + Math.sin(t * .8 + o.phase) * 25, o.y + Math.sin(t * .6 + o.phase) * 15));
    this.shots.forEach((b, i) => b.setPosition(60 + (i % 4) * 105, (i * 81 + t * 110) % this.scale.height));
    this.particle.setScale(.7 + .5 * Math.sin(t * 4)).setAlpha(.4 + .3 * Math.cos(t * 4));
  }
}
