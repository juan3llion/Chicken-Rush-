// Procedural Realistic Game Engine
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const audio = new AudioSystem();

// Constants
const MAX_GAME_WIDTH = 800;
const MAX_GAME_HEIGHT = 600;
const INITIAL_WIDTH = 400;
const INITIAL_HEIGHT = 300;
const PLAYER_SIZE = 40;
const CHICKEN_SIZE = 30;
const WOLF_SIZE = 45;
const POWERUP_SIZE = 25;
const COOP_SIZE = 140;
const MAX_CHICKENS_BASE = 5;
const GAME_DURATION = 100;

// Colors & Gradients
const GRASS_LIGHT = '#76c442';
const GRASS_DARK = '#63a636';
const SHADOW_COLOR = 'rgba(0,0,0,0.2)';

// Utility functions
const lerp = (start, end, t) => start * (1 - t) + end * t;
const randomRange = (min, max) => Math.random() * (max - min) + min;
const checkCircleCollision = (c1, c2) => {
    const dx = c1.x - c2.x;
    const dy = c1.y - c2.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < c1.radius + c2.radius;
};

// Procedural Assets Generation
const grassCanvas = document.createElement('canvas');
grassCanvas.width = 800;
grassCanvas.height = 600;
const grassCtx = grassCanvas.getContext('2d');

function generateGrass() {
    // Base
    grassCtx.fillStyle = '#7cbd42';
    grassCtx.fillRect(0, 0, 800, 600);

    // Noise/Texture
    for (let i = 0; i < 50000; i++) {
        const x = Math.random() * 800;
        const y = Math.random() * 600;
        const h = Math.random() * 4 + 2;
        const w = Math.random() * 2 + 1;
        grassCtx.fillStyle = Math.random() > 0.5 ? '#6aa836' : '#8fcf53';
        grassCtx.globalAlpha = 0.3;
        grassCtx.beginPath();
        grassCtx.ellipse(x, y, w, h, Math.random() * 0.5, 0, Math.PI * 2);
        grassCtx.fill();
    }

    // Flowers
    for (let i = 0; i < 200; i++) {
        const x = Math.random() * 800;
        const y = Math.random() * 600;
        grassCtx.fillStyle = Math.random() > 0.5 ? '#fff' : '#ffeaa7';
        grassCtx.globalAlpha = 0.6;
        grassCtx.beginPath();
        grassCtx.arc(x, y, 2, 0, Math.PI * 2);
        grassCtx.fill();
    }
}
generateGrass();

// Particle System
class Particle {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type; // 'dust', 'leaf', 'feather', 'blood'
        this.angle = Math.random() * Math.PI * 2;
        this.speed = randomRange(0.5, 2);
        this.vx = Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
        this.life = randomRange(30, 60);
        this.maxLife = this.life;
        this.size = randomRange(2, 5);
        this.rotation = Math.random() * Math.PI;
        this.rotSpeed = randomRange(-0.1, 0.1);
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.95;
        this.vy *= 0.95;
        this.rotation += this.rotSpeed;
        this.life--;

