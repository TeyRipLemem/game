class MainMenu extends Phaser.Scene {
    constructor() { super({ key: 'MainMenu' }); }
    create() {
        this.add.text(240, 200, 'Cosmic Cat Flap', { fontSize: '32px', fill: '#fff' }).setOrigin(0.5);
        let startButton = this.add.text(240, 320, 'Start Game', { fontSize: '24px', fill: '#fff' }).setOrigin(0.5).setInteractive();
        this.artStyles = ['Pixel Art', 'Vector'];
        this.currentStyleIndex = parseInt(localStorage.getItem('artStyleIndex')) || 0;
        let styleButton = this.add.text(240, 420, `Art Style: [${this.artStyles[this.currentStyleIndex]}]`, { fontSize: '24px', fill: '#fff' }).setOrigin(0.5).setInteractive();
        styleButton.on('pointerdown', () => {
            this.currentStyleIndex = (this.currentStyleIndex + 1) % this.artStyles.length;
            styleButton.setText(`Art Style: [${this.artStyles[this.currentStyleIndex]}]`);
            localStorage.setItem('artStyleIndex', this.currentStyleIndex);
        });
        startButton.on('pointerdown', () => this.scene.start('GameScene', { artStyle: this.artStyles[this.currentStyleIndex] }));
    }
}

class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'GameScene' }); }
    init(data) {
        this.score = 0; this.obstacleSpeed = -200;
        this.artStyle = data.artStyle || 'Pixel Art';
    }

    preload() {
        if (this.artStyle === 'Pixel Art') {
            this.load.image('player', 'assets/images/pixel/player.png');
            this.load.image('obstacle1', 'assets/images/pixel/obstacle_1.png');
            this.load.image('obstacle2', 'assets/images/pixel/obstacle_2.png');
        } else {
            this.load.image('player', 'assets/images/vector/player.png');
            this.load.image('helmet', 'assets/images/vector/helmet.png');
            this.load.image('obstacle1', 'assets/images/vector/obstacle_1.png');
            this.load.image('obstacle2', 'assets/images/vector/obstacle_2.png');
            this.load.image('obstacle3', 'assets/images/vector/obstacle_3.png');
        }
    }

    create() {
        this.cameras.main.setBackgroundColor('#000020');
        this.player = this.physics.add.sprite(100, 320, 'player');
        this.player.setGravityY(900);
        this.player.body.setSize(this.player.width * 0.8, this.player.height * 0.8);

        if (this.artStyle === 'Vector') {
            let helmet = this.add.sprite(this.player.x, this.player.y, 'helmet');
            this.player.helmet = helmet;
        }

        this.flap(); // Give the player an initial boost

        this.input.on('pointerdown', this.flap, this);
        this.obstacles = this.physics.add.group();
        this.scoringZones = this.physics.add.group();
        this.physics.add.collider(this.player, this.obstacles, this.hitObstacle, null, this);
        this.physics.add.overlap(this.player, this.scoringZones, this.increaseScore, null, this);
        this.time.addEvent({ delay: 1500, callback: this.addObstacleRow, callbackScope: this, loop: true });
        this.scoreText = this.add.text(240, 50, 'Score: 0', { fontSize: '32px', fill: '#fff' }).setOrigin(0.5);
        this.time.addEvent({ delay: 5000, callback: () => { this.obstacleSpeed -= 20; }, loop: true });
    }

    flap() { this.player.setVelocityY(-300); }
    addObstacleRow() {
        let gapSize = 180, gapPosition = Phaser.Math.Between(120, 520);
        let obstacleChoice = this.artStyle === 'Pixel Art' ? Phaser.Math.RND.pick(['obstacle1', 'obstacle2']) : Phaser.Math.RND.pick(['obstacle1', 'obstacle2', 'obstacle3']);

        let topObstacle = this.obstacles.create(480, gapPosition - gapSize / 2, obstacleChoice).setOrigin(0, 1).setImmovable(true);
        let bottomObstacle = this.obstacles.create(480, gapPosition + gapSize / 2, obstacleChoice).setOrigin(0, 0).setImmovable(true);

        topObstacle.body.setSize(topObstacle.width * 0.9, topObstacle.height * 0.95);
        bottomObstacle.body.setSize(bottomObstacle.width * 0.9, bottomObstacle.height * 0.95);

        topObstacle.body.setAllowGravity(false).setVelocityX(this.obstacleSpeed);
        bottomObstacle.body.setAllowGravity(false).setVelocityX(this.obstacleSpeed);

        let scoringZone = this.scoringZones.create(480 + topObstacle.width, gapPosition, null).setSize(1, gapSize);
        scoringZone.body.setAllowGravity(false).setVelocityX(this.obstacleSpeed);
    }
    hitObstacle() {
        this.physics.pause(); this.player.setVisible(false);
        if(this.player.helmet) this.player.helmet.setVisible(false);
        this.time.delayedCall(1000, () => this.scene.start('GameOver', { score: this.score }));
    }
    increaseScore(p, zone) { this.score++; this.scoreText.setText('Score: ' + this.score); zone.destroy(); }
    update() {
        if(this.player.helmet) {
            this.player.helmet.x = this.player.x;
            this.player.helmet.y = this.player.y;
        }
        [this.obstacles, this.scoringZones].forEach(g => g.getChildren().forEach(c => { if (c.x < -100) c.destroy(); }));
        if (this.player.y > 640 || this.player.y < 0) this.hitObstacle();
    }
}

class GameOver extends Phaser.Scene {
    constructor() { super({ key: 'GameOver' }); }
    init(data) { this.finalScore = data.score; }
    create() {
        this.add.text(240, 200, 'Game Over', { fontSize: '48px', fill: '#fff' }).setOrigin(0.5);
        this.add.text(240, 280, `Score: ${this.finalScore}`, { fontSize: '32px', fill: '#fff' }).setOrigin(0.5);
        let highScore = Math.max(this.finalScore, localStorage.getItem('highScore') || 0);
        localStorage.setItem('highScore', highScore);
        this.add.text(240, 340, `High Score: ${highScore}`, { fontSize: '32px', fill: '#fff' }).setOrigin(0.5);
        this.add.text(240, 450, 'Restart', { fontSize: '32px', fill: '#fff' }).setOrigin(0.5)
            .setInteractive().on('pointerdown', () => this.scene.start('GameScene'));
    }
}

var config = { type: Phaser.AUTO, width: 480, height: 640, physics: { default: 'arcade', arcade: { gravity: { y: 900 }}}, scene: [MainMenu, GameScene, GameOver] };
var game = new Phaser.Game(config);
