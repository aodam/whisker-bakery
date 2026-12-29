// @ts-check
/**
 * Pure TypeScript/JS Game Engine for Whisker Bakery: Merge & Idle.
 * Completely independent of DOM / Canvas / Browser globals so it can be
 * unit tested directly and ported cleanly to WeChat / Douyin / CrazyGames.
 */

import {
  BOARD_SIZE,
  MAX_TIER,
  MAX_ORDERS,
  FEVER_THRESHOLD,
  FEVER_DURATION_SEC,
  FEVER_MULTIPLIER,
  BOOST_DURATION_SEC,
  BOOST_MULTIPLIER,
  BOOST_COOLDOWN_SEC,
  OFFLINE_MAX_SEC,
  OFFLINE_MIN_MODAL_SEC,
  OFFLINE_EFFICIENCY,
  SAVE_VERSION,
  UPGRADES,
  UPGRADE_KEYS,
  CAT_VARIANTS,
  getDessert,
  getUpgradeCost,
  getOvenIntervalSec,
  getSpawnTier,
  getAutoMergeIntervalSec,
  getProfitMultiplier,
} from './config.js';
import { detectDefaultLocale } from './i18n.js';

/**
 * @typedef {{ id: string, tier: number, createdAt: number }} BoardItem
 * @typedef {{ id: string, catVariant: number, targetTier: number, baseRewardCoins: number, arrivedAt: number }} CustomerOrder
 * @typedef {{ ovenSpeed: number, baseTier: number, autoMerge: number, profitMult: number }} UpgradeLevels
 * @typedef {{
 *   version: number,
 *   coins: number,
 *   totalEarned: number,
 *   highestTier: number,
 *   board: (BoardItem | null)[],
 *   upgrades: UpgradeLevels,
 *   orders: CustomerOrder[],
 *   ordersCompleted: number,
 *   mergesCompleted: number,
 *   feverProgress: number,
 *   feverRemainingSec: number,
 *   boostRemainingSec: number,
 *   boostCooldownSec: number,
 *   lastSavedAt: number,
 *   muted: boolean,
 *   locale: 'en' | 'zh'
 * }} GameState
 */

export class GameEngine {
  /**
   * @param {{ now?: () => number, rng?: () => number, initialLocale?: 'en' | 'zh' }} [options]
   */
  constructor(options = {}) {
    this._now = options.now || (() => Date.now());
    this._rng = options.rng || (() => Math.random());
    this._uidCounter = 1;
    /** @type {Map<string, Set<(payload: any) => void>>} */
    this._listeners = new Map();

    this.ovenTimer = 0;
    this.autoMergeTimer = 0;
    this.orderSpawnTimer = 0;
    this.lastMergeAt = 0;
    this.comboCount = 0;
    this.incomeTickAccumulator = 0;

    /** @type {GameState} */
    this.state = this.createFreshState(options.initialLocale || detectDefaultLocale());
  }

  /**
   * @param {string} prefix
   */
  _nextId(prefix) {
    this._uidCounter += 1;
    return `${prefix}_${this._now()}_${this._uidCounter}`;
  }

