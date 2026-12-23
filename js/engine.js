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
        this.clock = 0;

        // Visceral combat feel: Screen shake, flash, Hit-Stop, Slow-Mo, War Backdrop
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.flashColor = null;
        this.flashAlpha = 0;
        this.hitStopTimer = 0;
        this.slowMoTimer = 0;
        this.timeScale = 1.0;

        // Entities & Destruction VFX
        this.player = null;
        this.enemies = [];
        this.meteors = [];
        this.playerBullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.fireballs = [];
        this.debris = [];
        this.items = [];
        this.shockwaves = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.stars = [];
        this.embers = [];
        this.bgFlashes = [];
        this.bgFlashTimer = 1.5;

        // Assets
        this.sprites = {};
        this.imagesToLoad = [
            'boss_L5_teal.png', 'boss_L6_orange.png', 'boss_L7_purple.png', 'boss_L8_bluecrystal.png',
            'ship_T_green.png', 'ship_T_orange.png', 'ship_T_purple.png', 'ship_T_teal.png',
            'ship_tesla_crimson.png', 'ship_omega_nova.png',
            'ship_solar_phoenix.png', 'ship_frost_valkyrie.png', 'ship_phantom_eclipse.png',
            'alien_drone.png', 'alien_wasp.png', 'alien_mantis.png', 'alien_elite.png'
        ];
        this.loadedImages = 0;

        // Input
        this.pointer = { x: this.width / 2, y: this.height / 2, down: false, isTouch: false };
        this.keys = {};

        this.initInput();
        this.initStars();
        this.loadAssets();
    }

    clearEntities() {
        this.player = null;
        this.enemies = [];
        this.meteors = [];
        this.playerBullets = [];
        this.enemyBullets = [];
        this.particles = [];
        this.fireballs = [];
        this.debris = [];
        this.items = [];
        this.shockwaves = [];
        this.lightningArcs = [];
        this.floatingTexts = [];
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this.flashAlpha = 0;
        this.hitStopTimer = 0;
        this.slowMoTimer = 0;
        this.timeScale = 1.0;
    }

    addShake(intensity, duration = 0.2) {
        this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
        this.shakeTime = Math.max(this.shakeTime, duration);
    }

    addFlash(color, alpha = 0.35) {
        this.flashColor = color;
        this.flashAlpha = Math.max(this.flashAlpha, alpha);
    }

    addHitStop(duration = 0.04) {
        this.hitStopTimer = Math.max(this.hitStopTimer, duration);
    }

    addSlowMo(duration = 0.45, scale = 0.35) {
        this.slowMoTimer = Math.max(this.slowMoTimer, duration);
        this.timeScale = Math.min(this.timeScale, scale);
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
        const colors = ['#fff', '#ccf', '#adf', '#ffd', '#ffb0a0'];
        for (let i = 0; i < 120; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                s: Math.random() * 2.2 + 0.8,
                vy: Math.random() * 90 + 25,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }

        // Drifting glowing war-zone embers
        this.embers = [];
        for (let i = 0; i < 24; i++) {
            this.embers.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height,
                vx: (Math.random() - 0.5) * 35,
                vy: Math.random() * 90 + 60,
                r: Math.random() * 2 + 1,
                alpha: Math.random() * 0.55 + 0.2
            });
        }
    }

    isHighAdrenaline() {
        if (!this.running) return false;
        if (this.player && this.player.overdriveTimer > 0) return true;
        if (window.game && window.game.combo >= 12) return true;
        if (this.enemies.some(e => e instanceof Boss && e.phase >= 2)) return true;
        return false;
    }

    updateBackdrop(dt) {
        const hyper = this.isHighAdrenaline();
        const speedMult = (this.running ? 2.6 : 1) * (hyper ? 2.0 : 1);

        for (let s of this.stars) {
            s.y += s.vy * speedMult * dt;
            if (s.y > this.height + 16) {
                s.y = -12;
                s.x = Math.random() * this.width;
            }
        }

        for (let em of this.embers) {
            em.x += em.vx * dt;
            em.y += em.vy * (hyper ? 1.8 : 1.0) * dt;
            if (em.y > this.height + 10) {
                em.y = -10;
                em.x = Math.random() * this.width;
            }
        }

        // Distant frontline war flashes in deep space
        if (this.running) {
            this.bgFlashTimer -= dt;
            if (this.bgFlashTimer <= 0) {
                this.bgFlashTimer = hyper ? (0.45 + Math.random() * 0.8) : (1.2 + Math.random() * 1.8);
                this.bgFlashes.push({
                    x: Math.random() * this.width,
                    y: Math.random() * (this.height * 0.65),
                    r: 35 + Math.random() * 65,
                    alpha: 0.34,
                    color: Math.random() < 0.6 ? '#ff4411' : '#8844ff'
                });
            }
        }
        for (let i = this.bgFlashes.length - 1; i >= 0; i--) {
            this.bgFlashes[i].alpha -= dt * 0.85;
            this.bgFlashes[i].r += dt * 45;
            if (this.bgFlashes[i].alpha <= 0) this.bgFlashes.splice(i, 1);
        }
    }

    drawBackdrop() {
        const lvl = (window.game && window.game.level) ? window.game.level : 1;
        const bossEnraged = this.enemies.some(e => e instanceof Boss && e.phase >= 2);
        const bossWarn = window.game && window.game.bossWarningTimer > 0;

        // War-torn fiery/crimson nebula shift during Boss Alert or Phase 2 Enrage!
        const palettes = [
            ['rgba(35, 50, 145, 0.26)', 'rgba(115, 22, 95, 0.20)'],
            ['rgba(120, 28, 130, 0.25)', 'rgba(155, 45, 25, 0.20)'],
            ['rgba(155, 25, 45, 0.26)', 'rgba(65, 20, 125, 0.22)'],
            ['rgba(20, 115, 115, 0.24)', 'rgba(130, 35, 65, 0.20)'],
            ['rgba(165, 70, 15, 0.26)', 'rgba(110, 18, 95, 0.22)']
        ];
        const [c1, c2] = (bossEnraged || bossWarn)
            ? ['rgba(200, 15, 20, 0.36)', 'rgba(140, 25, 0, 0.28)']
            : palettes[(lvl - 1) % palettes.length];

        const g1 = this.ctx.createRadialGradient(
            this.width * 0.2, this.height * 0.25, 10,
            this.width * 0.2, this.height * 0.25, this.width * 0.7
        );
        g1.addColorStop(0, c1);
        g1.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = g1;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const g2 = this.ctx.createRadialGradient(
            this.width * 0.82, this.height * 0.72, 10,
            this.width * 0.82, this.height * 0.72, this.width * 0.65
        );
        g2.addColorStop(0, c2);
        g2.addColorStop(1, 'rgba(0,0,0,0)');
        this.ctx.fillStyle = g2;
        this.ctx.fillRect(0, 0, this.width, this.height);

        // Distant galaxy battle flashes
        for (let f of this.bgFlashes) {
            this.ctx.save();
            this.ctx.globalCompositeOperation = 'lighter';
            this.ctx.globalAlpha = Math.max(0, f.alpha);
            const fg = this.ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r);
            fg.addColorStop(0, f.color);
            fg.addColorStop(1, 'rgba(0,0,0,0)');
            this.ctx.fillStyle = fg;
            this.ctx.beginPath();
            this.ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }

        // Stars with warp-speed streaks during high adrenaline
        const hyper = this.isHighAdrenaline();
        for (let s of this.stars) {
            this.ctx.fillStyle = s.color;
            this.ctx.globalAlpha = Math.min(1, s.s / 2.6);
            const streakH = hyper ? s.s * 7.5 : (this.running ? s.s * 2.5 : s.s);
            this.ctx.fillRect(s.x, s.y, s.s, streakH);
        }

        // Glowing battle embers drifting downward
        if (this.running) {
            this.ctx.fillStyle = '#ff6a22';
            for (let em of this.embers) {
                this.ctx.globalAlpha = em.alpha;
                this.ctx.fillRect(em.x, em.y, em.r, em.r * 1.8);
            }
        }
        this.ctx.globalAlpha = 1.0;
    }

    drawDangerVignette() {
        if (!this.running || !this.player || this.player.dead) return;
        const lowHp = this.player.hp <= 1 && this.player.shieldHits <= 0;
        const bossEnraged = this.enemies.some(e => e instanceof Boss && e.phase >= 2);
        if (!lowHp && !bossEnraged) return;

        const pulse = 0.5 + Math.sin(this.clock * (lowHp ? 9 : 4.5)) * 0.5;
        const alpha = lowHp ? (0.18 + pulse * 0.24) : (0.08 + pulse * 0.08);
        const vg = this.ctx.createRadialGradient(
            this.width / 2, this.height / 2, Math.min(this.width, this.height) * 0.34,
            this.width / 2, this.height / 2, Math.max(this.width, this.height) * 0.72
        );
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, `rgba(220, 0, 15, ${alpha.toFixed(3)})`);
        this.ctx.fillStyle = vg;
        this.ctx.fillRect(0, 0, this.width, this.height);
    }

    loop(timestamp) {
        let rawDt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        if (rawDt < 0) rawDt = 0;
        if (rawDt > 0.05) rawDt = 0.05;

        this.update(rawDt);
        this.draw();

        requestAnimationFrame((t) => this.loop(t));
    }

    update(rawDt) {
        this.clock += rawDt;

        // Visceral micro Hit-Stop freeze on huge kills/EMP
        if (this.hitStopTimer > 0) {
            this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
            return;
        }

        // Dramatic Slow-Motion recovery (Boss supernova / Chrono rescue)
        if (this.slowMoTimer > 0) {
            this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
            if (this.slowMoTimer <= 0) this.timeScale = 1.0;
        }

        const dt = rawDt * this.timeScale;
        this.updateBackdrop(dt);

        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - rawDt);
            if (this.shakeTime === 0) this.shakeIntensity = 0;
        }
        if (this.flashAlpha > 0) {
            this.flashAlpha = Math.max(0, this.flashAlpha - rawDt * 1.6);
        }

        if (!this.running || this.paused) return;

        if (window.game) {
            window.game.update(dt);
        }
    }

    draw() {
        this.ctx.fillStyle = '#030310';
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.ctx.save();
        if (this.shakeTime > 0 && this.shakeIntensity > 0) {
            const dx = (Math.random() * 2 - 1) * this.shakeIntensity;
            const dy = (Math.random() * 2 - 1) * this.shakeIntensity;
            this.ctx.translate(dx, dy);
        }

        this.drawBackdrop();

        for (let sw of this.shockwaves) sw.draw(this.ctx);
        for (let i of this.items) i.draw(this.ctx);
        for (let m of this.meteors) m.draw(this.ctx);
        for (let e of this.enemies) e.draw(this.ctx);

        if (this.player) {
            this.player.drawBeam(this.ctx);
            this.player.draw(this.ctx);
        }

        for (let b of this.playerBullets) b.draw(this.ctx);
        for (let b of this.enemyBullets) b.draw(this.ctx);
        for (let arc of this.lightningArcs) arc.draw(this.ctx);
        for (let d of this.debris) d.draw(this.ctx);
        for (let fb of this.fireballs) fb.draw(this.ctx);
        for (let p of this.particles) p.draw(this.ctx);
        for (let ft of this.floatingTexts) ft.draw(this.ctx);

        this.ctx.restore();

        // Low-HP / Enrage crimson edge vignette
        this.drawDangerVignette();

        // Impact / EMP / Supernova flash overlay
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
