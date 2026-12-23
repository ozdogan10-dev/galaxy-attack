class Engine {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d', { alpha: false });
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.canvas.width = this.width;
        this.canvas.height = this.height;
        this.ctx.imageSmoothingEnabled = false;

        window.addEventListener('resize', () => {
            this.width = window.innerWidth;
            this.height = window.innerHeight;
            this.canvas.width = this.width;
            this.canvas.height = this.height;
            this.ctx.imageSmoothingEnabled = false;
        });

        // Auto-pause when switching tabs/apps
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.running && !this.paused) {
                this.paused = true;
                if (window.ui) window.ui.showPauseOverlay();
            }
        });

        // Game State
        this.lastTime = 0;
        this.paused = false;
        this.running = false;

        // Screen shake & flash
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.flashColor = null;
        this.flashAlpha = 0;

        // Entities & VFX
        this.player = null;
        this.enemies = [];
        this.playerBullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.items = [];
        this.shockwaves = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.stars = [];

        // Assets (sprites_src contains the crisp transparent sprites)
        this.sprites = {};
        this.imagesToLoad = [
            'boss_L5_teal.png', 'boss_L6_orange.png', 'boss_L7_purple.png', 'boss_L8_bluecrystal.png',
            'ship_T_green.png', 'ship_T_orange.png', 'ship_T_purple.png', 'ship_T_teal.png',
            'ship_tesla_crimson.png', 'ship_omega_nova.png',
            'ship_solar_phoenix.png', 'ship_frost_valkyrie.png', 'ship_phantom_eclipse.png',
            'alien_drone.png', 'alien_wasp.png', 'alien_mantis.png', 'alien_elite.png'
        ];
        this.loadedImages = 0;

        // Input (pointer + keyboard)
        this.pointer = { x: this.width / 2, y: this.height / 2, down: false, isTouch: false };
        this.keys = {};

        this.initInput();
        this.initStars();
        this.loadAssets();
    }

    clearEntities() {
        this.player = null;
        this.enemies = [];
        this.playerBullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.items = [];
        this.shockwaves = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.flashAlpha = 0;
    }

    addShake(intensity, duration = 0.2) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        this.shakeTime = Math.max(this.shakeTime, duration);
    }

    addFlash(color, alpha = 0.35) {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    loadAssets() {
        if (this.imagesToLoad.length === 0) {
            this.onAssetsLoaded();
            return;
        }

        this.imagesToLoad.forEach(imgName => {
            const img = new Image();
            img.src = `sprites_src/${imgName}`;
            img.onload = () => {
                this.sprites[imgName] = img;
                this.loadedImages++;
                if (this.loadedImages === this.imagesToLoad.length) {
                    this.onAssetsLoaded();
                }
            };
            img.onerror = () => {
                console.warn('Could not load image: ' + imgName);
                this.loadedImages++;
                if (this.loadedImages === this.imagesToLoad.length) {
                    this.onAssetsLoaded();
                }
            };
        });
    }

    onAssetsLoaded() {
        console.log('Assets loaded');
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    initInput() {
        const updatePointer = (x, y, isTouch) => {
            const yOffset = isTouch ? 75 : 0;
            this.pointer.x = x;
            this.pointer.y = y - yOffset;
            this.pointer.isTouch = isTouch;
            if (this.player) {
                this.player.targetX = this.pointer.x;
                this.player.targetY = this.pointer.y;
            }
        };

        this.canvas.addEventListener('mousedown', (e) => {
            this.pointer.down = true;
            updatePointer(e.clientX, e.clientY, false);
        });
        window.addEventListener('mousemove', (e) => {
            if (this.pointer.down && !this.pointer.isTouch) {
                updatePointer(e.clientX, e.clientY, false);
            }
        });
        window.addEventListener('mouseup', () => {
            if (!this.pointer.isTouch) this.pointer.down = false;
        });

        this.canvas.addEventListener('touchstart', (e) => {
            if (e.touches.length > 0) {
                this.pointer.down = true;
                updatePointer(e.touches[0].clientX, e.touches[0].clientY, true);
            }
        }, { passive: false });
        this.canvas.addEventListener('touchmove', (e) => {
            if (this.pointer.down && e.touches.length > 0) {
                updatePointer(e.touches[0].clientX, e.touches[0].clientY, true);
            }
            e.preventDefault();
        }, { passive: false });
        window.addEventListener('touchend', (e) => {
            if (e.touches.length === 0) this.pointer.down = false;
        });
        window.addEventListener('touchcancel', () => {
            this.pointer.down = false;
        });

        // Keyboard support for desktop play, pause & EMP bomb
        window.addEventListener('keydown', (e) => {
            this.keys[e.code] = true;
            if ((e.code === 'Escape' || e.code === 'KeyP') && this.running && window.ui) {
                window.ui.togglePause();
            }
            if ((e.code === 'Space' || e.code === 'KeyB') && this.running && !this.paused && window.game) {
                e.preventDefault();
                window.game.triggerEmpBomb();
            }
        });
        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    initStars() {
        this.stars = [];
        const colors = ['#fff', '#ccf', '#adf', '#ffd', '#e8c8ff'];
        for (let i = 0; i < 110; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                s: Math.random() * 2.2 + 0.8,
                vy: Math.random() * 65 + 18,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }

    updateStars(dt) {
        const overdriveBoost = (this.player && this.player.overdriveTimer > 0) ? 1.8 : 1;
        const speedMult = (this.running ? 2.2 : 1) * overdriveBoost;
        for (let s of this.stars) {
            s.y += s.vy * speedMult * dt;
            if (s.y > this.height) {
                s.y = -4;
                s.x = Math.random() * this.width;
            }
        }
    }

    drawStars() {
        for (let s of this.stars) {
            this.ctx.fillStyle = s.color;
            this.ctx.globalAlpha = Math.min(1, s.s / 2.8);
            this.ctx.fillRect(s.x, s.y, s.s, s.s);
        }
        this.ctx.globalAlpha = 1.0;
    }

    loop(timestamp) {
        let dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        if (dt < 0) dt = 0;
        if (dt > 0.05) dt = 0.05;

        this.update(dt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.updateStars(dt);

        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
            if (this.shakeTime === 0) this.shakeIntensity = 0;
        }
        if (this.flashAlpha > 0) {
            this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
        }

        if (!this.running || this.paused) return;

        if (window.game) {
            window.game.update(dt);
        }
    }

    drawNebula() {
        const lvl = (window.game && window.game.level) ? window.game.level : 1;
        const palettes = [
            ['rgba(25, 50, 140, 0.22)', 'rgba(80, 20, 130, 0.16)'],
            ['rgba(95, 25, 135, 0.22)', 'rgba(20, 110, 140, 0.16)'],
            ['rgba(130, 30, 55, 0.20)', 'rgba(55, 20, 120, 0.18)'],
            ['rgba(15, 115, 95, 0.20)', 'rgba(30, 50, 145, 0.18)'],
            ['rgba(140, 85, 15, 0.20)', 'rgba(95, 20, 120, 0.18)']
        ];
        const [c1, c2] = palettes[(lvl - 1) % palettes.length];

        const g1 = this.ctx.createRadialGradient(
            this.width * 0.2, this.height * 0.25, 10,
            this.width * 0.2, this.height * 0.25, this.width * 0.65
        );
        g1.addColorStop(0, c1);
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = g1;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const g2 = this.ctx.createRadialGradient(
            this.width * 0.82, this.height * 0.72, 10,
            this.width * 0.82, this.height * 0.72, this.width * 0.6
        );
        g2.addColorStop(0, c2);
        g2.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = g2;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    draw() {
        // Deep space background with level-themed nebula glow
        this.ctx.fillStyle = '#030414';
        this.ctx.fillRect(0, 0, this.width, this.height);
        this.drawNebula();

        this.ctx.save();
        if (this.shakeTime > 0 && this.shakeIntensity > 0) {
            const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
            const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
            this.ctx.translate(dx, dy);
        }

        this.drawStars();

        for (let sw of this.shockwaves) sw.draw(this.ctx);
        for (let i of this.items) i.draw(this.ctx);
        for (let e of this.enemies) e.draw(this.ctx);

        // Player beam & ship
        if (this.player) {
            this.player.drawBeam(this.ctx);
            this.player.draw(this.ctx);
        }

        for (let b of this.playerBullets) b.draw(this.ctx);
        for (let b of this.enemyBullets) b.draw(this.ctx);
        for (let arc of this.lightningArcs) arc.draw(this.ctx);
        for (let p of this.particles) p.draw(this.ctx);
        for (let ft of this.floatingTexts) ft.draw(this.ctx);

        this.ctx.restore();

        // Screen flash overlay (EMP / Damage / Evolution)
        if (this.flashAlpha > 0 && this.flashColor) {
            this.ctx.save();
            this.ctx.globalAlpha = this.flashAlpha;
            this.ctx.fillStyle = this.flashColor;
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.restore();
        }
    }
}

// Global engine instance
const engine = new Engine();
