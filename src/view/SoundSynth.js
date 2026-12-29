// @ts-check
/**
 * Cozy procedural Web Audio synthesizer + 32-bar (~68s) Café Lo-Fi BGM (v1.2.1).
 * Features:
 * - Warm low-pass filtered BGM bus (soft Rhodes electric piano + upright bass + celesta lead)
 * - Full 32-bar A -> A' -> B (Bridge) -> C (Chorus/Turnaround) composition (~68.6s before looping)
 * - Subtle jazz swing & rolled chords with Web Audio lookahead clock scheduling
 * - Independent SFX & BGM toggles with click-free gain fading and tab-blur auto-suspend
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

// MIDI note helper (A4 = 69 = 440Hz)
/** @param {number} midi */
function m2f(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * 32-bar Parisian Cat Café chord progression (each bar = 8 eighth-note steps).
 * Total length: 32 bars * 8 steps = 256 steps @ ~268ms/step ≈ 68.6 seconds per loop!
 * @type {{ bass: number, bass5: number, chord: number[] }[]}
 */
const BGM_BARS = [
  // --- Section A: Morning Sun in the Bakery (Bars 1-8) ---
  { bass: 48, bass5: 55, chord: [60, 64, 67, 71, 74] }, // Cmaj9
  { bass: 52, bass5: 59, chord: [64, 67, 71, 74] },     // Em7
  { bass: 45, bass5: 52, chord: [60, 64, 67, 71] },     // Am9
  { bass: 43, bass5: 50, chord: [59, 62, 65, 69] },     // G13
  { bass: 41, bass5: 48, chord: [60, 64, 65, 69] },     // Fmaj7
  { bass: 52, bass5: 47, chord: [59, 62, 64, 67] },     // Em7
  { bass: 50, bass5: 45, chord: [60, 64, 65, 69] },     // Dm9
  { bass: 43, bass5: 50, chord: [60, 62, 65, 67] },     // G7sus4

  // --- Section A': Cats Arriving at the Counter (Bars 9-16) ---
  { bass: 48, bass5: 55, chord: [60, 64, 67, 71, 74] }, // Cmaj9
  { bass: 45, bass5: 52, chord: [61, 64, 67, 71] },     // A7(9)
  { bass: 50, bass5: 57, chord: [60, 64, 65, 69] },     // Dm9
  { bass: 43, bass5: 50, chord: [59, 62, 65, 69] },     // G13
  { bass: 52, bass5: 59, chord: [62, 64, 67, 71] },     // Em7
  { bass: 45, bass5: 52, chord: [60, 64, 67, 72] },     // Am7
  { bass: 50, bass5: 45, chord: [60, 64, 65, 69] },     // Dm9
  { bass: 41, bass5: 43, chord: [60, 62, 65, 68] },     // Fm6 -> G7 cozy turnaround

  // --- Section B: Afternoon Tea Bridge (Bars 17-24) ---
  { bass: 41, bass5: 48, chord: [60, 64, 67, 69] },     // Fmaj9
  { bass: 43, bass5: 50, chord: [62, 64, 67, 71] },     // G6
  { bass: 52, bass5: 59, chord: [62, 64, 67, 71] },     // Em7
  { bass: 45, bass5: 52, chord: [60, 64, 67, 71] },     // Am9
  { bass: 50, bass5: 57, chord: [60, 64, 65, 69] },     // Dm9
  { bass: 52, bass5: 47, chord: [59, 62, 64, 68] },     // E7
  { bass: 45, bass5: 52, chord: [60, 64, 67, 71] },     // Am9
  { bass: 48, bass5: 55, chord: [62, 64, 67, 70] },     // C9 (lifts into Chorus)

  // --- Section C: Golden Pastry Waltz & Gentle Resolve (Bars 25-32) ---
  { bass: 41, bass5: 48, chord: [60, 64, 67, 69] },     // Fmaj9
  { bass: 41, bass5: 48, chord: [60, 62, 65, 68] },     // Fm6 (sweet bittersweet lift)
  { bass: 52, bass5: 59, chord: [62, 64, 67, 71] },     // Em7
  { bass: 45, bass5: 52, chord: [61, 64, 67, 71] },     // A7(9)
  { bass: 50, bass5: 57, chord: [60, 64, 65, 69] },     // Dm9
  { bass: 43, bass5: 50, chord: [59, 62, 65, 69] },     // G13
  { bass: 48, bass5: 55, chord: [60, 64, 67, 71, 74] }, // Cmaj9 (home!)
  { bass: 50, bass5: 43, chord: [60, 62, 65, 69] },     // Dm7 -> G9sus4 breath before Bar 1
];

/**
 * 32 bars x 8 eighth-note steps = 256 steps of lyrical café melody (MIDI notes, 0 = rest).
 * Carefully phrased with breathing rests so it feels relaxing over long idle sessions.
 */
const BGM_MELODY_BARS = [
  // Section A (Bars 1-8)
  [76,  0, 74,  0, 72,  0,  0, 74],
  [76,  0, 79,  0, 74,  0,  0,  0],
  [72,  0, 74, 76, 79,  0, 76,  0],
  [74,  0,  0,  0, 71,  0,  0,  0],
  [72,  0, 69,  0, 72,  0, 76,  0],
  [74,  0, 71,  0, 72,  0,  0,  0],
  [69,  0, 72,  0, 74,  0, 76,  0],
  [74,  0,  0,  0,  0,  0, 71, 74],

  // Section A' (Bars 9-16)
  [76,  0, 79,  0, 83,  0, 79,  0],
  [81,  0, 79, 76, 73,  0,  0, 76],
  [77,  0, 76,  0, 74,  0, 72,  0],
  [74,  0, 79,  0,  0,  0, 76, 74],
  [71,  0, 74,  0, 76,  0, 79,  0],
  [76,  0, 72,  0, 74,  0, 76,  0],
  [74,  0, 72, 69, 72,  0,  0,  0],
  [72,  0, 74,  0, 71,  0,  0,  0],

  // Section B: Afternoon Tea Bridge (Bars 17-24)
  [81,  0,  0, 79, 76,  0, 72,  0],
  [74,  0, 76,  0, 79,  0,  0,  0],
  [83,  0, 81,  0, 79,  0, 76,  0],
  [79,  0, 76, 74, 72,  0,  0,  0],
  [74,  0, 76,  0, 77,  0, 76,  0],
  [76,  0, 74,  0, 71,  0,  0, 76],
  [79,  0, 76,  0, 74,  0, 72,  0],
  [74,  0, 76,  0, 79,  0, 81,  0],

  // Section C: Golden Pastry Waltz & Gentle Resolve (Bars 25-32)
  [84,  0, 83,  0, 81,  0, 79,  0],
  [80,  0, 79,  0, 77,  0, 74,  0],
  [79,  0, 76,  0, 74,  0, 71,  0],
  [76,  0, 73,  0, 76,  0, 79,  0],
  [81,  0, 79, 77, 76,  0, 74,  0],
  [74,  0, 76,  0, 79,  0, 74,  0],
  [76,  0, 72,  0,  0,  0, 74,  0],
  [72,  0,  0,  0,  0,  0,  0,  0],
];

const STEPS_PER_BAR = 8;
const TOTAL_STEPS = BGM_BARS.length * STEPS_PER_BAR; // 256 steps
const BASE_STEP_SEC = 0.268; // ~112 BPM eighth notes -> ~68.6s full cycle

/**
 * Per-Branch Theme acoustic presets (key transposition, warmth filter, lead timbre & swing).
 * 0: Strawberry Cream (C Major, warm Parisian café)
 * 1: Kyoto Matcha (D Major, calm woody zen pluck)
 * 2: Starlight Berry (Bb Major, dreamy celesta shimmer)
 * 3: Royal Honey (F Major, bright golden lounge)
 */
const THEME_MUSIC_PRESETS = [
  { transpose: 0,  cutoff: 2100, swing: 0.022, leadWave: /** @type {OscillatorType} */ ('triangle'), shimmer: 0.0055, tempoMult: 1.0 },
  { transpose: 2,  cutoff: 1850, swing: 0.014, leadWave: /** @type {OscillatorType} */ ('sine'),     shimmer: 0.0085, tempoMult: 1.03 },
  { transpose: -2, cutoff: 1700, swing: 0.025, leadWave: /** @type {OscillatorType} */ ('sine'),     shimmer: 0.0105, tempoMult: 1.04 },
  { transpose: 5,  cutoff: 2450, swing: 0.020, leadWave: /** @type {OscillatorType} */ ('triangle'), shimmer: 0.0075, tempoMult: 0.97 },
];

export class SoundSynth {
  constructor() {
    /** @type {AudioContext | null} */
    this._ctx = null;
    /** @type {GainNode | null} */
    this._bgmBus = null;
    /** @type {BiquadFilterNode | null} */
    this._bgmFilter = null;

    this.muted = false;
    this.bgmMuted = false;
    this.sfxVolume = 0.85;
    this.bgmVolume = 0.75;
    this._hidden = false;
    this._themeIndex = 0;
    this._isFever = false;
    /** @type {number | null} */
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._bgmCycle = 0;
    this._nextStepTime = 0;
  }

  /**
   * Synchronize BGM key, tone filter, and tempo with current Branch Theme & Fever mode.
   * @param {number} themeIndex
   * @param {boolean} isFever
   */
  setMusicMood(themeIndex, isFever) {
    const idx = ((Math.floor(themeIndex) % THEME_MUSIC_PRESETS.length) + THEME_MUSIC_PRESETS.length) % THEME_MUSIC_PRESETS.length;
    const feverBool = Boolean(isFever);
    if (this._themeIndex === idx && this._isFever === feverBool) return;
    this._themeIndex = idx;
    this._isFever = feverBool;

    if (this._ctx && this._bgmFilter) {
      const preset = THEME_MUSIC_PRESETS[this._themeIndex];
      const targetCutoff = preset.cutoff + (this._isFever ? 600 : 0);
      const now = this._ctx.currentTime;
      this._bgmFilter.frequency.cancelScheduledValues(now);
      this._bgmFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    }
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
        this._bgmFilter = this._ctx.createBiquadFilter();
        this._bgmFilter.type = 'lowpass';
        this._bgmFilter.frequency.value = 2100;
        this._bgmFilter.Q.value = 0.7;

        this._bgmBus = this._ctx.createGain();
        this._bgmBus.gain.value = this.bgmMuted ? 0.0001 : Math.max(0.0001, this.bgmVolume);

        this._bgmBus.connect(this._bgmFilter);
        this._bgmFilter.connect(this._ctx.destination);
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
    if (this._bgmTimer !== null || typeof window === 'undefined' || !this._ctx) return;
    this._nextStepTime = this._ctx.currentTime + 0.08;
    // Lookahead scheduler runs every 80ms and schedules 180ms ahead on AudioContext clock
    this._bgmTimer = window.setInterval(() => {
      if (this.bgmMuted || this._hidden || !this._ctx || this._ctx.state !== 'running') return;
      const now = this._ctx.currentTime;
      // Recover cleanly if tab was suspended or clock drifted
      if (this._nextStepTime < now - 0.25) {
        this._nextStepTime = now + 0.06;
      }
      while (this._nextStepTime < now + 0.18) {
        const preset = THEME_MUSIC_PRESETS[this._themeIndex] || THEME_MUSIC_PRESETS[0];
        const stepSec = BASE_STEP_SEC * preset.tempoMult * (this._isFever ? 0.88 : 1.0);
        // Subtle café jazz swing on off-beat eighth notes
        const swingOffset = (this._bgmStep % 2 === 1) ? preset.swing : 0;
        this._scheduleBgmStep(this._bgmStep, this._nextStepTime + swingOffset, stepSec, preset);
        this._nextStepTime += stepSec;
        this._bgmStep = (this._bgmStep + 1) % TOTAL_STEPS;
        if (this._bgmStep === 0) {
          this._bgmCycle += 1;
        }
      }
    }, 80);
  }

  /**
   * Schedule one eighth-note step of the 32-bar café BGM onto the Web Audio clock.
   * @param {number} step 0..255
   * @param {number} atTime AudioContext timestamp
   * @param {number} stepSec current eighth-note duration
   * @param {typeof THEME_MUSIC_PRESETS[number]} preset
   */
  _scheduleBgmStep(step, atTime, stepSec, preset) {
    if (!this._ctx || !this._bgmBus) return;
    const barIdx = Math.floor(step / STEPS_PER_BAR);
    const beatInBar = step % STEPS_PER_BAR;
    const bar = BGM_BARS[barIdx];
    const melodyRow = BGM_MELODY_BARS[barIdx];
    const tr = preset.transpose;

    const cycleMode = this._bgmCycle % 3;

    // 1. Warm upright bass (Beat 1 root, Beat 3 gentle fifth/passing tone)
    if (beatInBar === 0) {
      this._bgmNote(m2f(bar.bass + tr), atTime, stepSec * 3.6, 'sine', 0.055, 0.02);
    } else if (beatInBar === 4) {
      this._bgmNote(m2f(bar.bass5 + tr), atTime, stepSec * 3.0, 'sine', 0.042, 0.02);
    }

    // 2. Soft rolled Rhodes electric piano chords (Beat 1 lush roll, Beat 5 light comp)
    if (beatInBar === 0) {
      bar.chord.forEach((midi, idx) => {
        const strum = idx * 0.024;
        this._bgmNote(m2f(midi + tr), atTime + strum, stepSec * 5.2, 'sine', 0.017, 0.025);
        this._bgmNote(m2f(midi + tr), atTime + strum, stepSec * 2.4, 'triangle', 0.007, 0.015);
      });
    } else if (beatInBar === 5) {
      // Gentle bossa-style offbeat chord touch
      bar.chord.slice(0, 3).forEach((midi, idx) => {
        this._bgmNote(m2f(midi + tr), atTime + idx * 0.016, stepSec * 2.1, 'sine', 0.011, 0.02);
      });
    } else if (cycleMode === 1 && beatInBar === 3) {
      // Cycle 1 variation: delicate acoustic harp-like inner chord pluck on beat 3
      const midNote = bar.chord[Math.min(2, bar.chord.length - 1)];
      this._bgmNote(m2f(midNote + tr + 12), atTime, stepSec * 1.9, 'sine', 0.009, 0.012);
    }

    // Subtle soft shaker / bossa brush pulse during Fever Time OR Cycle 2 lounge groove
    if ((this._isFever || cycleMode === 2) && (beatInBar === 2 || beatInBar === 6)) {
      this._bgmNote(m2f(96 + tr), atTime, 0.042, 'triangle', this._isFever ? 0.009 : 0.0045, 0.004);
    }

    // 3. Lyrical music-box / celesta melody
    const midiNote = melodyRow[beatInBar];
    if (midiNote > 0) {
      // Check how many rests follow this note to shape natural legato sustain
      let sustainSteps = 1;
      for (let k = beatInBar + 1; k < STEPS_PER_BAR; k++) {
        if (melodyRow[k] === 0) sustainSteps++;
        else break;
      }
      const dur = Math.min(stepSec * (sustainSteps + 0.45), 1.45);
      const freq = m2f(midiNote + tr);
      this._bgmNote(freq, atTime, dur, preset.leadWave, 0.026, 0.014);
      // Warm bell overtone shimmer
      this._bgmNote(freq * 2, atTime, dur * 0.45, 'sine', preset.shimmer, 0.01);

      // Cycle 1 or Fever: delicate upper-octave music-box sparkle on Bridge/Chorus downbeats
      if ((cycleMode === 1 || this._isFever) && beatInBar === 0 && barIdx >= 16) {
        this._bgmNote(m2f(midiNote + tr + 12), atTime + 0.03, dur * 0.65, 'sine', 0.0085, 0.015);
      }
      // Cycle 2: soft warm lower-sixth harmony on long Chorus notes for lush 3.4-min evolution!
      if (cycleMode === 2 && sustainSteps >= 2 && barIdx >= 24) {
        this._bgmNote(m2f(midiNote + tr - 4), atTime + 0.018, dur * 0.85, 'sine', 0.011, 0.02);
      }
    }
  }

  /**
   * Schedule a warm note routed through the filtered BGM bus.
   * @param {number} freq
   * @param {number} startTime
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} volume
   * @param {number} attack
   */
  _bgmNote(freq, startTime, duration, type, volume, attack = 0.018) {
    if (!this._ctx || !this._bgmBus) return;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this._bgmBus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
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
        this._nextStepTime = this._ctx.currentTime + 0.08;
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
   * Smooth click-free BGM mute/unmute fade.
   * @param {boolean} bgmMuted
   */
  setBgmMuted(bgmMuted) {
    this.bgmMuted = bgmMuted;
    if (this._ctx && this._bgmBus) {
      const now = this._ctx.currentTime;
      const target = bgmMuted ? 0.0001 : Math.max(0.0001, this.bgmVolume);
      this._bgmBus.gain.cancelScheduledValues(now);
      this._bgmBus.gain.setValueAtTime(Math.max(0.0001, this._bgmBus.gain.value), now);
      this._bgmBus.gain.linearRampToValueAtTime(target, now + 0.08);
    }
    if (!bgmMuted) {
      this.unlock();
      if (this._ctx) this._nextStepTime = this._ctx.currentTime + 0.08;
    } else if (this._ctx && this.muted && this.bgmMuted) {
      window.setTimeout(() => {
        if (this._ctx && this.muted && this.bgmMuted) {
          this._ctx.suspend().catch(() => {});
        }
      }, 100);
    }
  }

  /**
   * @param {number} volume 0..1
   */
  setSfxVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  /**
   * Smoothly scale live BGM bus volume (0..1).
   * @param {number} volume 0..1
   */
  setBgmVolume(volume) {
    this.bgmVolume = Math.max(0, Math.min(1, volume));
    if (this._ctx && this._bgmBus && !this.bgmMuted) {
      const now = this._ctx.currentTime;
      this._bgmBus.gain.cancelScheduledValues(now);
      this._bgmBus.gain.setTargetAtTime(Math.max(0.0001, this.bgmVolume), now, 0.05);
    }
  }

  /**
   * Low-level SFX tone routed directly to destination.
   * @param {number} freq
   * @param {number} duration
   * @param {OscillatorType} type
   * @param {number} volume
   * @param {number} [delay]
   * @param {number} [slideToFreq]
   */
  _rawTone(freq, duration, type = 'sine', volume = 0.1, delay = 0, slideToFreq) {
    if (!this._ctx || this._hidden || this.sfxVolume <= 0.001) return;
    const scaledVol = Math.max(0.0002, volume * this.sfxVolume);
    const now = this._ctx.currentTime + delay;
    const osc = this._ctx.createOscillator();
    const gain = this._ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.015);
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

  /**
   * @param {number} [heat] 0..1 oven heat streak raises pitch subtly
   */
  playOvenTap(heat = 0) {
    const mult = 1 + Math.max(0, Math.min(1, heat)) * 0.32;
    this._tone(320 * mult, 0.08, 'triangle', 0.1, 0, 440 * mult);
  }

  playSpawn() {
    this._tone(420, 0.11, 'sine', 0.09, 0, 620);
  }

  playCritBake() {
    this._tone(659.25, 0.12, 'triangle', 0.13, 0);
    this._tone(987.77, 0.15, 'sine', 0.12, 0.05);
    this._tone(1318.51, 0.24, 'sine', 0.13, 0.1);
  }

  /**
   * Rising marimba-like chime scaled by tier & combo.
   * @param {number} tier
   * @param {number} combo
   */
  playMerge(tier, combo = 1) {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, tier - 2 + Math.min(5, combo - 1)));
    const base = PENTATONIC_HZ[idx];
    this._tone(base, 0.18, 'triangle', 0.14, 0);
    this._tone(base * 1.5, 0.22, 'sine', 0.09, 0.045);
    if (combo >= 3) {
      this._tone(base * 2, 0.24, 'sine', 0.07, 0.085);
    }
  }

  /**
   * Celebratory chord arpeggio on combo milestones (x3, x5, x8, x10).
   * @param {number} combo
   */
  playComboMilestone(combo) {
    const shift = combo >= 8 ? 1.25 : combo >= 5 ? 1.12 : 1.0;
    const notes = [659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      this._tone(n * shift, 0.22, 'sine', 0.08, i * 0.04);
    });
  }

  /**
   * @param {number} [serviceStreak] 1..5 gently lifts chime pitch on hot order streaks
   */
  playOrderDelivered(serviceStreak = 1) {
    const lift = 1 + Math.min(4, Math.max(0, serviceStreak - 1)) * 0.06;
    this._tone(587.33 * lift, 0.14, 'triangle', 0.13, 0);
    this._tone(783.99 * lift, 0.14, 'triangle', 0.13, 0.07);
    this._tone(1046.50 * lift, 0.28, 'sine', 0.14, 0.14);
  }

  playDecorUnlock() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.51];
    notes.forEach((n, i) => {
      this._tone(n, 0.28, 'sine', 0.11, i * 0.055);
    });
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

  playEventFanfare() {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((n, i) => {
      this._tone(n, 0.26, 'triangle', 0.11, i * 0.055);
    });
  }

  playBadgeUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1567.98];
    notes.forEach((n, i) => {
      this._tone(n, 0.24, 'sine', 0.1, i * 0.05);
    });
  }

  playBalloonPop() {
    this._tone(580, 0.06, 'sine', 0.14, 0, 1280);
    this._tone(880, 0.16, 'triangle', 0.12, 0.05);
    this._tone(1318.51, 0.25, 'sine', 0.12, 0.11);
  }

  playWheelTick() {
    this._tone(720, 0.032, 'triangle', 0.085, 0, 520);
  }

  playWheelWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((n, i) => {
      this._tone(n, 0.28, 'triangle', 0.12, i * 0.055);
    });
  }

  playCatPurr() {
    this._tone(520, 0.09, 'sine', 0.09, 0, 740);
    this._tone(680, 0.12, 'triangle', 0.08, 0.06, 880);
  }

  playWindChime() {
    const notes = [1318.51, 1567.98, 2093.0];
    notes.forEach((n, i) => {
      this._tone(n, 0.34, 'sine', 0.065, i * 0.05);
    });
  }

  playError() {
    this._tone(210, 0.12, 'sine', 0.08, 0, 160);
  }
}
