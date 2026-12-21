import { CUSTOM_EVENTS } from '../events/event-bus-component.js';

export class EnemyDestroyedComponent {
  #scene;
  #group;
  #eventBusComponent;

  constructor(scene, eventBusComponent) {
    this.#scene = scene;
    this.#eventBusComponent = eventBusComponent;

    this.#group = this.#scene.add.group({
      name: `${this.constructor.name}-${Phaser.Math.RND.uuid()}`,
    });

    this.#eventBusComponent.on(CUSTOM_EVENTS.ENEMY_DESTROYED, (enemy) => {
      const gameObject = this.#group.get(enemy.x, enemy.y, enemy.shipAssetKey, 0);
      gameObject.play({
        key: enemy.shipDestroyedAnimationKey,
      });
// Adaptive Explosion Particle System

const enemyType = enemy.constructor.name;

let count = 15;
let size = 3;
let range = 60;
let duration = 600;
let explosionScale = 1;

// Fighter Enemy
if (enemyType === 'FighterEnemy') {
    count = 35;
    size = 5;
    range = 120;
    duration = 900;
    explosionScale = 1.5;
}

// Boss Enemy
if (enemyType === 'BossEnemy') {
    count = 80;
    size = 7;
    range = 200;
    duration = 1400;
    explosionScale = 3;
}

gameObject.setScale(explosionScale);

const colors = [0xff3300, 0xff9900, 0xffff00];

for (let i = 0; i < count; i++) {

    const angle = Math.random() * Math.PI * 2;

    const distance = Phaser.Math.Between(
        range / 2, range
    );

    const particle = this.#scene.add.circle(
        enemy.x,
        enemy.y,
        Phaser.Math.Between(2, size),
        colors[i % colors.length],
        1
    ).setDepth(10);

    this.#scene.tweens.add({
        targets: particle,
        x: enemy.x + Math.cos(angle) * distance,
        y: enemy.y + Math.sin(angle) * distance,
        alpha: 0,
        scaleX: 0.5,
        scaleY: 0.5,
        duration: Phaser.Math.Between(
            duration - 200, duration
        ),
        ease: 'Quad.easeOut',
        onComplete: () => particle.destroy()
    });
}
    });
  }
}
