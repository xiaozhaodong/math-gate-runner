(function (global) {
  'use strict';

  /**
   * Procedural Web Audio SFX synthesizer supporting elemental weapons,
   * horde pops, bomber blasts, frost shatters, and chain lightning zaps.
   */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastShotAt = 0;
      this.lastHitAt = 0;
      this.lastZapAt = 0;
      this.lastBoomAt = 0;
    }

    unlock() {
      if (this.muted) return;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) this.unlock();
      return this.muted;
    }

    playShot(element, pierceLevel) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastShotAt < 0.085) return;
      this.lastShotAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      if (element === 'frost') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1040, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.055);
      } else if (element === 'fire') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(135, now + 0.07);
      } else if (element === 'lightning') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.05);
      } else {
        osc.type = pierceLevel > 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(pierceLevel > 1 ? 760 : 580, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.06);
      }

      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    playHit(isKill) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (!isKill && now - this.lastHitAt < 0.065) return;
      if (isKill && now - this.lastHitAt < 0.035) return;
      this.lastHitAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isKill ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isKill ? 290 : 195, now);
      osc.frequency.exponentialRampToValueAtTime(isKill ? 95 : 115, now + (isKill ? 0.085 : 0.045));

      gain.gain.setValueAtTime(isKill ? 0.075 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (isKill ? 0.09 : 0.05));

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    }

    playZap() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastZapAt < 0.11) return;
      this.lastZapAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.065);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    }

    playExplosion() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (now - this.lastBoomAt < 0.12) return;
      this.lastBoomAt = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.22);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    playGate(theme) {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      let notes = [440, 587.33, 783.99];
      if (theme === 'danger') notes = [260, 175];
      else if (theme === 'frost') notes = [659.25, 880, 1174.66];
      else if (theme === 'fire') notes = [392, 523.25, 659.25];
      else if (theme === 'lightning') notes = [587.33, 783.99, 1046.5];
      else if (theme === 'spread' || theme === 'power') notes = [523.25, 659.25, 880];

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = theme === 'danger' ? 'sawtooth' : theme === 'frost' ? 'sine' : 'triangle';
        const t = now + idx * 0.048;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(theme === 'danger' ? 0.07 : 0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.18);
      });
    }

    playHurt() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    }

    playBossWarning() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      [0, 0.24].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + offset;
        osc.frequency.setValueAtTime(310, t);
        osc.frequency.linearRampToValueAtTime(220, t + 0.18);
        gain.gain.setValueAtTime(0.065, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.21);
      });
    }

    playVictory() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const fanfare = [523.25, 659.25, 783.99, 1046.5];
      fanfare.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        const t = now + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.095, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }

    playDefeat() {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const notes = [330, 277.18, 220];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const t = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.065, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.28);
      });
    }
  }

  global.MathGateAudio = new SoundEngine();
})(window);
