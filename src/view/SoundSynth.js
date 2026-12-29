// @ts-check
/**
 * Cozy procedural Web Audio synthesizer + gentle Lo-Fi Café BGM loop (v1.1).
 * Zero external audio assets needed; unlocks cleanly on first user gesture,
 * supports independent SFX & BGM toggles, and auto-suspends on tab blur.
 */

const PENTATONIC_HZ = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.00, // A5
  1046.50, // C6
  1174.66, // D6
  1318.51, // E6
  1567.98, // G6
  1760.00, // A6
];

// Cozy café jazz/lo-fi progression: Cmaj7 -> Am7 -> Dm7 -> G7
const BGM_CHORDS = [
  [261.63, 329.63, 392.00, 493.88], // Cmaj7
  [220.00, 261.63, 329.63, 392.00], // Am7
  [293.66, 349.23, 440.00, 523.25], // Dm7
  [196.00, 246.94, 293.66, 349.23], // G7
];

const BGM_MELODY = [
  659.25, 0, 587.33, 523.25,
  493.88, 0, 523.25, 659.25,
  587.33, 0, 523.25, 440.00,
  493.88, 587.33, 523.25, 0,
];

export class SoundSynth {
  constructor() {
    /** @type {AudioContext | null} */
    this._ctx = null;
    this.muted = false;
    this.bgmMuted = false;
    this._hidden = false;
    /** @type {number | null} */
    this._bgmTimer = null;
    this._bgmStep = 0;
  }

  /**
   * Unlock / create AudioContext on first user interaction and start BGM if enabled.
   */
  unlock() {
    if (this._hidden) return;
    if (!this._ctx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (Ctx) {
        this._ctx = new Ctx();
      }
    }
    if (this._ctx && this._ctx.state === 'suspended' && (!this.muted || !this.bgmMuted)) {
      this._ctx.resume().catch(() => {});
    }
    if (!this.bgmMuted) {
      this._ensureBgmLoop();
    }
  }

  _ensureBgmLoop() {
    if (this._bgmTimer !== null || typeof window === 'undefined') return;
    this._bgmTimer = window.setInterval(() => {
      if (this.bgmMuted || this._hidden || !this._ctx || this._ctx.state !== 'running') return;
      this._playBgmBeat(this._bgmStep);
      this._bgmStep = (this._bgmStep + 1) % 16;
    }, 520);
  }

  /**
   * @param {number} step 0..15
   */
  _playBgmBeat(step) {
    if (!this._ctx) return;
    // Soft warm chord pad on every 4th beat
    if (step % 4 === 0) {
      const chord = BGM_CHORDS[Math.floor(step / 4) % BGM_CHORDS.length];
      for (const freq of chord) {
        this._rawTone(freq, 1.85, 'sine', 0.015, 0);
      }
    }
    // Gentle music-box upper melody note
    const note = BGM_MELODY[step % BGM_MELODY.length];
    if (note > 0) {
      this._rawTone(note, 0.42, 'triangle', 0.022, 0.02);
    }
  }

  /**
   * @param {boolean} hidden
   */
  setHidden(hidden) {
    this._hidden = hidden;
    if (this._ctx) {
      if (hidden) {
        this._ctx.suspend().catch(() => {});
      } else if (!this.muted || !this.bgmMuted) {
        this._ctx.resume().catch(() => {});
      }
    }
  }

  /**
   * @param {boolean} muted
   */
  setMuted(muted) {
    this.muted = muted;
    if (this._ctx && this.muted && this.bgmMuted) {
      this._ctx.suspend().catch(() => {});
    }
  }

  /**
   * @param {boolean} bgmMuted
   */
  setBgmMuted(bgmMuted) {
    this.bgmMuted = bgmMuted;
    if (!bgmMuted) {
      this.unlock();
    } else if (this._ctx && this.muted && this.bgmMuted) {
      this._ctx.suspend().catch(() => {});
    }
  }

  /**
   * Low-level tone helper bypassing SFX mute check (used by BGM & SFX).
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} volume
   * @param {number} [delay]
   * @param {number} [slideToFreq]
   */
  _rawTone(freq, duration, type = 'sine', volume = 0.1, delay = 0, slideToFreq) {
    if (!this._ctx || this._hidden) return;
    const now = this._ctx.currentTime + delay;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this._ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  /**
   * Play a single SFX tone respecting SFX mute toggle.
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} volume
   * @param {number} [delay]
   * @param {number} [slideToFreq]
   */
  _tone(freq, duration, type = 'sine', volume = 0.12, delay = 0, slideToFreq) {
    if (this.muted || this._hidden) return;
    this.unlock();
    this._rawTone(freq, duration, type, volume, delay, slideToFreq);
  }

  playOvenTap() {
    this._tone(320, 0.08, 'triangle', 0.1, 0, 440);
  }

  playSpawn() {
    this._tone(420, 0.11, 'sine', 0.09, 0, 620);
  }

  /**
   * Rising marimba-like chime scaled by tier & combo.
   * @param {number} tier
   * @param {number} combo
   */
  playMerge(tier, combo = 1) {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, tier - 2 + Math.min(3, combo - 1)));
    const base = PENTATONIC_HZ[idx];
    this._tone(base, 0.18, 'triangle', 0.14, 0);
    this._tone(base * 1.5, 0.22, 'sine', 0.09, 0.045);
  }

  playOrderDelivered() {
    this._tone(587.33, 0.14, 'triangle', 0.13, 0);
    this._tone(783.99, 0.14, 'triangle', 0.13, 0.07);
    this._tone(1046.50, 0.28, 'sine', 0.14, 0.14);
  }

  playUpgrade() {
    this._tone(523.25, 0.12, 'triangle', 0.11, 0);
    this._tone(659.25, 0.12, 'triangle', 0.11, 0.06);
    this._tone(783.99, 0.18, 'sine', 0.12, 0.12);
  }

  playSell() {
    this._tone(740, 0.09, 'sine', 0.1, 0);
    this._tone(987.77, 0.14, 'triangle', 0.1, 0.05);
  }

  playSort() {
    this._tone(440, 0.07, 'sine', 0.08, 0, 587);
    this._tone(587, 0.09, 'sine', 0.08, 0.05, 784);
  }

  playGiftOpen() {
    const notes = [523.25, 659.25, 880, 1174.66];
    notes.forEach((n, i) => this._tone(n, 0.2, 'triangle', 0.12, i * 0.05));
  }

  playQuestClaim() {
    this._tone(659.25, 0.12, 'triangle', 0.12, 0);
    this._tone(880, 0.12, 'triangle', 0.12, 0.06);
    this._tone(1318.51, 0.24, 'sine', 0.13, 0.12);
  }

  playPrestige() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => this._tone(n, 0.34, 'triangle', 0.13, i * 0.07));
  }

  playDiscovery() {
    const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    notes.forEach((n, i) => {
      this._tone(n, 0.26, 'triangle', 0.12, i * 0.065);
    });
  }

  playFever() {
    const notes = [659.25, 880, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this._tone(n, 0.3, 'sine', 0.11, i * 0.05);
    });
  }

  playError() {
    this._tone(210, 0.12, 'sine', 0.08, 0, 160);
  }
}