  /**
   * Subscribe to an engine event.
   * @param {string} event
   * @param {(payload: any) => void} handler
   * @returns {() => void} unsubscribe
   */
  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => {
      const set = this._listeners.get(event);
      if (set) set.delete(handler);
    };
  }

  /**
   * @param {string} event
   * @param {any} [payload]
   */
  emit(event, payload) {
    const set = this._listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }

  /**
   * Create a brand new starter bakery with two Lv.1 desserts ready to merge.
   * @param {'en' | 'zh'} locale
   * @returns {GameState}
   */
  createFreshState(locale = 'en') {
    const now = this._now();
    /** @type {(BoardItem | null)[]} */
    const board = new Array(BOARD_SIZE).fill(null);
    // Place 2 starter doughs in center cells (row 1, col 1 & 2) for instant onboarding
    board[5] = { id: this._nextId('item'), tier: 1, createdAt: now };
    board[6] = { id: this._nextId('item'), tier: 1, createdAt: now };

    const firstOrder = this._createOrderObject(2, 0, now);

    return {
      version: SAVE_VERSION,
      coins: 15,
      totalEarned: 15,
      highestTier: 1,
      board,
      upgrades: {
        ovenSpeed: 0,
        baseTier: 0,
        autoMerge: 0,
        profitMult: 0,
      },
      orders: [firstOrder],
      ordersCompleted: 0,
      mergesCompleted: 0,
      feverProgress: 0,
      feverRemainingSec: 0,
      boostRemainingSec: 0,
      boostCooldownSec: 0,
      lastSavedAt: now,
      muted: false,
      locale,
    };
  }

  /**
   * Reset game state to a fresh bakery while preserving user's locale & mute preference.
   */
  reset() {
    const { locale, muted } = this.state;
    this.state = this.createFreshState(locale);
    this.state.muted = muted;
    this.ovenTimer = 0;
    this.autoMergeTimer = 0;
    this.orderSpawnTimer = 0;
    this.comboCount = 0;
    this.emit('reset', this.state);
    this.emit('stateChanged', this.state);
  }

  /**
   * Current global profit multiplier including upgrades, Fever, and 2x Boost.
   */
  getTotalMultiplier() {
    let mult = getProfitMultiplier(this.state.upgrades.profitMult);
    if (this.state.feverRemainingSec > 0) mult *= FEVER_MULTIPLIER;
    if (this.state.boostRemainingSec > 0) mult *= BOOST_MULTIPLIER;
    return mult;
  }

  /**
   * Base income per second before temporary Fever/Boost multipliers (used for offline earnings).
   */
  getBaseIncomePerSec() {
    const upgradeMult = getProfitMultiplier(this.state.upgrades.profitMult);
    let sum = 0;
    for (const item of this.state.board) {
      if (item) {
        sum += getDessert(item.tier).incomePerSec;
      }
    }
    return sum * upgradeMult;
  }

  /**
   * Live income per second including Fever & Boost multipliers.
   */
  getLiveIncomePerSec() {
    let sum = 0;
    for (const item of this.state.board) {
      if (item) {
        sum += getDessert(item.tier).incomePerSec;
      }
    }
    return sum * this.getTotalMultiplier();
  }

  /**
   * Oven spawn interval in seconds.
   */
  getOvenInterval() {
    return getOvenIntervalSec(this.state.upgrades.ovenSpeed);
  }

  /**
   * Normalized 0..1 progress of oven baking bar.
   */
  getOvenProgress() {
    const interval = this.getOvenInterval();
    return Math.max(0, Math.min(1, this.ovenTimer / interval));
  }

  /**
   * Count empty board slots.
   */
  getEmptyIndices() {
    /** @type {number[]} */
    const empty = [];
    for (let i = 0; i < BOARD_SIZE; i++) {
      if (!this.state.board[i]) empty.push(i);
    }
    return empty;
  }

  /**
   * Advance simulation by dtSec seconds.
   * @param {number} dtSec
   */
  tick(dtSec) {
    if (!Number.isFinite(dtSec) || dtSec <= 0) return;
    const clampedDt = Math.min(dtSec, 1.0);

    // 1. Timers (Fever, Boost, Cooldown)
    if (this.state.feverRemainingSec > 0) {
      this.state.feverRemainingSec = Math.max(0, this.state.feverRemainingSec - clampedDt);
      if (this.state.feverRemainingSec === 0) {
        this.emit('feverEnd');
      }
    }
    if (this.state.boostRemainingSec > 0) {
      this.state.boostRemainingSec = Math.max(0, this.state.boostRemainingSec - clampedDt);
      if (this.state.boostRemainingSec === 0) {
        this.emit('boostEnd');
      }
    }
    if (this.state.boostCooldownSec > 0) {
      this.state.boostCooldownSec = Math.max(0, this.state.boostCooldownSec - clampedDt);
    }

    // 2. Passive idle income
    const liveRate = this.getLiveIncomePerSec();
    if (liveRate > 0) {
      const gained = liveRate * clampedDt;
      this.state.coins += gained;
      this.state.totalEarned += gained;

      // Emit periodic visual coin sparkle tick every 1.2 seconds
      this.incomeTickAccumulator += clampedDt;
      if (this.incomeTickAccumulator >= 1.2) {
        this.incomeTickAccumulator -= 1.2;
        this.emit('incomePulse', { rate: liveRate });
      }
    }

    // 3. Magic Oven auto-spawn
    const emptySlots = this.getEmptyIndices();
    const ovenInterval = this.getOvenInterval();
    if (emptySlots.length > 0) {
      this.ovenTimer += clampedDt;
      if (this.ovenTimer >= ovenInterval) {
        this.ovenTimer -= ovenInterval;
        this.spawnFromOven();
      }
    } else {
      // Keep oven topped up near ready when board is full
      this.ovenTimer = Math.min(this.ovenTimer, ovenInterval * 0.95);
    }

    // 4. Cat Auto-Merge Helper
    const autoInterval = getAutoMergeIntervalSec(this.state.upgrades.autoMerge);
    if (Number.isFinite(autoInterval)) {
      this.autoMergeTimer += clampedDt;
      if (this.autoMergeTimer >= autoInterval) {
        if (this.performAutoMerge()) {
          this.autoMergeTimer = 0;
        } else {
          // Wait slightly before checking again if no pairs exist
          this.autoMergeTimer = autoInterval * 0.75;
        }
      }
    }

    // 5. Customer Order spawning
    if (this.state.orders.length < MAX_ORDERS) {
      this.orderSpawnTimer += clampedDt;
      const delay = this.state.orders.length === 0 ? 1.2 : 2.5;
      if (this.orderSpawnTimer >= delay) {
        this.orderSpawnTimer = 0;
        this.spawnCustomerOrder();
      }
    }
  }

  /**
   * Spawn a dessert from the oven into a random empty slot.
   * @param {number} [preferredIdx]
   * @returns {number} cell index or -1 if board full
   */
  spawnFromOven(preferredIdx) {
    const empty = this.getEmptyIndices();
    if (empty.length === 0) {
      this.emit('boardFull');
      return -1;
    }
    const idx = (preferredIdx !== undefined && !this.state.board[preferredIdx])
      ? preferredIdx
      : empty[Math.floor(this._rng() * empty.length)];
    const tier = getSpawnTier(this.state.upgrades.baseTier);
    const item = {
      id: this._nextId('item'),
      tier,
      createdAt: this._now(),
    };
    this.state.board[idx] = item;
    if (tier > this.state.highestTier) {
      this.state.highestTier = tier;
      this.emit('newDiscovery', { tier, dessert: getDessert(tier) });
    }
    this.emit('spawn', { index: idx, item });
    this.emit('stateChanged', this.state);
    return idx;
  }

  /**
   * Player taps the Magic Oven to speed up baking (3 taps = immediate bake).
   * @returns {{ spawned: boolean, index: number, boardFull: boolean }}
   */
  tapOven() {
    if (this.getEmptyIndices().length === 0) {
      this.emit('boardFull');
      return { spawned: false, index: -1, boardFull: true };
    }
    const interval = this.getOvenInterval();
    this.ovenTimer += interval * 0.36;
    this.emit('ovenTap', { progress: this.getOvenProgress() });
    if (this.ovenTimer >= interval) {
      this.ovenTimer = 0;
      const idx = this.spawnFromOven();
      return { spawned: idx >= 0, index: idx, boardFull: false };
    }
    return { spawned: false, index: -1, boardFull: false };
  }

  /**
   * Drag/drop action between two board indices: merge if identical tier, move if empty, swap if different.
   * @param {number} fromIdx
   * @param {number} toIdx
   * @returns {{ action: 'none' | 'move' | 'swap' | 'merge', tier?: number, combo?: number, bonusCoins?: number }}
   */
  tryMoveOrMerge(fromIdx, toIdx) {
    if (
      fromIdx < 0 || fromIdx >= BOARD_SIZE ||
      toIdx < 0 || toIdx >= BOARD_SIZE ||
      fromIdx === toIdx
    ) {
      return { action: 'none' };
    }

    const source = this.state.board[fromIdx];
    if (!source) return { action: 'none' };
    const target = this.state.board[toIdx];

    // Move to empty slot
    if (!target) {
      this.state.board[toIdx] = source;
      this.state.board[fromIdx] = null;
      this.emit('move', { fromIdx, toIdx, item: source });
      this.emit('stateChanged', this.state);
      return { action: 'move' };
    }

    // Merge identical tiers if below MAX_TIER
    if (source.tier === target.tier && source.tier < MAX_TIER) {
      const now = this._now();
      if (now - this.lastMergeAt <= 2600) {
        this.comboCount = Math.min(8, this.comboCount + 1);
      } else {
        this.comboCount = 1;
      }
      this.lastMergeAt = now;

      const newTier = source.tier + 1;
      const newItem = {
        id: this._nextId('item'),
        tier: newTier,
        createdAt: now,
      };
      this.state.board[fromIdx] = null;
      this.state.board[toIdx] = newItem;
      this.state.mergesCompleted += 1;

      const dessert = getDessert(newTier);
      const comboMult = 1 + (this.comboCount - 1) * 0.15;
      const bonusCoins = Math.max(2, Math.round(dessert.incomePerSec * 4 * this.getTotalMultiplier() * comboMult));
      this.state.coins += bonusCoins;
      this.state.totalEarned += bonusCoins;

      let isNewDiscovery = false;
      if (newTier > this.state.highestTier) {
        this.state.highestTier = newTier;
        isNewDiscovery = true;
      }

      // Small fever boost on merges too
      this._addFeverProgress(6);

      this.emit('merge', {
        fromIdx,
        toIdx,
        tier: newTier,
        item: newItem,
        combo: this.comboCount,
        bonusCoins,
        isNewDiscovery,
      });

      if (isNewDiscovery) {
        this.emit('newDiscovery', { tier: newTier, dessert });
      }
      this.emit('stateChanged', this.state);
      return { action: 'merge', tier: newTier, combo: this.comboCount, bonusCoins };
    }

    // Swap different tiers (or two max-tier items)
    this.state.board[toIdx] = source;
    this.state.board[fromIdx] = target;
    this.emit('swap', { fromIdx, toIdx, source, target });
    this.emit('stateChanged', this.state);
    return { action: 'swap' };
  }

  /**
   * Find the lowest-tier mergeable pair on the board and automatically merge them.
   * @returns {boolean}
   */
  performAutoMerge() {
    /** @type {Map<number, number[]>} */
    const byTier = new Map();
    for (let i = 0; i < BOARD_SIZE; i++) {
      const item = this.state.board[i];
      if (!item || item.tier >= MAX_TIER) continue;
      if (!byTier.has(item.tier)) byTier.set(item.tier, []);
      byTier.get(item.tier).push(i);
    }

    const tiers = Array.from(byTier.keys()).sort((a, b) => a - b);
    for (const tier of tiers) {
      const indices = byTier.get(tier);
      if (indices && indices.length >= 2) {
        const fromIdx = indices[0];
        const toIdx = indices[1];
        const result = this.tryMoveOrMerge(fromIdx, toIdx);
        if (result.action === 'merge') {
          this.emit('autoMerge', { fromIdx, toIdx, tier: result.tier });
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Create a new customer order tailored to the player's current progression.
   * @param {number} targetTier
   * @param {number} catVariant
   * @param {number} now
   * @returns {CustomerOrder}
   */
  _createOrderObject(targetTier, catVariant, now) {
    const dessert = getDessert(targetTier);
    const baseRewardCoins = Math.max(18, Math.round(dessert.incomePerSec * 45));
    return {
      id: this._nextId('ord'),
      catVariant,
      targetTier,
      baseRewardCoins,
      arrivedAt: now,
    };
  }

  /**
   * Calculate current payout for an order (scales dynamically with upgrades & Fever).
   * @param {CustomerOrder} order
   */
  getOrderReward(order) {
    return Math.round(order.baseRewardCoins * this.getTotalMultiplier());
  }

  /**
   * Spawn a smartly-chosen customer order.
   * @returns {CustomerOrder | null}
   */
  spawnCustomerOrder() {
    if (this.state.orders.length >= MAX_ORDERS) return null;

    const minTier = Math.min(MAX_TIER, Math.max(2, getSpawnTier(this.state.upgrades.baseTier) + 1));
    const maxTier = Math.min(MAX_TIER, Math.max(minTier, this.state.highestTier));

    // Collect candidate tiers with a gentle bias toward reachable/higher tiers
    /** @type {number[]} */
    const candidates = [];
    for (let t = minTier; t <= maxTier; t++) {
      candidates.push(t);
    }
    // Occasionally challenge the player to craft highestTier + 1 (once they've done 2+ orders)
    if (this.state.ordersCompleted >= 2 && this.state.highestTier < MAX_TIER && this._rng() < 0.35) {
      candidates.push(this.state.highestTier + 1);
    }

    const existingTiers = new Set(this.state.orders.map((o) => o.targetTier));
    const distinctCandidates = candidates.filter((t) => !existingTiers.has(t));
    const pool = distinctCandidates.length > 0 ? distinctCandidates : candidates;
    const targetTier = pool[Math.floor(this._rng() * pool.length)];

    // Pick a cat not currently at the counter if possible
    const activeCats = new Set(this.state.orders.map((o) => o.catVariant));
    const freeCats = CAT_VARIANTS.map((c) => c.id).filter((id) => !activeCats.has(id));
    const catPool = freeCats.length > 0 ? freeCats : CAT_VARIANTS.map((c) => c.id);
    const catVariant = catPool[Math.floor(this._rng() * catPool.length)];

    const order = this._createOrderObject(targetTier, catVariant, this._now());
    this.state.orders.push(order);
    this.emit('orderArrived', { order });
    this.emit('stateChanged', this.state);
    return order;
  }

  /**
   * Deliver a dessert from board cell to a specific customer order.
   * @param {number} cellIdx
   * @param {string} orderId
   * @returns {{ success: boolean, reward?: number, order?: CustomerOrder }}
   */
  deliverOrder(cellIdx, orderId) {
    if (cellIdx < 0 || cellIdx >= BOARD_SIZE) return { success: false };
    const item = this.state.board[cellIdx];
    if (!item) return { success: false };

    const orderIdx = this.state.orders.findIndex((o) => o.id === orderId);
    if (orderIdx < 0) return { success: false };
    const order = this.state.orders[orderIdx];

    if (item.tier !== order.targetTier) return { success: false };

    const reward = this.getOrderReward(order);
    this.state.board[cellIdx] = null;
    this.state.orders.splice(orderIdx, 1);
    this.state.coins += reward;
    this.state.totalEarned += reward;
    this.state.ordersCompleted += 1;

    this._addFeverProgress(35);

    this.emit('orderDelivered', { cellIdx, order, reward });
    this.emit('stateChanged', this.state);
    return { success: true, reward, order };
  }

  /**
   * Convenience helper: click a customer card to auto-deliver any matching dessert from the board.
   * @param {string} orderId
   */
  deliverOrderByClick(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return { success: false };
    const cellIdx = this.state.board.findIndex((it) => it && it.tier === order.targetTier);
    if (cellIdx < 0) return { success: false };
    return this.deliverOrder(cellIdx, orderId);
  }

  /**
   * @param {number} amount
   */
  _addFeverProgress(amount) {
    if (this.state.feverRemainingSec > 0) return;
    this.state.feverProgress += amount;
    if (this.state.feverProgress >= FEVER_THRESHOLD) {
      this.state.feverProgress = 0;
      this.state.feverRemainingSec = FEVER_DURATION_SEC;
      this.emit('feverStart', { durationSec: FEVER_DURATION_SEC });
    }
  }

  /**
   * Purchase an upgrade if affordable and below max level.
   * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult'} key
   * @returns {{ success: boolean, newLevel?: number, cost?: number }}
   */
  buyUpgrade(key) {
    const def = UPGRADES[key];
    if (!def) return { success: false };
    const currentLevel = this.state.upgrades[key];
    if (currentLevel >= def.maxLevel) return { success: false };

    const cost = getUpgradeCost(key, currentLevel);
    if (this.state.coins < cost) return { success: false };

    this.state.coins -= cost;
    this.state.upgrades[key] = currentLevel + 1;

    // If baseTier upgraded, immediately ensure highestTier tracks it
    if (key === 'baseTier') {
      const spawnTier = getSpawnTier(this.state.upgrades.baseTier);
      if (spawnTier > this.state.highestTier) {
        this.state.highestTier = spawnTier;
      }
    }

    this.emit('upgradeBought', { key, newLevel: currentLevel + 1, cost });
    this.emit('stateChanged', this.state);
    return { success: true, newLevel: currentLevel + 1, cost };
  }

  /**
   * Activate 2x income boost (from rewarded ad or free web cooldown button).
   * @param {number} [durationSec]
   */
  activateBoost(durationSec = BOOST_DURATION_SEC) {
    if (this.state.boostRemainingSec > 0 || this.state.boostCooldownSec > 0) {
      return false;
    }
    this.state.boostRemainingSec = durationSec;
    this.state.boostCooldownSec = BOOST_COOLDOWN_SEC + durationSec;
    this.emit('boostStart', { durationSec, multiplier: BOOST_MULTIPLIER });
    this.emit('stateChanged', this.state);
    return true;
  }

  /**
   * Calculate offline earnings without mutating coins yet.
   * @param {number} [nowMs]
   */
  calculateOfflineEarnings(nowMs = this._now()) {
    const elapsedRaw = Math.max(0, (nowMs - this.state.lastSavedAt) / 1000);
    const elapsedSec = Math.min(OFFLINE_MAX_SEC, elapsedRaw);
    const baseRate = this.getBaseIncomePerSec();
    const baseCoins = Math.floor(baseRate * elapsedSec * OFFLINE_EFFICIENCY);
    const doubledCoins = baseCoins * 2;
    const shouldShowModal = elapsedSec >= OFFLINE_MIN_MODAL_SEC && baseCoins >= 5;
    return {
      elapsedSec,
      baseCoins,
      doubledCoins,
      shouldShowModal,
    };
  }

  /**
   * Apply offline earnings and stamp current time.
   * @param {boolean} doubled
   * @param {number} [nowMs]
   */
  claimOfflineEarnings(doubled = false, nowMs = this._now()) {
    const summary = this.calculateOfflineEarnings(nowMs);
    const earned = doubled ? summary.doubledCoins : summary.baseCoins;
    if (earned > 0) {
      this.state.coins += earned;
      this.state.totalEarned += earned;
    }
    this.state.lastSavedAt = nowMs;
    this.emit('offlineClaimed', { earned, doubled, elapsedSec: summary.elapsedSec });
    this.emit('stateChanged', this.state);
    return earned;
  }

  /**
   * @param {'en' | 'zh'} locale
   */
  setLocale(locale) {
    if (locale !== 'en' && locale !== 'zh') return;
    this.state.locale = locale;
    this.emit('localeChanged', locale);
    this.emit('stateChanged', this.state);
  }

  /**
   * @param {boolean} muted
   */
  setMuted(muted) {
    this.state.muted = Boolean(muted);
    this.emit('muteChanged', this.state.muted);
    this.emit('stateChanged', this.state);
  }

  /**
   * Serialize current state to JSON string.
   * @param {number} [nowMs]
   */
  serialize(nowMs = this._now()) {
    this.state.lastSavedAt = nowMs;
    return JSON.stringify(this.state);
  }

  /**
   * Safely load serialized JSON state, falling back cleanly if corrupted.
   * @param {string | null} raw
   * @returns {boolean} true if valid save restored
   */
  loadSerialized(raw) {
    if (!raw || typeof raw !== 'string') return false;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.board)) {
        return false;
      }
      const fresh = this.createFreshState(parsed.locale === 'zh' ? 'zh' : parsed.locale === 'en' ? 'en' : detectDefaultLocale());

      /** @type {(BoardItem | null)[]} */
      const board = new Array(BOARD_SIZE).fill(null);
      for (let i = 0; i < BOARD_SIZE; i++) {
        const cell = parsed.board[i];
        if (cell && typeof cell.tier === 'number' && cell.tier >= 1 && cell.tier <= MAX_TIER) {
          board[i] = {
            id: typeof cell.id === 'string' ? cell.id : this._nextId('item'),
            tier: Math.floor(cell.tier),
            createdAt: typeof cell.createdAt === 'number' ? cell.createdAt : this._now(),
          };
        }
      }

      /** @type {UpgradeLevels} */
      const upgrades = { ...fresh.upgrades };
      for (const k of UPGRADE_KEYS) {
        const val = parsed.upgrades?.[k];
        if (typeof val === 'number' && Number.isFinite(val)) {
          upgrades[k] = Math.max(0, Math.min(UPGRADES[k].maxLevel, Math.floor(val)));
        }
      }

      /** @type {CustomerOrder[]} */
      const orders = [];
      if (Array.isArray(parsed.orders)) {
        for (const o of parsed.orders.slice(0, MAX_ORDERS)) {
          if (o && typeof o.targetTier === 'number' && o.targetTier >= 1 && o.targetTier <= MAX_TIER) {
            orders.push({
              id: typeof o.id === 'string' ? o.id : this._nextId('ord'),
              catVariant: typeof o.catVariant === 'number' ? Math.abs(Math.floor(o.catVariant)) % CAT_VARIANTS.length : 0,
              targetTier: Math.floor(o.targetTier),
              baseRewardCoins: typeof o.baseRewardCoins === 'number' && o.baseRewardCoins > 0
                ? o.baseRewardCoins
                : Math.round(getDessert(o.targetTier).incomePerSec * 45),
              arrivedAt: typeof o.arrivedAt === 'number' ? o.arrivedAt : this._now(),
            });
          }
        }
      }

      this.state = {
        version: SAVE_VERSION,
        coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, parsed.coins) : fresh.coins,
        totalEarned: typeof parsed.totalEarned === 'number' && Number.isFinite(parsed.totalEarned) ? Math.max(0, parsed.totalEarned) : fresh.totalEarned,
        highestTier: typeof parsed.highestTier === 'number' ? Math.max(1, Math.min(MAX_TIER, Math.floor(parsed.highestTier))) : 1,
        board,
        upgrades,
        orders: orders.length > 0 ? orders : fresh.orders,
        ordersCompleted: typeof parsed.ordersCompleted === 'number' ? Math.max(0, Math.floor(parsed.ordersCompleted)) : 0,
        mergesCompleted: typeof parsed.mergesCompleted === 'number' ? Math.max(0, Math.floor(parsed.mergesCompleted)) : 0,
        feverProgress: typeof parsed.feverProgress === 'number' ? Math.max(0, Math.min(FEVER_THRESHOLD, parsed.feverProgress)) : 0,
        feverRemainingSec: typeof parsed.feverRemainingSec === 'number' ? Math.max(0, parsed.feverRemainingSec) : 0,
        boostRemainingSec: typeof parsed.boostRemainingSec === 'number' ? Math.max(0, parsed.boostRemainingSec) : 0,
        boostCooldownSec: typeof parsed.boostCooldownSec === 'number' ? Math.max(0, parsed.boostCooldownSec) : 0,
        lastSavedAt: typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : this._now(),
        muted: Boolean(parsed.muted),
        locale: fresh.locale,
      };
      return true;
    } catch {
      return false;
    }
  }
}
