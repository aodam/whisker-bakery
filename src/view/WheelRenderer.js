// @ts-check
/**
 * Pure Canvas 2D animated Lucky Paw Pastry Wheel renderer (v2.4).
 * Smooth cubic-out spin physics with peg-tick callbacks & cozy bakery styling.
 */

import { WHEEL_SLICES } from '../core/config.js';

export class WheelRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onPegTick?: () => void }} [hooks]
   */
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for wheel');
    this.ctx = ctx;
    this.hooks = hooks;

    this.angle = 0; // radians
    this._spinning = false;
    this._raf = 0;
    this._locale = /** @type {'en' | 'zh'} */ ('en');
    this.draw('en');
  }

  isSpinning() {
    return this._spinning;
  }

  /**
   * Animate the wheel smoothly to land squarely on `targetIndex` (0..WHEEL_SLICES.length-1).
   * @param {number} targetIndex
   * @param {'en' | 'zh'} locale
   * @returns {Promise<void>}
   */
  spinTo(targetIndex, locale) {
    this._locale = locale;
    if (this._spinning) return Promise.resolve();
    this._spinning = true;

    const n = WHEEL_SLICES.length;
    const sliceArc = (Math.PI * 2) / n;
    // Top pointer sits at -PI/2. Slice i center is at angle + (i + 0.5) * sliceArc.
    // We want (finalAngle + (targetIndex + 0.5) * sliceArc) ≡ -PI/2 (mod 2PI).
    const desiredMod = ((-Math.PI / 2 - (targetIndex + 0.5) * sliceArc) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const currentMod = ((this.angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = desiredMod - currentMod;
    if (delta < 0) delta += Math.PI * 2;
    const fullSpins = 5 * Math.PI * 2;
    const startAngle = this.angle;
    const targetAngle = startAngle + fullSpins + delta;
    const durationMs = 3100;
    const startMs = performance.now();
    let lastPegIdx = Math.floor(startAngle / sliceArc);

    return new Promise((resolve) => {
      const step = (/** @type {number} */ nowMs) => {
        const t = Math.min(1, (nowMs - startMs) / durationMs);
        // Smooth quartic ease-out for classic prize-wheel deceleration suspense
        const ease = 1 - Math.pow(1 - t, 4);
        this.angle = startAngle + (targetAngle - startAngle) * ease;

        const pegIdx = Math.floor(this.angle / sliceArc);
        if (pegIdx !== lastPegIdx) {
          lastPegIdx = pegIdx;
          this.hooks.onPegTick?.();
        }

        this.draw(this._locale);
        if (t < 1) {
          this._raf = requestAnimationFrame(step);
        } else {
          this.angle = targetAngle % (Math.PI * 2);
          this._spinning = false;
          this.draw(this._locale);
          resolve();
        }
      };
      this._raf = requestAnimationFrame(step);
    });
  }

  /**
   * @param {'en' | 'zh'} locale
   */
  draw(locale = this._locale) {
    this._locale = locale;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2 + 8;
    const r = Math.min(w, h) * 0.42;
    const n = WHEEL_SLICES.length;
    const sliceArc = (Math.PI * 2) / n;

    ctx.clearRect(0, 0, w, h);

    // Outer wooden bakery rim shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 4, r + 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(74, 44, 29, 0.22)';
    ctx.fill();

    // Wooden rim
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#D99B52';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Rotating slices
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.angle);

    for (let i = 0; i < n; i++) {
      const s = WHEEL_SLICES[i];
      const a0 = i * sliceArc;
      const a1 = a0 + sliceArc;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = '#5C3D2E';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Label + icon along slice midpoint
      ctx.save();
      ctx.rotate(a0 + sliceArc / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText(s.icon, r * 0.64, -10);
      ctx.fillStyle = '#4A2C1D';
      ctx.font = '800 12.5px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillText(locale === 'zh' ? s.zh : s.en, r * 0.56, 12, r * 0.54);
      ctx.restore();

      // Golden rim peg at slice boundary
      const px = Math.cos(a0) * (r + 5);
      const py = Math.sin(a0) * (r + 5);
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#FFF3B0';
      ctx.fill();
      ctx.strokeStyle = '#5C3D2E';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Center paw hub
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF8EE';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.font = '20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🐾', 0, 1);

    ctx.restore();

    // Top Pointer Arrow (fixed at 12 o'clock)
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 8);
    ctx.lineTo(cx - 14, cy - r - 20);
    ctx.lineTo(cx + 14, cy - r - 20);
    ctx.closePath();
    ctx.fillStyle = '#FF5C8A';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.restore();
  }
}
