import Phaser from '../lib/phaser.js';

export class MenuScene extends Phaser.Scene {

    constructor() {
        super({ key: 'MenuScene' });
    }

    create() {

        this.showMenu();

    }

    createBackground() {

        this.children.removeAll(true);

        const w = this.scale.width;
        const h = this.scale.height;

        this.cameras.main.setBackgroundColor('#030b1c');

        // Star background
        for (let i = 0; i < 150; i++) {

            this.add.circle(
                Phaser.Math.Between(0, w),
                Phaser.Math.Between(0, h),
                Phaser.Math.FloatBetween(0.5, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.2, 0.8)
            );

        }

        // Decorative border
        this.add.rectangle(
            w / 2, h / 2,
            w - 20, h - 20
        ).setStrokeStyle(1, 0x176b85);

    }

    createButton(y, label, callback) {

        const w = this.scale.width;

        const button = this.add.rectangle(
            w / 2, y, 310, 48, 0x123c65
        ).setStrokeStyle(2, 0x22d3ee);

        button.setInteractive({
            useHandCursor: true
        });

        this.add.text(w / 2, y, label, {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        button.on('pointerover', () => {
            button.setFillStyle(0x0077aa);
        });

        button.on('pointerout', () => {
            button.setFillStyle(0x123c65);
        });

        button.on('pointerdown', callback);

    }

    showMenu() {

        this.createBackground();

        const w = this.scale.width;

        this.add.text(w / 2, 45,
            'MULTIMEDIA ENGINEERING', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        // Spaceship logo
        const ship = this.add.graphics();

        ship.fillStyle(0x67e8f9);
        ship.fillTriangle(
            w / 2, 80,
            w / 2 - 32, 140,
            w / 2 + 32, 140
        );

        ship.fillStyle(0xffffff);
        ship.fillTriangle(
            w / 2, 100,
            w / 2 - 9, 130,
            w / 2 + 9, 130
        );

        // Game title
        this.add.text(w / 2, 185, 'NOVA STRIKE', {
            fontFamily: 'Arial',
            fontSize: '43px',
            fontStyle: 'bold',
            color: '#67e8f9',
            shadow: {
                color: '#00ffff',
                blur: 15,
                fill: true
            }
        }).setOrigin(0.5);

        this.add.text(w / 2, 225,
            'BEYOND THE GALAXY', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.createButton(280, 'START GAME', () => {
            this.scene.start('GameScene');
        });

        this.createButton(337, 'MULTIMEDIA LAB', () => {
            this.showLab();
        });

        this.createButton(394, 'HOW TO PLAY', () => {
            this.showControls();
        });

        this.add.text(w / 2, 510,
            'Image Processing | Audio Synthesis\n' +
            'Compression | Computer Animation', {
            fontFamily: 'Arial',
            fontSize: '13px',
            align: 'center',
            lineSpacing: 8,
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.createButton(451, 'ADVANCED MULTIMEDIA LAB', () => {
            this.game.advancedLab.open();
        });

        // Developers
        this.add.text(w / 2, 565,
            'Developed by\n' +
            'Mostafa Esber\n' +
            'Taha al Cheikh', {
            fontFamily: 'Arial',
            fontSize: '16px',
            align: 'center',
            lineSpacing: 5,
            color: '#ffffff'
        }).setOrigin(0.5);

        this.add.text(w / 2, 615,
            'Lebanese University | Faculty of Engineering', {
            fontFamily: 'Arial',
            fontSize: '11px',
            color: '#789abc'
        }).setOrigin(0.5);

    }

    showControls() {

        this.createBackground();

        const w = this.scale.width;

        this.add.text(w / 2, 75, 'HOW TO PLAY', {
            fontFamily: 'Arial',
            fontSize: '32px',
            fontStyle: 'bold',
            color: '#67e8f9'
        }).setOrigin(0.5);

        const controls = [
            'UP ARROW     - Move Up',
            'DOWN ARROW   - Move Down',
            'LEFT ARROW   - Move Left',
            'RIGHT ARROW  - Move Right',
            'SPACE        - Shoot',
            'P            - Pause / Resume'
        ];

        controls.forEach((control, i) => {

            this.add.text(w / 2, 155 + i * 48,
                control, {
                fontFamily: 'monospace',
                fontSize: '16px',
                color: '#ffffff'
            }).setOrigin(0.5);

        });

        this.createButton(490, 'START GAME', () => {
            this.scene.start('GameScene');
        });

        this.createButton(560, 'BACK TO MENU', () => {
            this.showMenu();
        });

    }

    showLab() {

        this.createBackground();

        const w = this.scale.width;

        this.add.text(w / 2, 55, 'MULTIMEDIA LAB', {
            fontFamily: 'Arial',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#67e8f9'
        }).setOrigin(0.5);

        this.add.text(w / 2, 95,
            'Interactive Multimedia Experiments', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        const experiments = [
            ['C', 'Digital Image Filtering'],
            ['R', 'RGB Channel Separation'],
            ['J', 'JPEG Compression'],
            ['Q', 'MSE & PSNR Analysis'],
            ['M', 'FM Audio Synthesis'],
            ['P', 'Pause / Resume']
        ];

        experiments.forEach((item, i) => {

            const y = 155 + i * 53;

            this.add.rectangle(
                65, y, 36, 36, 0x123c65
            ).setStrokeStyle(1, 0x22d3ee);

            this.add.text(65, y, item[0], {
                fontFamily: 'Arial',
                fontSize: '20px',
                fontStyle: 'bold',
                color: '#67e8f9'
            }).setOrigin(0.5);

            this.add.text(95, y, item[1], {
                fontFamily: 'Arial',
                fontSize: '17px',
                color: '#ffffff'
            }).setOrigin(0, 0.5);

        });

        this.add.text(w / 2, 465,
            'Launch the game and use these keys\n' +
            'to perform the experiments in real time.', {
            fontFamily: 'Arial',
            fontSize: '13px',
            align: 'center',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.createButton(525, 'LAUNCH EXPERIMENTS', () => {
            this.scene.start('GameScene');
        });

        this.createButton(585, 'BACK TO MENU', () => {
            this.showMenu();
        });

    }

}