class UI {
    constructor() {
        this.screens = {
            mainMenu: document.getElementById('main-menu'),
            campaignMenu: document.getElementById('campaign-menu'),
            hangarMenu: document.getElementById('hangar-menu'),
            backupMenu: document.getElementById('backup-menu'),
            hud: document.getElementById('hud'),
            pauseMenu: document.getElementById('pause-menu'),
            gameOverMenu: document.getElementById('game-over-menu')
        };
        this.waveBannerTimeout = null;
        this.activeHangarTab = 'upgrades';
        this.nextStageId = null;
        this.previewAnimId = null;
        this.previewTime = 0;

        this.bindEvents();
        this.syncMuteIcons();
    }

    showScreen(screenName) {
        Object.values(this.screens).forEach(s => {
            if (!s) return;
            s.classList.remove('active');
            s.classList.add('hidden');
        });

        if (this.screens[screenName]) {
            this.screens[screenName].classList.remove('hidden');
            this.screens[screenName].classList.add('active');
        }

        if (screenName === 'hangarMenu') {
            this.startHangarPreview();
        } else {
            this.stopHangarPreview();
        }
    }

    startHangarPreview() {
        this.stopHangarPreview();
        const canvas = document.getElementById('hangar-preview');
        if (!canvas || !canvas.getContext) return;
        const ctx = canvas.getContext('2d');
        const tick = () => {
            this.previewTime += 0.032;
            this.drawHangarPreview(ctx, canvas.width, canvas.height);
            this.previewAnimId = requestAnimationFrame(tick);
        };
        this.previewAnimId = requestAnimationFrame(tick);
    }

    stopHangarPreview() {
        if (this.previewAnimId) {
            cancelAnimationFrame(this.previewAnimId);
            this.previewAnimId = null;
        }
    }

