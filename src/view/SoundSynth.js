// @ts-check
/**
 * Cozy procedural Web Audio synthesizer.
 * Zero external audio assets needed; unlocks cleanly on first user gesture
 * and respects both user mute toggle and tab-visibility auto-mute (CrazyGames/Poki QA).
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

export class SoundSynth {
  constructor() {
    /** @type {AudioContext | null} */
    this._ctx = null;
    this.muted = false;
    this._hidden = false;
  }

  /**
   * Unlock / create AudioContext on first user interaction.
   */
  unlock() {
    if (this.muted || this._hidden) return;
    if (!this._ctx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
      if (Ctx) {
        this._ctx = new Ctx();
      }
    }
    if (this._ctx && this._ctx.state === 'suspended') {
      this._ctx.resume().catch(() => {});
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
      } else if (!this.muted) {
        this._ctx.resume().catch(() => {});
      }
    }
  }

  /**
   * @param {boolean} muted
   */
  setMuted(muted) {
    this.muted = muted;
    if (this._ctx && muted) {
      this._ctx.suspend().catch(() => {});
    }
  }

  /**
   * Play a single synthesized envelope tone.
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
    if (!this._ctx) return;

    const now = this._ctx.currentTime + delay;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this._ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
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
