class Entity {
    constructor(x, y, w, h, color) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.color = color;
        this.vx = 0;
        this.vy = 0;
        this.hp = 1;
        this.maxHp = 1;
        this.dead = false;
        this.hitFlash = 0;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    }

    draw(ctx) {
        ctx.fillStyle = this.hitFlash > 0 ? '#fff' : this.color;
        ctx.fillRect(this.x, this.y, this.w, this.h);
    }

    takeDamage(amount) {
        this.hp -= amount;
        this.hitFlash = 0.08;
        if (this.hp <= 0) {
            this.hp = 0;
            this.dead = true;
        }
    }
}

class Shockwave {
    constructor(x, y, maxRadius, color = '#0ff', lineWidth = 4, speed = 420) {
        this.x = x;
        this.y = y;
        this.radius = 10;
        this.maxRadius = maxRadius;
        this.color = color;
        this.lineWidth = lineWidth;
        this.speed = speed;
        this.dead = false;
    }

    update(dt) {
        this.radius += this.speed * dt;
        if (this.radius >= this.maxRadius) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, 1 - this.radius / this.maxRadius);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = Math.max(1, this.lineWidth * alpha);
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

class LightningArc {
    constructor(x1, y1, x2, y2, color = '#ffd84d', life = 0.14) {
        this.x1 = x1;
        this.y1 = y1;
        this.x2 = x2;
        this.y2 = y2;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.dead = false;
        this.points = this.buildPoints();
    }

    buildPoints() {
        const pts = [{ x: this.x1, y: this.y1 }];
        const dist = Math.hypot(this.x2 - this.x1, this.y2 - this.y1);
        const steps = Math.max(3, Math.min(10, Math.floor(dist / 26)));
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const jitter = 16;
            pts.push({
                x: this.x1 + (this.x2 - this.x1) * t + (Math.random() - 0.5) * jitter * 2,
                y: this.y1 + (this.y2 - this.y1) * t + (Math.random() - 0.5) * jitter
            });
        }
        pts.push({ x: this.x2, y: this.y2 });
        return pts;
    }

    update(dt) {
        this.life -= dt;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        this.points.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
    }
}

class FloatingText {
    constructor(x, y, text, color = '#ff0', size = 14) {
        this.x = x;
        this.y = y;
        this.text = text;
        this.color = color;
        this.size = size;
        this.vy = -48;
        this.life = 0.85;
        this.maxLife = 0.85;
        this.dead = false;
    }