    drawHangarPreview(ctx, W, H) {
        if (!window.game) return;
        const d = window.game.saveData;
        const ship = getShipConfig(d.selectedShip);
        const rank = window.game.getShipRank(ship.id);
        const accent = ship.accentColor || '#00f6ff';
        const cx = W / 2;
        const cy = H / 2 + Math.sin(this.previewTime * 2.4) * 3.5;

        ctx.clearRect(0, 0, W, H);

        // Ambient glow
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, 56);
        g.addColorStop(0, rank >= 3 ? 'rgba(255, 215, 65, 0.38)' : 'rgba(0, 210, 255, 0.28)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 56, 0, Math.PI * 2);
        ctx.fill();

        // MK-II / MK-III Evolution Command Ring
        if (rank >= 2) {
            ctx.strokeStyle = rank >= 3 ? '#ffd94a' : accent;
            ctx.lineWidth = rank >= 3 ? 2.4 : 1.6;
            ctx.setLineDash(rank >= 3 ? [14, 7] : [7, 8]);
            ctx.beginPath();
            ctx.arc(cx, cy, 48, this.previewTime * 0.9, this.previewTime * 0.9 + Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Orbiting active drones in preview
        const droneCol = d.selectedDrone === 'aegis' ? '#40ffa8' : (d.selectedDrone === 'missile' ? '#ff66ff' : '#00f6ff');
        for (let side of [-1, 1]) {
            const dx = cx + side * 44;
            const dy = cy + 12 + Math.sin(this.previewTime * 3.5 + side) * 4;
            ctx.fillStyle = droneCol;
            ctx.beginPath();
            ctx.moveTo(dx, dy - 6);
            ctx.lineTo(dx + 5, dy + 4);
            ctx.lineTo(dx - 5, dy + 4);
            ctx.closePath();
            ctx.fill();
        }

        // Thruster flames
        const flameLen = 14 + rank * 3 + Math.sin(this.previewTime * 18) * 3;
        const size = Math.round(68 * (ship.visualScale || 1) + (rank - 1) * 5);
        for (let off of [-0.16, 0.16]) {
            ctx.fillStyle = accent;
            ctx.fillRect(cx + off * size - 4, cy + size * 0.3, 8, flameLen);
            ctx.fillStyle = '#fff';
            ctx.fillRect(cx + off * size - 2, cy + size * 0.3, 4, flameLen * 0.55);
        }
        ctx.restore();

        // Draw crisp hero ship sprite
        const sprite = engine.sprites[ship.sprite];
        if (sprite) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(sprite, cx - size / 2, cy - size / 2, size, size);
        }
    }

    showPauseOverlay() {
        this.screens.pauseMenu.classList.remove('hidden');
        this.screens.pauseMenu.classList.add('active');
    }

    hidePauseOverlay() {
        this.screens.pauseMenu.classList.remove('active');
        this.screens.pauseMenu.classList.add('hidden');
    }

    togglePause() {
        if (!engine.running) return;
        engine.paused = !engine.paused;
        if (engine.paused) {
            this.showPauseOverlay();
        } else {
            this.hidePauseOverlay();
        }
    }

    syncMuteIcons() {
        const icon = audio.enabled ? '🔊' : '🔇';
        const btnHud = document.getElementById('btn-mute');
        const btnMenu = document.getElementById('btn-mute-menu');
        if (btnHud) btnHud.textContent = icon;
        if (btnMenu) btnMenu.textContent = icon;
    }

    switchHangarTab(tabName) {
        this.activeHangarTab = tabName;
        document.querySelectorAll('.tab-btn').forEach(btn => {
            if (btn.dataset.tab === tabName) btn.classList.add('active');
            else btn.classList.remove('active');
        });
        ['upgrades', 'ships', 'drones', 'modules'].forEach(t => {
            const panel = document.getElementById(`tab-${t}`);
            if (!panel) return;
            if (t === tabName) panel.classList.remove('hidden');
            else panel.classList.add('hidden');
        });
        this.updateHangarUI();
    }

    bindEvents() {
        const onMuteClick = () => {
            audio.toggleMute();
            this.syncMuteIcons();
        };
        document.getElementById('btn-mute').addEventListener('click', onMuteClick);
        document.getElementById('btn-mute-menu').addEventListener('click', onMuteClick);

        // Backup & Phone PWA Settings Modal
        const backupBtn = document.getElementById('btn-backup-menu');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => {
                audio.playTone(540, 'sine', 0.08);
                this.openBackupModal();
            });
        }
        const backupBack = document.getElementById('btn-backup-back');
        if (backupBack) {
            backupBack.addEventListener('click', () => {
                audio.playTone(300, 'square', 0.08);
                this.showScreen('mainMenu');
                this.updateStats();
            });
        }
        const copyBtn = document.getElementById('btn-copy-save');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                const exportEl = document.getElementById('save-code-export');
                const code = exportEl ? exportEl.value : '';
                if (!code) return;
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(code)
                        .then(() => this.setBackupFeedback('✓ Kayıt kodu panoya kopyalandı!', false))
                        .catch(() => {
                            exportEl.select();
                            this.setBackupFeedback('Kodu seçip elle kopyalayabilirsin.', false);
                        });
                } else {
                    exportEl.select();
                    this.setBackupFeedback('Kodu seçip elle kopyalayabilirsin.', false);
                }
            });
        }
        const importBtn = document.getElementById('btn-import-save');
        if (importBtn) {
            importBtn.addEventListener('click', () => {
                const importEl = document.getElementById('save-code-import');
                const res = window.game.importSaveCode(importEl ? importEl.value : '');
                if (res.ok) {
                    this.setBackupFeedback('✓ Kayıt başarıyla geri yüklendi!', false);
                    document.getElementById('save-code-export').value = window.game.exportSaveCode();
                    importEl.value = '';
                } else {
                    this.setBackupFeedback('✗ ' + res.error, true);
                }
            });
        }

        // One-tap PWA update / force refresh (keeps localStorage save 100% intact!)
        const doForceRefresh = async () => {
            this.setBackupFeedback('Güncelleme kontrol ediliyor...', false);
            try {
                if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map(k => caches.delete(k)));
                }
                if ('serviceWorker' in navigator) {
                    const regs = await navigator.serviceWorker.getRegistrations();
                    await Promise.all(regs.map(r => r.update().catch(() => {})));
                }
            } catch (e) { /* fallback to reload */ }
            window.location.reload();
        };

        const forceUpdateBtn = document.getElementById('btn-force-update');
        if (forceUpdateBtn) forceUpdateBtn.addEventListener('click', doForceRefresh);

        const toastBtn = document.getElementById('btn-update-toast');
        if (toastBtn) toastBtn.addEventListener('click', doForceRefresh);

        // Main Menu
        document.getElementById('btn-campaign').addEventListener('click', () => {
            audio.playTone(640, 'sine', 0.1);
            this.showScreen('campaignMenu');
            this.renderCampaignMenu();
        });

        document.getElementById('btn-endless').addEventListener('click', () => {
            audio.playTone(600, 'sine', 0.1);
            this.showScreen('hud');
            window.game.start('endless', { startLevel: 1 });
        });

        document.getElementById('btn-endless-continue').addEventListener('click', () => {
            audio.playTone(700, 'sine', 0.1);
            this.showScreen('hud');
            window.game.start('endless', { startLevel: window.game.saveData.maxLevelEndless });
        });

        document.getElementById('btn-survival').addEventListener('click', () => {
            audio.playTone(600, 'sine', 0.1);
            this.showScreen('hud');
            window.game.start('survival');
        });

        document.getElementById('btn-arena').addEventListener('click', () => {
            audio.playTone(600, 'sine', 0.1);
            this.showScreen('hud');
            window.game.start('arena');
        });

        document.getElementById('btn-hangar').addEventListener('click', () => {
            audio.playTone(500, 'square', 0.1);
            this.showScreen('hangarMenu');
            this.switchHangarTab(this.activeHangarTab);
        });

        // Campaign Menu Back
        document.getElementById('btn-campaign-back').addEventListener('click', () => {
            audio.playTone(300, 'square', 0.1);
            this.showScreen('mainMenu');
            this.updateStats();
        });

        // Hangar Tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                audio.playTone(520, 'sine', 0.06);
                this.switchHangarTab(btn.dataset.tab);
            });
        });

        // Hangar Menu Back
        document.getElementById('btn-hangar-back').addEventListener('click', () => {
            audio.playTone(300, 'square', 0.1);
            this.showScreen('mainMenu');
            this.updateStats();
        });

        const tryUpgrade = (type, baseCost) => {
            const d = window.game.saveData;
            const cost = baseCost * d[type];
            if (d.coreFragments >= cost && d[type] < 10) {
                d.coreFragments -= cost;
                d[type]++;
                window.game.save();
                this.updateHangarUI();
                audio.playPowerUp();
            } else {
                audio.playTone(200, 'sawtooth', 0.15);
            }
        };

        document.getElementById('btn-upg-power').addEventListener('click', () => tryUpgrade('powerLvl', 100));
        document.getElementById('btn-upg-speed').addEventListener('click', () => tryUpgrade('speedLvl', 100));
        document.getElementById('btn-upg-ammo').addEventListener('click', () => tryUpgrade('ammoLvl', 200));
        document.getElementById('btn-upg-drone').addEventListener('click', () => tryUpgrade('droneLvl', 150));
        document.getElementById('btn-upg-loot').addEventListener('click', () => tryUpgrade('lootLvl', 150));

        const evolveBtn = document.getElementById('btn-evolve-ship');
        if (evolveBtn) {
            evolveBtn.addEventListener('click', () => {
                if (window.game.evolveShip(window.game.saveData.selectedShip)) {
                    this.updateHangarUI();
                }
            });
        }

        // HUD Pause & EMP Bomb
        document.getElementById('btn-pause').addEventListener('click', () => {
            engine.paused = true;
            this.showPauseOverlay();
        });

        const empBtn = document.getElementById('btn-emp');
        if (empBtn) {
            empBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (window.game) window.game.triggerEmpBomb();
            });
            empBtn.addEventListener('touchstart', (e) => {
                e.stopPropagation();
                e.preventDefault();
                if (window.game) window.game.triggerEmpBomb();
            }, { passive: false });
        }

        // Pause Menu
        document.getElementById('btn-resume').addEventListener('click', () => {
            engine.paused = false;
            this.hidePauseOverlay();
        });

        document.getElementById('btn-quit').addEventListener('click', () => {
            engine.running = false;
            engine.paused = false;
            audio.stopMusic();
            engine.clearEntities();
            this.hideBossBar();
            this.hideBossWarning();
            this.showScreen('mainMenu');
            this.updateStats();
        });

        // Game Over / Victory
        document.getElementById('btn-next-stage').addEventListener('click', () => {
            if (!this.nextStageId) return;
            this.showScreen('hud');
            window.game.start('campaign', { stageId: this.nextStageId });
        });

        document.getElementById('btn-restart').addEventListener('click', () => {
            this.showScreen('hud');
            if (window.game.mode === 'campaign' && window.game.campaignStage) {
                window.game.start('campaign', { stageId: window.game.campaignStage.id });
            } else {
                window.game.start(window.game.mode);
            }
        });

        document.getElementById('btn-main-menu').addEventListener('click', () => {
            engine.clearEntities();
            this.showScreen('mainMenu');
            this.updateStats();
        });
    }

    updateStats() {
        if (!window.game) return;
        const d = window.game.saveData;
        document.getElementById('stat-high-score').textContent = d.highScoreEndless;
        document.getElementById('stat-high-survival').textContent = d.highScoreSurvival;
        document.getElementById('stat-high-arena').textContent = d.highScoreArena;
        document.getElementById('stat-combat-power').textContent = window.game.getCombatPower();
        document.getElementById('stat-core-fragments').textContent = d.coreFragments;

        const shipCfg = getShipConfig(d.selectedShip);
        const shipEl = document.getElementById('stat-active-ship');
        if (shipEl) shipEl.textContent = shipCfg.name.split(' ')[0];

        // Endless Checkpoint button if player reached Level 2+
        const contBtn = document.getElementById('btn-endless-continue');
        if (contBtn) {
            if (d.maxLevelEndless > 1) {
                contBtn.classList.remove('hidden');
                contBtn.textContent = `SV.${d.maxLevelEndless}`;
            } else {
                contBtn.classList.add('hidden');
            }
        }
    }

    renderCampaignMenu() {
        if (!window.game) return;
        const d = window.game.saveData;
        const grid = document.getElementById('campaign-grid');
        const starsEl = document.getElementById('campaign-total-stars');
        if (starsEl) {
            starsEl.textContent = `⭐ ${window.game.getTotalCampaignStars()} / ${CAMPAIGN_STAGES.length * 3}`;
        }
        if (!grid) return;

        grid.innerHTML = '';
        CAMPAIGN_STAGES.forEach(stage => {
            const unlocked = stage.id <= d.campaignMaxUnlocked;
            const earned = d.campaignStars[stage.id] || 0;
            const starStr = unlocked ? ('★'.repeat(earned) + '☆'.repeat(3 - earned)) : '🔒';

            const btn = document.createElement('button');
            btn.className = 'stage-card';
            btn.disabled = !unlocked;
            btn.innerHTML = `
                <div class="stage-head">
                    <span>BÖLÜM ${stage.id}</span>
                    <span>${starStr}</span>
                </div>
                <div class="stage-name">${stage.name}</div>
                <div class="stage-boss">Boss: ${stage.boss} • +${stage.reward} ÇP</div>
            `;
            if (unlocked) {
                btn.addEventListener('click', () => {
                    audio.playTone(680, 'sine', 0.1);
                    this.showScreen('hud');
                    window.game.start('campaign', { stageId: stage.id });
                });
            }
            grid.appendChild(btn);
        });
    }

    updateHangarUI() {
        if (!window.game) return;
        const d = window.game.saveData;

        document.getElementById('hangar-fragments').textContent = d.coreFragments;
        const modSlotEl = document.getElementById('hangar-mod-slots');
        if (modSlotEl) modSlotEl.textContent = `${(d.equippedModules || []).length}/2`;

        // Update Live Showcase Header, Stat Bars & Evolve button
        const activeShip = getShipConfig(d.selectedShip);
        const curRank = window.game.getShipRank(activeShip.id);
        const scName = document.getElementById('showcase-name');
        const scRank = document.getElementById('showcase-rank');
        if (scName) scName.textContent = activeShip.name;
        if (scRank) scRank.textContent = ROMAN_MK[curRank] || 'MK-I';

        const rankBoostPct = (curRank - 1) * 12;
        const setBar = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.style.width = `${Math.min(100, val + rankBoostPct)}%`;
        };
        setBar('bar-dmg', activeShip.stats.dmg);
        setBar('bar-spd', activeShip.stats.spd);
        setBar('bar-hp', activeShip.stats.hp);
        setBar('bar-spc', activeShip.stats.spc);

        const evolveBtn = document.getElementById('btn-evolve-ship');
        if (evolveBtn) {
            if (curRank >= 3) {
                evolveBtn.textContent = '★ MAX EVRİM (MK-III) ★';
                evolveBtn.disabled = true;
            } else {
                const cost = activeShip.evolveCosts[curRank - 1];
                evolveBtn.textContent = `EVRİMLEŞTİR → ${ROMAN_MK[curRank + 1]} (${cost} ÇP)`;
                evolveBtn.disabled = d.coreFragments < cost;
            }
        }

        document.getElementById('lvl-power').textContent = `Lv.${d.powerLvl}`;
        document.getElementById('lvl-speed').textContent = `Lv.${d.speedLvl}`;
        document.getElementById('lvl-ammo').textContent = `Lv.${d.ammoLvl}`;
        document.getElementById('lvl-drone').textContent = `Lv.${d.droneLvl || 1}`;
        document.getElementById('lvl-loot').textContent = `Lv.${d.lootLvl || 1}`;

        const updateBtn = (id, lvl, baseCost) => {
            const btn = document.getElementById(id);
            if (!btn) return;
            const cost = lvl * baseCost;
            if (lvl >= 10) {
                btn.textContent = 'MAX';
                btn.disabled = true;
            } else {
                btn.textContent = `Geliştir (${cost} ÇP)`;
                btn.disabled = d.coreFragments < cost;
            }
        };

        updateBtn('btn-upg-power', d.powerLvl, 100);
        updateBtn('btn-upg-speed', d.speedLvl, 100);
        updateBtn('btn-upg-ammo', d.ammoLvl, 200);
        updateBtn('btn-upg-drone', d.droneLvl || 1, 150);
        updateBtn('btn-upg-loot', d.lootLvl || 1, 150);

        // Render Ship Collection Cards (7 Ships + Evolution badge)
        const shipsEl = document.getElementById('tab-ships');
        if (shipsEl) {
            shipsEl.innerHTML = '';
            SHIP_CATALOG.forEach(ship => {
                const unlocked = d.unlockedShips.includes(ship.id);
                const selected = d.selectedShip === ship.id;
                const rank = window.game.getShipRank(ship.id);
                const rankText = unlocked ? ` • ${ROMAN_MK[rank]}` : '';
                const card = document.createElement('div');
                card.className = `catalog-card${selected ? ' selected' : ''}`;
                card.innerHTML = `
                    <img class="card-thumb" src="sprites_src/${ship.sprite}" alt="${ship.name}">
                    <div class="card-body">
                        <div class="card-title">${ship.name}${rankText}</div>
                        <div class="card-role">${ship.role}</div>
                        <div class="card-desc">${ship.desc}</div>
                    </div>
                    <button class="retro-btn small">${selected ? 'SEÇİLİ' : (unlocked ? 'SEÇ' : `${ship.cost} ÇP`)}</button>
                `;
                const btn = card.querySelector('button');
                if (selected) btn.disabled = true;
                else if (!unlocked && d.coreFragments < ship.cost) btn.disabled = true;
                btn.addEventListener('click', () => {
                    if (window.game.selectOrBuyShip(ship.id)) {
                        this.updateHangarUI();
                    }
                });
                shipsEl.appendChild(card);
            });
        }

        // Render Galactic Drone Cards
        const dronesEl = document.getElementById('tab-drones');
        if (dronesEl) {
            dronesEl.innerHTML = '';
            DRONE_CATALOG.forEach(drone => {
                const unlocked = d.unlockedDrones.includes(drone.id);
                const selected = d.selectedDrone === drone.id;
                const card = document.createElement('div');
                card.className = `catalog-card${selected ? ' selected' : ''}`;
                card.innerHTML = `
                    <div class="card-icon">${drone.icon}</div>
                    <div class="card-body">
                        <div class="card-title">${drone.name}</div>
                        <div class="card-desc">${drone.desc}</div>
                    </div>
                    <button class="retro-btn small">${selected ? 'SEÇİLİ' : (unlocked ? 'SEÇ' : `${drone.cost} ÇP`)}</button>
                `;
                const btn = card.querySelector('button');
                if (selected) btn.disabled = true;
                else if (!unlocked && d.coreFragments < drone.cost) btn.disabled = true;
                btn.addEventListener('click', () => {
                    if (window.game.selectOrBuyDrone(drone.id)) {
                        this.updateHangarUI();
                    }
                });
                dronesEl.appendChild(card);
            });
        }

        // Render Passive Module Chips (2 Active Slots)
        const modsEl = document.getElementById('tab-modules');
        if (modsEl) {
            modsEl.innerHTML = '';
            MODULE_CATALOG.forEach(mod => {
                const unlocked = (d.unlockedModules || []).includes(mod.id);
                const equipped = (d.equippedModules || []).includes(mod.id);
                const card = document.createElement('div');
                card.className = `catalog-card${equipped ? ' selected' : ''}`;
                card.innerHTML = `
                    <div class="card-icon">${mod.icon}</div>
                    <div class="card-body">
                        <div class="card-title">${mod.name}</div>
                        <div class="card-desc">${mod.desc}</div>
                    </div>
                    <button class="retro-btn small">${equipped ? 'TAKILI' : (unlocked ? 'TAK' : `${mod.cost} ÇP`)}</button>
                `;
                const btn = card.querySelector('button');
                if (!unlocked && d.coreFragments < mod.cost) btn.disabled = true;
                btn.addEventListener('click', () => {
                    if (window.game.toggleOrBuyModule(mod.id)) {
                        this.updateHangarUI();
                    }
                });
                modsEl.appendChild(card);
            });
        }
    }

    updateOfflineStatus(text) {
        const el = document.getElementById('offline-status');
        if (el) el.textContent = text;
    }

    showUpdateAvailable() {
        const toast = document.getElementById('btn-update-toast');
        if (toast) toast.classList.remove('hidden');
    }

    setBackupFeedback(msg, isError = false) {
        const el = document.getElementById('backup-feedback');
        if (!el) return;
        el.textContent = msg;
        if (isError) el.classList.add('error');
        else el.classList.remove('error');
    }

    openBackupModal() {
        this.showScreen('backupMenu');
        const exportEl = document.getElementById('save-code-export');
        if (exportEl && window.game) {
            exportEl.value = window.game.exportSaveCode();
        }
        this.setBackupFeedback('', false);
        const verLabel = (typeof APP_VERSION !== 'undefined') ? `${APP_VERSION} • ${APP_BUILD_NAME}` : 'v6.1';
        if (window.swReady) {
            this.updateOfflineStatus(`Sürüm: ${verLabel} • Çevrimdışı HAZIR ✓`);
        } else {
            this.updateOfflineStatus(`Sürüm: ${verLabel}`);
        }
    }

    showHUD() {
        this.updateHUDScore(0);
        this.updateHUDCombo(0, 1);
        this.hideBossBar();
        this.hideBossWarning();
        const el = document.getElementById('hud-wave-info');
        el.classList.remove('show');
        if (this.waveBannerTimeout) {
            clearTimeout(this.waveBannerTimeout);
            this.waveBannerTimeout = null;
        }
    }

    updateHUDScore(val) {
        document.getElementById('hud-score-val').textContent = val;
    }

    updateHUDHP(hp, maxHp) {
        const el = document.getElementById('hud-hp');
        if (!el) return;
        if (maxHp <= 6) {
            el.textContent = '♥'.repeat(Math.max(0, hp)) + '♡'.repeat(Math.max(0, maxHp - hp));
        } else {
            el.textContent = `♥ ${hp}/${maxHp}`;
        }
    }

    updateHUDTier(tier) {
        const el = document.getElementById('hud-tier');
        if (el) el.textContent = `T${tier}`;
    }

    updateHUDBuffs(shieldHits, overdriveTimer) {
        const shEl = document.getElementById('hud-shield');
        if (shEl) {
            if (shieldHits > 0) {
                shEl.classList.remove('hidden');
                shEl.textContent = `🛡️ ${shieldHits}`;
            } else {
                shEl.classList.add('hidden');
            }
        }
        const odEl = document.getElementById('hud-overdrive');
        if (odEl) {
            if (overdriveTimer > 0) {
                odEl.classList.remove('hidden');
                odEl.textContent = `⚡ ${overdriveTimer.toFixed(1)}s`;
            } else {
                odEl.classList.add('hidden');
            }
        }
    }

    updateHUDBomb(count) {
        const btn = document.getElementById('btn-emp');
        const cnt = document.getElementById('hud-bomb-count');
        if (cnt) cnt.textContent = `x${count}`;
        if (btn) btn.disabled = count <= 0;
    }

    updateHUDCombo(combo, mult) {
        const el = document.getElementById('hud-combo');
        if (!el) return;
        if (combo >= 2) {
            el.classList.remove('hidden');
            el.textContent = `x${mult} (${combo})`;
        } else {
            el.classList.add('hidden');
        }
    }

    updateBossBar(name, hp, maxHp, phase) {
        const wrap = document.getElementById('boss-bar-wrap');
        if (!wrap) return;
        wrap.classList.remove('hidden');
        document.getElementById('boss-name').textContent = name;
        const pct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
        document.getElementById('boss-bar-fill').style.width = `${pct}%`;
        const tag = document.getElementById('boss-phase-tag');
        if (tag) {
            tag.textContent = phase >= 2 ? 'FAZ 2 • ÖFKE' : 'FAZ 1';
            if (phase >= 2) tag.classList.add('enraged');
            else tag.classList.remove('enraged');
        }
    }

    hideBossBar() {
        const wrap = document.getElementById('boss-bar-wrap');
        if (wrap) wrap.classList.add('hidden');
    }

    showBossWarning(bossName) {
        const el = document.getElementById('boss-warning');
        if (!el) return;
        document.getElementById('boss-warning-sub').textContent = bossName;
        el.classList.remove('hidden');
    }

    hideBossWarning() {
        const el = document.getElementById('boss-warning');
        if (el) el.classList.add('hidden');
    }

    updateHUDProgress(mode, level, wave, survivalTime, campaignStage = null) {
        const el = document.getElementById('hud-progress');
        if (!el) return;
        if (mode === 'survival') {
            const secs = Math.ceil(Math.max(0, survivalTime));
            const m = String(Math.floor(secs / 60)).padStart(2, '0');
            const s = String(secs % 60).padStart(2, '0');
            el.textContent = `⏱ ${m}:${s} • SV.${level}`;
        } else if (mode === 'arena') {
            el.textContent = `BOSS ${level}`;
        } else if (mode === 'campaign' && campaignStage) {
            el.textContent = `B${campaignStage.id} • D${wave}/${campaignStage.waves}`;
        } else {
            el.textContent = `SV.${level} • D${wave}`;
        }
    }

    showWaveInfo(text) {
        const el = document.getElementById('hud-wave-info');
        el.textContent = text;
        el.classList.add('show');
        if (this.waveBannerTimeout) clearTimeout(this.waveBannerTimeout);
        this.waveBannerTimeout = setTimeout(() => {
            el.classList.remove('show');
            this.waveBannerTimeout = null;
        }, 2500);
    }

    showGameOver(score, frags, titleText, meta = {}) {
        this.showScreen('gameOverMenu');
        const titleEl = this.screens.gameOverMenu.querySelector('.game-over-title');
        titleEl.textContent = titleText;
        if (meta.isVictory) titleEl.classList.add('victory');
        else titleEl.classList.remove('victory');

        const starsEl = document.getElementById('go-stars');
        if (starsEl) {
            if (meta.stars) {
                starsEl.classList.remove('hidden');
                starsEl.textContent = '⭐'.repeat(meta.stars) + '☆'.repeat(3 - meta.stars);
            } else {
                starsEl.classList.add('hidden');
            }
        }

        const nextBtn = document.getElementById('btn-next-stage');
        this.nextStageId = meta.nextStageId || null;
        if (nextBtn) {
            if (this.nextStageId) nextBtn.classList.remove('hidden');
            else nextBtn.classList.add('hidden');
        }

        document.getElementById('go-score').textContent = score;
        document.getElementById('go-fragments').textContent = frags;
    }
}
