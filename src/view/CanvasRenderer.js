// @ts-check
/**
 * High-DPR responsive Canvas 2D renderer for Whisker Bakery.
 * Renders:
 *  - Cozy bakery awning & counter with animated Cat Customers + speech bubbles
 *  - 4x4 pastry tray with spring animations, matching-tier halos & tutorial hand
 *  - Interactive Magic Oven bar with glowing progress & steam puffs
 *  - Particles & floating reward/combo text
 */

import { BOARD_COLS, BOARD_ROWS, BOARD_SIZE, getDessert, getSpawnTier } from '../core/config.js';
import { formatCoins, t } from '../core/i18n.js';
import { drawCatCustomer, drawDessert, drawStar, roundRectPath } from './ProceduralArt.js';

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 * @typedef {{
 *   width: number,
 *   height: number,
 *   counterRect: Rect,
 *   orderRects: { orderId: string, rect: Rect, catX: number, catY: number }[],
 *   boardRect: Rect,
 *   cellRects: Rect[],
 *   cellSize: number,
 *   ovenRect: Rect
 * }} StageLayout
 */

export class CanvasRenderer {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../core/GameEngine.js').GameEngine} engine
   */
  constructor(canvas, engine) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.engine = engine;

    this.width = 480;
    this.height = 680;
    this.dpr = 1;
    this.time = 0;

    /** @type {StageLayout} */
    this.layout = this._computeLayout(this.width, this.height);

    // Visual animation states
    /** @type {number[]} */
    this.cellScale = new Array(BOARD_SIZE).fill(1);
    this.ovenScale = 1;
    this.ovenShake = 0;

    /** @type {{ x: number, y: number, vx: number, vy: number, life: number, maxLife: number, size: number, color: string, kind: 'circle' | 'star' }[]} */
    this.particles = [];
    /** @type {{ x: number, y: number, text: string, color: string, life: number, maxLife: number, scale: number }[]} */
    this.floaters = [];

    // Active drag state provided by InputController
    /** @type {{ cellIdx: number, tier: number, x: number, y: number, hoverCell: number, hoverOrderId: string | null } | null} */
    this.dragState = null;

