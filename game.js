// Game constants
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const INITIAL_ASTEROIDS = 5;
const MAX_BULLETS = 10;
const SHOOT_COOLDOWN = 15;
const UFO_SPAWN_INTERVAL = 600; // frames (10 seconds at 60fps)
const UFO_SPAWN_CHANCE = 0.3; // 30% chance when timer triggers

// Level-based background colors (cycles through)
const LEVEL_BACKGROUNDS = [
    '#0a1628', // Dark blue (original)
    '#1a0a28', // Dark purple
    '#0a2818', // Dark green
    '#281a0a', // Dark brown/orange
    '#280a1a', // Dark red/magenta
    '#0a2028', // Dark cyan
    '#1a1a0a', // Dark olive
    '#180a28'  // Dark violet
];

// Game state
const GameState = {
    START: 'start',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAMEOVER: 'gameover'
};

// Game class
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CANVAS_WIDTH;
        this.canvas.height = CANVAS_HEIGHT;

        this.scoreElement = document.getElementById('score');
        this.livesElement = document.getElementById('lives');
        this.highScoreElement = document.getElementById('highScore');
        this.levelElement = document.getElementById('level');
        this.shipsDestroyedElement = document.getElementById('shipsDestroyed');
        this.overlay = document.getElementById('overlay');
        this.message = document.getElementById('message');

        this.state = GameState.START;
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.highScore = this.loadHighScore();
        this.shipsDestroyed = 0;
        this.nextExtraLife = 10000; // Extra life every 10,000 points

        // Initialize starfield background
        this.stars = this.createStarfield();

        this.ship = null;
        this.asteroids = [];
        this.bullets = [];
        this.ufos = [];
        this.ufoBullets = [];
        this.explosions = [];
        this.ufoSpawnTimer = 0;
        this.shootCooldown = 0;

        this.keys = {};
        this.wasThrusting = false;

        this.setupEventListeners();
        this.showStartScreen();
        this.gameLoop();
    }

    setupEventListeners() {
        document.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;

            if (e.code === 'Enter') {
                if (this.state === GameState.START || this.state === GameState.GAMEOVER) {
                    this.startGame();
                }
            }

            if (e.code === 'KeyP' && (this.state === GameState.PLAYING || this.state === GameState.PAUSED)) {
                this.togglePause();
            }

            if (e.code === 'KeyM') {
                soundManager.toggle();
            }

            if (e.code === 'KeyN') {
                soundManager.toggleMusic();
            }

            if (e.code === 'Escape') {
                if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
                    this.exitGame();
                }
            }

            if (e.code === 'KeyR') {
                if (this.state === GameState.START || this.state === GameState.GAMEOVER) {
                    this.resetHighScore();
                }
            }

            // Prevent scrolling with arrow keys
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
                e.preventDefault();
            }
        });

        document.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    loadHighScore() {
        const saved = localStorage.getItem('asteroidsHighScore');
        return saved ? parseInt(saved, 10) : 0;
    }

    saveHighScore() {
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('asteroidsHighScore', this.highScore.toString());
        }
    }

    resetHighScore() {
        this.highScore = 0;
        localStorage.removeItem('asteroidsHighScore');
        soundManager.init();
        soundManager.shoot(); // Audio feedback
        this.updateUI();
        // Refresh current screen to show updated high score
        if (this.state === GameState.START) {
            this.showStartScreen();
        } else if (this.state === GameState.GAMEOVER) {
            this.showGameOver();
        }
    }

    exitGame() {
        this.state = GameState.START;
        soundManager.stopThrust();
        soundManager.stopMusic();
        this.saveHighScore();
        this.showStartScreen();
    }

    showStartScreen() {
        this.updateUI();
        this.overlay.classList.remove('hidden');
        this.message.innerHTML = `
            <h1>ASTEROIDS</h1>
            <p class="high-score">HIGH SCORE: ${this.highScore}</p>
            <p>Press ENTER to Start</p>
            <div class="controls">
                <p>← → or A D - Rotate</p>
                <p>↑ or W - Thrust</p>
                <p>↓ or S - Hyperspace</p>
                <p>SPACE - Fire</p>
                <p>P - Pause | ESC - Exit</p>
                <p>M - Sound | N - Music</p>
                <p>R - Reset High Score</p>
            </div>
        `;
    }

    showGameOver() {
        this.saveHighScore();
        this.overlay.classList.remove('hidden');
        const isNewHighScore = this.score >= this.highScore && this.score > 0;
        this.message.innerHTML = `
            <h1>GAME OVER</h1>
            ${isNewHighScore ? '<p class="new-high-score">NEW HIGH SCORE!</p>' : ''}
            <p>Final Score: ${this.score}</p>
            <p class="high-score">High Score: ${this.highScore}</p>
            <p>Press ENTER to Restart</p>
        `;
    }

    showPauseScreen() {
        this.overlay.classList.remove('hidden');
        this.message.innerHTML = `
            <h1>PAUSED</h1>
            <p>Press P to Resume</p>
        `;
    }

    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            soundManager.stopThrust();
            this.showPauseScreen();
        } else if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            this.overlay.classList.add('hidden');
        }
    }

    startGame() {
        soundManager.init();
        soundManager.startGame();
        if (soundManager.musicEnabled) {
            soundManager.startMusic();
        }

        this.state = GameState.PLAYING;
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.shipsDestroyed = 0;
        this.nextExtraLife = 10000;
        this.updateUI();

        this.ship = new Ship(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        this.asteroids = [];
        this.bullets = [];
        this.ufos = [];
        this.ufoBullets = [];
        this.explosions = [];
        this.ufoSpawnTimer = 0;

        this.spawnAsteroids(INITIAL_ASTEROIDS);

        this.overlay.classList.add('hidden');
    }

    spawnAsteroids(count) {
        for (let i = 0; i < count; i++) {
            let x, y;
            // Spawn away from the ship
            do {
                x = Math.random() * CANVAS_WIDTH;
                y = Math.random() * CANVAS_HEIGHT;
            } while (this.distanceBetween(x, y, this.ship.x, this.ship.y) < 150);

            this.asteroids.push(new Asteroid(x, y, 'large'));
        }
    }

    distanceBetween(x1, y1, x2, y2) {
        return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
    }

    createStarfield() {
        const stars = [];
        for (let i = 0; i < 100; i++) {
            stars.push({
                x: Math.random() * CANVAS_WIDTH,
                y: Math.random() * CANVAS_HEIGHT,
                size: Math.random() * 2 + 0.5,
                brightness: Math.random() * 0.5 + 0.3,
                twinkleSpeed: Math.random() * 0.02 + 0.01,
                twinklePhase: Math.random() * Math.PI * 2
            });
        }
        return stars;
    }

    renderStarfield() {
        const time = Date.now() * 0.001;
        this.stars.forEach(star => {
            // Calculate twinkle effect
            const twinkle = Math.sin(time * star.twinkleSpeed * 10 + star.twinklePhase);
            const alpha = star.brightness + twinkle * 0.2;

            this.ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, alpha)})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    addScore(points) {
        const oldScore = this.score;
        this.score += points;

        // Check for extra life
        if (oldScore < this.nextExtraLife && this.score >= this.nextExtraLife) {
            this.lives++;
            this.nextExtraLife += 10000;
            soundManager.extraLife();
        }

        this.updateUI();
    }

    handleInput() {
        if (this.state !== GameState.PLAYING) return;

        // Rotation
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) {
            this.ship.rotation = -0.07;
        } else if (this.keys['ArrowRight'] || this.keys['KeyD']) {
            this.ship.rotation = 0.07;
        } else {
            this.ship.rotation = 0;
        }

        // Thrust
        this.ship.thrusting = this.keys['ArrowUp'] || this.keys['KeyW'];

        // Handle thrust sound
        if (this.ship.thrusting && !this.wasThrusting) {
            soundManager.startThrust();
        } else if (!this.ship.thrusting && this.wasThrusting) {
            soundManager.stopThrust();
        }
        this.wasThrusting = this.ship.thrusting;

        // Hyperspace
        if (this.keys['ArrowDown'] || this.keys['KeyS']) {
            if (!this.hyperspaceUsed) {
                this.ship.hyperspace(CANVAS_WIDTH, CANVAS_HEIGHT);
                soundManager.hyperspace();
                this.hyperspaceUsed = true;
            }
        } else {
            this.hyperspaceUsed = false;
        }

        // Shooting
        if (this.keys['Space'] && this.shootCooldown <= 0 && this.bullets.length < MAX_BULLETS) {
            this.shoot();
            this.shootCooldown = SHOOT_COOLDOWN;
        }
    }

    shoot() {
        const bulletX = this.ship.x + Math.cos(this.ship.angle) * this.ship.radius;
        const bulletY = this.ship.y + Math.sin(this.ship.angle) * this.ship.radius;
        this.bullets.push(new Bullet(bulletX, bulletY, this.ship.angle));
        soundManager.shoot();
    }

    update() {
        if (this.state !== GameState.PLAYING) return;

        // Update cooldowns
        if (this.shootCooldown > 0) this.shootCooldown--;

        // Update ship
        this.ship.update(CANVAS_WIDTH, CANVAS_HEIGHT);

        // Update asteroids
        this.asteroids.forEach(asteroid => asteroid.update(CANVAS_WIDTH, CANVAS_HEIGHT));

        // Update bullets
        this.bullets.forEach(bullet => bullet.update(CANVAS_WIDTH, CANVAS_HEIGHT));

        // Remove expired bullets
        this.bullets = this.bullets.filter(bullet => !bullet.isExpired());

        // Spawn UFOs
        this.ufoSpawnTimer++;
        if (this.ufoSpawnTimer >= UFO_SPAWN_INTERVAL && this.ufos.length === 0) {
            this.ufoSpawnTimer = 0;
            if (Math.random() < UFO_SPAWN_CHANCE) {
                // Small UFO appears more often at higher scores
                const isSmall = this.score > 10000 ? Math.random() < 0.5 : Math.random() < 0.2;
                const size = isSmall ? 'small' : 'large';
                this.ufos.push(new UFO(CANVAS_WIDTH, CANVAS_HEIGHT, size));
                soundManager.ufoAppear();
            }
        }

        // Update UFOs
        this.ufos.forEach(ufo => {
            ufo.update();
            // UFO shooting
            if (ufo.canShoot() && this.ship) {
                const bullet = ufo.shoot(this.ship.x, this.ship.y);
                this.ufoBullets.push(bullet);
                soundManager.ufoShoot();
            }
        });

        // Remove UFOs that left the screen
        this.ufos = this.ufos.filter(ufo => !ufo.isOffScreen());

        // Update UFO bullets
        this.ufoBullets.forEach(bullet => bullet.update(CANVAS_WIDTH, CANVAS_HEIGHT));
        this.ufoBullets = this.ufoBullets.filter(bullet => !bullet.isExpired());

        // Update explosions
        this.explosions.forEach(explosion => explosion.update());
        this.explosions = this.explosions.filter(explosion => !explosion.isFinished());

        // Check asteroid-asteroid collisions
        this.checkAsteroidCollisions();

        // Check bullet-asteroid collisions
        this.checkBulletCollisions();

        // Check bullet-UFO collisions
        this.checkBulletUFOCollisions();

        // Check ship-asteroid collisions
        if (!this.ship.invulnerable) {
            this.checkShipCollisions();
            this.checkUFOBulletCollisions();
            this.checkShipUFOCollisions();
        }

        // Check if level is complete
        if (this.asteroids.length === 0) {
            this.nextLevel();
        }
    }

    checkBulletCollisions() {
        const bulletsToRemove = [];
        const asteroidsToAdd = [];
        const asteroidsToRemove = [];
        const explosionSizes = [];

        this.bullets.forEach((bullet, bulletIndex) => {
            this.asteroids.forEach((asteroid, asteroidIndex) => {
                if (this.distanceBetween(bullet.x, bullet.y, asteroid.x, asteroid.y) < asteroid.radius) {
                    bulletsToRemove.push(bulletIndex);
                    if (!asteroidsToRemove.includes(asteroidIndex)) {
                        asteroidsToRemove.push(asteroidIndex);
                        explosionSizes.push(asteroid.size);

                        // Add score
                        this.addScore(asteroid.points);

                        // Split asteroid
                        const newAsteroids = asteroid.split();
                        asteroidsToAdd.push(...newAsteroids);
                    }
                }
            });
        });

        // Play explosion sounds
        explosionSizes.forEach(size => soundManager.explosion(size));

        // Remove bullets (in reverse order to maintain indices)
        [...new Set(bulletsToRemove)].sort((a, b) => b - a).forEach(index => {
            this.bullets.splice(index, 1);
        });

        // Remove asteroids (in reverse order to maintain indices)
        [...new Set(asteroidsToRemove)].sort((a, b) => b - a).forEach(index => {
            this.asteroids.splice(index, 1);
        });

        // Add new asteroids
        this.asteroids.push(...asteroidsToAdd);
    }

    checkShipCollisions() {
        for (const asteroid of this.asteroids) {
            if (this.distanceBetween(this.ship.x, this.ship.y, asteroid.x, asteroid.y) <
                this.ship.radius + asteroid.radius * 0.7) {
                this.loseLife();
                break;
            }
        }
    }

    checkAsteroidCollisions() {
        const asteroidsToRemove = [];
        const asteroidsToAdd = [];
        const sizeRank = { 'large': 3, 'medium': 2, 'small': 1 };

        for (let i = 0; i < this.asteroids.length; i++) {
            for (let j = i + 1; j < this.asteroids.length; j++) {
                const a1 = this.asteroids[i];
                const a2 = this.asteroids[j];

                const dist = this.distanceBetween(a1.x, a1.y, a2.x, a2.y);
                const minDist = a1.radius * 0.7 + a2.radius * 0.7;

                if (dist < minDist) {
                    const rank1 = sizeRank[a1.size];
                    const rank2 = sizeRank[a2.size];

                    if (rank1 === rank2) {
                        // Same size: elastic collision (bounce off)
                        const nx = (a2.x - a1.x) / dist;
                        const ny = (a2.y - a1.y) / dist;

                        // Relative velocity
                        const dvx = a1.velocityX - a2.velocityX;
                        const dvy = a1.velocityY - a2.velocityY;

                        // Relative velocity along collision normal
                        const dvn = dvx * nx + dvy * ny;

                        // Only resolve if objects are approaching
                        if (dvn > 0) {
                            // Update velocities (equal mass)
                            a1.velocityX -= dvn * nx;
                            a1.velocityY -= dvn * ny;
                            a2.velocityX += dvn * nx;
                            a2.velocityY += dvn * ny;

                            // Separate asteroids to prevent overlap
                            const overlap = minDist - dist;
                            a1.x -= overlap * 0.5 * nx;
                            a1.y -= overlap * 0.5 * ny;
                            a2.x += overlap * 0.5 * nx;
                            a2.y += overlap * 0.5 * ny;
                        }
                    } else {
                        // Different sizes: smaller one gets destroyed
                        const smaller = rank1 < rank2 ? i : j;
                        const smallerAsteroid = this.asteroids[smaller];

                        if (!asteroidsToRemove.includes(smaller)) {
                            asteroidsToRemove.push(smaller);
                            // Split the smaller asteroid
                            const newAsteroids = smallerAsteroid.split();
                            asteroidsToAdd.push(...newAsteroids);
                            soundManager.explosion(smallerAsteroid.size);
                        }
                    }
                }
            }
        }

        // Remove destroyed asteroids (in reverse order)
        asteroidsToRemove.sort((a, b) => b - a).forEach(index => {
            this.asteroids.splice(index, 1);
        });

        // Add new asteroids from splits
        this.asteroids.push(...asteroidsToAdd);
    }

    checkBulletUFOCollisions() {
        const bulletsToRemove = [];
        const ufosToRemove = [];

        this.bullets.forEach((bullet, bulletIndex) => {
            this.ufos.forEach((ufo, ufoIndex) => {
                if (this.distanceBetween(bullet.x, bullet.y, ufo.x, ufo.y) < ufo.radius) {
                    bulletsToRemove.push(bulletIndex);
                    ufo.health--;

                    if (ufo.health <= 0 && !ufosToRemove.includes(ufoIndex)) {
                        ufosToRemove.push(ufoIndex);
                        this.addScore(ufo.points);
                        soundManager.ufoExplosion();
                        // Spawn explosion effect
                        this.explosions.push(new Explosion(ufo.x, ufo.y, ufo.size));
                    } else if (ufo.health > 0) {
                        // UFO was hit but not destroyed - play hit sound and start flicker
                        soundManager.ufoHit();
                        ufo.startFlicker();
                    }
                }
            });
        });

        // Remove in reverse order
        [...new Set(bulletsToRemove)].sort((a, b) => b - a).forEach(index => {
            this.bullets.splice(index, 1);
        });
        [...new Set(ufosToRemove)].sort((a, b) => b - a).forEach(index => {
            this.ufos.splice(index, 1);
        });
    }

    checkUFOBulletCollisions() {
        for (let i = this.ufoBullets.length - 1; i >= 0; i--) {
            const bullet = this.ufoBullets[i];
            if (this.distanceBetween(bullet.x, bullet.y, this.ship.x, this.ship.y) <
                this.ship.radius + bullet.radius) {
                this.ufoBullets.splice(i, 1);
                this.loseLife();
                break;
            }
        }
    }

    checkShipUFOCollisions() {
        for (const ufo of this.ufos) {
            if (this.distanceBetween(this.ship.x, this.ship.y, ufo.x, ufo.y) <
                this.ship.radius + ufo.radius) {
                this.loseLife();
                break;
            }
        }
    }

    loseLife() {
        this.lives--;
        this.shipsDestroyed++;
        this.updateUI();
        soundManager.stopThrust();
        soundManager.shipExplosion();

        if (this.lives <= 0) {
            this.state = GameState.GAMEOVER;
            soundManager.stopMusic();
            soundManager.gameOver();
            this.showGameOver();
        } else {
            this.ship.reset(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        }
    }

    nextLevel() {
        this.level++;
        this.updateUI();
        this.ship.reset(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        this.spawnAsteroids(INITIAL_ASTEROIDS + this.level - 1);
        // Change music track based on level
        soundManager.setMusicTrack(this.level);
    }

    updateUI() {
        this.scoreElement.textContent = this.score;
        this.livesElement.textContent = this.lives;
        this.highScoreElement.textContent = this.highScore;
        if (this.levelElement) {
            this.levelElement.textContent = this.level;
        }
        if (this.shipsDestroyedElement) {
            this.shipsDestroyedElement.textContent = this.shipsDestroyed;
        }
    }

    render() {
        // Clear canvas with level-based background color
        const bgIndex = (this.level - 1) % LEVEL_BACKGROUNDS.length;
        this.ctx.fillStyle = LEVEL_BACKGROUNDS[bgIndex];
        this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Render starfield
        this.renderStarfield();

        if (this.state === GameState.START) return;

        // Render asteroids
        this.asteroids.forEach(asteroid => asteroid.render(this.ctx));

        // Render UFOs
        this.ufos.forEach(ufo => ufo.render(this.ctx));

        // Render bullets
        this.bullets.forEach(bullet => bullet.render(this.ctx));

        // Render UFO bullets
        this.ufoBullets.forEach(bullet => bullet.render(this.ctx));

        // Render explosions
        this.explosions.forEach(explosion => explosion.render(this.ctx));

        // Render ship
        if (this.ship) {
            this.ship.render(this.ctx);
        }
    }

    gameLoop() {
        this.handleInput();
        this.update();
        this.render();
        requestAnimationFrame(() => this.gameLoop());
    }
}

// Start the game when the page loads
window.addEventListener('load', () => {
    new Game();
});