        if (this.type === 'leaf') {
            this.x += Math.sin(this.life * 0.1) * 0.5; // Float effect
        }
    }

    draw(offsetX, offsetY) {
        ctx.save();
        ctx.translate(this.x - offsetX, this.y - offsetY);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = this.life / this.maxLife;

        if (this.type === 'dust') {
            ctx.fillStyle = '#dcdde1';
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'leaf') {
            ctx.fillStyle = '#6ab04c';
            ctx.beginPath();
            ctx.ellipse(0, 0, this.size, this.size / 2, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'feather') {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(0, 0, this.size, this.size / 3, 0, 0, Math.PI * 2);
            ctx.fill();
        } else if (this.type === 'blood') {
            ctx.fillStyle = '#c0392b';
            ctx.beginPath();
            ctx.arc(0, 0, this.size, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = PLAYER_SIZE / 2;
        this.speed = 5;
        this.baseSpeed = 5;
        this.angle = 0;
        this.caughtChicken = null;
        this.hasShotgun = false;
        this.activePowerUps = { freeze: 0, magnet: 0, flash: 0 };
        this.walkTimer = 0;
    }

    update(keys, gameWidth, gameHeight) {
        let dx = 0;
        let dy = 0;
        const speed = this.activePowerUps.flash > 0 ? this.baseSpeed * 1.8 : this.baseSpeed;

        if (keys.ArrowUp) dy -= 1;
        if (keys.ArrowDown) dy += 1;
        if (keys.ArrowLeft) dx -= 1;
        if (keys.ArrowRight) dx += 1;

        if (dx !== 0 || dy !== 0) {
            const length = Math.sqrt(dx * dx + dy * dy);
            dx /= length;
            dy /= length;

            this.x += dx * speed;
            this.y += dy * speed;
            this.angle = Math.atan2(dy, dx);

            this.walkTimer++;
        }

        this.x = Math.max(this.radius, Math.min(gameWidth - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(gameHeight - this.radius, this.y));

        if (this.caughtChicken) {
            this.caughtChicken.x = this.x;
            this.caughtChicken.y = this.y - 35;
        }
    }

    draw(offsetX, offsetY) {
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(this.angle);

        // Realistic Drop Shadow
        ctx.shadowColor = SHADOW_COLOR;
        ctx.shadowBlur = 10;
        ctx.shadowOffsetX = 5;
        ctx.shadowOffsetY = 5;

        // Body (Shoulders)
        ctx.fillStyle = '#2980b9'; // Blue shirt
        ctx.beginPath();
        ctx.roundRect(-18, -12, 36, 24, 8);
        ctx.fill();

        // Head
        ctx.fillStyle = '#f1c40f'; // Skin tone
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        // Hat (Straw hat realistic)
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        const hatGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
        hatGrad.addColorStop(0, '#e1b12c');
        hatGrad.addColorStop(1, '#c29218');
        ctx.fillStyle = hatGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fill();

        // Hat brim detail
        ctx.strokeStyle = '#a67c00';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.stroke();

        // Arms (if holding shotgun)
        if (this.hasShotgun) {
            ctx.fillStyle = '#f1c40f';
            ctx.beginPath();
            ctx.arc(15, 10, 5, 0, Math.PI * 2); // Right hand
            ctx.arc(15, -10, 5, 0, Math.PI * 2); // Left hand
            ctx.fill();

            // Shotgun held
            ctx.fillStyle = '#5d4037';
            ctx.fillRect(10, -12, 20, 4); // Stock
            ctx.fillStyle = '#95a5a6';
            ctx.fillRect(30, -12, 15, 4); // Barrel
        }

        ctx.restore();
    }
}

class Chicken {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = CHICKEN_SIZE / 2;
        this.speed = 2;
        this.angle = Math.random() * Math.PI * 2;
        this.timer = 0;
        this.state = 'free';
        this.peckTimer = 0;
    }

    update(gameWidth, gameHeight, coop) {
        if (this.state === 'frozen' || this.state === 'caught') return;

        this.timer--;
        if (this.timer <= 0) {
            this.angle += randomRange(-1, 1);
            this.timer = randomRange(30, 90);
            this.peckTimer = randomRange(0, 20);
        }

        if (this.peckTimer > 0) {
            this.peckTimer--; // Standing still pecking
        } else {
            this.x += Math.cos(this.angle) * this.speed;
            this.y += Math.sin(this.angle) * this.speed;
        }

        if (this.state === 'in_coop') {
            const margin = 20;
            if (this.x < coop.x + margin || this.x > coop.x + coop.width - margin) this.angle = Math.PI - this.angle;
            if (this.y < coop.y + margin || this.y > coop.y + coop.height - margin) this.angle = -this.angle;
            this.x = Math.max(coop.x + margin, Math.min(coop.x + coop.width - margin, this.x));
            this.y = Math.max(coop.y + margin, Math.min(coop.y + coop.height - margin, this.y));
        } else {
            if (this.x < this.radius || this.x > gameWidth - this.radius) this.angle = Math.PI - this.angle;
            if (this.y < this.radius || this.y > gameHeight - this.radius) this.angle = -this.angle;
            this.x = Math.max(this.radius, Math.min(gameWidth - this.radius, this.x));
            this.y = Math.max(this.radius, Math.min(gameHeight - this.radius, this.y));
        }
    }

    draw(offsetX, offsetY) {
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(this.angle);

        // Shadow
        ctx.fillStyle = SHADOW_COLOR;
        ctx.beginPath();
        ctx.ellipse(2, 2, this.radius, this.radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();

        // Body (Fluffy texture simulation)
        ctx.fillStyle = this.state === 'frozen' ? '#74b9ff' : '#fff';

        // Draw multiple circles for fluffiness
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.8, 0, Math.PI * 2);
        ctx.arc(-5, 0, this.radius * 0.6, 0, Math.PI * 2); // Tail
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(8, 0, this.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();

        // Comb (Red)
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(8, -5, 3, 0, Math.PI * 2);
        ctx.arc(10, -4, 3, 0, Math.PI * 2);
        ctx.fill();

        // Beak (Orange)
        ctx.fillStyle = '#f39c12';
        ctx.beginPath();
        ctx.moveTo(12, -2);
        ctx.lineTo(18, 0);
        ctx.lineTo(12, 2);
        ctx.fill();

        if (this.state === 'frozen') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}

class Wolf {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = WOLF_SIZE / 2;
        this.speed = 3;
        this.angle = 0;
    }

    update(chickens) {
        let target = null;
        let minDist = Infinity;

        chickens.forEach(c => {
            if (c.state === 'free') {
                const d = Math.hypot(c.x - this.x, c.y - this.y);
                if (d < minDist) {
                    minDist = d;
                    target = c;
                }
            }
        });

        if (target) {
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            this.angle = Math.atan2(dy, dx);
            this.x += Math.cos(this.angle) * this.speed;
            this.y += Math.sin(this.angle) * this.speed;

            if (minDist < this.radius + target.radius) {
                const idx = chickens.indexOf(target);
                if (idx > -1) {
                    chickens.splice(idx, 1);
                    audio.playWolfEat();
                }
            }
        }
    }

    draw(offsetX, offsetY) {
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY;

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.rotate(this.angle);

        // Shadow
        ctx.fillStyle = SHADOW_COLOR;
        ctx.beginPath();
        ctx.ellipse(5, 5, this.radius, this.radius * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Fur Body
        ctx.fillStyle = '#2d3436';
        ctx.beginPath();
        ctx.ellipse(0, 0, this.radius, this.radius * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(15, 0, 12, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.beginPath();
        ctx.moveTo(10, -8); ctx.lineTo(18, -15); ctx.lineTo(20, -5);
        ctx.moveTo(10, 8); ctx.lineTo(18, 15); ctx.lineTo(20, 5);
        ctx.fill();

        // Snout
        ctx.fillStyle = '#636e72';
        ctx.beginPath();
        ctx.ellipse(22, 0, 8, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Nose
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(28, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        // Eyes (Menacing)
        ctx.fillStyle = '#e17055';
        ctx.beginPath();
        ctx.arc(18, -4, 2, 0, Math.PI * 2);
        ctx.arc(18, 4, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
}

class Shotgun {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.radius = 15;
        this.collected = false;
        this.time = 0;
    }

    update() {
        this.time += 0.05;
    }

    draw(offsetX, offsetY) {
        if (this.collected) return;
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY + Math.sin(this.time) * 5;

        ctx.save();
        ctx.translate(drawX, drawY);

        // Shadow
        ctx.shadowColor = SHADOW_COLOR;
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 10;

        // Stock (Wood)
        ctx.fillStyle = '#8d6e63';
        ctx.beginPath();
        ctx.moveTo(-15, -4);
        ctx.lineTo(0, -4);
        ctx.lineTo(0, 4);
        ctx.lineTo(-15, 6);
        ctx.fill();

        // Barrels (Metal)
        ctx.fillStyle = '#7f8c8d';
        ctx.fillRect(0, -3, 20, 6);

        // Highlight
        ctx.fillStyle = '#bdc3c7';
        ctx.fillRect(0, -3, 20, 2);

        ctx.restore();
    }
}

class Bullet {
    constructor(x, y, angle) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.speed = 15;
        this.radius = 3;
        this.active = true;
    }

    update(gameWidth, gameHeight) {
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;

        if (this.x < 0 || this.x > gameWidth || this.y < 0 || this.y > gameHeight) {
            this.active = false;
        }
    }

    draw(offsetX, offsetY) {
        ctx.fillStyle = '#f1c40f'; // Gold/Brass color
        ctx.beginPath();
        ctx.arc(this.x - offsetX, this.y - offsetY, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Smoke trail
        if (Math.random() > 0.5) {
            // Add smoke particle logic here if needed, or handled in game loop
        }
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = POWERUP_SIZE / 2;
        this.time = 0;
        this.collected = false;
    }

    update() {
        this.time += 0.05;
    }

    draw(offsetX, offsetY) {
        if (this.collected) return;
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY + Math.sin(this.time) * 5;

        ctx.save();
        ctx.translate(drawX, drawY);

        // Shadow
        ctx.shadowColor = SHADOW_COLOR;
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 5;

        // Orb
        const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 15);
        let color1, color2;
        let icon = '';

        if (this.type === 'freeze') { color1 = '#74b9ff'; color2 = '#0984e3'; icon = '❄️'; }
        if (this.type === 'magnet') { color1 = '#ff7675'; color2 = '#d63031'; icon = '🧲'; }
        if (this.type === 'flash') { color1 = '#ffeaa7'; color2 = '#fdcb6e'; icon = '⚡'; }

        grad.addColorStop(0, color1);
        grad.addColorStop(1, color2);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        ctx.fill();

        // Icon
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.font = '16px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, 0, 2);

        ctx.restore();
    }
}

class Coop {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = COOP_SIZE;
        this.height = COOP_SIZE;
    }

    draw(offsetX, offsetY) {
        const drawX = this.x - offsetX;
        const drawY = this.y - offsetY;

        ctx.save();

        // Ground (Dirt)
        ctx.fillStyle = '#d3a968';
        ctx.beginPath();
        ctx.roundRect(drawX, drawY, this.width, this.height, 10);
        ctx.fill();

        // Fence (Wood)
        ctx.strokeStyle = '#8d6e63';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Barn Structure
        ctx.fillStyle = '#c0392b'; // Red barn
        ctx.beginPath();
        ctx.roundRect(drawX + 10, drawY - 40, this.width - 20, 60, 4);
        ctx.fill();

        // Wood planks detail
        ctx.fillStyle = 'rgba(0,0,0,0.1)';
        for (let i = 0; i < this.width - 20; i += 20) {
            ctx.fillRect(drawX + 10 + i, drawY - 40, 2, 60);
        }

        // Roof
        ctx.fillStyle = '#34495e'; // Dark slate roof
        ctx.beginPath();
        ctx.moveTo(drawX + 5, drawY - 40);
        ctx.lineTo(drawX + this.width / 2, drawY - 80);
        ctx.lineTo(drawX + this.width - 5, drawY - 40);
        ctx.fill();

        ctx.restore();
    }
}

class Game {
    constructor() {
        this.width = INITIAL_WIDTH;
        this.height = INITIAL_HEIGHT;
        this.player = new Player(this.width / 2, this.height / 2);
        this.coop = new Coop(50, 80);
        this.chickens = [];
        this.wolves = [];
        this.powerUps = [];
        this.shotguns = [];
        this.bullets = [];
        this.particles = [];
        this.score = 0;
        this.caught = 0;
        this.time = GAME_DURATION;
        this.gameOver = false;
        this.isPaused = false;
        this.keys = {};

        this.init();
    }

    init() {
        for (let i = 0; i < MAX_CHICKENS_BASE; i++) this.spawnChicken();

        window.addEventListener('keydown', e => {
            this.keys[e.key] = true;
            if (e.key === 'p' || e.key === 'P') this.togglePause();
        });
        window.addEventListener('keyup', e => this.keys[e.key] = false);

        document.getElementById('restart-btn').addEventListener('click', () => location.reload());
        document.getElementById('restart-hud-btn').addEventListener('click', () => location.reload());
        document.getElementById('pause-btn').addEventListener('click', () => this.togglePause());
        document.getElementById('resume-btn').addEventListener('click', () => this.togglePause());

        setInterval(() => {
            if (!this.gameOver && !this.isPaused) {
                this.time--;
                document.getElementById('timer').textContent = this.time;
                if (this.time <= 0) this.endGame();

                if (this.time % 20 === 0) this.spawnPowerUp();
                if ([80, 60, 40].includes(this.time)) this.spawnWolf();
            }
        }, 1000);

        this.loop();
    }

    togglePause() {
        if (this.gameOver) return;
        this.isPaused = !this.isPaused;
        const overlay = document.getElementById('pause-overlay');
        if (this.isPaused) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }

    spawnChicken() {
        const x = randomRange(20, this.width - 20);
        const y = randomRange(20, this.height - 20);
        this.chickens.push(new Chicken(x, y));
    }

    spawnWolf() {
        const wolf = new Wolf(randomRange(0, this.width), 0);
        this.wolves.push(wolf);
        audio.playWolfGrowl();
        this.shotguns.push(new Shotgun(randomRange(20, this.width), randomRange(20, this.height)));
    }

    spawnPowerUp() {
        const types = ['freeze', 'magnet', 'flash'];
        const type = types[Math.floor(Math.random() * types.length)];
        this.powerUps.push(new PowerUp(randomRange(20, this.width), randomRange(20, this.height), type));
    }

    createParticles(x, y, type, count) {
        for (let i = 0; i < count; i++) {
            this.particles.push(new Particle(x, y, type));
        }
    }

    update() {
        if (this.gameOver || this.isPaused) return;

        // Chicken Regeneration Logic
        const minChickens = 3;
        if (this.chickens.filter(c => c.state !== 'in_coop' && c.state !== 'caught').length < minChickens) {
            if (Math.random() < 0.02) { // Small chance per frame to spawn, prevents instant mass spawn
                this.spawnChicken();
                this.createParticles(this.chickens[this.chickens.length - 1].x, this.chickens[this.chickens.length - 1].y, 'feather', 5);
            }
        }

        const targetW = INITIAL_WIDTH + this.caught * 30;
        const targetH = INITIAL_HEIGHT + this.caught * 20;
        this.width = lerp(this.width, Math.min(targetW, MAX_GAME_WIDTH), 0.05);
        this.height = lerp(this.height, Math.min(targetH, MAX_GAME_HEIGHT), 0.05);

        this.player.update(this.keys, this.width, this.height);

        // Create dust particles when moving
        if ((this.keys.ArrowUp || this.keys.ArrowDown || this.keys.ArrowLeft || this.keys.ArrowRight) && Math.random() > 0.8) {
            this.createParticles(this.player.x, this.player.y + 10, 'dust', 1);
        }

        this.chickens.forEach(c => c.update(this.width, this.height, this.coop));
        this.wolves.forEach(w => w.update(this.chickens));
        this.powerUps.forEach(p => p.update());
        this.shotguns.forEach(s => s.update());
        this.bullets.forEach(b => b.update(this.width, this.height));
        this.bullets = this.bullets.filter(b => b.active);

        this.particles.forEach((p, i) => {
            p.update();
            if (p.life <= 0) this.particles.splice(i, 1);
        });

        Object.keys(this.player.activePowerUps).forEach(k => {
            if (this.player.activePowerUps[k] > 0) {
                this.player.activePowerUps[k]--;
                if (this.player.activePowerUps[k] === 0 && k === 'freeze') {
                    this.chickens.forEach(c => { if (c.state === 'frozen') c.state = 'free'; });
                    document.getElementById('freeze-overlay').classList.remove('active');
                }
            }
        });

        if (this.player.activePowerUps.magnet > 0) {
            this.chickens.forEach(c => {
                if (c.state === 'free') {
                    const d = Math.hypot(this.player.x - c.x, this.player.y - c.y);
                    if (d < 150) {
                        c.x += (this.player.x - c.x) * 0.05;
                        c.y += (this.player.y - c.y) * 0.05;
                    }
                }
            });
        }

        // Shooting
        if (this.keys.Shift && !this.lastShift && this.player.hasShotgun) {
            this.bullets.push(new Bullet(this.player.x, this.player.y, this.player.angle));
            audio.playShoot();
            this.createParticles(this.player.x, this.player.y, 'dust', 5);
        }
        this.lastShift = this.keys.Shift;

        // Interactions
        if (this.keys[' '] && !this.lastSpace) {
            if (this.player.caughtChicken) {
                if (this.player.x > this.coop.x && this.player.x < this.coop.x + this.coop.width &&
                    this.player.y > this.coop.y && this.player.y < this.coop.y + this.coop.height) {

                    this.player.caughtChicken.state = 'in_coop';
                    this.player.caughtChicken = null;
                    this.score += 10;
                    this.caught++;
                    this.createParticles(this.player.x, this.player.y, 'leaf', 10);
                    audio.playDeposit();

                    document.getElementById('score').textContent = this.score;
                    document.getElementById('chickens-caught').textContent = this.caught;

                    if (this.chickens.filter(c => c.state !== 'in_coop').length < MAX_CHICKENS_BASE + Math.floor(this.caught / 2)) {
                        this.spawnChicken();
                    }
                }
            } else {
                const target = this.chickens.find(c => c.state === 'free' && checkCircleCollision(this.player, c));
                if (target) {
                    target.state = 'caught';
                    this.player.caughtChicken = target;
                    this.createParticles(target.x, target.y, 'feather', 8);
                    audio.playChickenCatch();
                }

                const pIndex = this.powerUps.findIndex(p => Math.hypot(p.x - this.player.x, p.y - this.player.y) < p.radius + this.player.radius);
                if (pIndex > -1) {
                    const p = this.powerUps[pIndex];
                    this.activatePowerUp(p.type);
                    this.powerUps.splice(pIndex, 1);
                    this.createParticles(p.x, p.y, 'leaf', 10);
                    audio.playPowerUpPickup();
                }

                const sIndex = this.shotguns.findIndex(s => Math.hypot(s.x - this.player.x, s.y - this.player.y) < s.radius + this.player.radius);
                if (sIndex > -1) {
                    this.player.hasShotgun = true;
                    this.shotguns.splice(sIndex, 1);
                    this.createParticles(this.player.x, this.player.y, 'dust', 5);
                }
            }
        }
        this.lastSpace = this.keys[' '];

        // Bullet Collisions
        this.bullets.forEach((b, bIdx) => {
            this.wolves.forEach((w, wIdx) => {
                if (b.active && Math.hypot(b.x - w.x, b.y - w.y) < b.radius + w.radius) {
                    b.active = false;
                    this.wolves.splice(wIdx, 1);
                    this.score += 50;
                    document.getElementById('score').textContent = this.score;
                    this.createParticles(w.x, w.y, 'blood', 15);
                    audio.playWolfDeath();
                }
            });
        });
    }

    activatePowerUp(type) {
        if (type === 'freeze') {
            this.player.activePowerUps.freeze = 300;
            this.chickens.forEach(c => { if (c.state === 'free') c.state = 'frozen'; });
            document.getElementById('freeze-overlay').classList.add('active');
            audio.playFreeze();
        }
        if (type === 'magnet') {
            this.player.activePowerUps.magnet = 480;
            audio.playMagnet();
        }
        if (type === 'flash') {
            this.player.activePowerUps.flash = 360;
            audio.playFlash();
        }
    }

    draw() {
        // Draw Generated Grass Background
        ctx.drawImage(grassCanvas, 0, 0);

        const offsetX = -(MAX_GAME_WIDTH - this.width) / 2;
        const offsetY = -(MAX_GAME_HEIGHT - this.height) / 2;

        ctx.save();
        ctx.translate(-offsetX, -offsetY);

        // Playable Area Border (Subtle)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, this.width, this.height);

        this.coop.draw(0, 0);
        this.powerUps.forEach(p => p.draw(0, 0));
        this.shotguns.forEach(s => s.draw(0, 0));
        this.chickens.forEach(c => c.draw(0, 0));
        this.wolves.forEach(w => w.draw(0, 0));
        this.bullets.forEach(b => b.draw(0, 0));
        this.particles.forEach(p => p.draw(0, 0));
        this.player.draw(0, 0);

        // Vignette for lighting
        const grad = ctx.createRadialGradient(this.width / 2, this.height / 2, 200, this.width / 2, this.height / 2, 600);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = grad;
        ctx.fillRect(-100, -100, this.width + 200, this.height + 200);

        ctx.restore();
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    endGame() {
        this.gameOver = true;
        audio.playGameOver();
        document.getElementById('final-score').textContent = this.score;
        document.getElementById('final-chickens').textContent = this.caught;
        document.getElementById('game-over').classList.remove('hidden');
    }
}

new Game();