    this._bindEngineEvents();
  }

  _bindEngineEvents() {
    this.engine.on('spawn', ({ index }) => {
      this.cellScale[index] = 0.25;
      const cell = this.layout.cellRects[index];
      if (cell) {
        this.spawnParticles(cell.x + cell.w / 2, cell.y + cell.h / 2, '#FFF1D0', 8, 'circle');
      }
      this.ovenScale = 1.12;
    });

    this.engine.on('ovenTap', () => {
      this.ovenScale = 0.9;
      const o = this.layout.ovenRect;
      this.spawnParticles(o.x + o.w * 0.22, o.y + o.h * 0.2, '#FFFFFF', 4, 'circle');
    });

    this.engine.on('boardFull', () => {
      this.ovenShake = 0.32;
      const o = this.layout.ovenRect;
      this.spawnFloater(
        o.x + o.w / 2,
        o.y - 8,
        t(this.engine.state.locale, 'boardFull'),
        '#E63946',
        1.0
      );
    });

    this.engine.on('move', ({ toIdx }) => {
      this.cellScale[toIdx] = 1.15;
    });

    this.engine.on('swap', ({ fromIdx, toIdx }) => {
      this.cellScale[fromIdx] = 1.12;
      this.cellScale[toIdx] = 1.12;
    });

    this.engine.on('merge', ({ toIdx, tier, combo, bonusCoins, isNewDiscovery }) => {
      this.cellScale[toIdx] = 1.42;
      const cell = this.layout.cellRects[toIdx];
      if (!cell) return;
      const cx = cell.x + cell.w / 2;
      const cy = cell.y + cell.h / 2;
      const dessert = getDessert(tier);
      this.spawnParticles(cx, cy, dessert.primary, 14, 'star');
      this.spawnParticles(cx, cy, '#FFD166', 10, 'circle');
      this.spawnFloater(cx, cy - cell.h * 0.25, `+${formatCoins(bonusCoins)}`, '#F4A261', 1.15);
      if (combo >= 2) {
        this.spawnFloater(
          cx,
          cy - cell.h * 0.55,
          `${t(this.engine.state.locale, 'combo')} ×${combo}!`,
          '#FF5C8A',
          1.25
        );
      }
      if (isNewDiscovery) {
        this.spawnParticles(cx, cy, '#FFD700', 20, 'star');
      }
    });

    this.engine.on('orderDelivered', ({ order, reward }) => {
      const target = this.layout.orderRects.find((o) => o.orderId === order.id);
      const cx = target ? target.rect.x + target.rect.w / 2 : this.width / 2;
      const cy = target ? target.rect.y + target.rect.h / 2 : this.layout.counterRect.y + 40;
      this.spawnParticles(cx, cy, '#FFD166', 18, 'star');
      this.spawnParticles(cx, cy, '#6BBF59', 10, 'circle');
      this.spawnFloater(cx, cy - 10, `+${formatCoins(reward)} G`, '#E09F1F', 1.35);
    });

    this.engine.on('feverStart', () => {
      this.spawnParticles(this.width / 2, this.height * 0.3, '#FFD700', 28, 'star');
      this.spawnFloater(
        this.width / 2,
        this.layout.boardRect.y + 10,
        t(this.engine.state.locale, 'feverActive'),
        '#FF5C8A',
        1.5
      );
    });

    this.engine.on('incomePulse', () => {
      // Gently float a tiny coin sparkle from one random occupied cell
      const occupied = [];
      for (let i = 0; i < BOARD_SIZE; i++) {
        if (this.engine.state.board[i]) occupied.push(i);
      }
      if (occupied.length === 0) return;
      const pick = occupied[Math.floor(Math.random() * occupied.length)];
      const item = this.engine.state.board[pick];
      const cell = this.layout.cellRects[pick];
      if (item && cell) {
        const gain = getDessert(item.tier).incomePerSec * this.engine.getTotalMultiplier();
        this.spawnFloater(
          cell.x + cell.w * 0.5,
          cell.y + cell.h * 0.18,
          `+${formatCoins(gain)}`,
          '#D98A16',
          0.78
        );
      }
    });
  }

  /**
   * Resize backing store for crisp high-DPI rendering.
   * @param {number} cssWidth
   * @param {number} cssHeight
   */
  resize(cssWidth, cssHeight) {
    this.width = Math.max(300, Math.floor(cssWidth));
    this.height = Math.max(420, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.layout = this._computeLayout(this.width, this.height);
  }

  /**
   * Compute non-overlapping responsive stage geometry.
   * @param {number} w
   * @param {number} h
   * @returns {StageLayout}
   */
  _computeLayout(w, h) {
    const pad = Math.max(10, Math.min(18, w * 0.032));
    const awningH = Math.max(24, Math.min(34, h * 0.048));
    const counterH = Math.max(96, Math.min(132, h * 0.21));
    const ovenH = Math.max(66, Math.min(86, h * 0.135));
    const gap = Math.max(10, Math.min(16, h * 0.02));

    const counterRect = {
      x: pad,
      y: awningH + 6,
      w: w - pad * 2,
      h: counterH,
    };

    const availBoardH = Math.max(180, h - (counterRect.y + counterRect.h) - ovenH - gap * 2 - pad);
    const availBoardW = w - pad * 2;
    const boardSide = Math.min(availBoardW, availBoardH);
    const boardX = (w - boardSide) / 2;
    const boardY = counterRect.y + counterRect.h + gap + (availBoardH - boardSide) / 2;
    const boardRect = { x: boardX, y: boardY, w: boardSide, h: boardSide };

    const innerPad = Math.max(8, boardSide * 0.032);
    const cellGap = Math.max(6, boardSide * 0.022);
    const cellSize = (boardSide - innerPad * 2 - cellGap * (BOARD_COLS - 1)) / BOARD_COLS;

    /** @type {Rect[]} */
    const cellRects = [];
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        cellRects.push({
          x: boardRect.x + innerPad + col * (cellSize + cellGap),
          y: boardRect.y + innerPad + row * (cellSize + cellGap),
          w: cellSize,
          h: cellSize,
        });
      }
    }

    const ovenW = Math.min(boardSide, w - pad * 2);
    const ovenRect = {
      x: (w - ovenW) / 2,
      y: h - ovenH - pad,
      w: ovenW,
      h: ovenH,
    };

    // Order cards inside counterRect
    const orders = this.engine.state.orders;
    /** @type {StageLayout['orderRects']} */
    const orderRects = [];
    const slotCount = 2;
    const slotGap = 10;
    const slotW = (counterRect.w - slotGap * (slotCount + 1)) / slotCount;
    const slotH = counterRect.h - 14;
    for (let i = 0; i < orders.length; i++) {
      const ox = counterRect.x + slotGap + i * (slotW + slotGap);
      const oy = counterRect.y + 7;
      orderRects.push({
        orderId: orders[i].id,
        rect: { x: ox, y: oy, w: slotW, h: slotH },
        catX: ox + Math.min(44, slotW * 0.25),
        catY: oy + slotH * 0.56,
      });
    }

    return {
      width: w,
      height: h,
      counterRect,
      orderRects,
      boardRect,
      cellRects,
      cellSize,
      ovenRect,
    };
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} count
   * @param {'circle' | 'star'} kind
   */
  spawnParticles(x, y, color, count, kind) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 3.5 + Math.random() * 4.5,
        color,
        kind,
      });
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} text
   * @param {string} color
   * @param {number} scale
   */
  spawnFloater(x, y, text, color, scale = 1) {
    this.floaters.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 0.95,
      scale,
    });
  }

  /**
   * Step visual animations and draw one full frame.
   * @param {number} dtSec
   */
  render(dtSec) {
    this.time += dtSec;
    // Keep orderRects synced with live orders
    this.layout = this._computeLayout(this.width, this.height);

    // Relax spring scales
    for (let i = 0; i < BOARD_SIZE; i++) {
      this.cellScale[i] += (1 - this.cellScale[i]) * Math.min(1, dtSec * 13);
    }
    this.ovenScale += (1 - this.ovenScale) * Math.min(1, dtSec * 14);
    if (this.ovenShake > 0) this.ovenShake = Math.max(0, this.ovenShake - dtSec);

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 260 * dtSec;
    }

    // Update floating text
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life += dtSec;
      if (f.life >= f.maxLife) {
        this.floaters.splice(i, 1);
        continue;
      }
      f.y -= 42 * dtSec;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this._drawBackground(ctx);
    this._drawCounterAndOrders(ctx);
    this._drawBoard(ctx);
    this._drawTutorialHint(ctx);
    this._drawOvenBar(ctx);
    this._drawDraggedItem(ctx);
    this._drawParticlesAndFloaters(ctx);

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawBackground(ctx) {
    const isFever = this.engine.state.feverRemainingSec > 0;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    if (isFever) {
      grad.addColorStop(0, '#FFF1C9');
      grad.addColorStop(1, '#FFE3B3');
    } else {
      grad.addColorStop(0, '#FFF9F0');
      grad.addColorStop(1, '#FDECD8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Cozy bakery striped awning across top
    const awningH = this.layout.counterRect.y - 6;
    const stripeW = 34;
    const count = Math.ceil(this.width / stripeW) + 1;
    for (let i = 0; i < count; i++) {
      const sx = i * stripeW;
      ctx.fillStyle = i % 2 === 0 ? (isFever ? '#FFB703' : '#FF8FA3') : '#FFFDF9';
      ctx.beginPath();
      ctx.rect(sx, 0, stripeW, awningH - 6);
      ctx.arc(sx + stripeW / 2, awningH - 6, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Fever subtle border glow
    if (isFever) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 183, 3, ${0.45 + Math.sin(this.time * 8) * 0.25})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, this.width - 6, this.height - 6);
      ctx.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawCounterAndOrders(ctx) {
    const { counterRect, orderRects } = this.layout;
    const locale = this.engine.state.locale;

    // Wooden bakery counter shelf
    ctx.save();
    roundRectPath(ctx, counterRect.x, counterRect.y, counterRect.w, counterRect.h, 16);
    ctx.fillStyle = '#F6DFC2';
    ctx.fill();
    ctx.strokeStyle = '#D9B186';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw each active cat customer order card
    for (let i = 0; i < this.engine.state.orders.length; i++) {
      const order = this.engine.state.orders[i];
      const slot = orderRects[i];
      if (!slot) continue;
      const { rect, catX, catY } = slot;

      const hasMatchingOnBoard = this.engine.state.board.some((it) => it && it.tier === order.targetTier);
      const isDragMatch = Boolean(this.dragState && this.dragState.tier === order.targetTier);
      const isDragHover = Boolean(this.dragState && this.dragState.hoverOrderId === order.id && isDragMatch);

      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 13);
      ctx.fillStyle = isDragHover ? '#E6F9E6' : hasMatchingOnBoard ? '#FFFDF5' : '#FFF8EE';
      ctx.fill();
      ctx.lineWidth = isDragHover ? 3.5 : hasMatchingOnBoard ? 2.8 : 1.8;
      ctx.strokeStyle = isDragHover ? '#38B000' : hasMatchingOnBoard ? '#6BBF59' : '#E2C29F';
      ctx.stroke();

      // Cat customer avatar
      const isNarrowCard = rect.w < 195;
      const catR = Math.min(rect.h * 0.31, rect.w * (isNarrowCard ? 0.135 : 0.16), 26);
      drawCatCustomer(ctx, order.catVariant, catX, catY, catR, this.time, hasMatchingOnBoard || isDragMatch);

      // Desired dessert speech bubble
      const bubbleX = catX + catR + (isNarrowCard ? 6 : 10);
      const bubbleW = rect.x + rect.w - bubbleX - (isNarrowCard ? 6 : 8);
      const bubbleH = rect.h - 16;
      const bubbleY = rect.y + 8;

      roundRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#EAD2B7';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const dessertR = Math.min(bubbleH * 0.34, bubbleW * (isNarrowCard ? 0.2 : 0.24), 22);
      drawDessert(ctx, order.targetTier, bubbleX + dessertR + 6, bubbleY + bubbleH * 0.5, dessertR, {
        showBadge: true,
        time: this.time,
      });

      // Reward text & Serve badge
      const textX = bubbleX + dessertR * 2 + (isNarrowCard ? 10 : 14);
      const maxTextW = Math.max(24, bubbleX + bubbleW - textX - 6);
      const reward = this.engine.getOrderReward(order);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#5C3D2E';
      ctx.font = `800 ${Math.max(11, Math.min(15, bubbleH * 0.22))}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(`+${formatCoins(reward)}`, textX, bubbleY + bubbleH * 0.34, maxTextW);

      if (hasMatchingOnBoard) {
        const badgeText = isDragMatch ? t(locale, 'dropToServe') : t(locale, 'tapToServe');
        const pillW = Math.min(bubbleX + bubbleW - textX - 4, 68);
        roundRectPath(ctx, textX - 2, bubbleY + bubbleH * 0.54, pillW, 20, 10);
        ctx.fillStyle = '#52B788';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, textX - 2 + pillW / 2, bubbleY + bubbleH * 0.54 + 10.5);
      } else {
        const dName = locale === 'zh' ? getDessert(order.targetTier).zh : getDessert(order.targetTier).en;
        ctx.fillStyle = '#9C7B63';
        ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
        const maxW = Math.max(24, bubbleX + bubbleW - textX - 6);
        let clipped = dName;
        if (ctx.measureText(clipped).width > maxW) {
          while (clipped.length > 1 && ctx.measureText(clipped + '…').width > maxW) {
            clipped = clipped.slice(0, -1);
          }
          clipped += '…';
        }
        ctx.fillText(clipped, textX, bubbleY + bubbleH * 0.68);
      }
    }

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawBoard(ctx) {
    const { boardRect, cellRects, cellSize } = this.layout;

    // Bakery pastry tray container
    ctx.save();
    roundRectPath(ctx, boardRect.x, boardRect.y, boardRect.w, boardRect.h, 20);
    ctx.fillStyle = '#EAD2B7';
    ctx.fill();
    ctx.strokeStyle = '#C99E72';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner grid cells
    for (let i = 0; i < BOARD_SIZE; i++) {
      const cell = cellRects[i];
      const item = this.engine.state.board[i];
      const isSource = Boolean(this.dragState && this.dragState.cellIdx === i);
      const isMergeTarget = Boolean(
        this.dragState &&
        !isSource &&
        item &&
        item.tier === this.dragState.tier &&
        item.tier < 12
      );
      const isHovered = Boolean(this.dragState && this.dragState.hoverCell === i && !isSource);

      roundRectPath(ctx, cell.x, cell.y, cell.w, cell.h, 14);
      if (isHovered && isMergeTarget) {
        ctx.fillStyle = '#FFF3B0';
      } else if (isMergeTarget) {
        ctx.fillStyle = '#FFF8D6';
      } else if (isHovered) {
        ctx.fillStyle = '#FFFDF8';
      } else {
        ctx.fillStyle = '#FFF7EB';
      }
      ctx.fill();

      // Cell border / golden pulsing halo on mergeable matches
      if (isMergeTarget) {
        const glow = 0.55 + Math.sin(this.time * 10) * 0.35;
        ctx.strokeStyle = `rgba(255, 168, 0, ${glow})`;
        ctx.lineWidth = 3.2;
      } else {
        ctx.strokeStyle = '#DFC19E';
        ctx.lineWidth = 1.6;
      }
      ctx.stroke();

      // Draw dessert inside cell (dimmed if currently being dragged)
      if (item) {
        ctx.save();
        if (isSource) ctx.globalAlpha = 0.28;
        const cx = cell.x + cell.w / 2;
        const cy = cell.y + cell.h / 2;
        const sc = this.cellScale[i];
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        drawDessert(ctx, item.tier, 0, 0, cellSize * 0.4, {
          showBadge: true,
          time: this.time,
        });
        ctx.restore();
      }
    }

    ctx.restore();
  }

  /**
   * Show animated bouncing merge hint until player performs their first merge.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawTutorialHint(ctx) {
    if (this.engine.state.mergesCompleted > 0 || this.dragState) return;
    // Find first pair of identical items
    let idxA = -1;
    let idxB = -1;
    for (let i = 0; i < BOARD_SIZE; i++) {
      const a = this.engine.state.board[i];
      if (!a) continue;
      for (let j = i + 1; j < BOARD_SIZE; j++) {
        const b = this.engine.state.board[j];
        if (b && b.tier === a.tier) {
          idxA = i;
          idxB = j;
          break;
        }
      }
      if (idxA >= 0) break;
    }
    if (idxA < 0 || idxB < 0) return;

    const cA = this.layout.cellRects[idxA];
    const cB = this.layout.cellRects[idxB];
    const ax = cA.x + cA.w / 2;
    const ay = cA.y + cA.h / 2;
    const bx = cB.x + cB.w / 2;
    const by = cB.y + cB.h / 2;

    const phase = (this.time * 0.85) % 1;
    const ease = phase < 0.7 ? phase / 0.7 : 1;
    const hx = ax + (bx - ax) * ease;
    const hy = ay + (by - ay) * ease + 16;

    ctx.save();
    // Dashed guiding line
    ctx.strokeStyle = 'rgba(255, 117, 143, 0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pointer hand emoji bubble
    ctx.font = '26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👆', hx, hy);

    // Short banner under cells
    const hintText = t(this.engine.state.locale, 'tutorialHint');
    ctx.font = '700 13px system-ui, -apple-system, sans-serif';
    const tw = ctx.measureText(hintText).width + 24;
    const tx = this.layout.boardRect.x + this.layout.boardRect.w / 2;
    const ty = this.layout.boardRect.y + this.layout.boardRect.h - 14;
    roundRectPath(ctx, tx - tw / 2, ty - 14, tw, 26, 13);
    ctx.fillStyle = 'rgba(92, 61, 46, 0.88)';
    ctx.fill();
    ctx.fillStyle = '#FFF8F0';
    ctx.fillText(hintText, tx, ty - 1);
    ctx.restore();
  }

  /**
   * Interactive Magic Oven action bar at bottom of Canvas.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawOvenBar(ctx) {
    const o = this.layout.ovenRect;
    const locale = this.engine.state.locale;
    const progress = this.engine.getOvenProgress();
    const isFull = this.engine.getEmptyIndices().length === 0;
    const spawnTier = getSpawnTier(this.engine.state.upgrades.baseTier);

    const shakeX = this.ovenShake > 0 ? Math.sin(this.time * 55) * 6 * (this.ovenShake / 0.32) : 0;

    ctx.save();
    ctx.translate(o.x + o.w / 2 + shakeX, o.y + o.h / 2);
    ctx.scale(this.ovenScale, this.ovenScale);
    ctx.translate(-o.w / 2, -o.h / 2);

    // 3D button base shadow
    roundRectPath(ctx, 0, 4, o.w, o.h, 18);
    ctx.fillStyle = isFull ? '#B96A6A' : '#C96839';
    ctx.fill();

    // Button surface
    roundRectPath(ctx, 0, 0, o.w, o.h - 4, 18);
    const btnGrad = ctx.createLinearGradient(0, 0, 0, o.h);
    if (isFull) {
      btnGrad.addColorStop(0, '#E89B9B');
      btnGrad.addColorStop(1, '#D97B7B');
    } else {
      btnGrad.addColorStop(0, '#FFAE6D');
      btnGrad.addColorStop(1, '#F28444');
    }
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Preview of next baked dessert on the left
    const iconR = Math.min(24, (o.h - 14) * 0.44);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.9)';
    ctx.beginPath();
    ctx.arc(o.h * 0.56, (o.h - 4) / 2, iconR + 5, 0, Math.PI * 2);
    ctx.fill();
    drawDessert(ctx, spawnTier, o.h * 0.56, (o.h - 4) / 2, iconR * 0.92, { showBadge: true, time: this.time });

    // Label + progress bar on the right
    const leftX = o.h + 12;
    const barW = o.w - leftX - 18;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.max(14, Math.min(18, o.h * 0.25))}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const label = isFull ? t(locale, 'boardFull') : `🔥 ${t(locale, 'ovenTap')}`;
    ctx.fillText(label, leftX, o.h * 0.32);

    // Baking progress bar
    const barY = o.h * 0.58;
    const barH = 12;
    roundRectPath(ctx, leftX, barY, barW, barH, 6);
    ctx.fillStyle = 'rgba(92, 61, 46, 0.35)';
    ctx.fill();

    if (progress > 0.01) {
      roundRectPath(ctx, leftX, barY, Math.max(10, barW * progress), barH, 6);
      ctx.fillStyle = isFull ? '#FFD6A5' : '#FFF3B0';
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * Draw currently dragged dessert floating under pointer.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawDraggedItem(ctx) {
    if (!this.dragState) return;
    ctx.save();
    ctx.shadowColor = 'rgba(92, 61, 46, 0.28)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    drawDessert(
      ctx,
      this.dragState.tier,
      this.dragState.x,
      this.dragState.y,
      this.layout.cellSize * 0.45,
      { showBadge: true, time: this.time }
    );
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawParticlesAndFloaters(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'star') {
        drawStar(ctx, p.x, p.y, p.size * 1.15, p.color, '#5C3D2E');
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const f of this.floaters) {
      const alpha = Math.max(0, 1 - Math.pow(f.life / f.maxLife, 1.8));
      ctx.save();
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(16 * f.scale);
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }
}
