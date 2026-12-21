import { CUSTOM_EVENTS } from '../../components/events/event-bus-component.js';
import * as CONFIG from '../../config.js';

const ENEMY_SCORES = {
    ScoutEnemy: CONFIG.ENEMY_SCOUT_SCORE,
    FighterEnemy: CONFIG.ENEMY_FIGHTER_SCORE,
    BossEnemy: 500,
};

export class Score extends Phaser.GameObjects.Text {
  #score;
  #eventBusComponent;

  constructor(scene, eventBusComponent) {
    super(scene, scene.scale.width / 2, 20, '0', {
      fontSize: '24px',
      color: '#ff2f66',
    });

    this.scene.add.existing(this);
    this.#eventBusComponent = eventBusComponent;
    this.#score = 0;
    this.setOrigin(0.5);
    let currentLevel = 1;

const levelText = scene.add.text(
    15, 15, 'LEVEL 1',
    {
        fontSize: '20px',
        color: '#00ffff',
        fontStyle: 'bold'
    }
).setDepth(1000);

    this.#eventBusComponent.on(CUSTOM_EVENTS.ENEMY_DESTROYED, (enemy) => {
      this.#score += ENEMY_SCORES[enemy.constructor.name];
      this.setText(this.#score.toString(10));
      let newLevel = 1;

if (this.#score >= 2500) {
    newLevel = 3;
} else if (this.#score >= 1000) {
    newLevel = 2;
}

if (newLevel > currentLevel) {
    currentLevel = newLevel;
    scene.currentLevel = currentLevel;
    levelText.setText('LEVEL ' + currentLevel);

    const announcement = scene.add.text(
        scene.scale.width / 2,
        scene.scale.height / 2,
        'LEVEL ' + currentLevel,
        {
            fontSize: '40px',
            color: '#00ffff',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 5
        }
    ).setOrigin(0.5).setDepth(1000);

    scene.time.delayedCall(2000, () => {
        announcement.destroy();
    });
}
    });
  }
}