    update(dt) {
        this.y += this.vy * dt;
        this.life -= dt;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${this.size}px Courier New, monospace`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText(this.text, this.x + 1, this.y + 1);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

class Player extends Entity {
    constructor(x, y, shipConfig = null, droneConfig = null, shipRank = 1, droneLvl = 1, modules = []) {
        // Forgiving compact 28x28 core hitbox inside a majestic 76-108px flagship visual!
        super(x - 14, y - 14, 28, 28, '#0f0');
        this.shipConfig = shipConfig || getShipConfig('viper');
        this.droneConfig = droneConfig || getDroneConfig('pulse');
        this.shipRank = Math.max(1, Math.min(3, shipRank || 1)); // MK-I (1), MK-II (2), MK-III (3)
        this.droneLvl = Math.max(1, droneLvl || 1);
        this.modules = Array.isArray(modules) ? modules : [];
        this.tier = this.shipConfig.startTier || 1;
        this.power = 1;
        this.fireTimer = 0;
        this.fireRate = 0.2;
        this.droneFireTimer = 0;
        this.aegisTimer = 25;
        this.beamTickTimer = 0;
        this.targetX = x;
        this.targetY = y;
        this.invulnTimer = 0;
        this.overdriveTimer = 0;
        this.shieldHits = 0;
        this.maxShieldHits = 3;
        this.chronoAvailable = this.modules.includes('chrono');
        this.moveSpeed = 440;
        this.animTime = 0;
        this.muzzleFlash = 0;

        // Visual polish: banking, drones, afterimage trail, wingtip ribbon trails
        this.bank = 0;
        this.trail = [];
        this.trailTimer = 0;
        this.wingTrails = [[], []];
        this.drones = [
            { side: -1, x: x - 58, y: y + 12 },
            { side: 1, x: x + 58, y: y + 12 }
        ];
    }

    hasModule(id) {
        return this.modules.includes(id);
    }

    getDrawSize() {
        const scale = this.shipConfig.visualScale || 1.0;
        const base = 74 * scale; // Majestic hero scale (74px -> ~108px!)
        const tierBoost = Math.min(this.tier - 1, 5) * 3.5;
        const rankBoost = (this.shipRank - 1) * 5;
        return Math.round(base + tierBoost + rankBoost);
    }

    hasLightningBeam() {
        return this.tier >= (this.shipConfig.beamTier || 5) || this.overdriveTimer > 0;
    }

    hasDrones() {
        if (this.droneConfig && this.droneConfig.id !== 'pulse') return true;
        return this.tier >= 3 || this.overdriveTimer > 0;
    }

    getBeamWidth() {
        const rankBonus = (this.shipRank - 1) * 4;
        if (this.overdriveTimer > 0 || this.tier >= 6 || this.shipConfig.id === 'nova') return 28 + rankBonus;
        return 20 + rankBonus;
    }

    takeDamage(amount) {
        if (this.invulnTimer > 0) return { hit: false, shielded: false, chronoSaved: false };

        if (this.shieldHits > 0) {
            this.shieldHits--;
            this.invulnTimer = 0.9;
            return { hit: true, shielded: true, chronoSaved: false };
        }

        // Chrono Rescue Module: saves player from fatal blow once per run!
        if (this.hp - amount <= 0 && this.chronoAvailable) {
            this.chronoAvailable = false;
            this.hp = 1;
            this.dead = false;
            this.invulnTimer = 2.4;
            return { hit: true, shielded: false, chronoSaved: true };
        }

        super.takeDamage(amount);
        this.invulnTimer = 1.25;
        return { hit: true, shielded: false, chronoSaved: false };
    }

    update(dt) {
        const prevX = this.x;
        this.animTime += dt;
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
        if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
        if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
        if (this.overdriveTimer > 0) {
            this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
        }

        // 1:1 Pointer movement
        if (engine.pointer.down) {
            this.x = this.targetX - this.w / 2;
            this.y = this.targetY - this.h / 2;
        } else {
            let kx = 0;
            let ky = 0;
            if (engine.keys['ArrowLeft'] || engine.keys['KeyA']) kx -= 1;
            if (engine.keys['ArrowRight'] || engine.keys['KeyD']) kx += 1;
            if (engine.keys['ArrowUp'] || engine.keys['KeyW']) ky -= 1;
            if (engine.keys['ArrowDown'] || engine.keys['KeyS']) ky += 1;
            if (kx !== 0 || ky !== 0) {
                const len = Math.hypot(kx, ky);
                this.x += (kx / len) * this.moveSpeed * dt;
                this.y += (ky / len) * this.moveSpeed * dt;
            }
        }

        // Screen boundaries
        const margin = 12;
        if (this.x < margin) this.x = margin;
        if (this.x + this.w > engine.width - margin) this.x = engine.width - margin - this.w;
        if (this.y < 58) this.y = 58;
        if (this.y + this.h > engine.height - margin) this.y = engine.height - margin - this.h;

        // Smooth banking tilt based on horizontal velocity
        const vxNow = dt > 0 ? (this.x - prevX) / dt : 0;
        const targetBank = Math.max(-1, Math.min(1, vxNow / 450));
        this.bank += (targetBank - this.bank) * Math.min(1, dt * 14);

        // Update Wingmen Drones smoothly orbiting wider around our majestic hull
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const drawSize = this.getDrawSize();
        const spreadX = Math.round(drawSize * 0.68) + 12;
        for (let d of this.drones) {
            const tx = cx + d.side * spreadX;
            const ty = cy + 12 + Math.sin(this.animTime * 5 + d.side) * 6;
            d.x += (tx - d.x) * Math.min(1, dt * 12);
            d.y += (ty - d.y) * Math.min(1, dt * 12);
        }

        // Elegant glowing wingtip trails for majestic silhouette feel
        const wingX = drawSize * 0.42;
        const wingY = drawSize * 0.24;
        this.wingTrails[0].push({ x: cx - wingX, y: cy + wingY, alpha: 0.55 });
        this.wingTrails[1].push({ x: cx + wingX, y: cy + wingY, alpha: 0.55 });
        for (let tArr of this.wingTrails) {
            if (tArr.length > 9) tArr.shift();
            for (let pt of tArr) {
                pt.y += 140 * dt;
                pt.alpha -= dt * 2.2;
            }
        }

        // Motion afterimage trail on T4+, MK-II+, or Overdrive
        if (this.tier >= 4 || this.shipRank >= 2 || this.overdriveTimer > 0) {
            this.trailTimer -= dt;
            if (this.trailTimer <= 0) {
                this.trailTimer = 0.045;
                this.trail.push({ x: this.x, y: this.y, alpha: 0.36, bank: this.bank });
                if (this.trail.length > 5) this.trail.shift();
            }
        }
        for (let i = this.trail.length - 1; i >= 0; i--) {
            this.trail[i].alpha -= dt * 1.8;
            if (this.trail[i].alpha <= 0) this.trail.splice(i, 1);
        }

        // Primary weapon firing
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
            this.shoot();
            const rateMult = this.overdriveTimer > 0 ? 0.78 : 1.0;
            this.fireTimer = Math.max(0.055, this.fireRate * rateMult);
        }

        // Wingmen Drone firing & Aegis shield regen (boosted by Hangar Drone Power)
        if (this.hasDrones()) {
            this.droneFireTimer -= dt;
            if (this.droneFireTimer <= 0) {
                this.shootDrones();
                const useMissile = (this.droneConfig && this.droneConfig.id === 'missile') || this.tier >= 5 || this.overdriveTimer > 0;
                const droneSpeedMult = Math.max(0.55, 1 - (this.droneLvl - 1) * 0.045);
                this.droneFireTimer = (useMissile ? 0.60 : 0.42) * droneSpeedMult;
            }
            if (this.droneConfig && this.droneConfig.id === 'aegis' && this.shieldHits < this.maxShieldHits) {
                this.aegisTimer -= dt;
                if (this.aegisTimer <= 0) {
                    this.aegisTimer = Math.max(15, 26 - this.droneLvl);
                    this.shieldHits = Math.min(this.maxShieldHits, this.shieldHits + 1);
                    audio.playPowerUp();
                    engine.shockwaves.push(new Shockwave(cx, cy, 95, '#00f6ff', 3, 380));
                    engine.floatingTexts.push(new FloatingText(cx, cy - 28, '🛡️ AEGIS +1', '#00f6ff', 13));
                }
            }
        }

        if (this.hasLightningBeam()) {
            audio.playLightningHum();
        }
    }

    getSprite() {
        // Use the player's selected Hangar ship class sprite!
        if (this.shipConfig && this.shipConfig.sprite && engine.sprites[this.shipConfig.sprite]) {
            return engine.sprites[this.shipConfig.sprite];
        }
        let sprite = engine.sprites['ship_T_green.png'];
        if (this.tier === 2) sprite = engine.sprites['ship_T_teal.png'];
        if (this.tier === 3) sprite = engine.sprites['ship_T_orange.png'];
        if (this.tier >= 4) sprite = engine.sprites['ship_T_purple.png'];
        return sprite;
    }

    drawBeam(ctx) {
        if (!this.hasLightningBeam()) return;

        const cx = this.x + this.w / 2;
        const startY = this.y - 12;
        const beamW = this.getBeamWidth();
        const pulse = 0.85 + Math.sin(this.animTime * 45) * 0.15;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Outer warm golden-orange glow
        const outerGrad = ctx.createLinearGradient(cx - beamW, 0, cx + beamW, 0);
        outerGrad.addColorStop(0, 'rgba(255, 110, 0, 0)');
        outerGrad.addColorStop(0.5, `rgba(255, 150, 20, ${0.55 * pulse})`);
        outerGrad.addColorStop(1, 'rgba(255, 110, 0, 0)');
        ctx.fillStyle = outerGrad;
        ctx.fillRect(cx - beamW, 0, beamW * 2, startY);

        // Bright golden inner beam
        ctx.fillStyle = `rgba(255, 220, 80, ${0.85 * pulse})`;
        ctx.fillRect(cx - beamW * 0.35, 0, beamW * 0.7, startY);

        // Blazing white core
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - beamW * 0.16, 0, beamW * 0.32, startY);

        // Animated crackling electric arcs around the beam (Alien Shooter signature!)
        for (let strand = 0; strand < 2; strand++) {
            ctx.beginPath();
            ctx.strokeStyle = strand === 0 ? '#ffe97d' : '#ff9d2e';
            ctx.lineWidth = strand === 0 ? 2.2 : 1.5;
            const segs = 14;
            for (let i = 0; i <= segs; i++) {
                const py = startY * (1 - i / segs);
                const jitter = (i === 0) ? 0 : (Math.random() - 0.5) * beamW * 1.9;
                const px = cx + jitter;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
        }

        // Glowing muzzle charge orb
        const orbR = beamW * 0.78 * pulse;
        const orbGrad = ctx.createRadialGradient(cx, startY, 2, cx, startY, orbR);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.45, '#ffdf6b');
        orbGrad.addColorStop(1, 'rgba(255, 110, 0, 0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(cx, startY, orbR, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    drawDrones(ctx) {
        if (!this.hasDrones()) return;

        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const isOmega = this.tier >= 6 || this.overdriveTimer > 0;
        const droneColor = isOmega ? '#ffdf4d' : (this.tier >= 5 ? '#d066ff' : '#00f0ff');

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // Energy tether on T6 / Overdrive
        if (isOmega) {
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
            ctx.lineWidth = 2;
            for (let d of this.drones) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(d.x, d.y);
                ctx.stroke();
            }
        }

        for (let d of this.drones) {
            // Outer glow
            ctx.fillStyle = droneColor;
            ctx.globalAlpha = 0.35;
            ctx.beginPath();
            ctx.arc(d.x, d.y, 12, 0, Math.PI * 2);
            ctx.fill();

            // Mechanical pod body
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#1b2845';
            ctx.strokeStyle = droneColor;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y - 10);
            ctx.lineTo(d.x + 8, d.y + 6);
            ctx.lineTo(d.x, d.y + 3);
            ctx.lineTo(d.x - 8, d.y + 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Glowing core & tiny thruster
            ctx.fillStyle = '#fff';
            ctx.fillRect(d.x - 2, d.y - 3, 4, 4);
            ctx.fillStyle = droneColor;
            ctx.fillRect(d.x - 2, d.y + 6, 4, 5 + Math.sin(this.animTime * 35) * 2);
        }

        ctx.restore();
    }

    draw(ctx) {
        const sprite = this.getSprite();
        const drawSize = this.getDrawSize();
        const accent = this.shipConfig.accentColor || '#00f0ff';

        // Wingtip ribbon trails
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.2;
        for (let tArr of this.wingTrails) {
            if (tArr.length < 2) continue;
            for (let i = 1; i < tArr.length; i++) {
                const a = Math.max(0, tArr[i].alpha);
                if (a <= 0) continue;
                ctx.globalAlpha = a * 0.55;
                ctx.beginPath();
                ctx.moveTo(tArr[i - 1].x, tArr[i - 1].y);
                ctx.lineTo(tArr[i].x, tArr[i].y);
                ctx.stroke();
            }
        }
        ctx.restore();

        // Draw motion trail behind ship
        if (sprite && this.trail.length > 0) {
            for (let t of this.trail) {
                ctx.save();
                ctx.globalAlpha = t.alpha * 0.4;
                ctx.translate(t.x + this.w / 2, t.y + this.h / 2);
                ctx.rotate(t.bank * 0.16);
                ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
                ctx.restore();
            }
        }

        // Draw Wingmen Drones
        this.drawDrones(ctx);

        // Invulnerability blink
        if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 16) % 2 === 0) {
            return;
        }

        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;

        // Majestic Evolution Command Halo (MK-II & MK-III) + Tier / Overdrive aura
        if (this.shipRank >= 2 || this.tier >= 3 || this.overdriveTimer > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const auraR = drawSize * 0.62 + Math.sin(this.animTime * 8) * 4;
            const auraGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, auraR);
            if (this.overdriveTimer > 0 || this.shipRank >= 3) {
                auraGrad.addColorStop(0, 'rgba(255, 215, 70, 0.36)');
                auraGrad.addColorStop(1, 'rgba(255, 100, 0, 0)');
            } else {
                auraGrad.addColorStop(0, 'rgba(120, 200, 255, 0.25)');
                auraGrad.addColorStop(1, 'rgba(0, 120, 255, 0)');
            }
            ctx.fillStyle = auraGrad;
            ctx.beginPath();
            ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
            ctx.fill();

            // Rotating MK-II / MK-III Flagship Command Ring
            if (this.shipRank >= 2) {
                const ringR = drawSize * 0.56;
                ctx.strokeStyle = this.shipRank >= 3 ? '#ffd94a' : accent;
                ctx.lineWidth = this.shipRank >= 3 ? 2.4 : 1.5;
                ctx.globalAlpha = 0.55;
                ctx.setLineDash(this.shipRank >= 3 ? [16, 8] : [8, 10]);
                ctx.beginPath();
                ctx.arc(cx, cy, ringR, this.animTime * 1.4, this.animTime * 1.4 + Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();
        }

        // Ship body with banking tilt & multi-jet thrusters
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.bank * 0.16);
        ctx.scale(1 - Math.abs(this.bank) * 0.13, 1);

        // Majestic multi-jet afterburner flames
        const flameLen = (15 + this.tier * 2.4 + this.shipRank * 3) + Math.sin(this.animTime * 48) * 5;
        const thrusterColor = this.overdriveTimer > 0 ? '#ffae00' : accent;

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const offsets = (this.shipRank >= 3 || this.tier >= 5)
            ? [-0.25, -0.09, 0.09, 0.25]
            : (this.tier >= 2 || this.shipRank >= 2 ? [-0.18, 0.18] : [0]);

        for (let off of offsets) {
            const tx = off * drawSize;
            const len = off === 0 || Math.abs(off) < 0.12 ? flameLen : flameLen * 0.8;
            const w = Math.abs(off) < 0.12 ? 9 : 7;
            ctx.fillStyle = thrusterColor;
            ctx.fillRect(tx - w / 2, drawSize * 0.34, w, len);
            ctx.fillStyle = '#fff';
            ctx.fillRect(tx - w / 4, drawSize * 0.34, w / 2, len * 0.55);
        }
        ctx.restore();

        // Draw majestic ship sprite
        if (sprite) {
            ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        } else {
            ctx.fillStyle = this.tier >= 2 ? '#0ff' : '#0f0';
            ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        }

        // Muzzle flash sparks
        if (this.muzzleFlash > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = accent;
            ctx.beginPath();
            ctx.arc(-drawSize * 0.24, -drawSize * 0.38, 6, 0, Math.PI * 2);
            ctx.arc(drawSize * 0.24, -drawSize * 0.38, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();

        // Active Energy Shield Ring
        if (this.shieldHits > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const r = drawSize * 0.55 + Math.sin(this.animTime * 8) * 2;
            ctx.strokeStyle = this.shieldHits >= 2 ? '#00f6ff' : '#70ffaa';
            ctx.lineWidth = 2.6;
            ctx.globalAlpha = 0.78;

            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = this.animTime * 1.2 + (Math.PI / 3) * i;
                const px = cx + Math.cos(a) * r;
                const py = cy + Math.sin(a) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();

            ctx.fillStyle = 'rgba(0, 230, 255, 0.1)';
            ctx.fill();
            ctx.restore();
        }
    }

    shoot() {
        audio.playShoot(this.tier);
        this.muzzleFlash = 0.05;
        const dmg = this.power;
        const cx = this.x + this.w / 2;
        const bSpeed = -680;
        const spec = this.shipConfig.specialType || 'standard';

        // Unique Legendary Ship Signatures!
        if (spec === 'frost') {
            // Frost Valkyrie: Ice Crystal bolts that SLOW enemies!
            const count = Math.min(5, 2 + Math.floor(this.tier / 2));
            for (let i = 0; i < count; i++) {
                const spread = (i - (count - 1) / 2) * 0.12;
                const vx = Math.sin(spread) * 520;
                const vy = -Math.cos(spread) * 680;
                engine.playerBullets.push(new Bullet(cx - 4 + (i - (count - 1) / 2) * 14, this.y - 14, 8, 18, '#66f6ff', vx, vy, dmg * 1.08, this.tier >= 5, 'frost', { frost: true }));
            }
            return;
        }

        if (spec === 'splash') {
            // Solar Phoenix: Explosive Fire Plasma Orbs with AoE Splash Damage!
            engine.playerBullets.push(new Bullet(cx - 24, this.y - 10, 10, 20, '#ff6a1a', -35, -660, dmg * 1.15, false, 'plasma', { splashRadius: 72 }));
            engine.playerBullets.push(new Bullet(cx + 14, this.y - 10, 10, 20, '#ff6a1a', 35, -660, dmg * 1.15, false, 'plasma', { splashRadius: 72 }));
            if (this.tier >= 3 || this.overdriveTimer > 0) {
                engine.playerBullets.push(new Bullet(cx - 6, this.y - 18, 12, 24, '#ffdf33', 0, -700, dmg * 1.35, false, 'plasma', { splashRadius: 88 }));
            }
            return;
        }

        if (spec === 'void') {
            // Phantom Eclipse: Wide Piercing Dark-Matter Void Crescent Waves!
            const waveW = 34 + this.tier * 4;
            engine.playerBullets.push(new Bullet(cx - waveW / 2, this.y - 18, waveW, 14, '#c84bff', 0, -690, dmg * 1.28, true, 'void'));
            engine.playerBullets.push(new Bullet(cx - 26, this.y - 8, 7, 20, '#a833ff', -55, -700, dmg * 0.95, false, 'plasma'));
            engine.playerBullets.push(new Bullet(cx + 19, this.y - 8, 7, 20, '#a833ff', 55, -700, dmg * 0.95, false, 'plasma'));
            return;
        }

        // Standard / Crimson Tesla / Omega Nova / Titan / Viper progression
        if (this.overdriveTimer > 0 || this.tier >= 4) {
            engine.playerBullets.push(new Bullet(cx - 24, this.y - 12, 9, 24, '#b833ff', 0, -710, dmg * 1.15, false, 'plasma'));
            engine.playerBullets.push(new Bullet(cx + 15, this.y - 12, 9, 24, '#b833ff', 0, -710, dmg * 1.15, false, 'plasma'));

            if (!this.hasLightningBeam()) {
                engine.playerBullets.push(new Bullet(cx - 4, this.y - 18, 9, 22, '#ffcf33', 0, -750, dmg * 1.4, true, 'plasma'));
            }
            if (this.tier >= 6 || this.overdriveTimer > 0 || this.shipRank >= 3) {
                engine.playerBullets.push(new Bullet(cx - 30, this.y, 5, 15, '#0ff', -135, -650, dmg * 0.85, false, 'laser'));
                engine.playerBullets.push(new Bullet(cx + 25, this.y, 5, 15, '#0ff', 135, -650, dmg * 0.85, false, 'laser'));
            }
            return;
        }

        if (this.tier === 1) {
            engine.playerBullets.push(new Bullet(cx - 16, this.y - 10, 4, 16, '#ffea00', 0, bSpeed, dmg, false, 'laser'));
            engine.playerBullets.push(new Bullet(cx + 12, this.y - 10, 4, 16, '#ffea00', 0, bSpeed, dmg, false, 'laser'));
        } else if (this.tier === 2) {
            engine.playerBullets.push(new Bullet(cx - 3, this.y - 16, 6, 18, '#ffea00', 0, bSpeed - 40, dmg * 1.1, false, 'laser'));
            engine.playerBullets.push(new Bullet(cx - 20, this.y - 2, 5, 15, '#00f6ff', -45, bSpeed, dmg * 0.9, false, 'laser'));
            engine.playerBullets.push(new Bullet(cx + 15, this.y - 2, 5, 15, '#00f6ff', 45, bSpeed, dmg * 0.9, false, 'laser'));
        } else if (this.tier === 3) {
            engine.playerBullets.push(new Bullet(cx - 14, this.y - 14, 7, 19, '#ff9100', 0, bSpeed - 20, dmg * 1.15, false, 'plasma'));
            engine.playerBullets.push(new Bullet(cx + 7, this.y - 14, 7, 19, '#ff9100', 0, bSpeed - 20, dmg * 1.15, false, 'plasma'));
            engine.playerBullets.push(new Bullet(cx - 24, this.y, 5, 15, '#00f6ff', -105, bSpeed, dmg * 0.85, false, 'laser'));
            engine.playerBullets.push(new Bullet(cx + 19, this.y, 5, 15, '#00f6ff', 105, bSpeed, dmg * 0.85, false, 'laser'));
        }
    }

    shootDrones() {
        const useHoming = (this.droneConfig && this.droneConfig.id === 'missile') || this.tier >= 5 || this.overdriveTimer > 0;
        const droneBonus = 1 + (this.droneLvl - 1) * 0.16;
        const dmg = Math.max(1, this.power * (useHoming ? 0.95 : 0.65) * droneBonus);

        for (let d of this.drones) {
            if (useHoming) {
                engine.playerBullets.push(new HomingMissile(d.x - 3, d.y - 10, dmg, d.side * 90));
            } else {
                const col = (this.droneConfig && this.droneConfig.id === 'aegis') ? '#40ffa8' : '#00f6ff';
                engine.playerBullets.push(new Bullet(d.x - 2, d.y - 12, 4, 12, col, 0, -640, dmg, false, 'laser'));
            }
        }
    }
}

class Bullet extends Entity {
    constructor(x, y, w, h, color, vx, vy, dmg, piercing = false, style = 'laser', extra = {}) {
        super(x, y, w, h, color);
        this.vx = vx;
        this.vy = vy;
        this.dmg = dmg;
        this.piercing = piercing;
        this.style = style;
        this.frost = Boolean(extra.frost);
        this.splashRadius = extra.splashRadius || 0;
        this.hitEntities = new Set();
    }

    draw(ctx) {
        if (this.style === 'void') {
            // Glowing Neon Purple Crescent Wave (Phantom Eclipse!)
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h;
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 6;
            ctx.beginPath();
            ctx.arc(cx, cy, this.w * 0.55, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();
            return;
        }

        if (this.style === 'frost') {
            // Crystalline Ice Diamond Shard (Frost Valkyrie!)
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h / 2;
            ctx.fillStyle = '#55efff';
            ctx.beginPath();
            ctx.moveTo(cx, this.y);
            ctx.lineTo(this.x + this.w, cy);
            ctx.lineTo(cx, this.y + this.h);
            ctx.lineTo(this.x, cy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.fillRect(cx - 1.5, this.y + 3, 3, this.h - 6);
            ctx.restore();
            return;
        }

        if (this.style === 'plasma') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h / 2;
            const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(this.w, this.h) * 0.85);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.35, this.color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(cx, cy, this.w * 0.95, this.h * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            return;
        }

        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 1, this.y + 2, Math.max(1, this.w - 2), Math.max(2, this.h - 4));
    }
}

class HomingMissile extends Bullet {
    constructor(x, y, dmg, initialVx = 0) {
        super(x, y, 7, 14, '#00f6ff', initialVx, -340, dmg, false, 'missile');
        this.speed = 460;
        this.turnRate = 7.5;
    }

    update(dt) {
        // Lock onto nearest living enemy
        let nearest = null;
        let minDist = Infinity;
        for (let e of engine.enemies) {
            if (e.dead) continue;
            const d = Math.hypot((e.x + e.w / 2) - this.x, (e.y + e.h / 2) - this.y);
            if (d < minDist) {
                minDist = d;
                nearest = e;
            }
        }

        if (nearest) {
            const dx = (nearest.x + nearest.w / 2) - (this.x + this.w / 2);
            const dy = (nearest.y + nearest.h / 2) - (this.y + this.h / 2);
            const targetAngle = Math.atan2(dy, dx);
            const curAngle = Math.atan2(this.vy, this.vx);
            let diff = targetAngle - curAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const nextAngle = curAngle + Math.max(-this.turnRate * dt, Math.min(this.turnRate * dt, diff));
            this.vx = Math.cos(nextAngle) * this.speed;
            this.vy = Math.sin(nextAngle) * this.speed;
        }

        super.update(dt);
    }

    draw(ctx) {
        const angle = Math.atan2(this.vy, this.vx) + Math.PI / 2;
        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        ctx.rotate(angle);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#ff66ff';
        ctx.fillRect(-3, -7, 6, 14);
        ctx.fillStyle = '#fff';
        ctx.fillRect(-1.5, -6, 3, 9);
        ctx.fillStyle = '#0ff';
        ctx.fillRect(-2, 6, 4, 5);
        ctx.restore();
    }
}

class Enemy extends Entity {
    constructor(x, y, type, level, options = {}) {
        // Compact alien swarm (28x28 -> ~40px visual) so hero flagship looks commanding & majestic!
        super(x, y, 28, 28, '#f00');
        this.type = type;
        this.level = level;
        this.isElite = Boolean(options.isElite || type === 'elite');
        this.hp = 2 + (level * 1.0);
        this.maxHp = this.hp;
        this.scoreValue = 10 * level;

        this.speed = 135 + (level * 6);
        this.time = Math.random() * Math.PI * 2;
        this.frostTimer = 0; // Slowed by Frost Valkyrie cryo crystals!
        this.diveTime = 0;
        this.diveVx = 0;
        this.diveVy = 0;
        this.divedShot = false;

        if (type === 'zigzag') {
            this.color = '#f80';
            this.speed = 155 + (level * 7);
            this.scoreValue = 15 * level;
        } else if (type === 'shooter') {
            this.color = '#f0f';
            this.scoreValue = 20 * level;
        } else if (type === 'tank') {
            this.color = '#888';
            this.w = 42;
            this.h = 42;
            this.hp = Math.round(this.hp * 2.8);
            this.maxHp = this.hp;
            this.speed = 95 + (level * 3);
            this.scoreValue = 35 * level;
        }

        if (this.isElite) {
            this.w = 38;
            this.h = 38;
            this.hp = Math.round((4 + level * 2.2) * 1.4);
            this.maxHp = this.hp;
            this.scoreValue = 65 * level;
            this.color = '#ffd700';
        }

        const marginX = 28;
        this.formationX = Math.max(marginX, Math.min(x, engine.width - this.w - marginX));
        this.formationY = Math.max(76, Math.min(y, engine.height * 0.46));

        // Choreographed Bezier curved entry
        this.entryDelay = options.entryDelay || 0;
        this.entryDuration = options.entryDuration || 1.15;
        this.entryT = 0;
        this.entryPath = options.entryPath || (Math.random() < 0.5 ? 'leftCurve' : 'rightCurve');
        this.initEntryCurve();

        this.state = this.entryDelay > 0 ? 'waiting' : 'entering';

        this.fireTimer = (this.type === 'shooter' || this.isElite)
            ? (1.3 + Math.random() * 1.2)
            : (2.6 + Math.random() * 3.5);
    }

    initEntryCurve() {
        const W = engine.width;
        const H = engine.height;
        if (this.entryPath === 'leftCurve') {
            this.p0 = { x: -55, y: 30 };
            this.p1 = { x: W * 0.25, y: H * 0.42 };
            this.p2 = { x: W * 0.72, y: this.formationY + 60 };
        } else if (this.entryPath === 'rightCurve') {
            this.p0 = { x: W + 55, y: 30 };
            this.p1 = { x: W * 0.75, y: H * 0.42 };
            this.p2 = { x: W * 0.28, y: this.formationY + 60 };
        } else if (this.entryPath === 'sCurve') {
            this.p0 = { x: W * 0.15, y: -60 };
            this.p1 = { x: W * 0.92, y: H * 0.28 };
            this.p2 = { x: W * 0.08, y: H * 0.36 };
        } else {
            // topArc
            this.p0 = { x: W / 2, y: -65 };
            this.p1 = { x: this.formationX < W / 2 ? W * 0.12 : W * 0.88, y: H * 0.26 };
            this.p2 = { x: this.formationX, y: this.formationY + 45 };
        }
        this.p3 = { x: this.formationX, y: this.formationY };
        this.x = this.p0.x;
        this.y = this.p0.y;
    }

    evalBezier(t) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;
        return {
            x: uuu * this.p0.x + 3 * uu * t * this.p1.x + 3 * u * tt * this.p2.x + ttt * this.p3.x,
            y: uuu * this.p0.y + 3 * uu * t * this.p1.y + 3 * u * tt * this.p2.y + ttt * this.p3.y
        };
    }

    update(dt) {
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
        if (this.frostTimer > 0) this.frostTimer = Math.max(0, this.frostTimer - dt);
        const effDt = this.frostTimer > 0 ? dt * 0.55 : dt;
        this.time += effDt;

        if (this.state === 'waiting') {
            this.entryDelay -= dt;
            if (this.entryDelay <= 0) {
                this.state = 'entering';
            }
            return;
        }

        if (this.state === 'entering') {
            this.entryT += effDt / this.entryDuration;
            if (this.entryT >= 1) {
                this.x = this.formationX;
                this.y = this.formationY;
                this.state = 'formation';
            } else {
                const eased = 1 - Math.pow(1 - this.entryT, 2.2);
                const pt = this.evalBezier(eased);
                this.x = pt.x;
                this.y = pt.y;
            }
        } else if (this.state === 'formation') {
            const swayX = this.type === 'zigzag' ? 32 : 18;
            const swayFreq = this.type === 'zigzag' ? 3.2 : 2.0;
            const targetX = this.formationX + Math.sin(this.time * swayFreq) * swayX;
            this.x = Math.max(8, Math.min(targetX, engine.width - this.w - 8));
            this.y = this.formationY + Math.cos(this.time * 1.6) * 8;

            const diveChance = (this.type === 'tank' || this.isElite) ? 0.0008 : 0.0022;
            if (Math.random() < diveChance * effDt * 60) {
                this.state = 'diving';
                this.diveTime = 0;
                this.divedShot = false;

                const p = engine.player;
                const px = p ? p.x + p.w / 2 : engine.width / 2;
                const py = engine.height + 80;

                const dx = px - (this.x + this.w / 2);
                const dy = py - (this.y + this.h / 2);
                const dist = Math.hypot(dx, dy) || 1;
                const diveSpeed = this.speed * 1.85;
                this.diveVx = (dx / dist) * diveSpeed;
                this.diveVy = (dy / dist) * diveSpeed;
            }

            this.fireTimer -= effDt;
            if (this.fireTimer <= 0) {
                this.shoot();
                this.fireTimer = (this.type === 'shooter' || this.isElite)
                    ? Math.max(1.15, 2.1 - this.level * 0.05)
                    : (3.0 + Math.random() * 3.5);
            }
        } else if (this.state === 'diving') {
            this.diveTime += effDt;
            let extraVx = 0;
            if (this.type === 'zigzag') {
                extraVx = Math.cos(this.diveTime * 9) * 180;
            }
            this.x += (this.diveVx + extraVx) * effDt;
            this.y += this.diveVy * effDt;

            if (this.x < 4) this.x = 4;
            if (this.x + this.w > engine.width - 4) this.x = engine.width - this.w - 4;

            if (!this.divedShot && this.y > engine.height * 0.35) {
                this.shoot();
                this.divedShot = true;
            }

            if (this.y > engine.height + 50) {
                // Loop cleanly back to formation from top
                this.p0 = { x: this.formationX, y: -55 };
                this.p1 = { x: this.formationX, y: 20 };
                this.p2 = { x: this.formationX, y: this.formationY - 10 };
                this.p3 = { x: this.formationX, y: this.formationY };
                this.entryT = 0;
                this.entryDuration = 0.85;
                this.state = 'entering';
            }
        }
    }

    draw(ctx) {
        if (this.state === 'waiting') return;

        let spriteName = 'alien_drone.png';
        if (this.isElite) spriteName = 'alien_elite.png';
        else if (this.type === 'zigzag') spriteName = 'alien_wasp.png';
        else if (this.type === 'shooter') spriteName = 'alien_mantis.png';
        else if (this.type === 'tank') spriteName = 'boss_L8_bluecrystal.png';

        let sprite = engine.sprites[spriteName];
        // Graceful fallback if new sprite hasn't loaded
        if (!sprite) {
            sprite = engine.sprites['ship_T_orange.png'];
        }

        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;

        // Golden Elite rotating halo
        if (this.isElite) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const r = this.w * 0.72 + Math.sin(this.time * 8) * 3;
            const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
            g.addColorStop(0, 'rgba(255, 225, 80, 0.45)');
            g.addColorStop(1, 'rgba(255, 160, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        if (sprite) {
            ctx.save();
            ctx.translate(cx, cy);
            // Subtle organic insectoid wing-flap pulse
            const flapX = 1 + Math.sin(this.time * 10) * 0.06;
            const flapY = 1 - Math.sin(this.time * 10) * 0.04;
            ctx.scale(flapX, flapY);

            if (this.hitFlash > 0) {
                ctx.filter = 'brightness(2.5)';
            } else if (this.frostTimer > 0) {
                ctx.filter = 'hue-rotate(150deg) brightness(1.35)';
            }
            ctx.drawImage(sprite, -this.w / 2 - 6, -this.h / 2 - 6, this.w + 12, this.h + 12);
            ctx.restore();
        } else {
            super.draw(ctx);
        }

        if ((this.type === 'tank' || this.isElite) && this.hp < this.maxHp) {
            const ratio = Math.max(0, this.hp / this.maxHp);
            ctx.fillStyle = 'rgba(0,0,0,0.7)';
            ctx.fillRect(this.x, this.y - 8, this.w, 4);
            ctx.fillStyle = this.isElite ? '#ffdf40' : '#f80';
            ctx.fillRect(this.x, this.y - 8, this.w * ratio, 4);
        }
    }

    shoot() {
        audio.playEnemyShoot();
        const cx = this.x + this.w / 2 - 2;
        const cy = this.y + this.h;

        if (this.isElite) {
            // 3-way golden plasma burst
            for (let i = -1; i <= 1; i++) {
                const a = Math.PI / 2 + i * 0.25;
                engine.enemyBullets.push(new Bullet(cx, cy, 6, 8, '#ffdf40', Math.cos(a) * 260, Math.sin(a) * 260, 1, false, 'plasma'));
            }
        } else if (this.type === 'shooter' && engine.player) {
            const dx = (engine.player.x + engine.player.w / 2) - cx;
            const dy = (engine.player.y + engine.player.h / 2) - cy;
            const dist = Math.hypot(dx, dy) || 1;
            const speed = 280 + Math.min(this.level * 10, 120);
            engine.enemyBullets.push(new Bullet(cx, cy, 6, 10, '#f0f', (dx / dist) * speed, (dy / dist) * speed, 1, false, 'plasma'));
        } else {
            engine.enemyBullets.push(new Bullet(cx, cy, 4, 12, '#f33', 0, 290, 1, false, 'laser'));
        }
    }
}

class Boss extends Enemy {
    static getNameForLevel(level) {
        const names = ['CYBER-HAWK', 'SOLAR WYRM', 'VOID MANTIS', 'CRYSTAL TITAN'];
        return names[(level - 1) % names.length];
    }

    constructor(level) {
        super(engine.width / 2 - 75, 96, 'boss', level);
        this.w = Math.min(156, Math.floor(engine.width * 0.42));
        this.h = this.w;
        this.x = (engine.width - this.w) / 2;
        this.y = -this.h - 20;
        this.hp = 90 + (level * 48);
        this.maxHp = this.hp;
        this.scoreValue = 600 * level;
        this.bossName = Boss.getNameForLevel(level);
        this.phase = 1;
        this.state = 'enter';
        this.vy = 115;
        this.vx = 0;
        this.time = 0;
        this.attackTimer = 2.0;
        this.minionTimer = 7.5;
        this.pendingShots = [];

        // Telegraphed Devastating Laser state
        this.laserState = 'idle'; // idle | charging | firing
        this.laserTimer = 0;
        this.laserX = engine.width / 2;
        this.laserWidth = 28;

        const bossIdx = (level - 1) % 4;
        const bossSprites = ['boss_L5_teal.png', 'boss_L6_orange.png', 'boss_L7_purple.png', 'boss_L8_bluecrystal.png'];
        this.spriteName = bossSprites[bossIdx];
    }

    takeDamage(amount) {
        if (this.state === 'dying') return;
        this.hp -= amount;
        this.hitFlash = 0.08;
        if (this.hp <= 0) {
            this.hp = 0;
            this.startDeathSequence();
            return;
        }
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this.enterPhase2();
        }
    }

    startDeathSequence() {
        this.state = 'dying';
        this.deathTimer = 1.15;
        this.deathBurstTimer = 0;
        this.laserState = 'idle';
        this.pendingShots = [];
        engine.addHitStop(0.045);
        engine.addSlowMo(0.55, 0.45);
        engine.addShake(14, 1.15);
        audio.playExplosion(true);
        if (window.ui) window.ui.updateBossBar(this.bossName, 0, this.maxHp, this.phase);
    }

    enterPhase2() {
        this.phase = 2;
        this.vx = Math.sign(this.vx || 1) * (Math.abs(this.vx || 100) * 1.38);
        audio.playBossEnrage();
        audio.setMusicMode('enrage');
        engine.addHitStop(0.04);
        engine.addShake(14, 0.55);
        engine.addFlash('#ff1800', 0.36);
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        engine.shockwaves.push(new Shockwave(cx, cy, 240, '#ff2200', 8, 560));
        engine.floatingTexts.push(new FloatingText(cx, cy, '💀 FAZ 2: ÖFKE!', '#ff4444', 20));
        if (window.ui) window.ui.showWaveInfo(`🔥 ${this.bossName} ÖFKELENDİ! (FAZ 2)`);
        this.summonMinions();
    }

    summonMinions() {
        const leftX = Math.max(36, this.x - 40);
        const rightX = Math.min(engine.width - 70, this.x + this.w + 10);
        engine.enemies.push(new Enemy(leftX, this.y + this.h + 24, 'basic', Math.max(1, this.level - 1), {
            entryPath: 'leftCurve', entryDuration: 0.9
        }));
        engine.enemies.push(new Enemy(rightX, this.y + this.h + 24, 'basic', Math.max(1, this.level - 1), {
            entryPath: 'rightCurve', entryDuration: 0.9
        }));
    }

    startTelegraphedLaser() {
        this.laserState = 'charging';
        this.laserTimer = 0.85;
        this.laserX = this.x + this.w / 2;
        this.laserWidth = this.phase >= 2 ? 34 : 26;
        audio.playBossLaserCharge();
    }

    update(dt) {
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
        this.time += dt;

        // Multi-stage cascading Boss Supernova Detonation!
        if (this.state === 'dying') {
            this.deathTimer -= dt;
            this.deathBurstTimer -= dt;
            this.x += (Math.random() - 0.5) * 6;
            if (this.deathBurstTimer <= 0) {
                this.deathBurstTimer = 0.13;
                const bx = this.x + Math.random() * this.w;
                const by = this.y + Math.random() * this.h;
                engine.fireballs.push(new Fireball(bx, by, 34 + Math.random() * 28));
                engine.shockwaves.push(new Shockwave(bx, by, 90, '#ffae00', 4, 420));
                for (let k = 0; k < 4; k++) engine.debris.push(new Debris(bx, by, '#ff8833'));
                audio.playExplosion(false);
            }
            if (this.deathTimer <= 0) {
                this.dead = true;
                if (window.game) window.game.finalizeBossKill(this);
            }
            return;
        }

        // Process queued boss burst shots cleanly with dt
        for (let i = this.pendingShots.length - 1; i >= 0; i--) {
            const shot = this.pendingShots[i];
            shot.delay -= dt;
            if (shot.delay <= 0) {
                this.pendingShots.splice(i, 1);
                if (!this.dead) shot.fn();
            }
        }

        // Update Telegraphed Laser state machine
        if (this.laserState === 'charging') {
            this.laserTimer -= dt;
            // Follow boss center while telegraphing so player sees exact lock line
            this.laserX = this.x + this.w / 2;
            if (this.laserTimer <= 0) {
                this.laserState = 'firing';
                this.laserTimer = 0.72;
                audio.playBossLaserFire();
                engine.addShake(6, 0.35);
            }
        } else if (this.laserState === 'firing') {
            this.laserTimer -= dt;
            this.laserX = this.x + this.w / 2;
            if (this.laserTimer <= 0) {
                this.laserState = 'idle';
            }
        }

        if (this.state === 'enter') {
            this.y += this.vy * dt;
            if (this.y >= 98) {
                this.y = 98;
                this.state = 'combat';
                this.vy = 0;
                this.vx = 95 + Math.min(this.level * 5, 80);
            }
        } else if (this.state === 'combat') {
            // Slow slightly while firing big laser so beam feels dramatic and readable
            const moveMult = this.laserState === 'firing' ? 0.28 : 1.0;
            this.x += this.vx * moveMult * dt;
            const pad = 10;
            if (this.x <= pad) {
                this.x = pad;
                this.vx = Math.abs(this.vx);
            } else if (this.x + this.w >= engine.width - pad) {
                this.x = engine.width - pad - this.w;
                this.vx = -Math.abs(this.vx);
            }

            this.attackTimer -= dt;
            if (this.attackTimer <= 0 && this.laserState === 'idle') {
                this.doSpecialAttack();
                const baseInterval = this.phase >= 2 ? 2.5 : 3.4;
                this.attackTimer = Math.max(1.35, baseInterval - (this.level * 0.07));
            }

            // Phase 2 periodically summons alien drone escorts
            if (this.phase >= 2) {
                this.minionTimer -= dt;
                if (this.minionTimer <= 0 && engine.enemies.length < 5) {
                    this.summonMinions();
                    this.minionTimer = 8.5;
                }
            }
        }

        if (window.ui && !this.dead) {
            window.ui.updateBossBar(this.bossName, this.hp, this.maxHp, this.phase);
        }
    }

    draw(ctx) {
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;

        // Phase 2 Enraged crimson aura
        if (this.phase >= 2) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const r = this.w * 0.68 + Math.sin(this.time * 12) * 6;
            const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, r);
            grad.addColorStop(0, 'rgba(255, 30, 0, 0.45)');
            grad.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Telegraphed Laser Warning Line or Active Beam
        if (this.laserState === 'charging') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const blink = Math.floor(this.time * 24) % 2 === 0;
            ctx.strokeStyle = blink ? '#ff2a2a' : '#ffea00';
            ctx.lineWidth = 3;
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.moveTo(this.laserX, this.y + this.h * 0.85);
            ctx.lineTo(this.laserX, engine.height);
            ctx.stroke();
            ctx.setLineDash([]);

            // Charging orb at Boss core
            const orbR = 12 + (1 - this.laserTimer / 0.85) * 16;
            const g = ctx.createRadialGradient(this.laserX, this.y + this.h * 0.85, 2, this.laserX, this.y + this.h * 0.85, orbR);
            g.addColorStop(0, '#fff');
            g.addColorStop(0.5, '#ff3333');
            g.addColorStop(1, 'rgba(255,0,0,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(this.laserX, this.y + this.h * 0.85, orbR, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else if (this.laserState === 'firing') {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const startY = this.y + this.h * 0.82;
            const h = engine.height - startY;
            const halfW = this.laserWidth / 2;

            ctx.fillStyle = 'rgba(255, 20, 40, 0.55)';
            ctx.fillRect(this.laserX - halfW * 1.45, startY, this.laserWidth * 1.45, h);
            ctx.fillStyle = 'rgba(255, 110, 40, 0.85)';
            ctx.fillRect(this.laserX - halfW * 0.8, startY, this.laserWidth * 0.8, h);
            ctx.fillStyle = '#fff';
            ctx.fillRect(this.laserX - halfW * 0.35, startY, this.laserWidth * 0.35, h);
            ctx.restore();
        }

        const sprite = engine.sprites[this.spriteName];
        if (sprite) {
            ctx.save();
            if (this.hitFlash > 0) {
                ctx.filter = 'brightness(2.2)';
            }
            ctx.drawImage(sprite, this.x, this.y, this.w, this.h);
            ctx.restore();
        } else {
            ctx.fillStyle = this.hitFlash > 0 ? '#fff' : '#800';
            ctx.fillRect(this.x, this.y, this.w, this.h);
        }
    }

    doSpecialAttack() {
        const enraged = this.phase >= 2;

        // L6 always alternates laser, and ANY enraged boss has 38% chance to fire telegraphed laser!
        if (this.spriteName.includes('L6') || (enraged && Math.random() < 0.38)) {
            this.startTelegraphedLaser();
            return;
        }

        audio.playEnemyShoot();

        if (this.spriteName.includes('L5')) {
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h;
            const count = enraged ? 7 : 5;
            const half = Math.floor(count / 2);
            for (let i = 0; i < count; i++) {
                const angle = Math.PI / 2 + (i - half) * 0.19;
                engine.enemyBullets.push(
                    new Bullet(cx - 3, cy, 7, 7, '#f80', Math.cos(angle) * 225, Math.sin(angle) * 225, 1, false, 'plasma')
                );
            }
        } else if (this.spriteName.includes('L7')) {
            const baseAngle = this.time * 2;
            const shots = enraged ? 14 : 10;
            for (let i = 0; i < shots; i++) {
                this.pendingShots.push({
                    delay: i * 0.085,
                    fn: () => {
                        const cx = this.x + this.w / 2;
                        const cy = this.y + this.h * 0.8;
                        const angle = baseAngle + i * 0.62;
                        engine.enemyBullets.push(
                            new Bullet(cx - 4, cy, 8, 8, '#f0f', Math.cos(angle) * 180, Math.sin(angle) * 180, 1, false, 'plasma')
                        );
                    }
                });
            }
        } else {
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h * 0.75;
            const count = enraged ? 16 : 12;
            for (let i = 0; i < count; i++) {
                const angle = (Math.PI * 2 / count) * i;
                engine.enemyBullets.push(
                    new Bullet(cx - 4, cy, 8, 8, '#0ff', Math.cos(angle) * 170, Math.sin(angle) * 170, 1, false, 'plasma')
                );
            }
        }
    }
}

class Particle extends Entity {
    constructor(x, y, color, speedMult = 1) {
        super(x, y, 3, 3, color);
        const angle = Math.random() * Math.PI * 2;
        const speed = (Math.random() * 220 + 70) * speedMult;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.life = 0.65 + Math.random() * 0.45;
        this.maxLife = this.life;
    }

    update(dt) {
        super.update(dt);
        this.vx *= Math.pow(0.25, dt);
        this.vy *= Math.pow(0.25, dt);
        this.life -= dt * 1.9;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - this.vx * 0.035, this.y - this.vy * 0.035);
        ctx.stroke();
        ctx.restore();
    }
}

class Fireball {
    constructor(x, y, maxRadius = 32, color = '#ff6a1a') {
        this.x = x;
        this.y = y;
        this.radius = 6;
        this.maxRadius = maxRadius;
        this.color = color;
        this.life = 0.38;
        this.maxLife = 0.38;
        this.dead = false;
    }

    update(dt) {
        this.life -= dt;
        const t = 1 - Math.max(0, this.life / this.maxLife);
        this.radius = 6 + (this.maxRadius - 6) * Math.pow(t, 0.55);
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha * 0.95;
        const grad = ctx.createRadialGradient(this.x, this.y, 1, this.x, this.y, this.radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, '#ffe066');
        grad.addColorStop(0.68, this.color);
        grad.addColorStop(1, 'rgba(180, 20, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Debris {
    constructor(x, y, color = '#ff9944') {
        this.x = x;
        this.y = y;
        this.w = 5 + Math.random() * 6;
        this.h = 3 + Math.random() * 4;
        this.color = color;
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 240;
        this.vx = Math.cos(a) * spd;
        this.vy = Math.sin(a) * spd;
        this.angle = Math.random() * Math.PI * 2;
        this.spin = (Math.random() - 0.5) * 16;
        this.life = 0.75 + Math.random() * 0.45;
        this.maxLife = this.life;
        this.dead = false;
    }

    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 120 * dt;
        this.angle += this.spin * dt;
        this.life -= dt;
        if (this.life <= 0) this.dead = true;
    }

    draw(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.fillStyle = '#3a3a4a';
        ctx.fillRect(-this.w / 2, -this.h / 2, this.w, this.h);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.w / 2, -this.h / 2, this.w * 0.5, this.h);
        ctx.restore();
    }
}

class Meteor extends Entity {
    constructor(x, level) {
        const size = 34 + Math.floor(Math.random() * 14);
        super(x, -size - 20, size, size, '#a55');
        this.level = level;
        this.hp = 6 + level * 2.5;
        this.maxHp = this.hp;
        this.scoreValue = 45 * level;
        this.warnTimer = 0.65; // Top red warning before rocketing down!
        this.vx = (Math.random() - 0.5) * 55;
        this.vy = 230 + Math.min(level * 14, 150);
        this.angle = Math.random() * Math.PI * 2;
        this.spin = (Math.random() - 0.5) * 4.5;
        this.trailTimer = 0;
        // Jagged rock polygon vertices
        this.verts = [];
        for (let i = 0; i < 8; i++) {
            const a = (Math.PI * 2 / 8) * i;
            const r = (size / 2) * (0.76 + Math.random() * 0.3);
            this.verts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
    }

    update(dt) {
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
        if (this.warnTimer > 0) {
            this.warnTimer -= dt;
            return;
        }
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.angle += this.spin * dt;
        this.trailTimer -= dt;
        if (this.trailTimer <= 0) {
            this.trailTimer = 0.04;
            engine.particles.push(new Particle(this.x + this.w / 2, this.y + 4, '#ff6a1a', 0.45));
        }
        if (this.y > engine.height + 60) this.dead = true;
    }

    draw(ctx) {
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;

        // Flashing top lane danger marker while warning!
        if (this.warnTimer > 0) {
            ctx.save();
            const blink = Math.floor(this.warnTimer * 18) % 2 === 0;
            ctx.strokeStyle = blink ? '#ff3300' : '#ffea00';
            ctx.lineWidth = 2;
            ctx.setLineDash([8, 8]);
            ctx.beginPath();
            ctx.moveTo(cx, 54);
            ctx.lineTo(cx, engine.height * 0.45);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = blink ? '#ff3300' : '#ffea00';
            ctx.font = 'bold 16px Courier New, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('☄ ⚠', cx, 74);
            ctx.restore();
            return;
        }

        // Fiery atmospheric entry tail
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tailG = ctx.createLinearGradient(cx, cy, cx - this.vx * 0.25, cy - 55);
        tailG.addColorStop(0, 'rgba(255, 130, 30, 0.85)');
        tailG.addColorStop(1, 'rgba(255, 30, 0, 0)');
        ctx.fillStyle = tailG;
        ctx.beginPath();
        ctx.moveTo(cx - this.w * 0.42, cy);
        ctx.lineTo(cx + this.w * 0.42, cy);
        ctx.lineTo(cx - this.vx * 0.22, cy - 58);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Spinning glowing lava-cracked rock body
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this.angle);
        ctx.fillStyle = this.hitFlash > 0 ? '#fff' : '#4a2b25';
        ctx.strokeStyle = '#ff6a1a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this.verts.forEach((v, idx) => idx === 0 ? ctx.moveTo(v.x, v.y) : ctx.lineTo(v.x, v.y));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

class Item extends Entity {
    // kind: 'power' (P), 'shield' (S), 'overdrive' (⚡), 'bomb' (B)
    constructor(x, y, kind = 'power') {
        super(x, y, 28, 28, '#ff0');
        this.kind = kind;
        this.vy = 88;
        this.time = 0;
    }

    update(dt) {
        this.time += dt;
        this.y += this.vy * dt;
        this.x += Math.sin(this.time * 3.5) * 28 * dt;
        this.x = Math.max(10, Math.min(this.x, engine.width - this.w - 10));
        if (this.y > engine.height + 50) this.dead = true;
    }

    draw(ctx) {
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        const blink = Math.floor(this.time * 8) % 2 === 0;

        let fill = '#ff0';
        let label = 'P';
        if (this.kind === 'power') {
            fill = blink ? '#ffea00' : '#00f6ff';
            label = 'P';
        } else if (this.kind === 'shield') {
            fill = blink ? '#00e5ff' : '#40ffa8';
            label = 'S';
        } else if (this.kind === 'overdrive') {
            fill = blink ? '#ffae00' : '#fff066';
            label = '⚡';
        } else if (this.kind === 'bomb') {
            fill = blink ? '#ff3b3b' : '#ff9100';
            label = 'B';
        }

        ctx.save();
        ctx.fillStyle = fill;
        ctx.beginPath();
        if (this.kind === 'shield') {
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i - Math.PI / 6;
                const px = cx + Math.cos(a) * 14;
                const py = cy + Math.sin(a) * 14;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
        } else if (this.kind === 'bomb') {
            ctx.arc(cx, cy, 13, 0, Math.PI * 2);
        } else {
            ctx.moveTo(cx, this.y);
            ctx.lineTo(this.x + this.w, cy);
            ctx.lineTo(cx, this.y + this.h);
            ctx.lineTo(this.x, cy);
        }
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#000';
        ctx.font = 'bold 14px Courier New, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(label, cx, cy + 5);
        ctx.restore();
    }
}
