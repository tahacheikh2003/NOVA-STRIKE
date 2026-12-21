import { CUSTOM_EVENTS } from '../components/events/event-bus-component.js';

export class AudioManager {
  #scene;
  #eventBusComponent;

  constructor(scene, eventBusComponent) {
    this.#scene = scene;
    this.#eventBusComponent = eventBusComponent;

    // start background music
    this.#scene.sound.play('bg', {
      volume: 0.6,
      loop: true,
    });

    // listen for ship destroyed events
    this.#eventBusComponent.on(CUSTOM_EVENTS.ENEMY_DESTROYED, () => {
      this.#scene.sound.play('explosion', {
        volume: 0.6,
      });
    });
    this.#eventBusComponent.on(CUSTOM_EVENTS.PLAYER_DESTROYED, () => {
      this.#scene.sound.play('explosion', {
        volume: 0.6,
      });
    });

    // listen for ship hit events
    this.#eventBusComponent.on(CUSTOM_EVENTS.SHIP_HIT, () => {
      this.#scene.sound.play('hit', {
        volume: 0.6,
      });
    });

    let syntheticMode = true;
    this.waveVisible = false;
    // Audio Sampling and Quantization Modes
this.audioMode = 0;

this.audioModes = [
  { fs: 44100, bits: 16 },
  { fs: 8000, bits: 8 },
  { fs: 3000, bits: 2 }
];

this.#scene.input.keyboard.on('keydown-B', () => {
  this.audioMode = (this.audioMode + 1) % 3;

  const mode = this.audioModes[this.audioMode];

  console.log(
    'Sampling Rate:', mode.fs, 'Hz',
    '| Bit Depth:', mode.bits, 'bits',
    '| Levels:', 2 ** mode.bits
  );
});

this.#scene.input.keyboard.on('keydown-V', () => {
  this.waveVisible = !this.waveVisible;

  if (this.waveGraphics) {
    this.waveGraphics.setVisible(this.waveVisible);
    this.waveLabel.setVisible(this.waveVisible);
  }
});

this.#scene.input.keyboard.on('keydown-M', () => {
  syntheticMode = !syntheticMode;
  console.log(syntheticMode ? 'Synthetic Sound' : 'Original Sound');
});

this.#eventBusComponent.on(CUSTOM_EVENTS.SHIP_SHOOT, () => {
  if (syntheticMode) {
    this.playSyntheticLaser();
  } else {
    this.#scene.sound.play('shot1', {
      volume: 0.05,
    });
  }
});
  }

  playSyntheticLaser() {
  const ctx = this.#scene.sound.context;
  if (!ctx) return;

  const mode = this.audioModes[this.audioMode];
  const fs = mode.fs;
  const bits = mode.bits;
  const duration = 0.15;
  const N = Math.floor(fs * duration);

  const levels = 2 ** bits;
  const step = 2 / levels;

  const buffer = ctx.createBuffer(1, N, fs);
  const data = buffer.getChannelData(0);

  for (let n = 0; n < N; n++) {
    const t = n / fs;
    const envelope = Math.exp(-25 * t);

    // FM Synthesis
    const sample = envelope * Math.sin(
      2 * Math.PI * 900 * t +
      5 * Math.sin(2 * Math.PI * 120 * t)
    );

    // Uniform Quantization
    const quantized = Math.max(-1,
      Math.min(1 - step,
        Math.round(sample / step) * step
      )
    );

    data[n] = 0.15 * quantized;
  }

  this.drawWaveform(data, fs);

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.start();
}
  drawWaveform(data, fs) {
  const scene = this.#scene;
  const x = 10;
  const y = 100;
  const w = 180;
  const h = 60;

  if (!this.waveGraphics) {
    this.waveGraphics = scene.add.graphics()
      .setDepth(1000);

    this.waveLabel = scene.add.text(x, y - 18,
      'FM Audio Waveform', {
        fontSize: '12px',
        color: '#00ffcc'
      }).setDepth(1000);
  }

  const g = this.waveGraphics;
  g.clear();

  g.fillStyle(0x001122, 0.85);
  g.fillRect(x, y, w, h);

  g.lineStyle(1, 0x335566);
  g.lineBetween(x, y + h / 2,
                x + w, y + h / 2);

  g.lineStyle(1, 0x00ffcc);
  g.beginPath();

  for (let i = 0; i < data.length; i += 4) {
    const px = x + i / (data.length - 1) * w;
    const py = y + h / 2 - data[i] * h * 3;

    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }

  g.strokePath();
  this.waveGraphics.setVisible(this.waveVisible);
this.waveLabel.setVisible(this.waveVisible);
}
}
