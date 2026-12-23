class Game {
    constructor() {
        this.mode = 'endless'; // endless, survival, arena, campaign
        this.score = 0;
        this.level = 1;
        this.wave = 1;
        this.waveTimer = 0;
        this.bossWarningTimer = 0;
        this.survivalTime = 0;
        this.survivalSpawnTimer = 0;
        this.empBombs = 1;
        this.maxEmpBombs = 3;

        // Campaign & run tracking
        this.campaignStage = null;
        this.hitsTakenThisRun = 0;
        this.meteorTimer = 6.5;

        // Combo multiplier
        this.combo = 0;
        this.comboTimer = 0;

        this.saveData = this.loadData();
    }

    loadData() {
        const defaultData = {
            powerLvl: 1,
            speedLvl: 1,
            ammoLvl: 1,
            droneLvl: 1,
            lootLvl: 1,
            coreFragments: 0,
            highScoreEndless: 0,
            highScoreSurvival: 0,
            highScoreArena: 0,
            maxLevelEndless: 1,
            selectedShip: 'viper',
            unlockedShips: ['viper'],
            shipRanks: { viper: 1 },
            selectedDrone: 'pulse',
            unlockedDrones: ['pulse'],
            unlockedModules: [],
            equippedModules: [],
            campaignMaxUnlocked: 1,
            campaignStars: {}
        };
        try {
            const saved = localStorage.getItem('pixelGalaxySave');
            if (saved) {
                const parsed = JSON.parse(saved);
                return {
                    ...defaultData,
                    ...parsed,
                    unlockedShips: Array.isArray(parsed.unlockedShips) ? parsed.unlockedShips : ['viper'],
                    shipRanks: parsed.shipRanks && typeof parsed.shipRanks === 'object' ? { viper: 1, ...parsed.shipRanks } : { viper: 1 },
                    unlockedDrones: Array.isArray(parsed.unlockedDrones) ? parsed.unlockedDrones : ['pulse'],
                    unlockedModules: Array.isArray(parsed.unlockedModules) ? parsed.unlockedModules : [],
                    equippedModules: Array.isArray(parsed.equippedModules) ? parsed.equippedModules.slice(0, 2) : [],
                    campaignStars: parsed.campaignStars && typeof parsed.campaignStars === 'object' ? parsed.campaignStars : {}
                };
            }
        } catch (e) { console.warn(e); }
        return defaultData;
    }

    save() {
        try {
            localStorage.setItem('pixelGalaxySave', JSON.stringify(this.saveData));
        } catch (e) { console.warn(e); }
        if (window.ui) window.ui.updateStats();
    }

    exportSaveCode() {
        try {
            const json = JSON.stringify(this.saveData);
            const encoded = btoa(unescape(encodeURIComponent(json)));
            return `PGD1:${encoded}`;
        } catch (e) {
            return '';
        }
    }

    importSaveCode(rawCode) {
        if (!rawCode || typeof rawCode !== 'string') return { ok: false, error: 'Kayıt kodu boş.' };
        const trimmed = rawCode.trim();
        if (!trimmed.startsWith('PGD1:')) {
            return { ok: false, error: 'Geçersiz kod formatı (PGD1: ile başlamalı).' };
        }
        try {
            const decoded = decodeURIComponent(escape(atob(trimmed.slice(5))));
            const parsed = JSON.parse(decoded);
            if (!parsed || typeof parsed !== 'object' || typeof parsed.coreFragments !== 'number') {
                return { ok: false, error: 'Kayıt verisi bozuk.' };
            }
            const base = this.loadData();
            this.saveData = {
                ...base,
                powerLvl: Math.max(1, Math.min(10, Number(parsed.powerLvl) || 1)),
                speedLvl: Math.max(1, Math.min(10, Number(parsed.speedLvl) || 1)),
                ammoLvl: Math.max(1, Math.min(10, Number(parsed.ammoLvl) || 1)),
                droneLvl: Math.max(1, Math.min(10, Number(parsed.droneLvl) || 1)),
                lootLvl: Math.max(1, Math.min(10, Number(parsed.lootLvl) || 1)),
                coreFragments: Math.max(0, Math.floor(Number(parsed.coreFragments) || 0)),
                highScoreEndless: Math.max(0, Math.floor(Number(parsed.highScoreEndless) || 0)),
                highScoreSurvival: Math.max(0, Math.floor(Number(parsed.highScoreSurvival) || 0)),
                highScoreArena: Math.max(0, Math.floor(Number(parsed.highScoreArena) || 0)),
                maxLevelEndless: Math.max(1, Math.floor(Number(parsed.maxLevelEndless) || 1)),
                selectedShip: SHIP_CATALOG.some(s => s.id === parsed.selectedShip) ? parsed.selectedShip : 'viper',
                unlockedShips: Array.isArray(parsed.unlockedShips) && parsed.unlockedShips.length ? parsed.unlockedShips : ['viper'],
                shipRanks: (parsed.shipRanks && typeof parsed.shipRanks === 'object') ? { viper: 1, ...parsed.shipRanks } : { viper: 1 },
                selectedDrone: DRONE_CATALOG.some(d => d.id === parsed.selectedDrone) ? parsed.selectedDrone : 'pulse',
                unlockedDrones: Array.isArray(parsed.unlockedDrones) && parsed.unlockedDrones.length ? parsed.unlockedDrones : ['pulse'],
                unlockedModules: Array.isArray(parsed.unlockedModules) ? parsed.unlockedModules : [],
                equippedModules: Array.isArray(parsed.equippedModules) ? parsed.equippedModules.slice(0, 2) : [],
                campaignMaxUnlocked: Math.max(1, Math.min(CAMPAIGN_STAGES.length, Number(parsed.campaignMaxUnlocked) || 1)),
                campaignStars: (parsed.campaignStars && typeof parsed.campaignStars === 'object') ? parsed.campaignStars : {}
            };
            this.save();
            audio.playPowerUp();
            return { ok: true };
        } catch (e) {
            return { ok: false, error: 'Kod çözülemedi. Eksik kopyalanmış olabilir.' };
        }
    }

    getCombatPower() {
        const shipBonus = this.saveData.unlockedShips.length * 15;
        const rankBonus = Object.values(this.saveData.shipRanks || {}).reduce((a, r) => a + Math.max(0, (r || 1) - 1) * 25, 0);
        const droneBonus = this.saveData.unlockedDrones.length * 10 + (this.saveData.droneLvl || 1) * 8;
        const modBonus = (this.saveData.equippedModules || []).length * 20;
        return (this.saveData.powerLvl * 10) + (this.saveData.speedLvl * 10) + (this.saveData.ammoLvl * 10) + (this.saveData.lootLvl * 5) + shipBonus + rankBonus + droneBonus + modBonus;
    }

    getShipRank(shipId) {
        return Math.max(1, Math.min(3, (this.saveData.shipRanks && this.saveData.shipRanks[shipId]) || 1));
    }

    evolveShip(shipId) {
        if (!this.saveData.unlockedShips.includes(shipId)) return false;
        const cfg = getShipConfig(shipId);
        const curRank = this.getShipRank(shipId);
        if (curRank >= 3) return false;
        const cost = cfg.evolveCosts[curRank - 1];
        if (this.saveData.coreFragments >= cost) {
            this.saveData.coreFragments -= cost;
            this.saveData.shipRanks[shipId] = curRank + 1;
            this.save();
            audio.playOverdrive();
            return true;
        }
        audio.playTone(180, 'sawtooth', 0.16);
        return false;
    }

    toggleOrBuyModule(modId) {
        const cfg = getModuleConfig(modId);
        if (!cfg) return false;

        if (!this.saveData.unlockedModules.includes(modId)) {
            if (this.saveData.coreFragments >= cfg.cost) {
                this.saveData.coreFragments -= cfg.cost;
                this.saveData.unlockedModules.push(modId);
                if (this.saveData.equippedModules.length < 2) {
                    this.saveData.equippedModules.push(modId);
                }
                this.save();
                audio.playPowerUp();
                return true;
            }
            audio.playTone(180, 'sawtooth', 0.16);
            return false;
        }

        // Toggle equip (max 2 active slots)
        const idx = this.saveData.equippedModules.indexOf(modId);
        if (idx >= 0) {
            this.saveData.equippedModules.splice(idx, 1);
            audio.playTone(420, 'sine', 0.08);
        } else {
            if (this.saveData.equippedModules.length >= 2) {
                this.saveData.equippedModules.shift(); // Replace oldest slot seamlessly
            }
            this.saveData.equippedModules.push(modId);
            audio.playTone(760, 'sine', 0.08);
        }
        this.save();
        return true;
    }

    getTotalCampaignStars() {
        return Object.values(this.saveData.campaignStars).reduce((acc, v) => acc + (Number(v) || 0), 0);
    }

    selectOrBuyShip(shipId) {
        const cfg = getShipConfig(shipId);
        if (!cfg) return false;
        if (this.saveData.unlockedShips.includes(shipId)) {
            this.saveData.selectedShip = shipId;
            this.save();
            audio.playTone(720, 'sine', 0.08);
            return true;
        }
        if (this.saveData.coreFragments >= cfg.cost) {
            this.saveData.coreFragments -= cfg.cost;
            this.saveData.unlockedShips.push(shipId);
            this.saveData.selectedShip = shipId;
            this.save();
            audio.playPowerUp();
            return true;
        }
        audio.playTone(180, 'sawtooth', 0.16);
        return false;
    }

    selectOrBuyDrone(droneId) {
        const cfg = getDroneConfig(droneId);
        if (!cfg) return false;
        if (this.saveData.unlockedDrones.includes(droneId)) {
            this.saveData.selectedDrone = droneId;
            this.save();
            audio.playTone(720, 'sine', 0.08);
            return true;
        }
        if (this.saveData.coreFragments >= cfg.cost) {
            this.saveData.coreFragments -= cfg.cost;
            this.saveData.unlockedDrones.push(droneId);
            this.saveData.selectedDrone = droneId;
            this.save();
            audio.playPowerUp();
            return true;
        }
        audio.playTone(180, 'sawtooth', 0.16);
        return false;
    }

    getComboMultiplier() {
        if (this.combo >= 35) return 5;
        if (this.combo >= 22) return 4;
        if (this.combo >= 12) return 3;
        if (this.combo >= 5) return 2;
        return 1;
    }

    start(mode, options = {}) {
        this.mode = mode;
        this.score = 0;
        this.waveTimer = 0;
        this.bossWarningTimer = 0;
        this.survivalTime = 180;
        this.survivalSpawnTimer = 0;
        this.hitsTakenThisRun = 0;
        this.meteorTimer = 6.0;
        this.combo = 0;
        this.comboTimer = 0;
        this.campaignStage = null;

        if (mode === 'campaign') {
            const stageId = options.stageId || 1;
            const stage = CAMPAIGN_STAGES.find(s => s.id === stageId) || CAMPAIGN_STAGES[0];
            this.campaignStage = stage;
            this.level = stage.level;
            this.wave = 1;
        } else if (mode === 'endless' && options.startLevel && options.startLevel > 1) {
            this.level = options.startLevel;
            this.wave = (this.level - 1) * 5 + 1;
        } else {
            this.level = 1;
            this.wave = 1;
        }

        engine.clearEntities();

        const shipCfg = getShipConfig(this.saveData.selectedShip);
        const droneCfg = getDroneConfig(this.saveData.selectedDrone);
        const shipRank = this.getShipRank(shipCfg.id);
        const rankDmgMult = 1 + (shipRank - 1) * 0.25; // MK-II: +25%, MK-III: +50%!

        engine.player = new Player(
            engine.width / 2,
            engine.height - 120,
            shipCfg,
            droneCfg,
            shipRank,
            this.saveData.droneLvl || 1,
            this.saveData.equippedModules || []
        );
        engine.player.power = this.saveData.powerLvl * (shipCfg.damageMult || 1.0) * rankDmgMult;
        const baseRate = Math.max(0.06, 0.22 - (this.saveData.speedLvl * 0.015));
        engine.player.fireRate = Math.max(0.052, baseRate * (shipCfg.fireRateMult || 1.0) * (1 - (shipRank - 1) * 0.05));

        // Checkpoint starter tier boost so continuing at higher levels feels fair
        if (mode === 'endless' && this.level >= 3) {
            engine.player.tier = Math.max(engine.player.tier, Math.min(4, Math.floor(this.level / 2) + 1));
        }

        engine.player.maxHp = 1 + this.saveData.ammoLvl + (shipCfg.bonusHp || 0) + (shipRank >= 3 ? 1 : 0);
        engine.player.hp = engine.player.maxHp;

        let starterShield = (this.saveData.ammoLvl >= 3 ? 1 : 0) + (shipCfg.bonusShield || 0) + (shipRank >= 2 ? 1 : 0);
        if (droneCfg.id === 'aegis') starterShield += 1;
        engine.player.shieldHits = Math.min(engine.player.maxShieldHits, starterShield);

        this.empBombs = Math.min(this.maxEmpBombs, 1 + (shipCfg.bonusBombs || 0));

        engine.running = true;
        engine.paused = false;

        if (window.ui) {
            window.ui.showHUD(this.mode);
            window.ui.updateHUDHP(engine.player.hp, engine.player.maxHp);
            window.ui.updateHUDTier(engine.player.tier);
            window.ui.updateHUDBuffs(engine.player.shieldHits, engine.player.overdriveTimer);
            window.ui.updateHUDBomb(this.empBombs);
            window.ui.updateHUDProgress(this.mode, this.level, this.wave, this.survivalTime, this.campaignStage);
        }

        if (mode === 'arena') {
            audio.setMusicMode('boss');
            this.triggerBossWarning();
        } else if (mode === 'survival') {
            audio.setMusicMode('battle');
            window.ui.showWaveInfo('HAYATTA KAL! (03:00)');
            this.spawnSurvivalBatch(5);
        } else {
            audio.setMusicMode('battle');
            this.spawnWave();
        }
    }

    triggerBossWarning() {
        this.bossWarningTimer = 2.0;
        const bossName = this.campaignStage ? this.campaignStage.boss : Boss.getNameForLevel(this.level);
        audio.playBossWarning();
        engine.addFlash('#ff0000', 0.22);
        if (window.ui) {
            window.ui.updateHUDProgress(this.mode, this.level, this.wave, this.survivalTime, this.campaignStage);
            window.ui.showBossWarning(`${bossName} • SV.${this.level}`);
        }
    }

    triggerEmpBomb() {
        if (!engine.running || engine.paused || !engine.player || this.empBombs <= 0) return false;

        this.empBombs--;
        if (window.ui) window.ui.updateHUDBomb(this.empBombs);

        audio.playEmpBomb();
        engine.addHitStop(0.055);
        engine.addShake(16, 0.55);
        engine.addFlash('#66f3ff', 0.5);

        const px = engine.player.x + engine.player.w / 2;
        const py = engine.player.y + engine.player.h / 2;
        engine.shockwaves.push(new Shockwave(px, py, Math.max(engine.width, engine.height), '#00f6ff', 9, 980));
        engine.shockwaves.push(new Shockwave(px, py, Math.max(engine.width, engine.height) * 0.75, '#ffffff', 5, 800));
        engine.floatingTexts.push(new FloatingText(px, py - 30, 'EMP KIYAMETİ!', '#00f6ff', 19));

        for (let b of engine.enemyBullets) {
            this.spawnExplosion(b.x, b.y, '#00f6ff', 2);
        }
        engine.enemyBullets = [];

        // Shatter all incoming flaming meteors too!
        for (let m of engine.meteors) {
            if (m.dead) continue;
            m.dead = true;
            this.spawnDevastation(m.x + m.w / 2, m.y + m.h / 2, 'medium', '#ff7722');
            this.addScore(m.scoreValue);
        }

        const empMult = engine.player.hasModule('overcharge') ? 1.4 : 1.0;
        const empDamage = Math.round((18 + this.saveData.powerLvl * 6) * empMult);
        for (let e of engine.enemies) {
            if (e.dead || e.state === 'waiting' || e.state === 'dying') continue;
            e.takeDamage(empDamage);
            this.spawnDevastation(e.x + e.w / 2, e.y + e.h / 2, 'small', '#00f6ff');
            if (e.dead) {
                this.onEnemyKilled(e);
            }
        }
        return true;
    }

    rollLootKind(isElite = false) {
        const r = Math.random();
        if (isElite) {
            if (r < 0.35) return 'overdrive';
            if (r < 0.65) return 'power';
            if (r < 0.85) return 'shield';
            return 'bomb';
        }
        if (r < 0.48) return 'power';
        if (r < 0.70) return 'shield';
        if (r < 0.88) return 'overdrive';
        return 'bomb';
    }

    spawnDevastation(x, y, intensity = 'normal', color = '#ff6a1a') {
        if (intensity === 'supernova') {
            engine.fireballs.push(new Fireball(x, y, 95, '#ffea00'));
            engine.fireballs.push(new Fireball(x - 24, y - 16, 65, '#ff4411'));
            engine.fireballs.push(new Fireball(x + 24, y + 18, 65, '#ff8800'));
            engine.shockwaves.push(new Shockwave(x, y, 260, '#ffea00', 8, 620));
            engine.shockwaves.push(new Shockwave(x, y, 190, '#ffffff', 5, 500));
            for (let i = 0; i < 24; i++) engine.debris.push(new Debris(x, y, '#ffaa33'));
            this.spawnExplosion(x, y, '#ffdf55', 45, 1.5);
        } else if (intensity === 'medium') {
            engine.fireballs.push(new Fireball(x, y, 42, color));
            engine.shockwaves.push(new Shockwave(x, y, 95, color, 4, 440));
            for (let i = 0; i < 8; i++) engine.debris.push(new Debris(x, y, color));
            this.spawnExplosion(x, y, color, 20, 1.15);
        } else if (intensity === 'small') {
            engine.fireballs.push(new Fireball(x, y, 22, color));
            this.spawnExplosion(x, y, color, 8, 0.9);
        } else {
            engine.fireballs.push(new Fireball(x, y, 30, color));
            for (let i = 0; i < 4; i++) engine.debris.push(new Debris(x, y, color));
            this.spawnExplosion(x, y, color, 14, 1.0);
        }
    }

    finalizeBossKill(boss) {
        const cx = boss.x + boss.w / 2;
        const cy = boss.y + boss.h / 2;

        audio.playEmpBomb();
        audio.setMusicMode('battle');
        engine.addHitStop(0.06);
        engine.addSlowMo(0.45, 0.45);
        engine.addShake(18, 0.65);
        engine.addFlash('#ffef99', 0.55);
        this.spawnDevastation(cx, cy, 'supernova');

        this.combo++;
        this.comboTimer = 4.5;
        const mult = this.getComboMultiplier();
        if (window.ui) {
            window.ui.updateHUDCombo(this.combo, mult);
            window.ui.hideBossBar();
        }

        const finalScore = Math.round(boss.scoreValue * mult);
        this.addScore(finalScore);
        engine.floatingTexts.push(new FloatingText(cx, cy - 10, `💥 +${finalScore}`, '#ffea00', 22));

        engine.items.push(new Item(cx - 28, cy - 14, 'power'));
        engine.items.push(new Item(cx + 8, cy - 14, Math.random() < 0.5 ? 'overdrive' : 'shield'));

        if (this.mode === 'campaign' && this.campaignStage) {
            engine.enemies.forEach(en => { if (en !== boss) en.dead = true; });
            this.campaignVictory();
        }
    }

    onEnemyKilled(e) {
        if (e instanceof Boss) return; // Bosses use cinematic multi-stage finalizeBossKill()
        const cx = e.x + e.w / 2;
        const cy = e.y + e.h / 2;

        this.combo++;
        this.comboTimer = 4.5;
        const mult = this.getComboMultiplier();
        if (window.ui) window.ui.updateHUDCombo(this.combo, mult);

        if (this.combo === 10) window.ui.showWaveInfo('🔥 KATLİAM! (10 COMBO)');
        else if (this.combo === 20) window.ui.showWaveInfo('⚡ DURDURULAMAZ! (20 COMBO)');
        else if (this.combo === 35) window.ui.showWaveInfo('💀 GALAKTİK KIYAMET! (x5)');

        audio.playExplosion(e.isElite || e.type === 'tank');
        if (e.isElite) engine.addHitStop(0.032);
        engine.addShake(e.isElite ? 8 : (e.type === 'tank' ? 6 : 3.5), e.isElite ? 0.24 : 0.14);
        this.spawnDevastation(cx, cy, e.isElite || e.type === 'tank' ? 'medium' : 'normal', e.isElite ? '#ffd700' : '#ff6622');

        const finalScore = Math.round(e.scoreValue * mult);
        this.addScore(finalScore);
        const scoreLabel = mult > 1 ? `+${finalScore} x${mult}` : `+${finalScore}`;
        engine.floatingTexts.push(new FloatingText(cx, cy, scoreLabel, e.isElite ? '#ffea00' : '#fff', e.isElite ? 16 : 12));

        if (e.isElite) {
            engine.items.push(new Item(cx - 14, cy - 14, this.rollLootKind(true)));
        } else {
            const dropRate = 0.13 + ((this.saveData.lootLvl || 1) - 1) * 0.015;
            if (Math.random() < dropRate) {
                engine.items.push(new Item(cx - 14, cy - 14, this.rollLootKind(false)));
            }
        }
    }

    spawnSurvivalBatch(count) {
        for (let i = 0; i < count; i++) {
            const margin = 36;
            const ex = margin + Math.random() * Math.max(40, engine.width - margin * 2 - 34);
            const ey = 80 + Math.random() * Math.min(200, engine.height * 0.28);

            let t = 'basic';
            const r = Math.random();
            const isElite = this.level >= 2 && Math.random() < 0.08;
            if (!isElite) {
                if (this.level >= 6 && r < 0.15) t = 'tank';
                else if (this.level >= 4 && r < 0.35) t = 'shooter';
                else if (this.level >= 2 && r < 0.65) t = 'zigzag';
            }

            engine.enemies.push(new Enemy(ex, ey, t, this.level, {
                isElite,
                entryDelay: i * 0.14,
                entryPath: i % 2 === 0 ? 'leftCurve' : 'rightCurve'
            }));
        }
    }

    spawnWave() {
        if (this.mode !== 'endless' && this.mode !== 'campaign') return;

        window.ui.updateHUDProgress(this.mode, this.level, this.wave, this.survivalTime, this.campaignStage);
        this.waveTimer = 0;

        const isBossWave = this.mode === 'campaign'
            ? (this.wave >= this.campaignStage.waves)
            : (this.wave % 5 === 0);

        if (isBossWave) {
            this.triggerBossWarning();
            return;
        }

        const formPattern = this.wave % 4;
        const formNames = ['ÇİFT KANAT', 'S-FİLOSU', 'V-FORMASYONU', 'ELMAS SÜRÜ'];
        if (this.mode === 'campaign') {
            window.ui.showWaveInfo(`BÖLÜM ${this.campaignStage.id}: ${this.campaignStage.name} • D${this.wave}/${this.campaignStage.waves}`);
        } else {
            window.ui.showWaveInfo(`SV.${this.level} • DALGA ${this.wave} (${formNames[formPattern]})`);
        }

        let availableTypes = ['basic'];
        if (this.level >= 2) availableTypes.push('zigzag');
        if (this.level >= 3) availableTypes.push('shooter');
        if (this.level >= 5) availableTypes.push('tank');

        const count = Math.min(16, 6 + Math.floor(this.level * 1.2));
        const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
        const marginX = 32;
        const usableW = Math.max(160, engine.width - marginX * 2);
        const centerX = engine.width / 2 - 17;
        const spawnElite = this.wave >= 2 || (this.mode === 'campaign' && this.level >= 3);

        const slots = [];

        if (formPattern === 2) {
            const startY = 88;
            const maxHalfRows = Math.ceil((count - 1) / 2);
            const spacingX = Math.min(48, (usableW / 2 - 20) / Math.max(1, maxHalfRows));
            const spacingY = 36;
            for (let i = 0; i < count; i++) {
                if (i === 0) {
                    slots.push({ x: centerX, y: startY, path: 'topArc' });
                } else {
                    const side = (i % 2 === 1) ? -1 : 1;
                    const row = Math.ceil(i / 2);
                    slots.push({
                        x: centerX + row * spacingX * side,
                        y: startY + row * spacingY,
                        path: side < 0 ? 'leftCurve' : 'rightCurve'
                    });
                }
            }
        } else if (formPattern === 3) {
            const rows = [1, 3, 5, 3, 1];
            const spacingX = Math.min(54, usableW / 5.5);
            const spacingY = 40;
            let placed = 0;
            for (let r = 0; r < rows.length && placed < count; r++) {
                const n = Math.min(rows[r], count - placed);
                const rowW = (n - 1) * spacingX;
                for (let c = 0; c < n; c++) {
                    slots.push({
                        x: centerX - rowW / 2 + c * spacingX,
                        y: 84 + r * spacingY,
                        path: r % 2 === 0 ? 'leftCurve' : 'rightCurve'
                    });
                    placed++;
                }
            }
        } else if (formPattern === 0) {
            const radiusX = Math.min(usableW * 0.44, 170);
            const radiusY = 85;
            for (let i = 0; i < count; i++) {
                const t = count > 1 ? i / (count - 1) : 0.5;
                const angle = Math.PI * (0.12 + t * 0.76);
                slots.push({
                    x: centerX + Math.cos(angle) * radiusX,
                    y: 84 + Math.sin(angle) * radiusY + (i % 2) * 32,
                    path: t < 0.5 ? 'leftCurve' : 'rightCurve'
                });
            }
        } else {
            const cols = Math.min(count, Math.max(4, Math.min(6, Math.floor(usableW / 56))));
            const spacingX = Math.min(58, usableW / Math.max(1, cols));
            const totalGridW = (cols - 1) * spacingX + 34;
            const startX = (engine.width - totalGridW) / 2;
            for (let i = 0; i < count; i++) {
                const row = Math.floor(i / cols);
                const col = i % cols;
                slots.push({
                    x: startX + col * spacingX,
                    y: 88 + row * 46,
                    path: row % 2 === 0 ? 'sCurve' : 'rightCurve'
                });
            }
        }

        slots.forEach((s, idx) => {
            const isEliteSlot = spawnElite && idx === 0;
            engine.enemies.push(new Enemy(s.x, s.y, isEliteSlot ? 'elite' : type, this.level, {
                isElite: isEliteSlot,
                entryDelay: idx * 0.09,
                entryDuration: 1.05,
                entryPath: s.path
            }));
        });
    }

    spawnBoss() {
        const boss = new Boss(this.level);
        if (this.campaignStage) {
            boss.bossName = this.campaignStage.boss;
        }
        engine.enemies.push(boss);
        audio.setMusicMode('boss');
        if (window.ui) {
            window.ui.hideBossWarning();
            window.ui.updateBossBar(boss.bossName, boss.hp, boss.maxHp, boss.phase);
            window.ui.showWaveInfo(`⚔ ${boss.bossName} (SV.${this.level})`);
        }
    }

    spawnExplosion(x, y, color, count = 16, speedMult = 1) {
        for (let i = 0; i < count; i++) {
            engine.particles.push(new Particle(x, y, color, speedMult));
        }
    }

    handleLightningBeamDamage(dt) {
        const p = engine.player;
        if (!p || p.dead || !p.hasLightningBeam()) return;

        p.beamTickTimer -= dt;
        if (p.beamTickTimer > 0) return;
        p.beamTickTimer = 0.09;

        const beamCx = p.x + p.w / 2;
        const halfW = p.getBeamWidth() * 0.75;
        const beamDmg = p.power * (p.overdriveTimer > 0 || p.tier >= 6 ? 1.05 : 0.78);
        const baseChains = (p.overdriveTimer > 0 || p.tier >= 6) ? 2 : 1;
        const chainTargets = baseChains + (p.shipConfig.extraChains || 0);

        // Lightning beam also slices through incoming Flaming Meteors!
        for (let m of engine.meteors) {
            if (m.dead || m.warnTimer > 0) continue;
            if ((m.x + m.w) > (beamCx - halfW) && m.x < (beamCx + halfW) && m.y < p.y) {
                m.takeDamage(beamDmg);
                this.spawnExplosion(m.x + m.w / 2, m.y + m.h / 2, '#ffdf55', 2);
                if (m.dead) {
                    audio.playExplosion(false);
                    this.spawnDevastation(m.x + m.w / 2, m.y + m.h / 2, 'medium', '#ff6a1a');
                    this.addScore(m.scoreValue);
                }
            }
        }

        for (let e of engine.enemies) {
            if (e.dead || e.state === 'waiting' || e.state === 'dying') continue;
            const ex = e.x + e.w / 2;
            const ey = e.y + e.h / 2;
            const overlapsX = (e.x + e.w) > (beamCx - halfW) && e.x < (beamCx + halfW);
            const abovePlayer = e.y < p.y;

            if (overlapsX && abovePlayer) {
                e.takeDamage(beamDmg);
                this.spawnExplosion(ex, ey, '#ffdf55', 3);
                if (e instanceof Boss) audio.playBossHit();

                let jumped = 0;
                for (let other of engine.enemies) {
                    if (other === e || other.dead || other.state === 'waiting' || jumped >= chainTargets) continue;
                    const ox = other.x + other.w / 2;
                    const oy = other.y + other.h / 2;
                    if (Math.hypot(ox - ex, oy - ey) <= 165) {
                        other.takeDamage(beamDmg * 0.55);
                        engine.lightningArcs.push(new LightningArc(ex, ey, ox, oy, '#ffe45e', 0.13));
                        this.spawnExplosion(ox, oy, '#ffe45e', 2);
                        jumped++;
                        if (other.dead) this.onEnemyKilled(other);
                    }
                }

                if (e.dead) {
                    this.onEnemyKilled(e);
                }
            }
        }
    }

    handlePlayerHit(damage) {
        const p = engine.player;
        const result = p.takeDamage(damage);
        if (!result.hit) return false;

        const px = p.x + p.w / 2;
        const py = p.y + p.h / 2;

        if (result.chronoSaved) {
            // Chrono Rescue Module triggered!
            audio.playEmpBomb();
            engine.addShake(14, 0.45);
            engine.addFlash('#ffdf55', 0.5);
            engine.shockwaves.push(new Shockwave(px, py, 320, '#ffdf55', 7, 780));
            engine.floatingTexts.push(new FloatingText(px, py - 30, '⏱️ CHRONO KURTARMA!', '#ffea66', 18));
            engine.enemyBullets = [];
            window.ui.updateHUDHP(p.hp, p.maxHp);
            return true;
        }

        if (result.shielded) {
            audio.playShieldHit();
            engine.addShake(6, 0.2);
            engine.shockwaves.push(new Shockwave(px, py, 120, '#00f6ff', 5, 520));
            engine.floatingTexts.push(new FloatingText(px, py - 24, 'KALKAN!', '#00f6ff', 14));
            engine.enemyBullets = engine.enemyBullets.filter(
                b => Math.hypot(b.x - px, b.y - py) > 115
            );
            window.ui.updateHUDBuffs(p.shieldHits, p.overdriveTimer);
        } else {
            this.hitsTakenThisRun++;
            this.combo = 0;
            this.comboTimer = 0;
            if (window.ui) window.ui.updateHUDCombo(0, 1);

            audio.playPlayerHit();
            engine.addShake(9, 0.28);
            engine.addFlash('#ff2222', 0.3);
            this.spawnExplosion(px, py, '#ff4444', 16);
            window.ui.updateHUDHP(p.hp, p.maxHp);
        }
        return true;
    }

    checkCollisions() {
        const collide = (r1, r2) => {
            return r1.x < r2.x + r2.w &&
                   r1.x + r1.w > r2.x &&
                   r1.y < r2.y + r2.h &&
                   r1.y + r1.h > r2.y;
        };

        const hasCrit = engine.player && engine.player.hasModule('crit');
        for (let b of engine.playerBullets) {
            if (b.dead) continue;
            for (let e of engine.enemies) {
                if (e.dead || e.state === 'waiting' || e.state === 'dying') continue;
                if (!b.hitEntities.has(e) && collide(b, e)) {
                    const isCrit = hasCrit && Math.random() < 0.22;
                    const hitDmg = isCrit ? b.dmg * 2 : b.dmg;
                    e.takeDamage(hitDmg);
                    b.hitEntities.add(e);

                    if (b.frost) {
                        e.frostTimer = 2.6;
                    }
                    if (isCrit) {
                        engine.floatingTexts.push(new FloatingText(e.x + e.w / 2, e.y - 6, 'CRIT!', '#ffea00', 13));
                    }

                    // Solar Phoenix AoE Splash Explosion!
                    if (b.splashRadius > 0) {
                        const bx = b.x + b.w / 2;
                        const by = b.y + b.h / 2;
                        engine.shockwaves.push(new Shockwave(bx, by, b.splashRadius, '#ff7722', 3, 360));
                        for (let other of engine.enemies) {
                            if (other === e || other.dead || other.state === 'waiting') continue;
                            const dist = Math.hypot((other.x + other.w / 2) - bx, (other.y + other.h / 2) - by);
                            if (dist <= b.splashRadius) {
                                other.takeDamage(hitDmg * 0.55);
                                if (other.dead) this.onEnemyKilled(other);
                            }
                        }
                    }

                    if (!b.piercing) b.dead = true;
                    if (e instanceof Boss) audio.playBossHit();

                    this.spawnExplosion(b.x, b.y, b.color, 4);

                    if (e.dead) {
                        this.onEnemyKilled(e);
                    }
                }
            }
        }

        // Player bullets vs Flaming Meteors
        for (let b of engine.playerBullets) {
            if (b.dead) continue;
            for (let m of engine.meteors) {
                if (m.dead || m.warnTimer > 0) continue;
                if (!b.hitEntities.has(m) && collide(b, m)) {
                    m.takeDamage(b.dmg);
                    b.hitEntities.add(m);
                    if (!b.piercing) b.dead = true;
                    this.spawnExplosion(b.x, b.y, '#ff8833', 4);
                    if (m.dead) {
                        audio.playExplosion(false);
                        engine.addShake(5, 0.18);
                        this.spawnDevastation(m.x + m.w / 2, m.y + m.h / 2, 'medium', '#ff6a1a');
                        this.addScore(m.scoreValue);
                        engine.floatingTexts.push(new FloatingText(m.x + m.w / 2, m.y, `+${m.scoreValue}`, '#ffae42', 14));
                    }
                }
            }
        }

        const p = engine.player;
        if (p && !p.dead) {
            // Flaming Meteors vs Player
            for (let m of engine.meteors) {
                if (m.dead || m.warnTimer > 0) continue;
                if (collide(m, p)) {
                    if (this.handlePlayerHit(1)) {
                        m.dead = true;
                        this.spawnDevastation(m.x + m.w / 2, m.y + m.h / 2, 'medium', '#ff4411');
                    }
                }
            }
            for (let e of engine.enemies) {
                if (e instanceof Boss && !e.dead && e.laserState === 'firing') {
                    const laserRect = {
                        x: e.laserX - e.laserWidth / 2,
                        y: e.y + e.h * 0.82,
                        w: e.laserWidth,
                        h: engine.height - (e.y + e.h * 0.82)
                    };
                    if (collide(laserRect, p)) {
                        this.handlePlayerHit(1);
                    }
                }
            }

            for (let b of engine.enemyBullets) {
                if (b.dead) continue;
                if (collide(b, p)) {
                    if (this.handlePlayerHit(b.dmg)) {
                        b.dead = true;
                    }
                }
            }

            for (let e of engine.enemies) {
                if (e.dead || e.state === 'waiting' || e.state === 'dying') continue;
                if (collide(e, p)) {
                    if (this.handlePlayerHit(1)) {
                        if (e instanceof Boss) {
                            e.takeDamage(5);
                        } else {
                            e.takeDamage(e.hp);
                            audio.playExplosion(false);
                        }
                    }
                }
            }

            for (let item of engine.items) {
                if (item.dead) continue;
                if (collide(item, p)) {
                    item.dead = true;
                    const px = p.x + p.w / 2;
                    const py = p.y + p.h / 2;

                    if (item.kind === 'power') {
                        audio.playPowerUp();
                        engine.shockwaves.push(new Shockwave(px, py, 95, '#ffea00', 4, 380));
                        if (p.tier < 6) {
                            p.tier++;
                            window.ui.updateHUDTier(p.tier);
                            const beamTier = p.shipConfig.beamTier || 5;
                            const label = p.tier === beamTier ? `⚡ ŞİMŞEK IŞINI! (T${p.tier})`
                                : (p.tier === 3 ? 'DRONLAR AKTİF! (T3)'
                                : (p.tier === 6 ? 'OMEGA MAX! (T6)' : `GEMİ GÜÇLENDİ! (T${p.tier})`));
                            window.ui.showWaveInfo(label);
                            engine.floatingTexts.push(new FloatingText(px, py - 24, `T${p.tier}!`, '#ffea00', 16));
                        } else {
                            this.addScore(250);
                            engine.floatingTexts.push(new FloatingText(px, py - 24, '+250 MAX', '#ffea00', 15));
                        }
                    } else if (item.kind === 'shield') {
                        audio.playPowerUp();
                        p.shieldHits = Math.min(p.maxShieldHits, p.shieldHits + 2);
                        engine.shockwaves.push(new Shockwave(px, py, 100, '#00f6ff', 4, 400));
                        engine.floatingTexts.push(new FloatingText(px, py - 24, 'KALKAN +2', '#00f6ff', 15));
                        window.ui.updateHUDBuffs(p.shieldHits, p.overdriveTimer);
                    } else if (item.kind === 'overdrive') {
                        audio.playOverdrive();
                        p.overdriveTimer = p.hasModule('overcharge') ? 10.0 : 7.0;
                        engine.addFlash('#ffdf55', 0.25);
                        engine.shockwaves.push(new Shockwave(px, py, 130, '#ffae00', 5, 480));
                        window.ui.showWaveInfo('⚡ OVERDRIVE: ŞİMŞEK IŞINI!');
                        engine.floatingTexts.push(new FloatingText(px, py - 24, '⚡ OVERDRIVE!', '#ffdf55', 16));
                        window.ui.updateHUDBuffs(p.shieldHits, p.overdriveTimer);
                    } else if (item.kind === 'bomb') {
                        audio.playPowerUp();
                        if (this.empBombs < this.maxEmpBombs) {
                            this.empBombs++;
                            window.ui.updateHUDBomb(this.empBombs);
                            engine.floatingTexts.push(new FloatingText(px, py - 24, '💣 EMP +1', '#ff7733', 15));
                        } else {
                            this.addScore(200);
                            engine.floatingTexts.push(new FloatingText(px, py - 24, '+200 EMP FULL', '#ff7733', 14));
                        }
                    }
                }
            }
        }
    }

    addScore(val) {
        this.score += val;
        window.ui.updateHUDScore(this.score);
    }

    update(dt) {
        if (engine.player) {
            engine.player.update(dt);
            window.ui.updateHUDBuffs(engine.player.shieldHits, engine.player.overdriveTimer);
        }

        if (this.combo > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.combo = 0;
                if (window.ui) window.ui.updateHUDCombo(0, 1);
            }
        }

        if (this.bossWarningTimer > 0) {
            this.bossWarningTimer -= dt;
            if (this.bossWarningTimer <= 0) {
                this.bossWarningTimer = 0;
                this.spawnBoss();
            }
        }

        for (let e of engine.enemies) e.update(dt);
        for (let m of engine.meteors) m.update(dt);
        for (let b of engine.playerBullets) b.update(dt);
        for (let b of engine.enemyBullets) b.update(dt);
        for (let p of engine.particles) p.update(dt);
        for (let fb of engine.fireballs) fb.update(dt);
        for (let d of engine.debris) d.update(dt);

        // Periodic Flaming Meteor / War Debris Hazard (Wave 3+ or Survival)
        if ((this.mode === 'survival' || this.wave >= 3 || this.level >= 2) && this.bossWarningTimer <= 0) {
            this.meteorTimer -= dt;
            if (this.meteorTimer <= 0) {
                this.meteorTimer = Math.max(3.8, 7.2 - this.level * 0.25);
                const mx = 36 + Math.random() * Math.max(60, engine.width - 110);
                engine.meteors.push(new Meteor(mx, this.level));
            }
        }
        for (let i of engine.items) {
            i.update(dt);
            // Magnet Module pulls loot items toward the player ship from 230px away!
            if (engine.player && !engine.player.dead && engine.player.hasModule('magnet')) {
                const px = engine.player.x + engine.player.w / 2;
                const py = engine.player.y + engine.player.h / 2;
                const ix = i.x + i.w / 2;
                const iy = i.y + i.h / 2;
                const dist = Math.hypot(px - ix, py - iy);
                if (dist > 4 && dist < 230) {
                    const pull = 360 * dt;
                    i.x += ((px - ix) / dist) * pull;
                    i.y += ((py - iy) / dist) * pull;
                }
            }
        }
        for (let sw of engine.shockwaves) sw.update(dt);
        for (let arc of engine.lightningArcs) arc.update(dt);
        for (let ft of engine.floatingTexts) ft.update(dt);

        this.handleLightningBeamDamage(dt);
        this.checkCollisions();

        if (!engine.running) return;

        if (engine.player && engine.player.dead) {
            this.gameOver(false);
            return;
        }

        engine.enemies = engine.enemies.filter(e => !e.dead && e.y < engine.height + 220);
        engine.meteors = engine.meteors.filter(m => !m.dead);
        engine.playerBullets = engine.playerBullets.filter(
            b => !b.dead && b.y > -60 && b.y < engine.height + 60 && b.x > -60 && b.x < engine.width + 60
        );
        engine.enemyBullets = engine.enemyBullets.filter(
            b => !b.dead && b.y > -60 && b.y < engine.height + 60 && b.x > -60 && b.x < engine.width + 60
        );
        engine.particles = engine.particles.filter(p => !p.dead);
        engine.fireballs = engine.fireballs.filter(fb => !fb.dead);
        engine.debris = engine.debris.filter(d => !d.dead);
        engine.items = engine.items.filter(i => !i.dead);
        engine.shockwaves = engine.shockwaves.filter(sw => !sw.dead);
        engine.lightningArcs = engine.lightningArcs.filter(arc => !arc.dead);
        engine.floatingTexts = engine.floatingTexts.filter(ft => !ft.dead);

        if (this.mode !== 'survival' && this.bossWarningTimer <= 0 && engine.enemies.length === 0) {
            this.waveTimer += dt;
            if (this.waveTimer > 1.7) {
                this.waveTimer = 0;
                if (this.mode === 'endless') {
                    this.wave++;
                    if (this.wave % 5 === 1 && this.wave > 1) {
                        this.level++;
                        if (this.level > this.saveData.maxLevelEndless) {
                            this.saveData.maxLevelEndless = this.level;
                            this.save();
                        }
                    }
                    this.spawnWave();
                } else if (this.mode === 'campaign') {
                    this.wave++;
                    this.spawnWave();
                } else if (this.mode === 'arena') {
                    this.level++;
                    this.wave++;
                    this.triggerBossWarning();
                }
            }
        }

        if (this.mode === 'survival') {
            this.survivalTime = Math.max(0, this.survivalTime - dt);
            this.level = 1 + Math.floor((180 - this.survivalTime) / 25);
            window.ui.updateHUDProgress(this.mode, this.level, this.wave, this.survivalTime, null);

            if (this.survivalTime <= 0) {
                this.addScore(500);
                this.gameOver(true);
                return;
            }

            this.survivalSpawnTimer -= dt;
            const targetEnemies = Math.min(18, 5 + Math.floor((180 - this.survivalTime) / 14));
            if (engine.enemies.length < targetEnemies && this.survivalSpawnTimer <= 0) {
                this.spawnSurvivalBatch(Math.min(3, targetEnemies - engine.enemies.length));
                this.survivalSpawnTimer = 1.4;
            }
        }
    }

    campaignVictory() {
        engine.running = false;
        audio.stopMusic();
        if (window.ui) {
            window.ui.hideBossBar();
            window.ui.hideBossWarning();
        }

        const stage = this.campaignStage;
        const stars = this.hitsTakenThisRun === 0 ? 3 : (this.hitsTakenThisRun <= 1 ? 2 : 1);
        const prevStars = this.saveData.campaignStars[stage.id] || 0;
        const isFirstClear = prevStars === 0;

        if (stars > prevStars) {
            this.saveData.campaignStars[stage.id] = stars;
        }
        if (stage.id >= this.saveData.campaignMaxUnlocked && stage.id < CAMPAIGN_STAGES.length) {
            this.saveData.campaignMaxUnlocked = stage.id + 1;
        }

        const lootMult = 1 + ((this.saveData.lootLvl || 1) - 1) * 0.10;
        const baseFrags = Math.floor(this.score * 0.08 * lootMult);
        const bonusFrags = isFirstClear ? stage.reward : Math.floor(stage.reward * 0.35);
        const totalFrags = baseFrags + bonusFrags;
        this.saveData.coreFragments += totalFrags;
        this.save();

        audio.playOverdrive();
        const hasNext = stage.id < CAMPAIGN_STAGES.length;
        window.ui.showGameOver(
            this.score,
            totalFrags,
            `BÖLÜM ${stage.id} TAMAMLANDI!`,
            { stars, isVictory: true, nextStageId: hasNext ? stage.id + 1 : null }
        );
    }

    gameOver(survivalWin = false) {
        engine.running = false;
        audio.stopMusic();
        if (window.ui) {
            window.ui.hideBossBar();
            window.ui.hideBossWarning();
        }
        const lootMult = 1 + ((this.saveData.lootLvl || 1) - 1) * 0.10;
        const gainedFrags = Math.floor(this.score * 0.08 * lootMult);
        this.saveData.coreFragments += gainedFrags;

        if (this.mode === 'endless' && this.score > this.saveData.highScoreEndless) {
            this.saveData.highScoreEndless = this.score;
        }
        if (this.mode === 'survival' && this.score > this.saveData.highScoreSurvival) {
            this.saveData.highScoreSurvival = this.score;
        }
        if (this.mode === 'arena' && this.score > this.saveData.highScoreArena) {
            this.saveData.highScoreArena = this.score;
        }
        if (this.mode === 'endless' && this.level > this.saveData.maxLevelEndless) {
            this.saveData.maxLevelEndless = this.level;
        }

        this.save();

        window.ui.showGameOver(
            this.score,
            gainedFrags,
            survivalWin ? 'HAYATTA KALDIN!' : 'OYUN BİTTİ',
            { isVictory: survivalWin }
        );
    }
}
