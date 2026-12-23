class AudioController {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.musicEnabled = true;
        this.lastBeamSound = 0;

        // Procedural Dark-Synth Battle Music Sequencer
        this.musicTimer = null;
        this.musicStep = 0;
        this.musicMode = 'off'; // off | battle | boss | enrage

        try {
            const savedMute = localStorage.getItem('pixelGalaxyMuted');
            if (savedMute === 'true') this.enabled = false;
        } catch (e) { /* ignore storage errors */ }

        const unlock = () => {
            this.ensureContext();
            window.removeEventListener('touchstart', unlock);
            window.removeEventListener('mousedown', unlock);
            window.removeEventListener('keydown', unlock);
        };
        window.addEventListener('touchstart', unlock, { passive: true });
        window.addEventListener('mousedown', unlock, { passive: true });
        window.addEventListener('keydown', unlock, { passive: true });
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        return this.ctx;
    }

    toggleMute() {
        this.enabled = !this.enabled;
        try {
            localStorage.setItem('pixelGalaxyMuted', String(!this.enabled));
        } catch (e) { /* ignore */ }
        if (this.enabled) {
            this.playTone(600, 'sine', 0.08, 0.08);
        }
        return this.enabled;
    }

    // Dynamic Procedural Industrial Dark-Synth Space Battle Soundtrack
    setMusicMode(mode) {
        if (this.musicMode === mode) return;
        this.musicMode = mode;
        if (this.musicTimer) {
            clearInterval(this.musicTimer);
            this.musicTimer = null;
        }
        if (mode === 'off') return;

        const bpm = mode === 'enrage' ? 156 : (mode === 'boss' ? 144 : 128);
        const stepMs = Math.round((60 / bpm / 4) * 1000); // 16th-note pulse
        this.musicTimer = setInterval(() => this.tickMusic(), stepMs);
    }

    stopMusic() {
        this.setMusicMode('off');
    }

    tickMusic() {
        if (!this.enabled || !this.musicEnabled) return;
        if (typeof engine !== 'undefined' && (!engine.running || engine.paused)) return;
        const ctx = this.ensureContext();
        if (!ctx || ctx.state !== 'running') return;

        const now = ctx.currentTime;
        const step = this.musicStep % 16;
        this.musicStep++;

        // Dark minor driving bassline (D minor / Phrygian tension for boss)
        const battleBass = [73.42, 73.42, 87.31, 73.42, 65.41, 73.42, 98.0, 87.31,
                            73.42, 73.42, 110.0, 98.0, 87.31, 82.41, 65.41, 69.3];
        const bossBass   = [55.0, 55.0, 58.27, 55.0, 65.41, 55.0, 73.42, 58.27,
                            55.0, 82.41, 77.78, 55.0, 65.41, 58.27, 55.0, 49.0];
        const notes = (this.musicMode === 'battle') ? battleBass : bossBass;
        const freq = notes[step];

        // 1. Gritty Sawtooth Sub-Bass Pulse
        const bass = ctx.createOscillator();
        const bassFilter = ctx.createBiquadFilter();
        const bassGain = ctx.createGain();
        bass.type = 'sawtooth';
        bass.frequency.setValueAtTime(freq, now);
        bassFilter.type = 'lowpass';
        bassFilter.frequency.setValueAtTime(this.musicMode === 'enrage' ? 540 : 340, now);
        bassGain.gain.setValueAtTime(0.055, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        bass.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + 0.12);

        // 2. Heavy Kick Drum on beats (0, 4, 8, 12) + double-kick in boss/enrage
        if (step % 4 === 0 || (this.musicMode !== 'battle' && step === 14)) {
            const kick = ctx.createOscillator();
            const kGain = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(125, now);
            kick.frequency.exponentialRampToValueAtTime(34, now + 0.11);
            kGain.gain.setValueAtTime(0.13, now);
            kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            kick.connect(kGain);
            kGain.connect(ctx.destination);
            kick.start(now);
            kick.stop(now + 0.13);
        }

        // 3. Sharp Industrial Snare / Metallic Hat on offbeats
        if (step === 4 || step === 12 || (this.musicMode === 'enrage' && step % 2 === 1)) {
            const len = Math.floor(ctx.sampleRate * (step % 4 === 0 ? 0.08 : 0.03));
            const buf = ctx.createBuffer(1, len, ctx.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const hp = ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(step % 4 === 0 ? 1400 : 5200, now);
            const g = ctx.createGain();
            g.gain.setValueAtTime(step % 4 === 0 ? 0.05 : 0.022, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + (step % 4 === 0 ? 0.08 : 0.03));
            src.connect(hp);
            hp.connect(g);
            g.connect(ctx.destination);
            src.start(now);
        }

        // 4. Urgent High Lead Arp Accent during Boss / Enrage
        if (this.musicMode !== 'battle' && (step % 2 === 0)) {
            const lead = ctx.createOscillator();
            const lGain = ctx.createGain();
            lead.type = 'square';
            lead.frequency.setValueAtTime(freq * (step % 4 === 0 ? 6 : 4), now);
            lGain.gain.setValueAtTime(0.022, now);
            lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            lead.connect(lGain);
            lGain.connect(ctx.destination);
            lead.start(now);
            lead.stop(now + 0.09);
        }
    }

    playTone(freq, type, duration, vol = 0.1) {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        gainNode.gain.setValueAtTime(vol, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration);
    }

    playShoot(tier = 1) {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = tier >= 4 ? 'sawtooth' : 'square';
        const startFreq = 680 + Math.min(tier, 6) * 45;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(130, now + 0.075);

        gainNode.gain.setValueAtTime(0.038, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.075);
    }

    playLightningHum() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        if (now - this.lastBeamSound < 0.14) return;
        this.lastBeamSound = now;

        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220 + Math.random() * 140, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);

        gainNode.gain.setValueAtTime(0.032, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
    }

    playEnemyShoot() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);

        gainNode.gain.setValueAtTime(0.022, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.09);
    }

    playExplosion(large = false) {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const duration = large ? 0.65 : 0.28;

        // 1. Filtered Roaring Noise Blast
        const bufferSize = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(large ? 950 : 1200, now);
        filter.frequency.exponentialRampToValueAtTime(55, now + duration);

        const gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(large ? 0.34 : 0.18, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        noise.start(now);

        // 2. Visceral Sub-Bass Shockwave Punch
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(large ? 115 : 95, now);
        sub.frequency.exponentialRampToValueAtTime(26, now + (large ? 0.45 : 0.18));
        subGain.gain.setValueAtTime(large ? 0.32 : 0.15, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + (large ? 0.48 : 0.2));
        sub.connect(subGain);
        subGain.connect(ctx.destination);
        sub.start(now);
        sub.stop(now + (large ? 0.5 : 0.21));
    }

    playEmpBomb() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.exponentialRampToValueAtTime(28, now + 0.72);

        gainNode.gain.setValueAtTime(0.32, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.74);

        this.playExplosion(true);
    }

    playShieldHit() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.18);

        gainNode.gain.setValueAtTime(0.14, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
    }

    playPlayerHit() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);

        gainNode.gain.setValueAtTime(0.24, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.3);
        this.playExplosion(false);
    }

    playBossHit() {
        this.playTone(145, 'sawtooth', 0.06, 0.045);
    }

    playPowerUp() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'triangle';

        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.07);
        osc.frequency.setValueAtTime(659, now + 0.14);
        osc.frequency.setValueAtTime(880, now + 0.21);

        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.34);
    }

    playOverdrive() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sawtooth';

        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(1180, now + 0.35);

        gainNode.gain.setValueAtTime(0.14, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + 0.42);
    }

    playBossWarning() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        for (let i = 0; i < 3; i++) {
            const t = now + i * 0.45;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(290, t);
            osc.frequency.linearRampToValueAtTime(680, t + 0.22);
            osc.frequency.linearRampToValueAtTime(290, t + 0.4);
            gain.gain.setValueAtTime(0.13, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + 0.42);
        }
    }

    playBossEnrage() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.25);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.72);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.75);
    }

    playBossLaserCharge() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(1040, now + 0.75);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.78);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.78);
    }

    playBossLaserFire() {
        if (!this.enabled) return;
        const ctx = this.ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.65);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.68);
    }
}

const audio = new AudioController();
