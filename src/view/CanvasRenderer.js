// @ts-check
/**
 * High-DPR responsive Canvas 2D renderer for Whisker Bakery (v1.2).
 * Renders:
 *  - Dynamic Branch Theme palette (Strawberry / Matcha / Starlight / Honey)
 *  - Animated Cat Customers + VIP top-left gold ribbon + normal Order Refresh (↻) button
 *  - Dynamic 4x4 or 5x4 pastry tray, Mystery Gift Boxes, golden evolution bursts & hover info pill
 *  - Interactive bottom action bar: Magic Oven + Sort + Drag-to-Sell Recycle Bin
 */

import { BOARD_COLS, CAT_QUIPS, MAX_BOARD_SIZE, getDessert, getSellValue, getSpawnTier } from '../core/config.js';
import { formatCoins, t } from '../core/i18n.js';
import { drawBakeryDecor, drawCatCustomer, drawChefHelperCat, drawDessert, drawGiftBox, drawHeart, drawLuckyBalloon, drawStar, roundRectPath } from './ProceduralArt.js';

/**
 * @typedef {{ x: number, y: number, w: number, h: number }} Rect
 * @typedef {{
 *   width: number,
 *   height: number,
 *   rows: number,
 *   counterRect: Rect,
 *   orderRects: { orderId: string, rect: Rect, refreshRect: Rect | null, catX: number, catY: number }[],
 *   boardRect: Rect,
 *   cellRects: Rect[],
 *   cellSize: number,
 *   ovenRect: Rect,
 *   mergeRect: Rect,
 *   sortRect: Rect,
 *   sellRect: Rect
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

    /** @type {number[]} */
    this.cellScale = new Array(MAX_BOARD_SIZE).fill(1);
    this.ovenScale = 1;
    this.ovenShake = 0;
    this.mergeBtnScale = 1;
    this.sortScale = 1;
    this.sellScale = 1;

    /** @type {number} Desktop hovered board cell for live dessert income tooltip */
    this.hoverCellIdx = -1;

    /** @type {Map<string, number>} */
    this.orderSlide = new Map();

    /** @type {{ fromX: number, fromY: number, toX: number, toY: number, tier: number, t: number, dur: number, targetCell?: number, arcHeight?: number, isCrit?: boolean }[]} */
    this.flyingAnims = [];
    /** @type {Set<number>} Cells temporarily hidden while an oven spawn arc is in flight */
    this._inFlightSpawnCells = new Set();

    /** @type {{ x: number, y: number, r: number, maxR: number, color: string, life: number, maxLife: number }[]} */
    this.rings = [];
    this.screenShake = 0;
    this.screenShakeMag = 0;
    this._steamTimer = 0;
    this.lastUserActionTime = 0;

    /** @type {{ x: number, y: number, vx: number, vy: number, life: number, maxLife: number, size: number, color: string, kind: 'circle' | 'star' | 'heart' | 'steam' }[]} */
    this.particles = [];
    /** @type {{ x: number, y: number, text: string, color: string, life: number, maxLife: number, scale: number }[]} */
    this.floaters = [];
    /** @type {{ x: number, y: number, vx: number, vy: number, w: number, h: number, rot: number, vrot: number, color: string, life: number, maxLife: number }[]} */
    this.confetti = [];
    /** @type {{ x: number, y: number, r: number } | null} */
    this._chefHelperPos = null;
    this._chefBounce = 0;
    /** @type {{ x: number, y: number, text: string, accent: string, life: number, maxLife: number }[]} */
    this.quipBubbles = [];
    /** @type {{ targetX: number, targetY: number, t: number, dur: number } | null} */
    this._helperDash = null;
    /** @type {{ x: number, y: number, r: number, vx: number, vy: number, phase: number, rot: number }[]} */
    this._ambientMotes = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      r: 3 + (i % 4) * 1.4,
      vx: (i % 2 === 0 ? 1 : -1) * (4 + (i % 5) * 2),
      vy: 6 + (i % 4) * 3.5,
      phase: i * 0.9,
      rot: i * 0.6,
    }));

    /** @type {{ cellIdx: number, tier: number, x: number, y: number, liftY?: number, hoverCell: number, hoverOrderId: string | null, hoverSell: boolean } | null} */
    this.dragState = null;

    this._bindEngineEvents();
  }

  _bindEngineEvents() {
    this.engine.on('spawn', ({ index, item, isCrit }) => {
      const cell = this.layout.cellRects[index];
      const o = this.layout.ovenRect;
      if (cell && o && item) {
        this._inFlightSpawnCells.add(index);
        this.flyingAnims.push({
          fromX: o.x + o.h * 0.52,
          fromY: o.y + o.h * 0.45,
          toX: cell.x + cell.w / 2,
          toY: cell.y + cell.h / 2,
          tier: item.tier,
          t: 0,
          dur: isCrit ? 0.25 : 0.21,
          targetCell: index,
          arcHeight: isCrit ? 58 : 42,
          isCrit: Boolean(isCrit),
        });
        this.spawnParticles(o.x + o.h * 0.52, o.y + 4, isCrit ? '#FFD700' : 'rgba(255, 250, 240, 0.85)', isCrit ? 10 : 4, isCrit ? 'star' : 'steam');
        if (isCrit) {
          this.triggerShake(1.9, 0.13);
        }
      } else {
        this.cellScale[index] = 0.25;
      }
      this.ovenScale = isCrit ? 1.18 : 1.1;
    });

    this.engine.on('boardEvolved', ({ newTier, indices }) => {
      for (const idx of indices) {
        this.cellScale[idx] = 1.48;
        const cell = this.layout.cellRects[idx];
        if (cell) {
          this.spawnParticles(cell.x + cell.w / 2, cell.y + cell.h / 2, '#FFD700', 8, 'star');
        }
      }
      this.spawnFloater(
        this.width / 2,
        this.layout.boardRect.y + 18,
        `✨ ${t(this.engine.state.locale, 'evolvedToast', { v: newTier })}`,
        '#D97706',
        1.35
      );
    });

    this.engine.on('orderRefreshed', () => {
      this.spawnFloater(
        this.width / 2,
        this.layout.counterRect.y + 14,
        `↻ ${t(this.engine.state.locale, 'orderRefreshedToast')}`,
        '#4B7B99',
        1.05
      );
    });

    this.engine.on('giftSpawned', ({ index }) => {
      this.cellScale[index] = 0.2;
      const cell = this.layout.cellRects[index];
      if (cell) {
        const cx = cell.x + cell.w / 2;
        const cy = cell.y + cell.h / 2;
        this.spawnParticles(cx, cy, '#FFD166', 14, 'star');
        this.spawnFloater(cx, cy - 12, t(this.engine.state.locale, 'giftDrop'), '#FF5C8A', 1.05);
      }
    });

    this.engine.on('giftOpened', ({ cellIdx, rewardType, tier, coins }) => {
      this.cellScale[cellIdx] = 1.45;
      const cell = this.layout.cellRects[cellIdx];
      if (!cell) return;
      const cx = cell.x + cell.w / 2;
      const cy = cell.y + cell.h / 2;
      this.spawnParticles(cx, cy, '#FFD700', 18, 'star');
      this.spawnParticles(cx, cy, '#FF8FA3', 10, 'heart');
      if (rewardType === 'coins') {
        this.spawnFloater(cx, cy - 14, t(this.engine.state.locale, 'giftCoins', { v: formatCoins(coins) }), '#E09F1F', 1.25);
      } else if (tier) {
        const d = getDessert(tier);
        const name = this.engine.state.locale === 'zh' ? d.zh : d.en;
        this.spawnFloater(cx, cy - 14, `✨ Lv.${tier} ${name}`, '#FF5C8A', 1.12);
      }
    });

    this.engine.on('ovenTap', ({ isHot }) => {
      this.ovenScale = 0.92;
      const o = this.layout.ovenRect;
      this.spawnParticles(o.x + o.w * 0.22, o.y + o.h * 0.2, isHot ? '#FFD700' : '#FFFFFF', isHot ? 6 : 4, isHot ? 'star' : 'circle');
    });

    this.engine.on('boardFull', () => {
      this.ovenShake = 0.32;
      const o = this.layout.ovenRect;
      this.spawnFloater(o.x + o.w / 2, o.y - 10, t(this.engine.state.locale, 'boardFull'), '#E63946', 0.95);
    });

    this.engine.on('boardSorted', () => {
      this._inFlightSpawnCells.clear();
      this.sortScale = 0.86;
      const size = this.engine.getBoardSize();
      for (let i = 0; i < size; i++) {
        if (this.engine.state.board[i]) this.cellScale[i] = 1.16;
      }
    });

    this.engine.on('reset', () => {
      this._inFlightSpawnCells.clear();
      this.flyingAnims.length = 0;
      this.rings.length = 0;
    });

    this.engine.on('saveImported', () => {
      this._inFlightSpawnCells.clear();
      this.flyingAnims.length = 0;
    });

    this.engine.on('boardExpanded', () => {
      this._inFlightSpawnCells.clear();
      this.layout = this._computeLayout(this.width, this.height);
      this.spawnParticles(this.width / 2, this.layout.boardRect.y + this.layout.boardRect.h, '#FFD700', 26, 'star');
    });

    this.engine.on('itemSold', ({ value }) => {
      this.sellScale = 1.24;
      const s = this.layout.sellRect;
      const cx = s.x + s.w / 2;
      const cy = s.y + s.h / 2;
      this.spawnParticles(cx, cy, '#FFD166', 10, 'circle');
      this.spawnFloater(cx, cy - 18, t(this.engine.state.locale, 'soldToast', { v: formatCoins(value) }), '#D98A16', 1.08);
    });

    this.engine.on('move', ({ toIdx }) => {
      this.cellScale[toIdx] = 1.15;
    });

    this.engine.on('swap', ({ fromIdx, toIdx }) => {
      this.cellScale[fromIdx] = 1.12;
      this.cellScale[toIdx] = 1.12;
    });

    this.engine.on('merge', ({ fromIdx, toIdx, tier, sourceTier, combo, bonusCoins, isNewDiscovery }) => {
      this.cellScale[toIdx] = 1.42;
      const fromCell = this.layout.cellRects[fromIdx];
      const toCell = this.layout.cellRects[toIdx];
      if (!toCell) return;

      const cx = toCell.x + toCell.w / 2;
      const cy = toCell.y + toCell.h / 2;

      if (fromCell && sourceTier) {
        this.flyingAnims.push({
          fromX: fromCell.x + fromCell.w / 2,
          fromY: fromCell.y + fromCell.h / 2,
          toX: cx,
          toY: cy,
          tier: sourceTier,
          t: 0,
          dur: 0.18,
        });
      }

      const dessert = getDessert(tier);
      this.spawnRing(cx, cy, toCell.w * (combo >= 3 ? 0.92 : 0.7), combo >= 3 ? '#FF5C8A' : '#FFD166', 0.34);
      this.spawnParticles(cx, cy, dessert.primary, 14, 'star');
      this.spawnParticles(cx, cy, '#FFD166', 10, 'circle');
      if (tier >= 6 || combo >= 3) {
        this.triggerShake(combo >= 5 || tier >= 9 ? 2.6 : 1.7, 0.14);
      }
      this.spawnFloater(cx, cy - toCell.h * 0.25, `+${formatCoins(bonusCoins)} G`, '#F4A261', 1.1);
      if (combo >= 2) {
        this.spawnFloater(
          cx,
          cy - toCell.h * 0.55,
          `${t(this.engine.state.locale, 'combo')} ×${combo}!`,
          combo >= 5 ? '#D97706' : '#FF5C8A',
          Math.min(1.42, 1.18 + combo * 0.03)
        );
      }
      if (isNewDiscovery) {
        this.spawnRing(cx, cy, toCell.w * 1.15, '#FFD700', 0.45);
        this.spawnParticles(cx, cy, '#FFD700', 22, 'star');
        if (tier >= 9) {
          this.spawnConfetti(tier === 12 ? 64 : 34);
        }
      }
    });

    this.engine.on('comboMilestone', ({ combo, toIdx }) => {
      const cell = this.layout.cellRects[toIdx];
      if (!cell) return;
      const cx = cell.x + cell.w / 2;
      const cy = cell.y + cell.h / 2;
      this.spawnRing(cx, cy, cell.w * 1.25, '#FF5C8A', 0.42);
      this.spawnParticles(cx, cy, '#FFD700', 14, 'star');
      this.triggerShake(2.4, 0.16);
    });

    this.engine.on('autoMerge', ({ toIdx }) => {
      const cell = this.layout.cellRects[toIdx];
      if (cell) {
        this._helperDash = {
          targetX: cell.x + cell.w / 2,
          targetY: cell.y + cell.h / 2 - 14,
          t: 0,
          dur: 0.48,
        };
      }
    });

    this.engine.on('orderArrived', ({ order }) => {
      this.orderSlide.set(order.id, 0);
      if (order.isVip) {
        this.spawnFloater(
          this.width / 2,
          this.layout.counterRect.y + 12,
          `👑 ${t(this.engine.state.locale, 'vipArrived')}`,
          '#D98C00',
          1.25
        );
      }
    });

    this.engine.on('orderDelivered', ({ order, reward, heartGain, isFavorite }) => {
      const target = this.layout.orderRects.find((o) => o.orderId === order.id);
      const cx = target ? target.rect.x + target.rect.w / 2 : this.width / 2;
      const cy = target ? target.rect.y + target.rect.h / 2 : this.layout.counterRect.y + 40;
      this.spawnRing(cx, cy, order.isVip ? 68 : 48, order.isVip ? '#F59E0B' : '#52B788', 0.36);
      this.spawnParticles(cx, cy, '#FF758F', order.isVip ? 16 : 10, 'heart');
      this.spawnParticles(cx, cy, '#FFD166', order.isVip ? 22 : 14, 'star');
      if (order.isVip) this.triggerShake(2.4, 0.16);
      this.spawnFloater(cx, cy - 10, `+${formatCoins(reward)} G`, order.isVip ? '#D97706' : '#E09F1F', order.isVip ? 1.45 : 1.3);
      if (heartGain && heartGain >= 2) {
        this.spawnFloater(cx, cy - 32, `+${heartGain} ♥`, '#FF5C8A', 1.05);
      }

      // Cozy Cat Speech Quip Bubble!
      const isZh = this.engine.state.locale === 'zh';
      const pool = order.isVip
        ? (isZh ? CAT_QUIPS.vipZh : CAT_QUIPS.vipEn)
        : isFavorite
          ? (isZh ? CAT_QUIPS.favZh : CAT_QUIPS.favEn)
          : (isZh ? CAT_QUIPS.normalZh : CAT_QUIPS.normalEn);
      const quip = pool[Math.floor(Math.random() * pool.length)];
      if (this.quipBubbles.length >= 2) this.quipBubbles.shift();
      this.quipBubbles.push({
        x: Math.max(84, Math.min(this.width - 84, cx)),
        y: Math.max(36, cy - 28),
        text: quip,
        accent: order.isVip ? '#D97706' : isFavorite ? '#DB2777' : '#5C3D2E',
        life: 0,
        maxLife: 1.75,
      });
    });

    this.engine.on('catLevelUp', ({ cat, newLevel }) => {
      const loc = this.engine.state.locale;
      const catName = loc === 'zh' ? cat.zh : cat.en;
      this.spawnParticles(this.width / 2, this.layout.counterRect.y + 36, '#FF758F', 18, 'heart');
      this.spawnParticles(this.width / 2, this.layout.counterRect.y + 36, '#FFD700', 14, 'star');
      this.spawnFloater(
        this.width / 2,
        this.layout.counterRect.y + 22,
        `💖 ${t(loc, 'catLevelUpToast', { cat: catName, lv: newLevel })}`,
        '#DB2777',
        1.25
      );
    });

    this.engine.on('eventStarted', ({ event }) => {
      const loc = this.engine.state.locale;
      const name = loc === 'zh' ? event.zh : event.en;
      this.triggerShake(2.2, 0.16);
      this.spawnRing(this.width / 2, this.layout.boardRect.y + 20, 95, event.color, 0.45);
      this.spawnParticles(this.width / 2, this.layout.boardRect.y + 20, '#FFD700', 22, 'star');
      this.spawnFloater(
        this.width / 2,
        this.layout.boardRect.y + 18,
        `${event.icon} ${t(loc, 'eventStarted', { name })}`,
        event.color,
        1.28
      );
    });

    this.engine.on('balloonPopped', ({ balloon, rewardType, coins }) => {
      const pos = this.getBalloonScreenPos(balloon);
      const bx = pos ? pos.x : this.width / 2;
      const by = pos ? pos.y : this.height * 0.3;
      const loc = this.engine.state.locale;
      this.triggerShake(2.3, 0.15);
      this.spawnRing(bx, by, 76, '#FFB703', 0.42);
      this.spawnParticles(bx, by, '#FFD700', 20, 'star');
      this.spawnParticles(bx, by, '#FF8FA3', 10, 'heart');
      const msg = rewardType === 'coins'
        ? `🎈 ${t(loc, 'balloonCoins', { v: formatCoins(coins || 0) })}`
        : rewardType === 'fever'
          ? `🎈 ${t(loc, 'balloonFever')}`
          : rewardType === 'event'
            ? `🎈 ${t(loc, 'balloonEvent')}`
            : `🎈 ${t(loc, 'balloonGift')}`;
      this.spawnFloater(bx, by - 14, msg, '#D97706', 1.25);
    });

    this.engine.on('feverStart', () => {
      this.triggerShake(2.8, 0.2);
      this.spawnRing(this.width / 2, this.height * 0.34, 110, '#FFB703', 0.5);
      this.spawnParticles(this.width / 2, this.height * 0.3, '#FFD700', 28, 'star');
      this.spawnFloater(
        this.width / 2,
        this.layout.boardRect.y + 10,
        t(this.engine.state.locale, 'feverActive'),
        '#FF5C8A',
        1.45
      );
    });

    this.engine.on('decorBought', ({ decor }) => {
      const loc = this.engine.state.locale;
      const name = loc === 'zh' ? decor.zh : decor.en;
      this.spawnParticles(this.width / 2, this.height * 0.35, '#FFD700', 22, 'star');
      this.spawnFloater(this.width / 2, this.height * 0.34, `${decor.icon} ${name}!`, '#D97706', 1.25);
    });

    this.engine.on('wheelTokenEarned', () => {
      this.spawnParticles(this.width / 2, this.layout.counterRect.y + 18, '#FFD700', 14, 'star');
      this.spawnFloater(
        this.width / 2,
        this.layout.counterRect.y + 14,
        t(this.engine.state.locale, 'wheelTokenReady'),
        '#D97706',
        1.15
      );
    });

    this.engine.on('chefPetted', ({ tipCoins }) => {
      this._chefBounce = 0.28;
      const pos = this._chefHelperPos || { x: this.layout.boardRect.x + 26, y: this.layout.boardRect.y };
      this.spawnParticles(pos.x, pos.y - 6, '#FF758F', 8, 'heart');
      this.spawnFloater(
        Math.max(70, pos.x + 12),
        Math.max(36, pos.y - 16),
        t(this.engine.state.locale, 'chefPurr', { v: formatCoins(tipCoins, 'floor') }),
        '#DB2777',
        1.0
      );
    });

    this.engine.on('wheelSpun', ({ slice }) => {
      if (slice?.id === 'jackpot') {
        this.spawnConfetti(42);
      }
    });

    this.engine.on('branchOpened', ({ branchCount }) => {
      this.triggerShake(3.0, 0.22);
      this._inFlightSpawnCells.clear();
      this.spawnConfetti(54);
      this.spawnRing(this.width / 2, this.height * 0.45, 130, '#FFD700', 0.55);
      this.spawnParticles(this.width / 2, this.height * 0.45, '#FFD700', 36, 'star');
      this.spawnParticles(this.width / 2, this.height * 0.45, '#FF8FA3', 18, 'heart');
      this.spawnFloater(
        this.width / 2,
        this.height * 0.42,
        `🌟 ${t(this.engine.state.locale, 'branchLabel', { n: branchCount })}!`,
        '#D97706',
        1.45
      );
    });

    this.engine.on('incomePulse', () => {
      const size = this.engine.getBoardSize();
      const occupied = [];
      for (let i = 0; i < size; i++) {
        const it = this.engine.state.board[i];
        if (it && !it.isGift) occupied.push(i);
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
          0.76
        );
      }
    });
  }

  /**
   * @param {number} cssWidth
   * @param {number} cssHeight
   */
  resize(cssWidth, cssHeight) {
    this.width = Math.max(280, Math.floor(cssWidth));
    this.height = Math.max(220, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.layout = this._computeLayout(this.width, this.height);
  }

  /**
   * @param {number} w
   * @param {number} h
   * @returns {StageLayout}
   */
  _computeLayout(w, h) {
    const rows = this.engine.getBoardRows();
    const compact = h < 390;
    const pad = compact ? 5 : Math.max(8, Math.min(16, w * 0.028));
    const awningH = compact ? Math.max(12, Math.min(18, h * 0.055)) : Math.max(20, Math.min(30, h * 0.044));
    const counterH = compact ? Math.max(54, Math.min(72, h * 0.23)) : Math.max(88, Math.min(122, h * 0.20));
    const actionH = compact ? Math.max(40, Math.min(50, h * 0.16)) : Math.max(58, Math.min(76, h * 0.125));
    const gap = compact ? 5 : Math.max(8, Math.min(14, h * 0.018));

    const counterRect = {
      x: pad,
      y: awningH + (compact ? 2 : 4),
      w: w - pad * 2,
      h: counterH,
    };

    const availBoardH = Math.max(80, h - (counterRect.y + counterRect.h) - actionH - gap * 2 - pad);
    const availBoardW = w - pad * 2;

    const innerPad = compact ? 5 : Math.max(7, Math.min(12, availBoardW * 0.024));
    const cellGap = compact ? 4 : Math.max(5, Math.min(9, availBoardW * 0.016));
    const maxCellW = (availBoardW - innerPad * 2 - cellGap * (BOARD_COLS - 1)) / BOARD_COLS;
    const maxCellH = (availBoardH - innerPad * 2 - cellGap * (rows - 1)) / rows;
    const cellSize = Math.max(22, Math.floor(Math.min(maxCellW, maxCellH)));

    const boardW = innerPad * 2 + cellSize * BOARD_COLS + cellGap * (BOARD_COLS - 1);
    const boardH = innerPad * 2 + cellSize * rows + cellGap * (rows - 1);
    const boardX = (w - boardW) / 2;
    const boardY = counterRect.y + counterRect.h + gap + (availBoardH - boardH) / 2;
    const boardRect = { x: boardX, y: boardY, w: boardW, h: boardH };

    /** @type {Rect[]} */
    const cellRects = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        cellRects.push({
          x: boardRect.x + innerPad + col * (cellSize + cellGap),
          y: boardRect.y + innerPad + row * (cellSize + cellGap),
          w: cellSize,
          h: cellSize,
        });
      }
    }

    const rowW = Math.min(Math.max(boardW, w - pad * 2), w - pad * 2);
    const rowX = (w - rowW) / 2;
    const rowY = h - actionH - pad;
    const btnGap = compact ? 5 : 6;
    const sideBtnW = Math.max(46, Math.min(68, Math.floor(rowW * 0.165)));
    const ovenW = Math.max(122, rowW - sideBtnW * 3 - btnGap * 3);

    const ovenRect = { x: rowX, y: rowY, w: ovenW, h: actionH };
    const mergeRect = { x: rowX + ovenW + btnGap, y: rowY, w: sideBtnW, h: actionH };
    const sortRect = { x: mergeRect.x + sideBtnW + btnGap, y: rowY, w: sideBtnW, h: actionH };
    const sellRect = { x: sortRect.x + sideBtnW + btnGap, y: rowY, w: sideBtnW, h: actionH };

    // Order cards inside counterRect (with top-right refresh button hit rect for non-VIP orders)
    const orders = this.engine.state.orders;
    /** @type {StageLayout['orderRects']} */
    const orderRects = [];
    const slotCount = 2;
    const slotGap = 8;
    const slotW = (counterRect.w - slotGap * (slotCount + 1)) / slotCount;
    const slotH = counterRect.h - 12;
    for (let i = 0; i < orders.length; i++) {
      const ord = orders[i];
      const ox = counterRect.x + slotGap + i * (slotW + slotGap);
      const oy = counterRect.y + 6;
      const refSize = 22;
      const refreshRect = ord.isVip
        ? null
        : { x: ox + slotW - refSize - 5, y: oy + 5, w: refSize, h: refSize };
      orderRects.push({
        orderId: ord.id,
        rect: { x: ox, y: oy, w: slotW, h: slotH },
        refreshRect,
        catX: ox + Math.min(38, slotW * 0.22),
        catY: oy + slotH * (ord.isVip ? 0.58 : 0.56),
      });
    }

    return {
      width: w,
      height: h,
      rows,
      counterRect,
      orderRects,
      boardRect,
      cellRects,
      cellSize,
      ovenRect,
      mergeRect,
      sortRect,
      sellRect,
    };
  }

  /**
   * Celebratory pastel Confetti Cannon burst for major milestones (Lv.9+, Prestige, Wheel Jackpot!).
   * Automatically skipped if OS prefers-reduced-motion is enabled.
   * @param {number} [count]
   */
  spawnConfetti(count = 40) {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const palette = ['#FF8FA3', '#FFD166', '#74D39B', '#A9DEF9', '#BDB2FF', '#F4A261'];
    const cap = Math.min(68, count);
    for (let i = 0; i < cap; i++) {
      if (this.confetti.length >= 80) this.confetti.shift();
      const fromLeft = i % 2 === 0;
      this.confetti.push({
        x: fromLeft ? this.width * 0.18 : this.width * 0.82,
        y: this.height * 0.28,
        vx: (fromLeft ? 1 : -1) * (45 + Math.random() * 140) + (Math.random() - 0.5) * 60,
        vy: -130 - Math.random() * 160,
        w: 6 + Math.random() * 4,
        h: 3.5 + Math.random() * 2.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 11,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 1.5 + Math.random() * 0.9,
      });
    }
  }

  /**
   * Return current screen hitbox for the on-stage Chef Cat Helper (for playful petting!).
   */
  getChefHelperPos() {
    return this._chefHelperPos;
  }

  /**
   * Trigger tactile sparkle feedback when player taps an owned Wind Chime decor on the awning.
   */
  ringWindChimeFx() {
    const wx = this.width - 24;
    const wy = Math.max(14, this.layout.counterRect.y - 6) + 12;
    this.spawnParticles(wx, wy, '#A9DEF9', 9, 'star');
    this.spawnFloater(Math.min(this.width - 70, wx - 16), wy + 18, t(this.engine.state.locale, 'chimeRing'), '#4B7B99', 0.95);
  }

  /**
   * Reset idle merge-hint timer whenever player actively interacts.
   */
  markUserActive() {
    this.lastUserActionTime = this.time;
  }

  /**
   * Subtle damped camera shake for satisfying merges & milestones.
   * @param {number} magnitude px
   * @param {number} durationSec
   */
  triggerShake(magnitude = 2.0, durationSec = 0.14) {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    this.screenShakeMag = Math.max(this.screenShakeMag, Math.min(3.2, magnitude));
    this.screenShake = Math.max(this.screenShake, durationSec);
  }

  /**
   * Expanding celebratory ripple ring.
   * @param {number} x
   * @param {number} y
   * @param {number} maxR
   * @param {string} color
   * @param {number} [maxLife]
   */
  spawnRing(x, y, maxR, color, maxLife = 0.35) {
    if (this.rings.length > 16) this.rings.shift();
    this.rings.push({ x, y, r: 8, maxR, color, life: 0, maxLife });
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} color
   * @param {number} count
   * @param {'circle' | 'star' | 'heart' | 'steam'} kind
   */
  spawnParticles(x, y, color, count, kind) {
    const MAX_PARTICLES = 90;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX_PARTICLES) {
        this.particles.shift();
      }
      if (kind === 'steam') {
        this.particles.push({
          x: x + (Math.random() - 0.5) * 18,
          y,
          vx: (Math.random() - 0.5) * 16,
          vy: -24 - Math.random() * 26,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          size: 4 + Math.random() * 4.5,
          color,
          kind: 'steam',
        });
        continue;
      }
      const ang = Math.random() * Math.PI * 2;
      const spd = 48 + Math.random() * 135;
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
   * @param {number} dtSec
   */
  render(dtSec) {
    this.time += dtSec;
    this.layout = this._computeLayout(this.width, this.height);

    for (let i = 0; i < MAX_BOARD_SIZE; i++) {
      this.cellScale[i] += (1 - this.cellScale[i]) * Math.min(1, dtSec * 13);
    }
    this.ovenScale += (1 - this.ovenScale) * Math.min(1, dtSec * 14);
    this.mergeBtnScale += (1 - this.mergeBtnScale) * Math.min(1, dtSec * 14);
    this.sortScale += (1 - this.sortScale) * Math.min(1, dtSec * 14);
    this.sellScale += (1 - this.sellScale) * Math.min(1, dtSec * 14);
    if (this.ovenShake > 0) this.ovenShake = Math.max(0, this.ovenShake - dtSec);

    for (const [id, val] of this.orderSlide.entries()) {
      const next = Math.min(1, val + dtSec * 4.2);
      if (next >= 1) this.orderSlide.delete(id);
      else this.orderSlide.set(id, next);
    }

    for (let i = this.flyingAnims.length - 1; i >= 0; i--) {
      const a = this.flyingAnims[i];
      a.t += dtSec;
      if (a.t >= a.dur) {
        if (typeof a.targetCell === 'number') {
          this._inFlightSpawnCells.delete(a.targetCell);
          this.cellScale[a.targetCell] = a.isCrit ? 1.44 : 1.28;
          if (a.isCrit) {
            this.spawnRing(a.toX, a.toY, this.layout.cellSize * 0.95, '#FFD700', 0.4);
            this.spawnParticles(a.toX, a.toY, '#FFD700', 14, 'star');
            this.spawnFloater(
              a.toX,
              a.toY - 14,
              `✨ ${t(this.engine.state.locale, 'critBakeToast', { v: a.tier })}`,
              '#D97706',
              1.18
            );
          } else {
            this.spawnParticles(a.toX, a.toY, '#FFF1D0', 7, 'circle');
          }
        }
        this.flyingAnims.splice(i, 1);
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const rg = this.rings[i];
      rg.life += dtSec;
      if (rg.life >= rg.maxLife) {
        this.rings.splice(i, 1);
      } else {
        const p = rg.life / rg.maxLife;
        rg.r = 8 + (rg.maxR - 8) * (1 - Math.pow(1 - p, 2));
      }
    }

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dtSec);
      if (this.screenShake === 0) this.screenShakeMag = 0;
    }

    // Gentle cozy oven steam puff every ~1.1s while baking
    this._steamTimer += dtSec;
    if (this._steamTimer >= 1.1 && this.engine.getEmptyIndices().length > 0) {
      this._steamTimer = 0;
      const o = this.layout.ovenRect;
      this.spawnParticles(o.x + o.h * 0.52, o.y + 6, 'rgba(255, 252, 245, 0.72)', 1, 'steam');
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      if (p.kind === 'steam') {
        p.size += dtSec * 4.5;
      } else {
        p.vy += (p.kind === 'heart' ? -30 : 250) * dtSec;
      }
    }

    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life += dtSec;
      if (f.life >= f.maxLife) {
        this.floaters.splice(i, 1);
        continue;
      }
      f.y -= 42 * dtSec;
    }

    for (let i = this.quipBubbles.length - 1; i >= 0; i--) {
      const qb = this.quipBubbles[i];
      qb.life += dtSec;
      if (qb.life >= qb.maxLife) {
        this.quipBubbles.splice(i, 1);
      } else {
        qb.y -= 10 * dtSec;
      }
    }

    if (this._helperDash) {
      this._helperDash.t += dtSec;
      if (this._helperDash.t >= this._helperDash.dur) {
        this._helperDash = null;
      }
    }
    if (this._chefBounce > 0) {
      this._chefBounce = Math.max(0, this._chefBounce - dtSec);
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.life += dtSec;
      if (c.life >= c.maxLife) {
        this.confetti.splice(i, 1);
        continue;
      }
      c.x += c.vx * dtSec;
      c.y += c.vy * dtSec;
      c.vy += 320 * dtSec;
      c.vx *= 0.985;
      c.rot += c.vrot * dtSec;
    }

    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    if (this.screenShake > 0 && this.screenShakeMag > 0) {
      const k = Math.min(1, this.screenShake / 0.14);
      const sx = (Math.random() - 0.5) * 2 * this.screenShakeMag * k;
      const sy = (Math.random() - 0.5) * 2 * this.screenShakeMag * k;
      ctx.translate(sx, sy);
    }

    this._drawBackground(ctx);
    this._drawAmbientMotes(ctx, dtSec);
    drawBakeryDecor(ctx, new Set(this.engine.state.decor || []), this.layout, this.time);
    this._drawEventBanner(ctx);
    this._drawCounterAndOrders(ctx);
    this._drawBoard(ctx);
    this._drawChefHelper(ctx);
    this._drawComboMeter(ctx);
    this._drawHoverTooltip(ctx);
    this._drawFlyingMerges(ctx);
    this._drawTutorialHint(ctx);
    this._drawActionRow(ctx);
    this._drawLuckyBalloon(ctx);
    this._drawDraggedItem(ctx);
    this._drawParticlesAndFloaters(ctx);

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawBackground(ctx) {
    const theme = this.engine.getActiveTheme();
    const isFever = this.engine.state.feverRemainingSec > 0;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    if (isFever) {
      grad.addColorStop(0, '#FFF1C9');
      grad.addColorStop(1, '#FFE3B3');
    } else {
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBot);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    const awningH = this.layout.counterRect.y - 4;
    const stripeW = 32;
    const count = Math.ceil(this.width / stripeW) + 1;
    for (let i = 0; i < count; i++) {
      const sx = i * stripeW;
      ctx.fillStyle = i % 2 === 0 ? (isFever ? '#FFB703' : theme.awning) : theme.awningAlt;
      ctx.beginPath();
      ctx.rect(sx, 0, stripeW, awningH - 6);
      ctx.arc(sx + stripeW / 2, awningH - 6, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    if (isFever) {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 183, 3, ${0.45 + Math.sin(this.time * 8) * 0.25})`;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, this.width - 6, this.height - 6);
      ctx.restore();
    }
  }

  /**
   * Gentle theme-aware background particles (sugar petals, Kyoto sakura, starlight motes, honey bokeh).
   * Automatically skipped if OS prefers-reduced-motion is enabled.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} dtSec
   */
  _drawAmbientMotes(ctx, dtSec) {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const themeIdx = this.engine.state.activeThemeIndex % 4;
    ctx.save();
    for (const m of this._ambientMotes) {
      const dirY = themeIdx === 3 ? -1 : 1; // Honey bokeh floats gently upward
      m.y = (m.y + (dirY * m.vy * dtSec) / Math.max(260, this.height) + 1) % 1;
      m.x = (m.x + ((m.vx + Math.sin(this.time * 1.1 + m.phase) * 8) * dtSec) / Math.max(300, this.width) + 1) % 1;
      m.rot += dtSec * 0.7;

      const px = m.x * this.width;
      const py = 24 + m.y * (this.height - 32);

      if (themeIdx === 1) {
        // Kyoto Matcha: drifting soft pink sakura petals
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(m.rot);
        ctx.fillStyle = 'rgba(255, 173, 198, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0, 0, m.r * 1.15, m.r * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (themeIdx === 2) {
        // Starlight Berry: twinkling pastel starlight motes
        const tw = 0.22 + 0.32 * (0.5 + 0.5 * Math.sin(this.time * 3.2 + m.phase));
        ctx.globalAlpha = tw;
        drawStar(ctx, px, py, m.r * 0.95, '#FFF5BA', '#A79EE0');
        ctx.globalAlpha = 1;
      } else if (themeIdx === 3) {
        // Royal Honey: rising warm golden bokeh
        ctx.fillStyle = 'rgba(255, 211, 102, 0.32)';
        ctx.beginPath();
        ctx.arc(px, py, m.r * 1.25, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Strawberry Cream: floating sugar-pink warm dust
        ctx.fillStyle = m.phase % 2 > 1 ? 'rgba(255, 143, 163, 0.24)' : 'rgba(255, 255, 255, 0.48)';
        ctx.beginPath();
        ctx.arc(px, py, m.r * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /**
   * Compact animated Cozy Event pill rendered over the awning strip (zero layout shift).
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawEventBanner(ctx) {
    const ev = this.engine.getActiveEvent();
    if (!ev) return;
    const loc = this.engine.state.locale;
    const title = loc === 'zh' ? ev.zh : ev.en;
    const desc = loc === 'zh' ? ev.descZh : ev.descEn;
    const label = `${ev.icon} ${title} · ${desc} (${Math.ceil(ev.remainingSec)}s)`;

    ctx.save();
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    const maxW = this.width - 20;
    const pillW = Math.min(maxW, ctx.measureText(label).width + 24);
    const pillH = 22;
    const px = (this.width - pillW) / 2;
    const py = 4;

    roundRectPath(ctx, px, py, pillW, pillH, 11);
    ctx.fillStyle = ev.color;
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const pct = Math.max(0, Math.min(1, ev.remainingSec / ev.durationSec));
    roundRectPath(ctx, px + 8, py + pillH - 4, Math.max(4, (pillW - 16) * pct), 2.2, 1.1);
    ctx.fillStyle = 'rgba(255, 249, 196, 0.92)';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, this.width / 2, py + pillH * 0.44, pillW - 14);
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawCounterAndOrders(ctx) {
    const theme = this.engine.getActiveTheme();
    const { counterRect, orderRects } = this.layout;
    const locale = this.engine.state.locale;
    const refreshCd = this.engine.state.orderRefreshCooldownSec;

    ctx.save();
    roundRectPath(ctx, counterRect.x, counterRect.y, counterRect.w, counterRect.h, 16);
    ctx.fillStyle = theme.counter;
    ctx.fill();
    ctx.strokeStyle = theme.counterStroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    for (let i = 0; i < this.engine.state.orders.length; i++) {
      const order = this.engine.state.orders[i];
      const slot = orderRects[i];
      if (!slot) continue;
      const { rect, refreshRect, catX, catY } = slot;

      const slideP = this.orderSlide.has(order.id) ? (this.orderSlide.get(order.id) || 0) : 1;
      const easeSlide = 1 - Math.pow(1 - slideP, 3);
      const slideOffsetX = (1 - easeSlide) * 32;

      const hasMatchingOnBoard = this.engine.state.board.some((it) => it && !it.isGift && it.tier === order.targetTier);
      const isDragMatch = Boolean(this.dragState && this.dragState.tier === order.targetTier);
      const isDragHover = Boolean(this.dragState && this.dragState.hoverOrderId === order.id && isDragMatch);
      const isVip = Boolean(order.isVip);

      ctx.save();
      ctx.translate(slideOffsetX, 0);
      ctx.globalAlpha = Math.min(1, slideP * 1.4);

      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 13);
      ctx.fillStyle = isDragHover
        ? '#E6F9E6'
        : isVip
          ? '#FFF9E2'
          : hasMatchingOnBoard
            ? '#FFFDF5'
            : '#FFF8EE';
      ctx.fill();
      ctx.lineWidth = isDragHover ? 3.5 : isVip ? 3 : hasMatchingOnBoard ? 2.6 : 1.8;
      ctx.strokeStyle = isDragHover
        ? '#38B000'
        : isVip
          ? '#F59E0B'
          : hasMatchingOnBoard
            ? '#6BBF59'
            : '#E2C29F';
      ctx.stroke();

      const isNarrowCard = rect.w < 195;
      const catR = Math.min(rect.h * 0.27, rect.w * (isNarrowCard ? 0.125 : 0.15), 23);
      drawCatCustomer(ctx, order.catVariant, catX, catY + (isVip ? 2 : 0), catR, this.time, hasMatchingOnBoard || isDragMatch, isVip);

      // Subtle Cat Affinity heart badge beneath cat avatar when Bond Lv >= 1
      const catAff = this.engine.getCatAffinityInfo(order.catVariant);
      if (catAff.level > 0) {
        ctx.fillStyle = '#DB2777';
        ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`♥${catAff.level}`, catX, Math.min(rect.y + rect.h - (isVip ? 14 : 7), catY + catR + 7));
      }

      // Desired dessert speech bubble
      const bubbleX = catX + catR + (isNarrowCard ? 5 : 10);
      const bubbleRightPad = isVip ? (isNarrowCard ? 6 : 8) : (isNarrowCard ? 6 : 8);
      const bubbleW = rect.x + rect.w - bubbleX - bubbleRightPad;
      const bubbleH = rect.h - (isVip ? 20 : 14);
      const bubbleY = rect.y + 7;

      roundRectPath(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 10);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isVip ? '#F7D070' : '#EAD2B7';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const dessertR = Math.min(bubbleH * 0.34, bubbleW * (isNarrowCard ? 0.2 : 0.24), 21);
      drawDessert(ctx, order.targetTier, bubbleX + dessertR + 5, bubbleY + bubbleH * 0.5, dessertR, {
        showBadge: true,
        time: this.time,
      });

      const textX = bubbleX + dessertR * 2 + (isNarrowCard ? 8 : 13);
      const rightReserve = (!isVip && refreshRect) ? 20 : 6;
      const maxTextW = Math.max(24, bubbleX + bubbleW - textX - rightReserve);
      const reward = this.engine.getOrderReward(order);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isVip ? '#B45309' : '#5C3D2E';
      ctx.font = `800 ${Math.max(11, Math.min(14.5, bubbleH * 0.22))}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(`+${formatCoins(reward, 'floor')}`, textX, bubbleY + bubbleH * 0.35, maxTextW);

      if (hasMatchingOnBoard) {
        const badgeText = isDragMatch ? t(locale, 'dropToServe') : t(locale, 'tapToServe');
        const pillW = Math.min(Math.max(42, bubbleX + bubbleW - textX - 6), 66);
        roundRectPath(ctx, textX - 2, bubbleY + bubbleH * 0.55, pillW, 19, 9.5);
        ctx.fillStyle = isVip ? '#F59E0B' : '#52B788';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, textX - 2 + pillW / 2, bubbleY + bubbleH * 0.55 + 10, pillW - 4);
      } else if (!isNarrowCard) {
        // Show full dessert name on desktop/wide cards; keep narrow 390px cards clean & untruncated!
        const dName = locale === 'zh' ? getDessert(order.targetTier).zh : getDessert(order.targetTier).en;
        ctx.fillStyle = isVip ? '#D97706' : '#9C7B63';
        ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
        const fullMaxW = Math.max(24, bubbleX + bubbleW - textX - 6);
        let clipped = dName;
        if (ctx.measureText(clipped).width > fullMaxW) {
          while (clipped.length > 1 && ctx.measureText(clipped + '…').width > fullMaxW) {
            clipped = clipped.slice(0, -1);
          }
          clipped += '…';
        }
        ctx.fillText(clipped, textX, bubbleY + bubbleH * 0.69);
      } else {
        // Narrow card: crisp Lv.X tag that NEVER clips!
        ctx.fillStyle = isVip ? '#D97706' : '#9C7B63';
        ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
        ctx.fillText(`Lv.${order.targetTier}`, textX, bubbleY + bubbleH * 0.69);
      }

      // VIP top-left golden ribbon badge (always legible, even at 390px!)
      if (isVip) {
        const badgeW = 48;
        const badgeH = 15;
        roundRectPath(ctx, rect.x + 4, rect.y - 5, badgeW, badgeH, 7.5);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
        ctx.strokeStyle = '#5C3D2E';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 9px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t(locale, 'vipBadge'), rect.x + 4 + badgeW / 2, rect.y - 5 + badgeH / 2 + 0.5);
      }

      // Normal Order top-right Refresh (↻) circular button
      if (!isVip && refreshRect) {
        const rx = refreshRect.x + refreshRect.w / 2;
        const ry = refreshRect.y + refreshRect.h / 2;
        const onCd = refreshCd > 0;
        ctx.beginPath();
        ctx.arc(rx, ry, refreshRect.w / 2, 0, Math.PI * 2);
        ctx.fillStyle = onCd ? '#EFE3D4' : '#FFF4E2';
        ctx.fill();
        ctx.strokeStyle = onCd ? '#CBB69F' : '#85614D';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = onCd ? '#A08A76' : '#5C3D2E';
        ctx.font = onCd ? '800 9.5px system-ui, sans-serif' : '900 12.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(onCd ? String(Math.ceil(refreshCd)) : '↻', rx, ry + 0.5);
      }

      // VIP Patience Timer Bar
      if (isVip && typeof order.patienceSec === 'number' && typeof order.maxPatienceSec === 'number') {
        const pct = Math.max(0, Math.min(1, order.patienceSec / order.maxPatienceSec));
        const barX = rect.x + 8;
        const barY = rect.y + rect.h - 9;
        const barW = rect.w - 16;
        roundRectPath(ctx, barX, barY, barW, 5, 2.5);
        ctx.fillStyle = '#F3DFBA';
        ctx.fill();
        if (pct > 0.01) {
          roundRectPath(ctx, barX, barY, Math.max(5, barW * pct), 5, 2.5);
          ctx.fillStyle = pct < 0.28 ? '#EF4444' : '#F59E0B';
          ctx.fill();
        }
      }

      ctx.restore();
    }

    // Active Order Service Streak badge at bottom-center of counter
    const streak = this.engine.getServiceStreakState();
    if (streak.count >= 2) {
      const bonusPct = Math.round((streak.bonusMult - 1) * 100);
      const text = `🔥 ${t(locale, 'serviceStreak')} ×${streak.count} (+${bonusPct}%)`;
      ctx.save();
      ctx.font = '900 10px system-ui, -apple-system, sans-serif';
      const pw = Math.min(counterRect.w - 20, ctx.measureText(text).width + 18);
      const ph = 18;
      const px = counterRect.x + (counterRect.w - pw) / 2;
      const py = counterRect.y + counterRect.h - ph / 2 - 1;
      roundRectPath(ctx, px, py, pw, ph, 9);
      ctx.fillStyle = '#EA580C';
      ctx.fill();
      ctx.strokeStyle = '#5C3D2E';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      roundRectPath(ctx, px + 6, py + ph - 3.5, Math.max(4, (pw - 12) * streak.remainingRatio), 2, 1);
      ctx.fillStyle = '#FFF3B0';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px + pw / 2, py + ph * 0.44, pw - 8);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawBoard(ctx) {
    const theme = this.engine.getActiveTheme();
    const { boardRect, cellRects, cellSize } = this.layout;
    const size = this.engine.getBoardSize();

    // Order-ready cell highlighting sets (VIP gold vs regular emerald)
    /** @type {Set<number>} */
    const normalOrderTiers = new Set();
    /** @type {Set<number>} */
    const vipOrderTiers = new Set();
    for (const o of this.engine.state.orders) {
      if (o.isVip) vipOrderTiers.add(o.targetTier);
      else normalOrderTiers.add(o.targetTier);
    }

    // Idle merge-pair hint after 4.5s of no manual action
    const showHint = !this.dragState && (this.time - this.lastUserActionTime >= 4.5) && this.engine.getOnboardingStep() !== 0;
    const hintPair = showHint ? this.engine.findHintPair() : null;
    const hintSet = new Set(hintPair || []);

    ctx.save();
    roundRectPath(ctx, boardRect.x, boardRect.y, boardRect.w, boardRect.h, 20);
    ctx.fillStyle = theme.board;
    ctx.fill();
    ctx.strokeStyle = theme.boardStroke;
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let i = 0; i < size; i++) {
      const cell = cellRects[i];
      if (!cell) continue;
      const item = this.engine.state.board[i];
      const isSource = Boolean(this.dragState && this.dragState.cellIdx === i);
      const isMergeTarget = Boolean(
        this.dragState &&
        !isSource &&
        item &&
        !item.isGift &&
        item.tier === this.dragState.tier &&
        item.tier < 12
      );
      const isHovered = Boolean(
        (this.dragState && this.dragState.hoverCell === i && !isSource) ||
        (!this.dragState && this.hoverCellIdx === i && item)
      );
      const isVipMatch = Boolean(!isSource && item && !item.isGift && vipOrderTiers.has(item.tier));
      const isNormalMatch = Boolean(!isSource && item && !item.isGift && !isVipMatch && normalOrderTiers.has(item.tier));
      const isHintCell = Boolean(!isSource && hintSet.has(i));

      roundRectPath(ctx, cell.x, cell.y, cell.w, cell.h, 13);
      if (isHovered && isMergeTarget) {
        ctx.fillStyle = '#FFF3B0';
      } else if (isMergeTarget) {
        ctx.fillStyle = '#FFF8D6';
      } else if (item?.isGift) {
        ctx.fillStyle = '#FFF6DE';
      } else if (isVipMatch) {
        ctx.fillStyle = '#FFFBEB';
      } else if (isNormalMatch) {
        ctx.fillStyle = '#F3FFF7';
      } else if (isHintCell) {
        ctx.fillStyle = '#FFF5F8';
      } else if (isHovered) {
        ctx.fillStyle = '#FFFFFF';
      } else {
        ctx.fillStyle = theme.cell;
      }
      ctx.fill();

      if (isMergeTarget) {
        const glow = 0.55 + Math.sin(this.time * 10) * 0.35;
        ctx.strokeStyle = `rgba(255, 168, 0, ${glow})`;
        ctx.lineWidth = 3.2;
      } else if (item?.isGift) {
        ctx.strokeStyle = '#FF8FA3';
        ctx.lineWidth = 2.4;
      } else if (isVipMatch) {
        const glow = 0.65 + Math.sin(this.time * 6.5) * 0.3;
        ctx.strokeStyle = `rgba(245, 158, 11, ${glow})`;
        ctx.lineWidth = 2.8;
      } else if (isNormalMatch) {
        const glow = 0.6 + Math.sin(this.time * 5.5) * 0.28;
        ctx.strokeStyle = `rgba(82, 183, 136, ${glow})`;
        ctx.lineWidth = 2.5;
      } else if (isHintCell) {
        const glow = 0.5 + Math.sin(this.time * 6) * 0.35;
        ctx.strokeStyle = `rgba(255, 117, 143, ${glow})`;
        ctx.lineWidth = 2.5;
      } else if (isHovered && !this.dragState) {
        ctx.strokeStyle = '#D99B52';
        ctx.lineWidth = 2.2;
      } else {
        ctx.strokeStyle = theme.cellStroke;
        ctx.lineWidth = 1.6;
      }
      ctx.stroke();

      if (item && !this._inFlightSpawnCells.has(i)) {
        ctx.save();
        if (isSource) ctx.globalAlpha = 0.28;
        const cx = cell.x + cell.w / 2;
        const cy = cell.y + cell.h / 2;
        const hintPulse = isHintCell ? 1 + Math.sin(this.time * 6) * 0.055 : 1;
        const sc = this.cellScale[i] * hintPulse;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        if (item.isGift) {
          drawGiftBox(ctx, 0, 0, cellSize * 0.4, this.time);
        } else {
          drawDessert(ctx, item.tier, 0, 0, cellSize * 0.4, {
            showBadge: true,
            time: this.time,
          });
        }
        ctx.restore();

        // Compact corner order-ready indicator dot (so player never misses or accidentally merges away!)
        if ((isVipMatch || isNormalMatch) && cellSize >= 32) {
          const dotR = Math.max(6.5, Math.min(9, cellSize * 0.13));
          const dx = cell.x + dotR + 3;
          const dy = cell.y + dotR + 3;
          ctx.save();
          ctx.beginPath();
          ctx.arc(dx, dy, dotR, 0, Math.PI * 2);
          ctx.fillStyle = isVipMatch ? '#F59E0B' : '#52B788';
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `900 ${Math.round(dotR * 1.15)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isVipMatch ? '★' : '✓', dx, dy + 0.5);
          ctx.restore();
        }
      }
    }

    ctx.restore();
  }

  /**
   * Render the living on-stage Chef Cat Helper once hired (patrolling, dashing to merge, or napping).
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawChefHelper(ctx) {
    const info = this.engine.getAutoMergeProgress();
    if (!info.active) {
      this._chefHelperPos = null;
      return;
    }

    const br = this.layout.boardRect;
    const r = Math.max(13, Math.min(20, this.layout.cellSize * 0.28));
    const homeX = br.x + r + 8;
    const homeY = Math.max(this.layout.counterRect.y + this.layout.counterRect.h + r * 0.6, br.y - 2);
    const patrolOffset = info.paused ? 0 : Math.sin(this.time * 1.1) * Math.min(26, br.w * 0.08);
    let x = homeX + patrolOffset;
    let y = homeY - (this._chefBounce > 0 ? Math.sin((this._chefBounce / 0.28) * Math.PI) * 10 : 0);
    let dashing = this._chefBounce > 0;

    if (this._helperDash) {
      dashing = true;
      const p = Math.min(1, this._helperDash.t / this._helperDash.dur);
      const blend = p < 0.45 ? p / 0.45 : 1 - (p - 0.45) / 0.55;
      const ease = 1 - Math.pow(1 - blend, 2);
      x = x + (this._helperDash.targetX - x) * ease;
      y = y + (this._helperDash.targetY - y) * ease - Math.sin(blend * Math.PI) * 14;
    }

    this._chefHelperPos = { x, y, r };
    drawChefHelperCat(ctx, x, y, r, this.time, {
      paused: info.paused,
      progress: info.progress,
      dashing,
    });
  }

  /**
   * Floating live Combo Chain meter pill at top-right edge of the tray when streak >= 2.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawComboMeter(ctx) {
    const combo = this.engine.getComboState();
    if (combo.count < 2) return;

    const loc = this.engine.state.locale;
    const bonusPct = Math.round((combo.bonusMult - 1) * 100);
    const text = `🔥 ${t(loc, 'combo')} ×${combo.count} · +${bonusPct}%`;

    ctx.save();
    ctx.font = '900 11.5px system-ui, -apple-system, sans-serif';
    const pillW = Math.min(this.layout.boardRect.w - 16, ctx.measureText(text).width + 22);
    const pillH = 24;
    const px = this.layout.boardRect.x + this.layout.boardRect.w - pillW - 6;
    const py = Math.max(this.layout.counterRect.y + this.layout.counterRect.h + 2, this.layout.boardRect.y - 12);

    const pulse = 1 + Math.sin(this.time * 12) * 0.03;
    ctx.translate(px + pillW / 2, py + pillH / 2);
    ctx.scale(pulse, pulse);
    ctx.translate(-pillW / 2, -pillH / 2);

    roundRectPath(ctx, 0, 0, pillW, pillH, 12);
    ctx.fillStyle = combo.count >= 5 ? '#D97706' : '#FF5C8A';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Subtle remaining-window progress strip at bottom of pill
    const barW = Math.max(4, (pillW - 14) * combo.remainingRatio);
    roundRectPath(ctx, 7, pillH - 4.5, barW, 2.5, 1.2);
    ctx.fillStyle = '#FFF3B0';
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, pillW / 2, pillH * 0.44, pillW - 10);
    ctx.restore();
  }

  /**
   * Subtle floating desktop tooltip pill showing hovered dessert name + live G/s.
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawHoverTooltip(ctx) {
    if (this.dragState || this.hoverCellIdx < 0 || this.hoverCellIdx >= this.engine.getBoardSize()) return;
    const item = this.engine.state.board[this.hoverCellIdx];
    if (!item || item.isGift) return;

    const loc = this.engine.state.locale;
    const d = getDessert(item.tier);
    const liveRate = d.incomePerSec * this.engine.getTotalMultiplier();
    const label = `Lv.${d.tier} ${loc === 'zh' ? d.zh : d.en} · +${formatCoins(liveRate, 'floor')}${t(loc, 'perSec')}`;

    ctx.save();
    ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
    const tw = Math.min(this.width - 28, ctx.measureText(label).width + 20);
    const th = 22;
    const tx = this.layout.boardRect.x + this.layout.boardRect.w / 2;
    const ty = Math.max(this.layout.counterRect.y + this.layout.counterRect.h + 2, this.layout.boardRect.y - 11);
    roundRectPath(ctx, tx - tw / 2, ty - th / 2, tw, th, 11);
    ctx.fillStyle = 'rgba(74, 44, 29, 0.9)';
    ctx.fill();
    ctx.fillStyle = '#FFF8EC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx, ty + 0.5, tw - 12);
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawFlyingMerges(ctx) {
    for (const a of this.flyingAnims) {
      const p = Math.min(1, a.t / a.dur);
      const ease = 1 - Math.pow(1 - p, 2);
      const arcH = a.arcHeight || 18;
      const x = a.fromX + (a.toX - a.fromX) * ease;
      const y = a.fromY + (a.toY - a.fromY) * ease - Math.sin(p * Math.PI) * arcH;
      const isSpawn = typeof a.targetCell === 'number';
      const sc = isSpawn ? 0.55 + 0.45 * ease : 1 - p * 0.15;
      ctx.save();
      ctx.globalAlpha = isSpawn ? 0.95 : 1 - p * 0.4;
      drawDessert(ctx, a.tier, x, y, this.layout.cellSize * 0.4 * sc, {
        showBadge: isSpawn,
        time: this.time,
      });
      ctx.restore();
    }
  }

  /**
   * 3-Step guided first-time micro-onboarding (Merge -> Serve Cat -> First Upgrade).
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawTutorialHint(ctx) {
    if (this.dragState) return;
    const step = this.engine.getOnboardingStep();
    if (step < 0) return;

    const loc = this.engine.state.locale;
    const drawBanner = (/** @type {string} */ msg, /** @type {string} */ bg) => {
      ctx.save();
      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      const maxW = this.layout.boardRect.w - 14;
      const tw = Math.min(maxW, ctx.measureText(msg).width + 24);
      const tx = this.layout.boardRect.x + this.layout.boardRect.w / 2;
      const ty = this.layout.boardRect.y + this.layout.boardRect.h - 14;
      roundRectPath(ctx, tx - tw / 2, ty - 13, tw, 24, 12);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = '#FFF8F0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, tx, ty - 1, tw - 12);
      ctx.restore();
    };

    if (step === 0) {
      const size = this.engine.getBoardSize();
      let idxA = -1;
      let idxB = -1;
      for (let i = 0; i < size; i++) {
        const a = this.engine.state.board[i];
        if (!a || a.isGift) continue;
        for (let j = i + 1; j < size; j++) {
          const b = this.engine.state.board[j];
          if (b && !b.isGift && b.tier === a.tier) {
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
      ctx.strokeStyle = 'rgba(255, 117, 143, 0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👆', hx, hy);
      ctx.restore();

      drawBanner(t(loc, 'tutorialHint'), 'rgba(92, 61, 46, 0.9)');
      return;
    }

    if (step === 1 && this.engine.state.orders.length > 0 && this.layout.orderRects.length > 0) {
      const ord = this.engine.state.orders[0];
      const slot = this.layout.orderRects[0];
      const matchIdx = this.engine.state.board.findIndex((it) => it && !it.isGift && it.tier === ord.targetTier);
      if (matchIdx >= 0 && slot) {
        const cell = this.layout.cellRects[matchIdx];
        const sx = cell.x + cell.w / 2;
        const sy = cell.y + cell.h / 2;
        const tx = slot.rect.x + slot.rect.w / 2;
        const ty = slot.rect.y + slot.rect.h - 10;
        const phase = (this.time * 0.9) % 1;
        const ease = phase < 0.72 ? phase / 0.72 : 1;

        ctx.save();
        ctx.strokeStyle = 'rgba(82, 183, 136, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('👆', sx + (tx - sx) * ease, sy + (ty - sy) * ease + 12);
        ctx.restore();
        drawBanner(t(loc, 'tutorialServe'), 'rgba(58, 148, 105, 0.93)');
      }
      return;
    }

    if (step === 2) {
      drawBanner(t(loc, 'tutorialUpgrade'), 'rgba(217, 119, 6, 0.92)');
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawActionRow(ctx) {
    this._drawOvenBar(ctx);
    this._drawMergeButton(ctx);
    this._drawSortButton(ctx);
    this._drawSellBin(ctx);
  }

  /**
   * Smart 1-tap safe Merge button (merges best pair while protecting active orders).
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawMergeButton(ctx) {
    const r = this.layout.mergeRect;
    const locale = this.engine.state.locale;
    const hasPair = this.engine.findHintPair() !== null;
    const pulse = hasPair ? 1 + Math.sin(this.time * 5.5) * 0.025 : 1;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(this.mergeBtnScale * pulse, this.mergeBtnScale * pulse);
    ctx.translate(-r.w / 2, -r.h / 2);

    roundRectPath(ctx, 0, 4, r.w, r.h, 15);
    ctx.fillStyle = hasPair ? '#C84B6E' : '#B5A392';
    ctx.fill();

    roundRectPath(ctx, 0, 0, r.w, r.h - 4, 15);
    ctx.fillStyle = hasPair ? '#FF758F' : '#EFE3D5';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = hasPair ? '#FFFFFF' : '#8B7A6B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText('✨', r.w / 2, r.h * 0.34);
    ctx.font = '800 10.5px system-ui, -apple-system, sans-serif';
    ctx.fillText(t(locale, 'mergeBtn'), r.w / 2, r.h * 0.70, r.w - 6);

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawOvenBar(ctx) {
    const o = this.layout.ovenRect;
    const locale = this.engine.state.locale;
    const progress = this.engine.getOvenProgress();
    const heat = this.engine.getOvenHeat();
    const isHot = this.engine.isOvenHot();
    const isFull = this.engine.getEmptyIndices().length === 0;
    const spawnTier = getSpawnTier(this.engine.state.upgrades.baseTier);
    const shakeX = this.ovenShake > 0 ? Math.sin(this.time * 55) * 6 * (this.ovenShake / 0.32) : 0;

    ctx.save();
    ctx.translate(o.x + o.w / 2 + shakeX, o.y + o.h / 2);
    ctx.scale(this.ovenScale, this.ovenScale);
    ctx.translate(-o.w / 2, -o.h / 2);

    roundRectPath(ctx, 0, 4, o.w, o.h, 16);
    ctx.fillStyle = isFull ? '#B96A6A' : isHot ? '#B45309' : '#C96839';
    ctx.fill();

    roundRectPath(ctx, 0, 0, o.w, o.h - 4, 16);
    const btnGrad = ctx.createLinearGradient(0, 0, 0, o.h);
    if (isFull) {
      btnGrad.addColorStop(0, '#E89B9B');
      btnGrad.addColorStop(1, '#D97B7B');
    } else if (isHot) {
      btnGrad.addColorStop(0, '#FFE066');
      btnGrad.addColorStop(1, '#F59E0B');
    } else {
      btnGrad.addColorStop(0, '#FFAE6D');
      btnGrad.addColorStop(1, '#F28444');
    }
    ctx.fillStyle = btnGrad;
    ctx.fill();
    ctx.strokeStyle = isHot ? '#92400E' : '#5C3D2E';
    ctx.lineWidth = isHot ? 2.6 : 2.2;
    ctx.stroke();

    const iconR = Math.min(20, (o.h - 14) * 0.42);
    ctx.fillStyle = 'rgba(255, 248, 236, 0.92)';
    ctx.beginPath();
    ctx.arc(o.h * 0.52, (o.h - 4) / 2, iconR + 4, 0, Math.PI * 2);
    ctx.fill();
    drawDessert(ctx, spawnTier, o.h * 0.52, (o.h - 4) / 2, iconR * 0.9, { showBadge: true, time: this.time });

    const leftX = o.h * 0.98 + 4;
    const barW = Math.max(40, o.w - leftX - 12);
    ctx.fillStyle = isHot ? '#4A2C1D' : '#FFFFFF';
    ctx.font = `800 ${Math.max(12, Math.min(16, o.h * 0.24))}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const label = isFull
      ? t(locale, 'boardFull')
      : isHot
        ? `✨ ${t(locale, 'ovenHot')}`
        : `🔥 ${t(locale, 'ovenTap')}`;
    ctx.fillText(label, leftX, o.h * 0.31, barW);

    const barY = o.h * 0.57;
    const barH = 11;
    roundRectPath(ctx, leftX, barY, barW, barH, 5.5);
    ctx.fillStyle = 'rgba(92, 61, 46, 0.35)';
    ctx.fill();

    if (progress > 0.01) {
      roundRectPath(ctx, leftX, barY, Math.max(10, barW * progress), barH, 5.5);
      ctx.fillStyle = isFull ? '#FFD6A5' : isHot ? '#FFFFFF' : '#FFF3B0';
      ctx.fill();
    }

    // Subtle warm oven-heat streak strip right beneath the bake progress bar
    if (heat > 0.04 && !isFull) {
      const heatY = barY + barH + 3;
      roundRectPath(ctx, leftX, heatY, Math.max(6, barW * heat), 3.5, 1.8);
      ctx.fillStyle = isHot ? '#EF4444' : '#FFF3B0';
      ctx.fill();
    }

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawSortButton(ctx) {
    const r = this.layout.sortRect;
    const locale = this.engine.state.locale;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(this.sortScale, this.sortScale);
    ctx.translate(-r.w / 2, -r.h / 2);

    roundRectPath(ctx, 0, 4, r.w, r.h, 15);
    ctx.fillStyle = '#4B7B99';
    ctx.fill();

    roundRectPath(ctx, 0, 0, r.w, r.h - 4, 15);
    ctx.fillStyle = '#74B3CE';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('⇅', r.w / 2, r.h * 0.34);
    ctx.font = '800 11px system-ui, -apple-system, sans-serif';
    ctx.fillText(t(locale, 'sortBtn'), r.w / 2, r.h * 0.68, r.w - 8);

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawSellBin(ctx) {
    const r = this.layout.sellRect;
    const locale = this.engine.state.locale;
    const dragging = Boolean(this.dragState);
    const hovering = Boolean(this.dragState && this.dragState.hoverSell);
    const scale = hovering ? 1.09 : this.sellScale;

    ctx.save();
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-r.w / 2, -r.h / 2);

    roundRectPath(ctx, 0, 4, r.w, r.h, 15);
    ctx.fillStyle = hovering ? '#B91C1C' : dragging ? '#C26D27' : '#9C7B63';
    ctx.fill();

    roundRectPath(ctx, 0, 0, r.w, r.h - 4, 15);
    ctx.fillStyle = hovering ? '#EF4444' : dragging ? '#F59E0B' : '#EED9C4';
    ctx.fill();
    ctx.strokeStyle = '#5C3D2E';
    ctx.lineWidth = hovering ? 2.8 : 2.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const ix = r.w / 2;
    const iy = r.h * 0.34;
    if (dragging) {
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = '#5C3D2E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(ix, iy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5C3D2E';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.fillText('G', ix, iy + 0.5);
    } else {
      ctx.strokeStyle = '#5C3D2E';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ix - 8, iy - 5);
      ctx.lineTo(ix + 8, iy - 5);
      ctx.moveTo(ix - 3, iy - 8);
      ctx.lineTo(ix + 3, iy - 8);
      ctx.stroke();
      roundRectPath(ctx, ix - 6.5, iy - 4, 13, 12, 2.5);
      ctx.fillStyle = '#FFF7EB';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix - 2.2, iy - 1);
      ctx.lineTo(ix - 2.2, iy + 5);
      ctx.moveTo(ix + 2.2, iy - 1);
      ctx.lineTo(ix + 2.2, iy + 5);
      ctx.stroke();
    }

    ctx.fillStyle = dragging ? '#FFFFFF' : '#5C3D2E';
    if (this.dragState) {
      const val = getSellValue(this.dragState.tier, this.engine.getTotalMultiplier());
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(`+${formatCoins(val, 'floor')}`, r.w / 2, r.h * 0.72, r.w - 8);
    } else {
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      ctx.fillText(t(locale, 'sellBtn'), r.w / 2, r.h * 0.72, r.w - 8);
    }

    ctx.restore();
  }

  /**
   * Compute current screen coordinates and radius for a floating Lucky Cat Balloon.
   * @param {import('../core/GameEngine.js').LuckyBalloon | null} [b]
   */
  getBalloonScreenPos(b = this.engine.balloon) {
    if (!b) return null;
    const x = b.direction > 0 ? b.progress * this.width : (1 - b.progress) * this.width;
    const baseY = this.height * b.yRatio;
    const y = baseY + Math.sin(this.time * 2.8 + b.progress * 7) * 14;
    const r = Math.max(22, Math.min(30, this.width * 0.062));
    return { x, y, r };
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  _drawLuckyBalloon(ctx) {
    const pos = this.getBalloonScreenPos();
    if (!pos) return;
    drawLuckyBalloon(ctx, pos.x, pos.y, pos.r, this.time);
  }

  /**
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
    for (const c of this.confetti) {
      const alpha = Math.max(0, 1 - Math.pow(c.life / c.maxLife, 1.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    for (const rg of this.rings) {
      const alpha = Math.max(0, 1 - rg.life / rg.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = Math.max(1.5, 4.2 * alpha);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = p.kind === 'steam' ? alpha * 0.55 : alpha;
      if (p.kind === 'star') {
        drawStar(ctx, p.x, p.y, p.size * 1.15, p.color, '#5C3D2E');
      } else if (p.kind === 'heart') {
        drawHeart(ctx, p.x, p.y, p.size * 1.45, p.color);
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
      const fontSize = Math.round(15.5 * f.scale);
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

    for (const qb of this.quipBubbles) {
      const p = qb.life / qb.maxLife;
      const alpha = p < 0.14 ? p / 0.14 : Math.max(0, 1 - Math.pow((p - 0.14) / 0.86, 2));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 11.5px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      const tw = Math.min(this.width - 28, ctx.measureText(qb.text).width + 20);
      const th = 24;
      roundRectPath(ctx, qb.x - tw / 2, qb.y - th / 2, tw, th, 12);
      ctx.fillStyle = 'rgba(255, 252, 245, 0.96)';
      ctx.fill();
      ctx.strokeStyle = qb.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = qb.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(qb.text, qb.x, qb.y + 0.5, tw - 12);
      ctx.restore();
    }
  }
}
