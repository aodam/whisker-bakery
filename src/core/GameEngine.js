// @ts-check
/**
 * Pure JS/TS Game Engine for Whisker Bakery: Merge & Idle (v1.2).
 * Completely independent of DOM / Canvas / Browser globals so it can be
 * unit tested directly and ported cleanly to WeChat / Douyin / CrazyGames.
 */

import {
  BOARD_COLS,
  BASE_BOARD_ROWS,
  MAX_BOARD_ROWS,
  MAX_TIER,
  MAX_ORDERS,
  FEVER_THRESHOLD,
  FEVER_DURATION_SEC,
  FEVER_MULTIPLIER,
  COMBO_WINDOW_MS,
  COMBO_MAX,
  COMBO_BONUS_PER_STEP,
  SERVICE_STREAK_WINDOW_MS,
  SERVICE_STREAK_MAX,
  SERVICE_STREAK_BONUS_PER_STEP,
  CRIT_BAKE_BASE_CHANCE,
  CRIT_BAKE_EVENT_BONUS,
  CRIT_BAKE_TALENT_BONUS,
  CRIT_BAKE_HEAT_BONUS,
  OVEN_HEAT_THRESHOLD,
  BOOST_DURATION_SEC,
  BOOST_MULTIPLIER,
  BOOST_COOLDOWN_SEC,
  VIP_DURATION_SEC,
  VIP_REWARD_MULT,
  VIP_FEVER_GAIN,
  VIP_SPAWN_CHANCE,
  ORDER_REFRESH_COOLDOWN_SEC,
  GIFT_MIN_INTERVAL_SEC,
  GIFT_MAX_INTERVAL_SEC,
  EVENT_MIN_INTERVAL_SEC,
  EVENT_MAX_INTERVAL_SEC,
  EVENT_DURATION_SEC,
  BALLOON_MIN_INTERVAL_SEC,
  BALLOON_MAX_INTERVAL_SEC,
  BALLOON_TRAVEL_SEC,
  WHEEL_ORDERS_PER_TOKEN,
  WHEEL_MAX_TOKENS,
  WHEEL_SLICES,
  DAILY_CHECKIN_DAYS,
  DAILY_MISSION_POOL,
  CAT_AFFINITY_THRESHOLDS,
  COZY_EVENTS,
  ACHIEVEMENTS,
  PRESTIGE_MIN_TIER,
  OFFLINE_MAX_SEC,
  OFFLINE_NIGHT_SHIFT_MAX_SEC,
  OFFLINE_MIN_MODAL_SEC,
  OFFLINE_EFFICIENCY,
  OFFLINE_NIGHT_SHIFT_EFFICIENCY,
  SAVE_VERSION,
  UPGRADES,
  UPGRADE_KEYS,
  BRANCH_TALENTS,
  TALENT_KEYS,
  BAKERY_DECOR,
  CAT_VARIANTS,
  QUESTS,
  BRANCH_THEMES,
  getDessert,
  getBranchTheme,
  getUpgradeCost,
  getOvenIntervalSec,
  getSpawnTier,
  getAutoMergeIntervalSec,
  getProfitMultiplier,
  getStarMultiplier,
  getCatAffinityLevel,
  getAchievementMultiplier,
  getSellValue,
  calculatePrestigeStars,
} from './config.js';
import { detectDefaultLocale } from './i18n.js';

/**
 * @typedef {{ id: string, tier: number, createdAt: number, isGift?: boolean }} BoardItem
 * @typedef {{ id: string, catVariant: number, targetTier: number, baseRewardCoins: number, arrivedAt: number, isVip?: boolean, patienceSec?: number, maxPatienceSec?: number }} CustomerOrder
 * @typedef {{ ovenSpeed: number, baseTier: number, autoMerge: number, profitMult: number, expandBoard: number }} UpgradeLevels
 * @typedef {{ starterHelper: boolean, vipMagnet: boolean, richGifts: boolean, quickBoost: boolean, nightShift: boolean }} TalentState
 * @typedef {{ id: string, remainingSec: number, durationSec: number }} ActiveCozyEvent
 * @typedef {{ id: string, progress: number, direction: 1 | -1, yRatio: number }} LuckyBalloon
 * @typedef {{ id: string, metric: 'merges' | 'orders' | 'combo' | 'gifts' | 'balloons' | 'upgrades', target: number, secMult: number, progress: number, claimed: boolean }} DailyMissionState
 * @typedef {{ dateKey: string, streak: number, lastCheckInDate: string, missions: DailyMissionState[], bonusClaimed: boolean }} DailyState
 * @typedef {{
 *   version: number,
 *   coins: number,
 *   totalEarned: number,
 *   runEarned: number,
 *   highestTier: number,
 *   discoveredHighestTier: number,
 *   board: (BoardItem | null)[],
 *   upgrades: UpgradeLevels,
 *   talents: TalentState,
 *   decor: string[],
 *   catAffinity: number[],
 *   achievements: string[],
 *   eventsTriggered: number,
 *   balloonsPopped: number,
 *   wheelTokens: number,
 *   wheelOrderProgress: number,
 *   wheelSpinsCompleted: number,
 *   activeEvent: ActiveCozyEvent | null,
 *   daily: DailyState,
 *   autoMergePaused: boolean,
 *   orderRefreshCooldownSec: number,
 *   orders: CustomerOrder[],
 *   ordersCompleted: number,
 *   totalOrdersCompleted: number,
 *   mergesCompleted: number,
 *   totalMergesCompleted: number,
 *   bestCombo: number,
 *   totalUpgradesBought: number,
 *   giftsOpened: number,
 *   vipOrdersCompleted: number,
 *   critBakesCount: number,
 *   questIndex: number,
 *   repeatQuestBaseOrders: number,
 *   prestigeStars: number,
 *   branchCount: number,
 *   activeThemeIndex: number,
 *   branchElapsedSec: number,
 *   fastestBranchSec: number | null,
 *   feverProgress: number,
 *   feverRemainingSec: number,
 *   boostRemainingSec: number,
 *   boostCooldownSec: number,
 *   lastSavedAt: number,
 *   muted: boolean,
 *   bgmMuted: boolean,
 *   sfxVolume: number,
 *   bgmVolume: number,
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

    // Runtime-only pointer drag lock so Cat Helper NEVER steals a dragged dessert
    this.lockedCellIdx = -1;

    this.ovenTimer = 0;
    this.ovenHeat = 0;
    this.ovenHeatHoldSec = 0;
    this.autoMergeTimer = 0;
    this.orderSpawnTimer = 0;
    this.giftSpawnTimer = 0;
    this.eventSpawnTimer = 0;
    this.balloonSpawnTimer = 0;
    /** @type {LuckyBalloon | null} */
    this.balloon = null;
    this.lastMergeAt = 0;
    this.comboCount = 0;
    this.lastOrderServedAt = 0;
    this.serviceStreak = 0;
    this.incomeTickAccumulator = 0;

    /** @type {GameState} */
    this.state = this.createFreshState(options.initialLocale || detectDefaultLocale());
    this.nextGiftDelay = this._rollGiftDelay();
    this.nextEventDelay = this._rollEventDelay();
    this.nextBalloonDelay = this._rollBalloonDelay();
  }

  _rollGiftDelay() {
    const base = GIFT_MIN_INTERVAL_SEC + this._rng() * (GIFT_MAX_INTERVAL_SEC - GIFT_MIN_INTERVAL_SEC);
    return this.state?.talents?.richGifts ? base * 0.75 : base;
  }

  _rollEventDelay() {
    return EVENT_MIN_INTERVAL_SEC + this._rng() * (EVENT_MAX_INTERVAL_SEC - EVENT_MIN_INTERVAL_SEC);
  }

  _rollBalloonDelay() {
    const base = BALLOON_MIN_INTERVAL_SEC + this._rng() * (BALLOON_MAX_INTERVAL_SEC - BALLOON_MIN_INTERVAL_SEC);
    return this.state?.decor?.includes('wind_chime') ? base * 0.8 : base;
  }

  /**
   * Local calendar date key ('YYYY-MM-DD') for Daily Missions & Check-In.
   * @param {number} [nowMs]
   */
  getDateKey(nowMs = this._now()) {
    const d = new Date(nowMs);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /**
   * Deterministically build 3 varied daily missions for a given calendar date.
   * @param {string} dateKey
   * @returns {DailyMissionState[]}
   */
  _generateDailyMissions(dateKey) {
    let hash = 2166136261;
    for (let i = 0; i < dateKey.length; i++) {
      hash ^= dateKey.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    const pool = [...DAILY_MISSION_POOL];
    /** @type {DailyMissionState[]} */
    const picked = [];
    // Always include one core active mission (merges or orders) first for guaranteed smooth play
    const coreIdx = hash % 2;
    const core = pool.splice(coreIdx, 1)[0];
    picked.push({ id: core.id, metric: core.metric, target: core.target, secMult: core.secMult, progress: 0, claimed: false });
    for (let k = 0; k < 2 && pool.length > 0; k++) {
      hash = (hash * 1664525 + 1013904223) >>> 0;
      const idx = hash % pool.length;
      const m = pool.splice(idx, 1)[0];
      picked.push({ id: m.id, metric: m.metric, target: m.target, secMult: m.secMult, progress: 0, claimed: false });
    }
    return picked;
  }

  /**
   * Create fresh daily tracker state for `dateKey`.
   * @param {string} dateKey
   * @returns {DailyState}
   */
  _createDailyState(dateKey) {
    return {
      dateKey,
      streak: 0,
      lastCheckInDate: '',
      missions: this._generateDailyMissions(dateKey),
      bonusClaimed: false,
    };
  }

  /**
   * Refresh Daily Missions seamlessly when the calendar date rolls over.
   * @param {number} [nowMs]
   */
  ensureDailyFresh(nowMs = this._now()) {
    const today = this.getDateKey(nowMs);
    if (!this.state.daily || this.state.daily.dateKey !== today) {
      const prevStreak = this.state.daily?.streak || 0;
      const prevCheckIn = this.state.daily?.lastCheckInDate || '';
      this.state.daily = {
        dateKey: today,
        streak: prevStreak,
        lastCheckInDate: prevCheckIn,
        missions: this._generateDailyMissions(today),
        bonusClaimed: false,
      };
      this.emit('dailyRefreshed', this.state.daily);
    }
  }

  /**
   * @param {'merges' | 'orders' | 'combo' | 'gifts' | 'balloons' | 'upgrades'} metric
   * @param {number} value
   * @param {boolean} [isPeak]
   */
  _recordDailyProgress(metric, value, isPeak = false) {
    this.ensureDailyFresh();
    for (const m of this.state.daily.missions) {
      if (m.metric !== metric) continue;
      if (isPeak) {
        m.progress = Math.min(m.target, Math.max(m.progress, value));
      } else {
        m.progress = Math.min(m.target, m.progress + value);
      }
    }
  }

  /**
   * Lock a cell index while player is actively dragging it.
   * @param {number} cellIdx -1 to unlock
   */
  setLockedCell(cellIdx) {
    this.lockedCellIdx = Number.isInteger(cellIdx) ? cellIdx : -1;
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
    const board = new Array(BOARD_COLS * BASE_BOARD_ROWS).fill(null);
    board[5] = { id: this._nextId('item'), tier: 1, createdAt: now };
    board[6] = { id: this._nextId('item'), tier: 1, createdAt: now };

    const firstOrder = this._createOrderObject(2, 0, now, false);

    return {
      version: SAVE_VERSION,
      coins: 15,
      totalEarned: 15,
      runEarned: 15,
      highestTier: 1,
      discoveredHighestTier: 1,
      board,
      upgrades: {
        ovenSpeed: 0,
        baseTier: 0,
        autoMerge: 0,
        profitMult: 0,
        expandBoard: 0,
      },
      talents: {
        starterHelper: false,
        vipMagnet: false,
        richGifts: false,
        quickBoost: false,
        nightShift: false,
      },
      decor: [],
      catAffinity: new Array(CAT_VARIANTS.length).fill(0),
      achievements: [],
      eventsTriggered: 0,
      balloonsPopped: 0,
      wheelTokens: 1,
      wheelOrderProgress: 0,
      wheelSpinsCompleted: 0,
      activeEvent: null,
      daily: this._createDailyState(this.getDateKey(now)),
      autoMergePaused: false,
      orderRefreshCooldownSec: 0,
      orders: [firstOrder],
      ordersCompleted: 0,
      totalOrdersCompleted: 0,
      mergesCompleted: 0,
      totalMergesCompleted: 0,
      bestCombo: 0,
      totalUpgradesBought: 0,
      giftsOpened: 0,
      vipOrdersCompleted: 0,
      critBakesCount: 0,
      questIndex: 0,
      repeatQuestBaseOrders: 0,
      prestigeStars: 0,
      branchCount: 1,
      activeThemeIndex: 0,
      branchElapsedSec: 0,
      fastestBranchSec: null,
      feverProgress: 0,
      feverRemainingSec: 0,
      boostRemainingSec: 0,
      boostCooldownSec: 0,
      lastSavedAt: now,
      muted: false,
      bgmMuted: false,
      sfxVolume: 0.85,
      bgmVolume: 0.75,
      locale,
    };
  }

  /**
   * Full hard reset while preserving user's locale & audio mute preferences.
   */
  reset() {
    const { locale, muted, bgmMuted, sfxVolume, bgmVolume } = this.state;
    this.state = this.createFreshState(locale);
    this.state.muted = muted;
    this.state.bgmMuted = bgmMuted;
    this.state.sfxVolume = sfxVolume;
    this.state.bgmVolume = bgmVolume;
    this.lockedCellIdx = -1;
    this.ovenTimer = 0;
    this.ovenHeat = 0;
    this.ovenHeatHoldSec = 0;
    this.autoMergeTimer = 0;
    this.orderSpawnTimer = 0;
    this.giftSpawnTimer = 0;
    this.eventSpawnTimer = 0;
    this.balloonSpawnTimer = 0;
    this.balloon = null;
    this.nextGiftDelay = this._rollGiftDelay();
    this.nextEventDelay = this._rollEventDelay();
    this.nextBalloonDelay = this._rollBalloonDelay();
    this.comboCount = 0;
    this.lastOrderServedAt = 0;
    this.serviceStreak = 0;
    this.emit('reset', this.state);
    this.emit('stateChanged', this.state);
  }

  getBoardRows() {
    return this.state.upgrades.expandBoard > 0 ? MAX_BOARD_ROWS : BASE_BOARD_ROWS;
  }

  getBoardSize() {
    return BOARD_COLS * this.getBoardRows();
  }

  getActiveTheme() {
    return getBranchTheme(this.state.activeThemeIndex);
  }

  /**
   * Return unlocked bakery theme indices (Branch #1 unlocks 0, Branch #2 unlocks 0..1, etc.).
   */
  getUnlockedThemeCount() {
    return Math.min(BRANCH_THEMES.length, Math.max(1, this.state.branchCount));
  }

  /**
   * Switch active bakery décor & music theme freely among unlocked themes.
   * @param {number} themeIndex
   */
  setActiveTheme(themeIndex) {
    const idx = Math.floor(themeIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= this.getUnlockedThemeCount()) {
      return false;
    }
    this.state.activeThemeIndex = idx;
    this.emit('themeChanged', { themeIndex: idx, theme: getBranchTheme(idx) });
    this.emit('stateChanged', this.state);
    return true;
  }

  getStarMultiplier() {
    return getStarMultiplier(this.state.prestigeStars);
  }

  /**
   * Cat Affinity level & permanent perk bonus helpers (v1.4).
   * @param {number} catId
   */
  getCatAffinityInfo(catId) {
    const idx = Math.max(0, Math.min(CAT_VARIANTS.length - 1, Math.floor(catId)));
    const cat = CAT_VARIANTS[idx];
    const points = this.state.catAffinity[idx] || 0;
    const level = getCatAffinityLevel(points);
    const curThreshold = CAT_AFFINITY_THRESHOLDS[level] || 0;
    const nextThreshold = level < CAT_AFFINITY_THRESHOLDS.length - 1 ? CAT_AFFINITY_THRESHOLDS[level + 1] : null;
    return {
      cat,
      points,
      level,
      curThreshold,
      nextThreshold,
      perkBonus: level * cat.perkPerLv,
    };
  }

  getMaxCatAffinityLevel() {
    let best = 0;
    for (let i = 0; i < CAT_VARIANTS.length; i++) {
      const lv = getCatAffinityLevel(this.state.catAffinity[i] || 0);
      if (lv > best) best = lv;
    }
    return best;
  }

  /**
   * Aggregate permanent cat perks across all 5 regular cats.
   */
  getCatPerkBonuses() {
    return {
      orderTips: getCatAffinityLevel(this.state.catAffinity[0] || 0) * CAT_VARIANTS[0].perkPerLv,
      globalProfit: getCatAffinityLevel(this.state.catAffinity[1] || 0) * CAT_VARIANTS[1].perkPerLv,
      feverCharge: getCatAffinityLevel(this.state.catAffinity[2] || 0) * CAT_VARIANTS[2].perkPerLv,
      ovenSpeed: getCatAffinityLevel(this.state.catAffinity[3] || 0) * CAT_VARIANTS[3].perkPerLv,
      mergeBonus: getCatAffinityLevel(this.state.catAffinity[4] || 0) * CAT_VARIANTS[4].perkPerLv,
    };
  }

  getAchievementMultiplier() {
    return getAchievementMultiplier(this.state.achievements.length);
  }

  /**
   * Aggregate permanent bonuses from all owned Bakery Décor collectibles (v2.3).
   */
  getDecorBonuses() {
    const owned = new Set(this.state.decor || []);
    const out = { globalProfit: 0, feverDuration: 0, balloonBonus: 0, orderTips: 0, mergeBonus: 0 };
    for (const d of BAKERY_DECOR) {
      if (owned.has(d.id)) {
        out[d.perkKey] += d.perkVal;
      }
    }
    return out;
  }

  /**
   * Purchase a permanent Cozy Bakery Décor collectible (kept forever across Branches!).
   * @param {string} decorId
   */
  buyDecor(decorId) {
    const def = BAKERY_DECOR.find((d) => d.id === decorId);
    if (!def || this.state.decor.includes(decorId)) return { success: false };
    if (this.state.coins < def.cost) return { success: false };
    this.state.coins -= def.cost;
    this.state.decor.push(decorId);
    if (decorId === 'wind_chime') {
      this.nextBalloonDelay = Math.min(this.nextBalloonDelay, this._rollBalloonDelay());
    }
    this._checkAchievements();
    this.emit('decorBought', { decor: def });
    this.emit('stateChanged', this.state);
    return { success: true, decor: def };
  }

  /**
   * Return active Cozy Event metadata + remaining time, or null.
   */
  getActiveEvent() {
    const ev = this.state.activeEvent;
    if (!ev || ev.remainingSec <= 0) return null;
    const def = COZY_EVENTS.find((e) => e.id === ev.id);
    if (!def) return null;
    return { ...def, remainingSec: ev.remainingSec, durationSec: ev.durationSec };
  }

  /**
   * Permanent profit multiplier (Upgrades × Prestige Stars × Cat Mochi Bond × Achievements × Décor).
   */
  getPermanentMultiplier() {
    const catProfitMult = 1 + this.getCatPerkBonuses().globalProfit;
    const decorProfitMult = 1 + this.getDecorBonuses().globalProfit;
    return (
      getProfitMultiplier(this.state.upgrades.profitMult) *
      this.getStarMultiplier() *
      catProfitMult *
      this.getAchievementMultiplier() *
      decorProfitMult
    );
  }

  /**
   * Current global profit multiplier including permanent perks, Fever, and 2x Boost.
   */
  getTotalMultiplier() {
    let mult = this.getPermanentMultiplier();
    if (this.state.feverRemainingSec > 0) mult *= FEVER_MULTIPLIER;
    if (this.state.boostRemainingSec > 0) mult *= BOOST_MULTIPLIER;
    return mult;
  }

  /**
   * Base income per second before temporary Fever/Boost multipliers.
   */
  getBaseIncomePerSec() {
    const permMult = this.getPermanentMultiplier();
    let sum = 0;
    for (const item of this.state.board) {
      if (item && !item.isGift) {
        sum += getDessert(item.tier).incomePerSec;
      }
    }
    return sum * permMult;
  }

  /**
   * Live income per second including Fever & Boost multipliers.
   */
  getLiveIncomePerSec() {
    let sum = 0;
    for (const item of this.state.board) {
      if (item && !item.isGift) {
        sum += getDessert(item.tier).incomePerSec;
      }
    }
    return sum * this.getTotalMultiplier();
  }

  getOvenInterval() {
    const base = getOvenIntervalSec(this.state.upgrades.ovenSpeed);
    const catSpeedMult = 1 + this.getCatPerkBonuses().ovenSpeed;
    const eventSpeedMult = this.state.activeEvent?.id === 'golden_oven' ? 1.5 : 1.0;
    return Math.max(0.65, +(base / (catSpeedMult * eventSpeedMult)).toFixed(2));
  }

  getOvenProgress() {
    const interval = this.getOvenInterval();
    return Math.max(0, Math.min(1, this.ovenTimer / interval));
  }

  /**
   * Cat Helper patrol & charge progress for the on-stage animated Chef Cat (v2.0).
   */
  getAutoMergeProgress() {
    const level = this.state.upgrades.autoMerge;
    if (level <= 0) return { active: false, paused: false, progress: 0 };
    const interval = getAutoMergeIntervalSec(level);
    const progress = Number.isFinite(interval) && interval > 0
      ? Math.max(0, Math.min(1, this.autoMergeTimer / interval))
      : 0;
    return {
      active: true,
      paused: Boolean(this.state.autoMergePaused),
      progress,
    };
  }

  /**
   * Pet the on-stage Chef Cat Helper! Gives affectionate purr + nudges auto-merge timer +25% (1.5s cooldown).
   */
  petChefHelper() {
    if (this.state.upgrades.autoMerge <= 0) return { petted: false };
    const now = this._now();
    if (this._lastPetAt && now - this._lastPetAt < 1200) {
      return { petted: false, cooldown: true };
    }
    this._lastPetAt = now;
    const interval = getAutoMergeIntervalSec(this.state.upgrades.autoMerge);
    if (!this.state.autoMergePaused && Number.isFinite(interval)) {
      this.autoMergeTimer = Math.min(interval, this.autoMergeTimer + interval * 0.25);
    }
    const tipCoins = Math.max(2, Math.round(Math.max(1, this.getLiveIncomePerSec()) * 0.8));
    this._addCoins(tipCoins);
    this.emit('chefPetted', { tipCoins, paused: this.state.autoMergePaused });
    this.emit('stateChanged', this.state);
    return { petted: true, tipCoins };
  }

  /**
   * Detailed transparent income multiplier ledger for the live HUD breakdown modal (v2.0).
   */
  getIncomeBreakdown() {
    let baseTrayIncome = 0;
    for (const item of this.state.board) {
      if (item && !item.isGift) {
        baseTrayIncome += getDessert(item.tier).incomePerSec;
      }
    }
    const goldenRecipeMult = getProfitMultiplier(this.state.upgrades.profitMult);
    const starMult = this.getStarMultiplier();
    const catBondMult = 1 + this.getCatPerkBonuses().globalProfit;
    const badgeMult = this.getAchievementMultiplier();
    const decorMult = 1 + this.getDecorBonuses().globalProfit;
    const feverMult = this.state.feverRemainingSec > 0 ? FEVER_MULTIPLIER : 1;
    const boostMult = this.state.boostRemainingSec > 0 ? BOOST_MULTIPLIER : 1;
    const totalMult = this.getTotalMultiplier();
    return {
      baseTrayIncome,
      goldenRecipeMult,
      starMult,
      catBondMult,
      badgeMult,
      decorMult,
      feverMult,
      boostMult,
      totalMult,
      liveIncomePerSec: baseTrayIncome * totalMult,
    };
  }

  /**
   * Live manual merge combo streak state (for HUD/Canvas combo meter).
   * @param {number} [nowMs]
   */
  getComboState(nowMs = this._now()) {
    if (this.comboCount <= 0 || this.lastMergeAt <= 0) {
      return { count: 0, remainingRatio: 0, bonusMult: 1 };
    }
    const elapsed = Math.max(0, nowMs - this.lastMergeAt);
    if (elapsed > COMBO_WINDOW_MS) {
      return { count: 0, remainingRatio: 0, bonusMult: 1 };
    }
    const remainingRatio = Math.max(0, Math.min(1, 1 - elapsed / COMBO_WINDOW_MS));
    const bonusMult = 1 + (this.comboCount - 1) * COMBO_BONUS_PER_STEP;
    return { count: this.comboCount, remainingRatio, bonusMult };
  }

  /**
   * Live consecutive Order Service Streak state (rewards active serving rhythm!).
   * @param {number} [nowMs]
   */
  getServiceStreakState(nowMs = this._now()) {
    if (this.serviceStreak <= 0 || this.lastOrderServedAt <= 0) {
      return { count: 0, remainingRatio: 0, bonusMult: 1 };
    }
    const elapsed = Math.max(0, nowMs - this.lastOrderServedAt);
    if (elapsed > SERVICE_STREAK_WINDOW_MS) {
      return { count: 0, remainingRatio: 0, bonusMult: 1 };
    }
    const remainingRatio = Math.max(0, Math.min(1, 1 - elapsed / SERVICE_STREAK_WINDOW_MS));
    const bonusMult = 1 + Math.max(0, this.serviceStreak - 1) * SERVICE_STREAK_BONUS_PER_STEP;
    return { count: this.serviceStreak, remainingRatio, bonusMult };
  }

  /**
   * Smart 1-tap safe manual merge: merges the highest-priority safe pair
   * (uses findHintPair so it prioritizes crafting active orders & never breaks sole order items!).
   */
  mergeBestPair() {
    const pair = this.findHintPair();
    if (!pair) return { action: 'none' };
    return this.tryMoveOrMerge(pair[0], pair[1]);
  }

  /**
   * Count empty board slots within active board size.
   */
  getEmptyIndices() {
    const size = this.getBoardSize();
    /** @type {number[]} */
    const empty = [];
    for (let i = 0; i < size; i++) {
      if (!this.state.board[i]) empty.push(i);
    }
    return empty;
  }

  /**
   * @param {number} amount
   */
  _addCoins(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return;
    this.state.coins += amount;
    this.state.totalEarned += amount;
    this.state.runEarned += amount;
  }

  /**
   * @param {number} tier
   * @returns {boolean} true if lifetime new discovery
   */
  _recordTierUnlocked(tier) {
    if (tier > this.state.highestTier) {
      this.state.highestTier = tier;
    }
    if (tier > this.state.discoveredHighestTier) {
      this.state.discoveredHighestTier = tier;
      this.emit('newDiscovery', { tier, dessert: getDessert(tier) });
      return true;
    }
    return false;
  }

  /**
   * Advance simulation by dtSec seconds.
   * @param {number} dtSec
   */
  tick(dtSec) {
    if (!Number.isFinite(dtSec) || dtSec <= 0) return;
    const clampedDt = Math.min(dtSec, 1.0);

    this.state.branchElapsedSec += clampedDt;

    // 1. Timers (Fever, Boost, Cooldowns)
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
    if (this.state.orderRefreshCooldownSec > 0) {
      this.state.orderRefreshCooldownSec = Math.max(0, this.state.orderRefreshCooldownSec - clampedDt);
    }
    if (this.ovenHeatHoldSec > 0) {
      this.ovenHeatHoldSec = Math.max(0, this.ovenHeatHoldSec - clampedDt);
    } else if (this.ovenHeat > 0) {
      this.ovenHeat = Math.max(0, this.ovenHeat - clampedDt * 0.14);
    }
    if (this.state.activeEvent) {
      this.state.activeEvent.remainingSec = Math.max(0, this.state.activeEvent.remainingSec - clampedDt);
      if (this.state.activeEvent.remainingSec === 0) {
        const ended = this.state.activeEvent;
        this.state.activeEvent = null;
        this.emit('eventEnded', { event: ended });
        this.emit('stateChanged', this.state);
      }
    }

    // 2. Passive idle income
    const liveRate = this.getLiveIncomePerSec();
    if (liveRate > 0) {
      this._addCoins(liveRate * clampedDt);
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
      this.ovenTimer = Math.min(this.ovenTimer, ovenInterval * 0.95);
    }

    // 4. Cat Auto-Merge Helper (respects pause toggle, drag lock, and smart order protection!)
    const autoInterval = getAutoMergeIntervalSec(this.state.upgrades.autoMerge);
    if (Number.isFinite(autoInterval) && !this.state.autoMergePaused) {
      this.autoMergeTimer += clampedDt;
      if (this.autoMergeTimer >= autoInterval) {
        if (this.performAutoMerge({ protectOrders: true })) {
          this.autoMergeTimer = 0;
        } else {
          this.autoMergeTimer = autoInterval * 0.75;
        }
      }
    }

    // 5. VIP Customer patience countdown (leaves politely with zero penalty)
    for (let i = this.state.orders.length - 1; i >= 0; i--) {
      const ord = this.state.orders[i];
      if (ord.isVip && typeof ord.patienceSec === 'number') {
        ord.patienceSec -= clampedDt;
        if (ord.patienceSec <= 0) {
          this.state.orders.splice(i, 1);
          this.emit('vipLeft', { order: ord });
          this.emit('stateChanged', this.state);
        }
      }
    }

    // 6. Customer Order spawning
    if (this.state.orders.length < MAX_ORDERS) {
      this.orderSpawnTimer += clampedDt;
      const delay = this.state.orders.length === 0 ? 1.2 : 2.4;
      if (this.orderSpawnTimer >= delay) {
        this.orderSpawnTimer = 0;
        this.spawnCustomerOrder();
      }
    }

    // 7. Mystery Gift Box periodic drop
    const hasGiftOnBoard = this.state.board.some((it) => it && it.isGift);
    if (!hasGiftOnBoard && this.state.mergesCompleted >= 1) {
      this.giftSpawnTimer += clampedDt;
      if (this.giftSpawnTimer >= this.nextGiftDelay) {
        if (this.spawnGiftBox() >= 0) {
          this.giftSpawnTimer = 0;
          this.nextGiftDelay = this._rollGiftDelay();
        } else {
          this.giftSpawnTimer = this.nextGiftDelay * 0.85;
        }
      }
    }

    // 8. Positive Random Cozy Bakery Events (zero penalty!)
    if (!this.state.activeEvent && this.state.totalMergesCompleted >= 2) {
      this.eventSpawnTimer += clampedDt;
      if (this.eventSpawnTimer >= this.nextEventDelay) {
        this.eventSpawnTimer = 0;
        this.nextEventDelay = this._rollEventDelay();
        this.triggerCozyEvent();
      }
    }

    // 9. Floating Lucky Cat Balloon Visitor (Cookie-Clicker-style bonus sky surprise!)
    if (this.balloon) {
      this.balloon.progress += clampedDt / BALLOON_TRAVEL_SEC;
      if (this.balloon.progress >= 1.08) {
        this.balloon = null;
      }
    } else if (this.state.totalMergesCompleted >= 1) {
      this.balloonSpawnTimer += clampedDt;
      if (this.balloonSpawnTimer >= this.nextBalloonDelay) {
        this.balloonSpawnTimer = 0;
        this.nextBalloonDelay = this._rollBalloonDelay();
        this.spawnLuckyBalloon();
      }
    }
  }

  /**
   * Spawn a drifting Golden Lucky Cat Balloon across the bakery sky.
   */
  spawnLuckyBalloon() {
    if (this.balloon) return this.balloon;
    const direction = this._rng() < 0.5 ? 1 : -1;
    const yRatio = 0.25 + this._rng() * 0.14;
    this.balloon = {
      id: this._nextId('balloon'),
      progress: -0.06,
      direction,
      yRatio,
    };
    this.emit('balloonSpawned', { balloon: this.balloon });
    return this.balloon;
  }

  /**
   * Pop the floating Lucky Cat Balloon for a joyful random reward!
   * @param {'coins' | 'fever' | 'event' | 'gift'} [forcedKind]
   */
  popLuckyBalloon(forcedKind) {
    if (!this.balloon) return { popped: false };
    const poppedBalloon = this.balloon;
    this.balloon = null;
    this.state.balloonsPopped += 1;
    this._recordDailyProgress('balloons', 1);

    const roll = this._rng();
    const kind = forcedKind || (roll < 0.45 ? 'coins' : roll < 0.70 ? 'fever' : roll < 0.85 ? 'event' : 'gift');
    const baseRate = Math.max(2, this.getBaseIncomePerSec());
    const balloonDecorMult = 1 + this.getDecorBonuses().balloonBonus;
    const coinReward = Math.max(60, Math.round(baseRate * 42 * this.getTotalMultiplier() * balloonDecorMult));

    if (kind === 'gift' && this.getEmptyIndices().length > 0) {
      const idx = this.spawnGiftBox();
      this._checkAchievements();
      this.emit('balloonPopped', { balloon: poppedBalloon, rewardType: 'gift', cellIdx: idx });
      this.emit('stateChanged', this.state);
      return { popped: true, rewardType: 'gift', cellIdx: idx };
    }
    if (kind === 'event' && !this.state.activeEvent) {
      const ev = this.triggerCozyEvent();
      this._checkAchievements();
      this.emit('balloonPopped', { balloon: poppedBalloon, rewardType: 'event', event: ev });
      this.emit('stateChanged', this.state);
      return { popped: true, rewardType: 'event', event: ev };
    }
    if (kind === 'fever') {
      const smallCoins = Math.max(35, Math.round(coinReward * 0.45));
      this._addCoins(smallCoins);
      if (this.state.feverRemainingSec > 0) {
        this.state.feverRemainingSec = Math.min(30, this.state.feverRemainingSec + 8);
      } else {
        this._addFeverProgress(50);
      }
      this._checkAchievements();
      this.emit('balloonPopped', { balloon: poppedBalloon, rewardType: 'fever', coins: smallCoins });
      this.emit('stateChanged', this.state);
      return { popped: true, rewardType: 'fever', coins: smallCoins };
    }

    this._addCoins(coinReward);
    this._checkAchievements();
    this.emit('balloonPopped', { balloon: poppedBalloon, rewardType: 'coins', coins: coinReward });
    this.emit('stateChanged', this.state);
    return { popped: true, rewardType: 'coins', coins: coinReward };
  }

  /**
   * Daily Check-In + Daily Missions helpers (v1.9).
   */
  getDailySummary(nowMs = this._now()) {
    this.ensureDailyFresh(nowMs);
    const d = this.state.daily;
    const today = this.getDateKey(nowMs);
    const canCheckIn = d.lastCheckInDate !== today;
    const nextDayNum = canCheckIn ? (d.streak % 7) + 1 : Math.max(1, ((d.streak - 1) % 7) + 1);
    const baseRate = Math.max(2, this.getBaseIncomePerSec());
    const mult = this.getTotalMultiplier();

    const missions = d.missions.map((m) => {
      const def = DAILY_MISSION_POOL.find((p) => p.id === m.id) || DAILY_MISSION_POOL[0];
      const reward = Math.max(50, Math.round(baseRate * m.secMult * mult));
      return {
        ...m,
        en: def.en,
        zh: def.zh,
        reward,
        completed: m.progress >= m.target,
      };
    });
    const allClaimed = missions.every((m) => m.claimed);
    const canClaimBonus = allClaimed && !d.bonusClaimed;
    const bonusReward = Math.max(250, Math.round(baseRate * 140 * mult));
    const claimableCount =
      (canCheckIn ? 1 : 0) +
      missions.filter((m) => m.completed && !m.claimed).length +
      (canClaimBonus ? 1 : 0);

    return {
      dateKey: today,
      streak: d.streak,
      canCheckIn,
      nextDayNum,
      days: DAILY_CHECKIN_DAYS.map((dayDef) => ({
        ...dayDef,
        coins: Math.max(45, Math.round(baseRate * dayDef.secMult * mult)),
        claimed: !canCheckIn ? dayDef.day <= nextDayNum : dayDef.day < nextDayNum,
        isCurrent: dayDef.day === nextDayNum,
      })),
      missions,
      canClaimBonus,
      bonusClaimed: d.bonusClaimed,
      bonusReward,
      claimableCount,
    };
  }

  /**
   * Claim today's cozy check-in stamp!
   */
  claimDailyCheckIn(nowMs = this._now()) {
    const summary = this.getDailySummary(nowMs);
    if (!summary.canCheckIn) return { claimed: false };

    // Check if yesterday was checked in to continue streak; otherwise gently start a fresh 7-day cycle
    const yesterday = this.getDateKey(nowMs - 24 * 3600 * 1000);
    const isConsecutive = this.state.daily.lastCheckInDate === yesterday;
    this.state.daily.streak = isConsecutive ? this.state.daily.streak + 1 : 1;
    this.state.daily.lastCheckInDate = summary.dateKey;

    const daySlot = ((this.state.daily.streak - 1) % 7);
    const dayDef = DAILY_CHECKIN_DAYS[daySlot];
    const coins = Math.max(45, Math.round(Math.max(2, this.getBaseIncomePerSec()) * dayDef.secMult * this.getTotalMultiplier()));
    this._addCoins(coins);

    if (dayDef.bonus === 'fever') {
      this._addFeverProgress(FEVER_THRESHOLD);
    } else if (dayDef.bonus === 'event' && !this.state.activeEvent) {
      this.triggerCozyEvent();
    } else if (dayDef.bonus === 'gift') {
      this.spawnGiftBox();
    }

    this._checkAchievements();
    this.emit('dailyCheckInClaimed', { day: dayDef.day, streak: this.state.daily.streak, coins, bonus: dayDef.bonus });
    this.emit('stateChanged', this.state);
    return { claimed: true, day: dayDef.day, streak: this.state.daily.streak, coins, bonus: dayDef.bonus };
  }

  /**
   * Claim a completed Daily Mission reward.
   * @param {string} missionId
   */
  claimDailyMission(missionId) {
    const summary = this.getDailySummary();
    const target = summary.missions.find((m) => m.id === missionId);
    if (!target || !target.completed || target.claimed) return { claimed: false };
    const raw = this.state.daily.missions.find((m) => m.id === missionId);
    if (!raw) return { claimed: false };

    raw.claimed = true;
    this._addCoins(target.reward);
    this.emit('dailyMissionClaimed', { missionId, reward: target.reward });
    this.emit('stateChanged', this.state);
    return { claimed: true, reward: target.reward };
  }

  /**
   * Claim the Full-Attendance Daily Bonus after completing & claiming all 3 daily missions!
   */
  claimDailyAllBonus() {
    const summary = this.getDailySummary();
    if (!summary.canClaimBonus) return { claimed: false };

    this.state.daily.bonusClaimed = true;
    this._addCoins(summary.bonusReward);
    this._addFeverProgress(FEVER_THRESHOLD);
    this.emit('dailyBonusClaimed', { reward: summary.bonusReward });
    this.emit('stateChanged', this.state);
    return { claimed: true, reward: summary.bonusReward };
  }

  /**
   * Spin the Lucky Paw Pastry Wheel using 1 free Spin Token (zero-loss generous prizes!).
   * @param {number} [forcedIndex] optional 0..5 index for deterministic tests
   */
  spinLuckyWheel(forcedIndex) {
    if (this.state.wheelTokens <= 0) return { spun: false };
    this.state.wheelTokens -= 1;
    this.state.wheelSpinsCompleted += 1;

    const sliceIndex = typeof forcedIndex === 'number'
      ? ((Math.floor(forcedIndex) % WHEEL_SLICES.length) + WHEEL_SLICES.length) % WHEEL_SLICES.length
      : Math.floor(this._rng() * WHEEL_SLICES.length);
    const slice = WHEEL_SLICES[sliceIndex];
    const baseRate = Math.max(2, this.getBaseIncomePerSec());
    const mult = this.getTotalMultiplier();
    let coins = 0;

    if (slice.id === 'coins_90') {
      coins = Math.max(120, Math.round(baseRate * 90 * mult));
      this._addCoins(coins);
    } else if (slice.id === 'jackpot') {
      coins = Math.max(260, Math.round(baseRate * 180 * mult));
      this._addCoins(coins);
    } else if (slice.id === 'fever') {
      if (this.state.feverRemainingSec > 0) {
        this.state.feverRemainingSec = Math.min(35, this.state.feverRemainingSec + 15);
      } else {
        this._addFeverProgress(FEVER_THRESHOLD);
      }
      coins = Math.max(60, Math.round(baseRate * 35 * mult));
      this._addCoins(coins);
    } else if (slice.id === 'gift') {
      const idx = this.spawnGiftBox();
      if (idx < 0) {
        coins = Math.max(160, Math.round(baseRate * 120 * mult));
        this._addCoins(coins);
      }
    } else if (slice.id === 'event') {
      if (!this.state.activeEvent) {
        this.triggerCozyEvent();
      } else {
        coins = Math.max(160, Math.round(baseRate * 120 * mult));
        this._addCoins(coins);
      }
    } else if (slice.id === 'cat_love') {
      for (let i = 0; i < CAT_VARIANTS.length; i++) {
        const oldLv = getCatAffinityLevel(this.state.catAffinity[i] || 0);
        this.state.catAffinity[i] = (this.state.catAffinity[i] || 0) + 2;
        const newLv = getCatAffinityLevel(this.state.catAffinity[i]);
        if (newLv > oldLv) {
          this.emit('catLevelUp', { catIdx: i, cat: CAT_VARIANTS[i], newLevel: newLv, heartGain: 2 });
        }
      }
    }

    this._checkAchievements();
    this.emit('wheelSpun', { sliceIndex, slice, coins });
    this.emit('stateChanged', this.state);
    return { spun: true, sliceIndex, slice, coins };
  }

  /**
   * Trigger a random (or explicitly chosen) positive Cozy Bakery Event.
   * @param {'tea_rush' | 'golden_oven' | 'cat_parade'} [forcedId]
   */
  triggerCozyEvent(forcedId) {
    const def = forcedId
      ? COZY_EVENTS.find((e) => e.id === forcedId) || COZY_EVENTS[0]
      : COZY_EVENTS[Math.floor(this._rng() * COZY_EVENTS.length)];
    this.state.activeEvent = {
      id: def.id,
      remainingSec: EVENT_DURATION_SEC,
      durationSec: EVENT_DURATION_SEC,
    };
    this.state.eventsTriggered += 1;
    this._checkAchievements();
    this.emit('eventStarted', { event: def, durationSec: EVENT_DURATION_SEC });
    this.emit('stateChanged', this.state);
    return def;
  }

  /**
   * Current critical bake probability (spawns +1 tier golden pastry straight from oven!).
   */
  getCritBakeChance() {
    let chance = CRIT_BAKE_BASE_CHANCE;
    if (this.state.activeEvent?.id === 'golden_oven') chance += CRIT_BAKE_EVENT_BONUS;
    if (this.state.talents.richGifts) chance += CRIT_BAKE_TALENT_BONUS;
    if (this.isOvenHot()) chance += CRIT_BAKE_HEAT_BONUS;
    return Math.min(0.48, chance);
  }

  /**
   * True when rhythmic oven tapping has warmed the oven into the Golden Heat Zone!
   */
  isOvenHot() {
    return this.ovenHeat >= OVEN_HEAT_THRESHOLD;
  }

  getOvenHeat() {
    return this.ovenHeat;
  }

  /**
   * Find the most helpful mergeable pair on the board for idle visual hints.
   * Prefers pairs that produce an active order's targetTier, while avoiding breaking
   * the only ready copy of an active order unless 3+ copies exist.
   * @returns {[number, number] | null}
   */
  findHintPair() {
    const size = this.getBoardSize();
    const orderTiers = new Set(this.state.orders.map((o) => o.targetTier));
    /** @type {Map<number, number[]>} */
    const byTier = new Map();
    for (let i = 0; i < size; i++) {
      if (i === this.lockedCellIdx) continue;
      const it = this.state.board[i];
      if (!it || it.isGift || it.tier >= MAX_TIER) continue;
      if (!byTier.has(it.tier)) byTier.set(it.tier, []);
      byTier.get(it.tier).push(i);
    }

    /** @type {[number, number] | null} */
    let fallback = null;
    const tiersDesc = Array.from(byTier.keys()).sort((a, b) => b - a);
    for (const tier of tiersDesc) {
      const cells = byTier.get(tier);
      if (!cells || cells.length < 2) continue;
      // Don't suggest merging away the sole/pair copy needed for an active order
      if (orderTiers.has(tier) && cells.length < 3) continue;
      // Highest priority: merges directly into an active order's desired tier!
      if (orderTiers.has(tier + 1)) {
        return [cells[0], cells[1]];
      }
      if (!fallback) fallback = [cells[0], cells[1]];
    }
    return fallback;
  }

  /**
   * Guided 3-step micro-onboarding progression (-1 once complete).
   * 0 = Merge starter desserts | 1 = Serve first cat customer | 2 = Buy first upgrade
   */
  getOnboardingStep() {
    if (this.state.totalMergesCompleted === 0) return 0;
    if (this.state.totalOrdersCompleted === 0) return 1;
    if (this.state.totalUpgradesBought === 0 && this.getAffordableUpgradeCount() > 0) return 2;
    return -1;
  }

  /**
   * Spawn a dessert from the oven into a random empty slot (with Golden Critical Bake chance!).
   * @param {number} [preferredIdx]
   * @param {{ forceCrit?: boolean, noCrit?: boolean }} [opts]
   * @returns {number} cell index or -1 if board full
   */
  spawnFromOven(preferredIdx, opts = {}) {
    const empty = this.getEmptyIndices();
    if (empty.length === 0) {
      this.emit('boardFull');
      return -1;
    }
    const idx = (preferredIdx !== undefined && preferredIdx < this.getBoardSize() && !this.state.board[preferredIdx])
      ? preferredIdx
      : empty[Math.floor(this._rng() * empty.length)];
    const baseTier = getSpawnTier(this.state.upgrades.baseTier);
    const canCrit = !opts.noCrit && baseTier < MAX_TIER && (opts.forceCrit || this.state.totalMergesCompleted >= 1);
    const isCrit = Boolean(canCrit && (opts.forceCrit || this._rng() < this.getCritBakeChance()));
    const tier = isCrit ? Math.min(MAX_TIER, baseTier + 1) : baseTier;
    const item = {
      id: this._nextId('item'),
      tier,
      createdAt: this._now(),
    };
    this.state.board[idx] = item;
    if (isCrit) {
      this.state.critBakesCount += 1;
    }
    this._recordTierUnlocked(tier);
    this._checkAchievements();
    this.emit('spawn', { index: idx, item, isCrit });
    this.emit('stateChanged', this.state);
    return idx;
  }

  /**
   * Spawn a glowing Mystery Gift Box in an empty cell.
   * @param {number} [preferredIdx]
   * @returns {number} cell index or -1 if board full
   */
  spawnGiftBox(preferredIdx) {
    const empty = this.getEmptyIndices();
    if (empty.length === 0) return -1;
    const idx = (preferredIdx !== undefined && preferredIdx < this.getBoardSize() && !this.state.board[preferredIdx])
      ? preferredIdx
      : empty[Math.floor(this._rng() * empty.length)];
    const item = {
      id: this._nextId('gift'),
      tier: 0,
      isGift: true,
      createdAt: this._now(),
    };
    this.state.board[idx] = item;
    this.emit('giftSpawned', { index: idx, item });
    this.emit('stateChanged', this.state);
    return idx;
  }

  /**
   * Open a Mystery Gift Box on the board (Deluxe Gift Boxes talent guarantees +2 tier dessert!).
   * @param {number} cellIdx
   * @returns {{ opened: boolean, rewardType?: 'dessert' | 'coins', tier?: number, coins?: number }}
   */
  openGiftBox(cellIdx) {
    if (cellIdx < 0 || cellIdx >= this.getBoardSize()) return { opened: false };
    const cell = this.state.board[cellIdx];
    if (!cell || !cell.isGift) return { opened: false };

    this.state.giftsOpened += 1;
    this._recordDailyProgress('gifts', 1);
    const spawnTier = getSpawnTier(this.state.upgrades.baseTier);
    const hasRichGifts = Boolean(this.state.talents.richGifts);
    const giveDessert = spawnTier < MAX_TIER && (hasRichGifts || this._rng() < 0.78);

    if (giveDessert) {
      const bonusStep = hasRichGifts ? 2 : (this._rng() < 0.45 ? 2 : 1);
      const maxGiftTier = hasRichGifts
        ? Math.min(MAX_TIER, Math.max(spawnTier + 2, this.state.highestTier))
        : Math.max(spawnTier + 1, Math.min(MAX_TIER, this.state.highestTier));
      const giftTier = Math.min(MAX_TIER, Math.min(maxGiftTier, spawnTier + bonusStep));
      const newItem = {
        id: this._nextId('item'),
        tier: giftTier,
        createdAt: this._now(),
      };
      this.state.board[cellIdx] = newItem;
      this._recordTierUnlocked(giftTier);
      this._checkAchievements();
      this.emit('giftOpened', { cellIdx, rewardType: 'dessert', tier: giftTier, item: newItem });
      this.emit('stateChanged', this.state);
      return { opened: true, rewardType: 'dessert', tier: giftTier };
    }

    this.state.board[cellIdx] = null;
    const coins = Math.max(45, Math.round(Math.max(2, this.getBaseIncomePerSec()) * 32 * this.getTotalMultiplier()));
    this._addCoins(coins);
    this._checkAchievements();
    this.emit('giftOpened', { cellIdx, rewardType: 'coins', coins });
    this.emit('stateChanged', this.state);
    return { opened: true, rewardType: 'coins', coins };
  }

  /**
   * Player taps the Magic Oven to speed up baking.
   * @returns {{ spawned: boolean, index: number, boardFull: boolean }}
   */
  tapOven() {
    if (this.getEmptyIndices().length === 0) {
      this.emit('boardFull');
      return { spawned: false, index: -1, boardFull: true };
    }
    this.ovenHeat = Math.min(1, this.ovenHeat + 0.18);
    this.ovenHeatHoldSec = 1.6;
    const interval = this.getOvenInterval();
    this.ovenTimer += interval * 0.36;
    this.emit('ovenTap', { progress: this.getOvenProgress(), heat: this.ovenHeat, isHot: this.isOvenHot() });
    if (this.ovenTimer >= interval) {
      this.ovenTimer = 0;
      const idx = this.spawnFromOven();
      return { spawned: idx >= 0, index: idx, boardFull: false };
    }
    return { spawned: false, index: -1, boardFull: false };
  }

  /**
   * Drag/drop action between two board indices: merge if identical dessert tier, move if empty, swap if different.
   * @param {number} fromIdx
   * @param {number} toIdx
   * @param {{ isAuto?: boolean }} [opts]
   * @returns {{ action: 'none' | 'move' | 'swap' | 'merge', tier?: number, combo?: number, bonusCoins?: number }}
   */
  tryMoveOrMerge(fromIdx, toIdx, opts = {}) {
    const size = this.getBoardSize();
    if (fromIdx < 0 || fromIdx >= size || toIdx < 0 || toIdx >= size || fromIdx === toIdx) {
      return { action: 'none' };
    }

    const source = this.state.board[fromIdx];
    if (!source) return { action: 'none' };
    const target = this.state.board[toIdx];

    if (!target) {
      this.state.board[toIdx] = source;
      this.state.board[fromIdx] = null;
      this.emit('move', { fromIdx, toIdx, item: source });
      this.emit('stateChanged', this.state);
      return { action: 'move' };
    }

    if (!source.isGift && !target.isGift && source.tier === target.tier && source.tier < MAX_TIER) {
      const now = this._now();
      const isAuto = Boolean(opts.isAuto);
      let effectiveCombo = 1;

      if (!isAuto) {
        if (now - this.lastMergeAt <= COMBO_WINDOW_MS) {
          this.comboCount = Math.min(COMBO_MAX, this.comboCount + 1);
        } else {
          this.comboCount = 1;
        }
        this.lastMergeAt = now;
        effectiveCombo = this.comboCount;
        if (this.comboCount > this.state.bestCombo) {
          this.state.bestCombo = this.comboCount;
        }
      }

      const newTier = source.tier + 1;
      const newItem = {
        id: this._nextId('item'),
        tier: newTier,
        createdAt: now,
      };
      this.state.board[fromIdx] = null;
      this.state.board[toIdx] = newItem;
      this.state.mergesCompleted += 1;
      this.state.totalMergesCompleted += 1;
      this._recordDailyProgress('merges', 1);
      if (!isAuto && effectiveCombo > 1) {
        this._recordDailyProgress('combo', effectiveCombo, true);
      }

      const dessert = getDessert(newTier);
      const comboMult = 1 + (effectiveCombo - 1) * COMBO_BONUS_PER_STEP;
      const catMergeMult = 1 + this.getCatPerkBonuses().mergeBonus + this.getDecorBonuses().mergeBonus;
      const eventMergeMult = this.state.activeEvent?.id === 'cat_parade' ? 1.5 : 1.0;
      const bonusCoins = Math.max(
        2,
        Math.round(dessert.incomePerSec * 2.5 * this.getTotalMultiplier() * comboMult * catMergeMult * eventMergeMult)
      );
      this._addCoins(bonusCoins);

      const isNewDiscovery = this._recordTierUnlocked(newTier);
      const baseFever = 6 + (effectiveCombo >= 2 ? Math.min(6, (effectiveCombo - 1) * 1.5) : 0);
      this._addFeverProgress(baseFever * eventMergeMult);
      this._checkAchievements();

      this.emit('merge', {
        fromIdx,
        toIdx,
        tier: newTier,
        sourceTier: source.tier,
        item: newItem,
        combo: effectiveCombo,
        bonusCoins,
        isNewDiscovery,
        isAuto,
      });
      if (!isAuto && (effectiveCombo === 3 || effectiveCombo === 5 || effectiveCombo === 8 || effectiveCombo === 10)) {
        this.emit('comboMilestone', { combo: effectiveCombo, toIdx, tier: newTier });
      }
      this.emit('stateChanged', this.state);
      return { action: 'merge', tier: newTier, combo: effectiveCombo, bonusCoins };
    }

    this.state.board[toIdx] = source;
    this.state.board[fromIdx] = target;
    this.emit('swap', { fromIdx, toIdx, source, target });
    this.emit('stateChanged', this.state);
    return { action: 'swap' };
  }

  /**
   * Double-tap / double-click quick merge: pull nearest matching dessert into `cellIdx`.
   * @param {number} cellIdx
   */
  quickMergeAt(cellIdx) {
    const size = this.getBoardSize();
    if (cellIdx < 0 || cellIdx >= size) return { action: 'none' };
    const target = this.state.board[cellIdx];
    if (!target || target.isGift || target.tier >= MAX_TIER) return { action: 'none' };

    const tr = Math.floor(cellIdx / BOARD_COLS);
    const tc = cellIdx % BOARD_COLS;
    let nearestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < size; i++) {
      if (i === cellIdx) continue;
      const cand = this.state.board[i];
      if (!cand || cand.isGift || cand.tier !== target.tier) continue;
      const r = Math.floor(i / BOARD_COLS);
      const c = i % BOARD_COLS;
      const dist = (r - tr) * (r - tr) + (c - tc) * (c - tc);
      if (dist < bestDist) {
        bestDist = dist;
        nearestIdx = i;
      }
    }

    if (nearestIdx < 0) return { action: 'none' };
    return this.tryMoveOrMerge(nearestIdx, cellIdx);
  }

  /**
   * Sell/recycle a dessert into coins to free up board space.
   * @param {number} cellIdx
   * @returns {{ sold: boolean, value?: number, tier?: number }}
   */
  sellItem(cellIdx) {
    const size = this.getBoardSize();
    if (cellIdx < 0 || cellIdx >= size) return { sold: false };
    const item = this.state.board[cellIdx];
    if (!item || item.isGift) return { sold: false };

    const value = getSellValue(item.tier, this.getTotalMultiplier());
    this.state.board[cellIdx] = null;
    this._addCoins(value);
    this.emit('itemSold', { cellIdx, tier: item.tier, value });
    this.emit('stateChanged', this.state);
    return { sold: true, value, tier: item.tier };
  }

  /**
   * Sort board items by tier descending so matching pairs sit right next to each other.
   */
  sortBoard() {
    const size = this.getBoardSize();
    /** @type {BoardItem[]} */
    const desserts = [];
    /** @type {BoardItem[]} */
    const gifts = [];
    for (let i = 0; i < size; i++) {
      const it = this.state.board[i];
      if (!it) continue;
      if (it.isGift) gifts.push(it);
      else desserts.push(it);
    }
    desserts.sort((a, b) => b.tier - a.tier || a.createdAt - b.createdAt);
    const merged = [...desserts, ...gifts];
    for (let i = 0; i < size; i++) {
      this.state.board[i] = merged[i] || null;
    }
    this.emit('boardSorted');
    this.emit('stateChanged', this.state);
  }

  /**
   * Auto-merge lowest eligible pair.
   * - Never touches `this.lockedCellIdx` (actively dragged dessert).
   * - When `protectOrders` is true (default), preserves at least 1 dessert for any active
   *   customer order (skips merging that tier if <= 2 unlocked items of that tier exist).
   * @param {{ protectOrders?: boolean }} [opts]
   * @returns {boolean}
   */
  performAutoMerge(opts = {}) {
    const protectOrders = opts.protectOrders !== false;
    const size = this.getBoardSize();
    const orderTiers = protectOrders
      ? new Set(this.state.orders.map((o) => o.targetTier))
      : new Set();

    /** @type {Map<number, number[]>} */
    const byTier = new Map();
    for (let i = 0; i < size; i++) {
      if (i === this.lockedCellIdx) continue;
      const item = this.state.board[i];
      if (!item || item.isGift || item.tier >= MAX_TIER) continue;
      if (!byTier.has(item.tier)) byTier.set(item.tier, []);
      byTier.get(item.tier).push(i);
    }

    const tiers = Array.from(byTier.keys()).sort((a, b) => a - b);
    for (const tier of tiers) {
      const indices = byTier.get(tier);
      if (!indices) continue;
      const needed = orderTiers.has(tier) ? 3 : 2;
      if (indices.length >= needed) {
        const fromIdx = indices[0];
        const toIdx = indices[1];
        const result = this.tryMoveOrMerge(fromIdx, toIdx, { isAuto: true });
        if (result.action === 'merge') {
          this.emit('autoMerge', { fromIdx, toIdx, tier: result.tier });
          return true;
        }
      }
    }
    return false;
  }

  /**
   * @param {boolean} paused
   */
  setAutoMergePaused(paused) {
    this.state.autoMergePaused = Boolean(paused);
    this.emit('stateChanged', this.state);
  }

  /**
   * @param {number} targetTier
   * @param {number} catVariant
   * @param {number} now
   * @param {boolean} isVip
   * @returns {CustomerOrder}
   */
  _createOrderObject(targetTier, catVariant, now, isVip = false) {
    const dessert = getDessert(targetTier);
    const baseNormal = Math.max(15, Math.round(dessert.incomePerSec * 28));
    const baseRewardCoins = isVip ? Math.round(baseNormal * VIP_REWARD_MULT) : baseNormal;
    /** @type {CustomerOrder} */
    const order = {
      id: this._nextId(isVip ? 'vip' : 'ord'),
      catVariant,
      targetTier,
      baseRewardCoins,
      arrivedAt: now,
      isVip,
    };
    if (isVip) {
      order.patienceSec = VIP_DURATION_SEC;
      order.maxPatienceSec = VIP_DURATION_SEC;
    }
    return order;
  }

  /**
   * @param {CustomerOrder} order
   */
  getOrderReward(order) {
    const catTipsMult = 1 + this.getCatPerkBonuses().orderTips + this.getDecorBonuses().orderTips;
    const eventMult = this.state.activeEvent?.id === 'tea_rush' ? 1.5 : 1.0;
    const streakState = this.getServiceStreakState();
    const nextStreakMult = streakState.count > 0
      ? 1 + Math.min(SERVICE_STREAK_MAX - 1, streakState.count) * SERVICE_STREAK_BONUS_PER_STEP
      : 1;
    return Math.round(order.baseRewardCoins * this.getTotalMultiplier() * catTipsMult * eventMult * nextStreakMult);
  }

  /**
   * Spawn a smartly-chosen regular or VIP customer order.
   * @param {{ forceVip?: boolean, forceNormal?: boolean, avoidTier?: number }} [opts]
   * @returns {CustomerOrder | null}
   */
  spawnCustomerOrder(opts = {}) {
    if (this.state.orders.length >= MAX_ORDERS) return null;

    const hasVip = this.state.orders.some((o) => o.isVip);
    const vipChance = this.state.talents.vipMagnet ? VIP_SPAWN_CHANCE * 2 : VIP_SPAWN_CHANCE;
    const isVip = Boolean(
      !opts.forceNormal &&
      (opts.forceVip || (!hasVip && this.state.ordersCompleted >= 2 && this._rng() < vipChance))
    );

    const minTier = Math.min(MAX_TIER, Math.max(2, getSpawnTier(this.state.upgrades.baseTier) + 1));
    const maxTier = Math.min(MAX_TIER, Math.max(minTier, this.state.highestTier));

    /** @type {number[]} */
    const candidates = [];
    for (let t = minTier; t <= maxTier; t++) {
      candidates.push(t);
    }
    if (!isVip && this.state.ordersCompleted >= 2 && this.state.highestTier < MAX_TIER && this._rng() < 0.35) {
      candidates.push(this.state.highestTier + 1);
    }

    const existingTiers = new Set(this.state.orders.map((o) => o.targetTier));
    if (typeof opts.avoidTier === 'number') existingTiers.add(opts.avoidTier);
    const distinctCandidates = candidates.filter((t) => !existingTiers.has(t));
    const pool = distinctCandidates.length > 0 ? distinctCandidates : candidates;
    const targetTier = isVip
      ? pool[pool.length - 1]
      : pool[Math.floor(this._rng() * pool.length)];

    const activeCats = new Set(this.state.orders.map((o) => o.catVariant));
    const freeCats = CAT_VARIANTS.map((c) => c.id).filter((id) => !activeCats.has(id));
    const catPool = freeCats.length > 0 ? freeCats : CAT_VARIANTS.map((c) => c.id);
    const catVariant = catPool[Math.floor(this._rng() * catPool.length)];

    const order = this._createOrderObject(targetTier, catVariant, this._now(), isVip);
    this.state.orders.push(order);
    this.emit('orderArrived', { order });
    this.emit('stateChanged', this.state);
    return order;
  }

  /**
   * Free refresh for an unwanted normal order (15s global cooldown, never spawns VIP to prevent exploit).
   * @param {string} orderId
   * @returns {{ refreshed: boolean, newOrder?: CustomerOrder | null }}
   */
  refreshOrder(orderId) {
    if (this.state.orderRefreshCooldownSec > 0) return { refreshed: false };
    const idx = this.state.orders.findIndex((o) => o.id === orderId);
    if (idx < 0) return { refreshed: false };
    const oldOrder = this.state.orders[idx];
    if (oldOrder.isVip) return { refreshed: false };

    this.state.orders.splice(idx, 1);
    this.state.orderRefreshCooldownSec = ORDER_REFRESH_COOLDOWN_SEC;
    const newOrder = this.spawnCustomerOrder({ forceNormal: true, avoidTier: oldOrder.targetTier });
    this.emit('orderRefreshed', { oldOrder, newOrder });
    this.emit('stateChanged', this.state);
    return { refreshed: true, newOrder };
  }

  /**
   * Deliver a dessert from board cell to a specific customer order.
   * @param {number} cellIdx
   * @param {string} orderId
   * @returns {{ success: boolean, reward?: number, order?: CustomerOrder }}
   */
  deliverOrder(cellIdx, orderId) {
    if (cellIdx < 0 || cellIdx >= this.getBoardSize()) return { success: false };
    const item = this.state.board[cellIdx];
    if (!item || item.isGift) return { success: false };

    const orderIdx = this.state.orders.findIndex((o) => o.id === orderId);
    if (orderIdx < 0) return { success: false };
    const order = this.state.orders[orderIdx];
    if (item.tier !== order.targetTier) return { success: false };

    const now = this._now();
    const reward = this.getOrderReward(order);
    if (this.lastOrderServedAt > 0 && now - this.lastOrderServedAt <= SERVICE_STREAK_WINDOW_MS) {
      this.serviceStreak = Math.min(SERVICE_STREAK_MAX, this.serviceStreak + 1);
    } else {
      this.serviceStreak = 1;
    }
    this.lastOrderServedAt = now;

    this.state.board[cellIdx] = null;
    this.state.orders.splice(orderIdx, 1);
    this._addCoins(reward);
    this.state.ordersCompleted += 1;
    this.state.totalOrdersCompleted += 1;
    this._recordDailyProgress('orders', 1);

    // Charge free Lucky Paw Pastry Wheel spin token every 5 orders!
    if (this.state.wheelTokens < WHEEL_MAX_TOKENS) {
      this.state.wheelOrderProgress += 1;
      if (this.state.wheelOrderProgress >= WHEEL_ORDERS_PER_TOKEN) {
        this.state.wheelOrderProgress -= WHEEL_ORDERS_PER_TOKEN;
        this.state.wheelTokens = Math.min(WHEEL_MAX_TOKENS, this.state.wheelTokens + 1);
        this.emit('wheelTokenEarned', { tokens: this.state.wheelTokens });
      }
    }
    if (order.isVip) {
      this.state.vipOrdersCompleted += 1;
    }

    // Increase Cat Affinity bond permanently (VIP = +2, favorite dessert = +1 bonus!)
    const catIdx = order.catVariant % CAT_VARIANTS.length;
    const catDef = CAT_VARIANTS[catIdx];
    const oldLv = getCatAffinityLevel(this.state.catAffinity[catIdx] || 0);
    const isFavorite = order.targetTier === catDef.favTier;
    const heartGain = (order.isVip ? 2 : 1) + (isFavorite ? 1 : 0);
    this.state.catAffinity[catIdx] = (this.state.catAffinity[catIdx] || 0) + heartGain;
    const newLv = getCatAffinityLevel(this.state.catAffinity[catIdx]);
    if (newLv > oldLv) {
      this.emit('catLevelUp', { catIdx, cat: catDef, newLevel: newLv, heartGain });
    }

    this._addFeverProgress(order.isVip ? VIP_FEVER_GAIN : 35);
    this._checkAchievements();

    this.emit('orderDelivered', { cellIdx, order, reward, heartGain, isFavorite, serviceStreak: this.serviceStreak });
    this.emit('stateChanged', this.state);
    return { success: true, reward, order, heartGain, isFavorite, serviceStreak: this.serviceStreak };
  }

  /**
   * Click a customer card to auto-deliver any matching dessert from the board.
   * @param {string} orderId
   */
  deliverOrderByClick(orderId) {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return { success: false };
    const size = this.getBoardSize();
    let cellIdx = -1;
    for (let i = 0; i < size; i++) {
      const it = this.state.board[i];
      if (it && !it.isGift && it.tier === order.targetTier) {
        cellIdx = i;
        break;
      }
    }
    if (cellIdx < 0) return { success: false };
    return this.deliverOrder(cellIdx, orderId);
  }

  /**
   * @param {number} amount
   */
  _addFeverProgress(amount) {
    if (this.state.feverRemainingSec > 0) return;
    const feverMult = 1 + this.getCatPerkBonuses().feverCharge;
    this.state.feverProgress += amount * feverMult;
    if (this.state.feverProgress >= FEVER_THRESHOLD) {
      this.state.feverProgress = 0;
      const feverDur = Math.round(FEVER_DURATION_SEC * (1 + this.getDecorBonuses().feverDuration));
      this.state.feverRemainingSec = feverDur;
      this.emit('feverStart', { durationSec: feverDur });
    }
  }

  /**
   * Evaluate all 16 Achievements and unlock any newly earned badges.
   * @param {boolean} [silent] true during legacy save migration
   */
  _checkAchievements(silent = false) {
    const owned = new Set(this.state.achievements);
    const maxCatLv = this.getMaxCatAffinityLevel();
    for (const ach of ACHIEVEMENTS) {
      if (owned.has(ach.id)) continue;
      let val = 0;
      switch (ach.metric) {
        case 'merges':   val = this.state.totalMergesCompleted; break;
        case 'orders':   val = this.state.totalOrdersCompleted; break;
        case 'vip':      val = this.state.vipOrdersCompleted; break;
        case 'combo':    val = this.state.bestCombo; break;
        case 'gifts':    val = this.state.giftsOpened; break;
        case 'tier':     val = this.state.discoveredHighestTier; break;
        case 'upgrades': val = this.state.totalUpgradesBought; break;
        case 'expand':   val = this.state.upgrades.expandBoard; break;
        case 'branch':   val = this.state.branchCount; break;
        case 'catLv':    val = maxCatLv; break;
        case 'events':   val = this.state.eventsTriggered; break;
        case 'crits':    val = this.state.critBakesCount; break;
        case 'balloons': val = this.state.balloonsPopped; break;
        case 'streak':   val = this.state.daily?.streak || 0; break;
      }
      if (val >= ach.target) {
        owned.add(ach.id);
        this.state.achievements.push(ach.id);
        if (!silent) {
          this.emit('achievementUnlocked', { achievement: ach, totalUnlocked: this.state.achievements.length });
        }
      }
    }
  }

  /**
   * Return progress & unlock state for every achievement in the Badges wall.
   */
  getAchievementList() {
    const owned = new Set(this.state.achievements);
    const maxCatLv = this.getMaxCatAffinityLevel();
    return ACHIEVEMENTS.map((ach) => {
      let current = 0;
      switch (ach.metric) {
        case 'merges':   current = this.state.totalMergesCompleted; break;
        case 'orders':   current = this.state.totalOrdersCompleted; break;
        case 'vip':      current = this.state.vipOrdersCompleted; break;
        case 'combo':    current = this.state.bestCombo; break;
        case 'gifts':    current = this.state.giftsOpened; break;
        case 'tier':     current = this.state.discoveredHighestTier; break;
        case 'upgrades': current = this.state.totalUpgradesBought; break;
        case 'expand':   current = this.state.upgrades.expandBoard; break;
        case 'branch':   current = this.state.branchCount; break;
        case 'catLv':    current = maxCatLv; break;
        case 'events':   current = this.state.eventsTriggered; break;
        case 'crits':    current = this.state.critBakesCount; break;
        case 'balloons': current = this.state.balloonsPopped; break;
        case 'streak':   current = this.state.daily?.streak || 0; break;
      }
      return {
        ...ach,
        unlocked: owned.has(ach.id),
        progress: Math.min(ach.target, current),
      };
    });
  }

  /**
   * Purchase an upgrade if affordable and below max level.
   * - Upgrading `baseTier` automatically golden-evolves all lower-tier board desserts
   *   and refreshes outdated orders below the new spawn tier!
   * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult' | 'expandBoard'} key
   * @returns {{ success: boolean, newLevel?: number, cost?: number, evolvedCount?: number }}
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
    this.state.totalUpgradesBought += 1;
    this._recordDailyProgress('upgrades', 1);

    let evolvedCount = 0;
    if (key === 'baseTier') {
      const spawnTier = getSpawnTier(this.state.upgrades.baseTier);
      this._recordTierUnlocked(spawnTier);

      // Auto-evolve all orphaned lower-tier desserts on the board!
      const size = this.getBoardSize();
      /** @type {number[]} */
      const evolvedIndices = [];
      for (let i = 0; i < size; i++) {
        const it = this.state.board[i];
        if (it && !it.isGift && it.tier < spawnTier) {
          it.tier = spawnTier;
          evolvedIndices.push(i);
        }
      }
      evolvedCount = evolvedIndices.length;

      // Refresh any outdated customer orders below the new spawnTier
      for (let i = 0; i < this.state.orders.length; i++) {
        const ord = this.state.orders[i];
        if (ord.targetTier < spawnTier) {
          const bumpedTier = Math.min(MAX_TIER, spawnTier + 1);
          const freshOrd = this._createOrderObject(bumpedTier, ord.catVariant, this._now(), Boolean(ord.isVip));
          if (ord.isVip && typeof ord.patienceSec === 'number') {
            freshOrd.patienceSec = Math.max(15, ord.patienceSec);
          }
          this.state.orders[i] = freshOrd;
        }
      }

      if (evolvedIndices.length > 0) {
        this.emit('boardEvolved', { newTier: spawnTier, indices: evolvedIndices });
      }
    }

    if (key === 'expandBoard') {
      const newSize = this.getBoardSize();
      while (this.state.board.length < newSize) {
        this.state.board.push(null);
      }
      this.emit('boardExpanded', { rows: this.getBoardRows(), size: newSize });
    }

    this._checkAchievements();
    this.emit('upgradeBought', { key, newLevel: currentLevel + 1, cost, evolvedCount });
    this.emit('stateChanged', this.state);
    return { success: true, newLevel: currentLevel + 1, cost, evolvedCount };
  }

  /**
   * Preview how many levels can be bought in MAX mode and the exact total coin cost.
   * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult' | 'expandBoard'} key
   */
  getMaxAffordableUpgrade(key) {
    const def = UPGRADES[key];
    if (!def) return { count: 0, totalCost: 0, nextLevel: 0 };
    const startLv = this.state.upgrades[key];
    if (startLv >= def.maxLevel) return { count: 0, totalCost: 0, nextLevel: startLv };
    let count = 0;
    let totalCost = 0;
    let simCoins = this.state.coins;
    for (let lv = startLv; lv < def.maxLevel; lv++) {
      const c = getUpgradeCost(key, lv);
      if (simCoins >= c) {
        simCoins -= c;
        totalCost += c;
        count += 1;
      } else {
        break;
      }
    }
    return { count, totalCost, nextLevel: startLv + count };
  }

  /**
   * Buy all currently affordable levels of `key` in one satisfying click (MAX mode).
   * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult' | 'expandBoard'} key
   */
  buyUpgradeMax(key) {
    const preview = this.getMaxAffordableUpgrade(key);
    if (preview.count <= 0) return { success: false, bought: 0, totalCost: 0 };
    let bought = 0;
    let totalCost = 0;
    for (let i = 0; i < preview.count; i++) {
      const res = this.buyUpgrade(key);
      if (!res.success) break;
      bought += 1;
      totalCost += res.cost || 0;
    }
    return { success: bought > 0, bought, totalCost, newLevel: this.state.upgrades[key] };
  }

  /**
   * Star Talent Tree helpers (zero-anxiety dual track).
   */
  getSpentTalentPoints() {
    let spent = 0;
    for (const k of TALENT_KEYS) {
      if (this.state.talents[k]) spent += BRANCH_TALENTS[k].cost;
    }
    return spent;
  }

  getAvailableTalentPoints() {
    return Math.max(0, this.state.prestigeStars - this.getSpentTalentPoints());
  }

  /**
   * Unlock a permanent Branch Talent using available talent points (never reduces Star Multiplier!).
   * @param {'starterHelper' | 'vipMagnet' | 'richGifts' | 'quickBoost' | 'nightShift'} key
   */
  buyTalent(key) {
    const def = BRANCH_TALENTS[key];
    if (!def || this.state.talents[key]) return { success: false };
    if (this.getAvailableTalentPoints() < def.cost) return { success: false };

    this.state.talents[key] = true;
    if (key === 'starterHelper' && this.state.upgrades.autoMerge === 0) {
      this.state.upgrades.autoMerge = 1;
    }
    if (key === 'richGifts') {
      this.nextGiftDelay = Math.min(this.nextGiftDelay, this._rollGiftDelay());
    }
    this.emit('talentBought', { key });
    this.emit('stateChanged', this.state);
    return { success: true };
  }

  /**
   * Free respec: refund all spent talent points cleanly.
   */
  respecTalents() {
    let changed = false;
    for (const k of TALENT_KEYS) {
      if (this.state.talents[k]) {
        this.state.talents[k] = false;
        changed = true;
      }
    }
    if (changed) {
      this.emit('talentsRespec');
      this.emit('stateChanged', this.state);
    }
    return changed;
  }

  /**
   * Count how many upgrades are currently affordable (used for mobile dock badge).
   */
  getAffordableUpgradeCount() {
    let count = 0;
    for (const key of UPGRADE_KEYS) {
      const lvl = this.state.upgrades[key];
      if (lvl < UPGRADES[key].maxLevel && this.state.coins >= getUpgradeCost(key, lvl)) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * Return current milestone quest progress & reward.
   */
  getCurrentQuest() {
    const idx = this.state.questIndex;
    if (idx < QUESTS.length) {
      const q = QUESTS[idx];
      let progress = 0;
      switch (q.metric) {
        case 'merges':   progress = this.state.totalMergesCompleted; break;
        case 'orders':   progress = this.state.totalOrdersCompleted; break;
        case 'tier':     progress = this.state.discoveredHighestTier; break;
        case 'upgrades': progress = this.state.totalUpgradesBought; break;
        case 'gifts':    progress = this.state.giftsOpened; break;
        case 'vip':      progress = this.state.vipOrdersCompleted; break;
        case 'expand':   progress = this.state.upgrades.expandBoard; break;
        case 'branch':   progress = this.state.branchCount; break;
      }
      const scaledReward = Math.round(q.reward * this.getStarMultiplier());
      return {
        id: q.id,
        en: q.en,
        zh: q.zh,
        progress: Math.min(q.target, progress),
        target: q.target,
        reward: scaledReward,
        completed: progress >= q.target,
        isRepeatable: false,
      };
    }

    const step = 10;
    const doneSinceBase = Math.max(0, this.state.totalOrdersCompleted - this.state.repeatQuestBaseOrders);
    const reward = Math.max(5000, Math.round(Math.max(20, this.getBaseIncomePerSec()) * 85));
    return {
      id: `repeat_${idx}`,
      en: `Serve ${step} more cat orders`,
      zh: `再完成 ${step} 个猫咪订单`,
      progress: Math.min(step, doneSinceBase),
      target: step,
      reward,
      completed: doneSinceBase >= step,
      isRepeatable: true,
    };
  }

  /**
   * Claim completed quest reward and advance to next quest.
   */
  claimCurrentQuest() {
    const q = this.getCurrentQuest();
    if (!q.completed) return { claimed: false };

    this._addCoins(q.reward);
    this.state.questIndex += 1;
    if (this.state.questIndex >= QUESTS.length) {
      this.state.repeatQuestBaseOrders = this.state.totalOrdersCompleted;
    }
    this.emit('questClaimed', { quest: q, reward: q.reward });
    this.emit('stateChanged', this.state);
    return { claimed: true, reward: q.reward, quest: q };
  }

  /**
   * Compute Prestige / New Branch preview info.
   */
  getPrestigePreview() {
    const canPrestige = this.state.highestTier >= PRESTIGE_MIN_TIER;
    const starsToGain = calculatePrestigeStars(this.state.highestTier, this.state.runEarned);
    const nextStars = this.state.prestigeStars + starsToGain;
    const nextBranchNumber = this.state.branchCount + 1;
    const nextThemeIndex = (nextBranchNumber - 1) % BRANCH_THEMES.length;
    return {
      canPrestige,
      minTier: PRESTIGE_MIN_TIER,
      starsToGain,
      currentStars: this.state.prestigeStars,
      nextStars,
      nextStarMult: getStarMultiplier(nextStars),
      nextBranchNumber,
      nextTheme: getBranchTheme(nextThemeIndex),
    };
  }

  /**
   * Execute Prestige: open a new themed bakery branch with permanent Stars & Talents!
   */
  openNewBranch() {
    const preview = this.getPrestigePreview();
    if (!preview.canPrestige || preview.starsToGain <= 0) {
      return { success: false };
    }

    const now = this._now();
    // Record fastest branch completion time
    const runSec = Math.max(1, Math.round(this.state.branchElapsedSec));
    if (this.state.fastestBranchSec === null || runSec < this.state.fastestBranchSec) {
      this.state.fastestBranchSec = runSec;
    }

    const keptExpand = this.state.upgrades.expandBoard;
    const hasStarterHelper = Boolean(this.state.talents.starterHelper);
    const newStars = preview.nextStars;
    const newBranchCount = preview.nextBranchNumber;
    const newThemeIdx = (newBranchCount - 1) % BRANCH_THEMES.length;
    const starterCoins = 25 * Math.max(1, newStars);

    const boardSize = BOARD_COLS * (keptExpand > 0 ? MAX_BOARD_ROWS : BASE_BOARD_ROWS);
    /** @type {(BoardItem | null)[]} */
    const board = new Array(boardSize).fill(null);
    board[5] = { id: this._nextId('item'), tier: 1, createdAt: now };
    board[6] = { id: this._nextId('item'), tier: 1, createdAt: now };

    this.state.prestigeStars = newStars;
    this.state.branchCount = newBranchCount;
    this.state.activeThemeIndex = newThemeIdx;
    this.state.branchElapsedSec = 0;
    this.state.coins = starterCoins;
    this.state.runEarned = starterCoins;
    this.state.totalEarned += starterCoins;
    this.state.highestTier = 1;
    this.state.board = board;
    this.state.upgrades = {
      ovenSpeed: 0,
      baseTier: 0,
      autoMerge: hasStarterHelper ? 1 : 0,
      profitMult: 0,
      expandBoard: keptExpand,
    };
    this.state.orders = [this._createOrderObject(2, newThemeIdx % CAT_VARIANTS.length, now, false)];
    this.state.ordersCompleted = 0;
    this.state.mergesCompleted = 0;
    this.state.orderRefreshCooldownSec = 0;
    this.state.feverProgress = 0;
    this.state.feverRemainingSec = 0;
    this.state.boostRemainingSec = 0;
    this.state.boostCooldownSec = 0;
    this.state.activeEvent = null;
    this.state.lastSavedAt = now;

    this.lockedCellIdx = -1;
    this.ovenTimer = 0;
    this.ovenHeat = 0;
    this.ovenHeatHoldSec = 0;
    this.autoMergeTimer = 0;
    this.orderSpawnTimer = 0;
    this.giftSpawnTimer = 0;
    this.eventSpawnTimer = 0;
    this.balloonSpawnTimer = 0;
    this.balloon = null;
    this.nextGiftDelay = this._rollGiftDelay();
    this.nextEventDelay = this._rollEventDelay();
    this.nextBalloonDelay = this._rollBalloonDelay();
    this.comboCount = 0;
    this.lastOrderServedAt = 0;
    this.serviceStreak = 0;

    this._checkAchievements();
    this.emit('branchOpened', {
      branchCount: newBranchCount,
      starsGained: preview.starsToGain,
      totalStars: newStars,
      theme: getBranchTheme(newThemeIdx),
    });
    this.emit('stateChanged', this.state);
    return { success: true, starsGained: preview.starsToGain, totalStars: newStars };
  }

  /**
   * Activate 2x income boost (Quick Boost talent halves cooldown: 90s -> 45s).
   * @param {number} [durationSec]
   */
  activateBoost(durationSec = BOOST_DURATION_SEC) {
    if (this.state.boostRemainingSec > 0 || this.state.boostCooldownSec > 0) {
      return false;
    }
    const cd = this.state.talents.quickBoost ? Math.round(BOOST_COOLDOWN_SEC * 0.5) : BOOST_COOLDOWN_SEC;
    this.state.boostRemainingSec = durationSec;
    this.state.boostCooldownSec = cd + durationSec;
    this.emit('boostStart', { durationSec, multiplier: BOOST_MULTIPLIER });
    this.emit('stateChanged', this.state);
    return true;
  }

  /**
   * Calculate offline earnings (Night Shift talent upgrades to 90% efficiency & 12h cap).
   * @param {number} [nowMs]
   */
  calculateOfflineEarnings(nowMs = this._now()) {
    const maxSec = this.state.talents.nightShift ? OFFLINE_NIGHT_SHIFT_MAX_SEC : OFFLINE_MAX_SEC;
    const eff = this.state.talents.nightShift ? OFFLINE_NIGHT_SHIFT_EFFICIENCY : OFFLINE_EFFICIENCY;
    const elapsedRaw = Math.max(0, (nowMs - this.state.lastSavedAt) / 1000);
    const elapsedSec = Math.min(maxSec, elapsedRaw);
    const baseRate = this.getBaseIncomePerSec();
    const baseCoins = Math.floor(baseRate * elapsedSec * eff);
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
      this._addCoins(earned);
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
   * @param {boolean} bgmMuted
   */
  setBgmMuted(bgmMuted) {
    this.state.bgmMuted = Boolean(bgmMuted);
    this.emit('bgmMuteChanged', this.state.bgmMuted);
    this.emit('stateChanged', this.state);
  }

  /**
   * @param {number} volume 0..1
   */
  setSfxVolume(volume) {
    if (!Number.isFinite(volume)) return;
    this.state.sfxVolume = Math.max(0, Math.min(1, +volume.toFixed(2)));
    this.emit('stateChanged', this.state);
  }

  /**
   * @param {number} volume 0..1
   */
  setBgmVolume(volume) {
    if (!Number.isFinite(volume)) return;
    this.state.bgmVolume = Math.max(0, Math.min(1, +volume.toFixed(2)));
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
   * Export portable Base64 save string (WB2:...).
   */
  exportSaveCode() {
    const json = this.serialize();
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return `WB2:${btoa(bin)}`;
  }

  /**
   * Import portable Base64 save string (WB2:...) or raw JSON.
   * @param {string} code
   * @returns {boolean}
   */
  importSaveCode(code) {
    if (!code || typeof code !== 'string') return false;
    const trimmed = code.trim();
    try {
      let json = trimmed;
      if (trimmed.startsWith('WB2:')) {
        const bin = atob(trimmed.slice(4));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        json = new TextDecoder().decode(bytes);
      }
      const ok = this.loadSerialized(json);
      if (ok) {
        this.emit('saveImported', this.state);
        this.emit('stateChanged', this.state);
      }
      return ok;
    } catch {
      return false;
    }
  }

  /**
   * Safely load serialized JSON state (losslessly migrates v1 & v2 saves to v3).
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
      const fresh = this.createFreshState(
        parsed.locale === 'zh' ? 'zh' : parsed.locale === 'en' ? 'en' : detectDefaultLocale()
      );

      /** @type {UpgradeLevels} */
      const upgrades = { ...fresh.upgrades };
      for (const k of UPGRADE_KEYS) {
        const val = parsed.upgrades?.[k];
        if (typeof val === 'number' && Number.isFinite(val)) {
          upgrades[k] = Math.max(0, Math.min(UPGRADES[k].maxLevel, Math.floor(val)));
        }
      }

      /** @type {TalentState} */
      const talents = { ...fresh.talents };
      for (const k of TALENT_KEYS) {
        if (parsed.talents && typeof parsed.talents[k] === 'boolean') {
          talents[k] = parsed.talents[k];
        }
      }

      const targetSize = BOARD_COLS * (upgrades.expandBoard > 0 ? MAX_BOARD_ROWS : BASE_BOARD_ROWS);
      /** @type {(BoardItem | null)[]} */
      const board = new Array(targetSize).fill(null);
      for (let i = 0; i < Math.min(targetSize, parsed.board.length); i++) {
        const cell = parsed.board[i];
        if (!cell || typeof cell !== 'object') continue;
        if (cell.isGift) {
          board[i] = {
            id: typeof cell.id === 'string' ? cell.id : this._nextId('gift'),
            tier: 0,
            isGift: true,
            createdAt: typeof cell.createdAt === 'number' ? cell.createdAt : this._now(),
          };
        } else if (typeof cell.tier === 'number' && cell.tier >= 1 && cell.tier <= MAX_TIER) {
          board[i] = {
            id: typeof cell.id === 'string' ? cell.id : this._nextId('item'),
            tier: Math.floor(cell.tier),
            createdAt: typeof cell.createdAt === 'number' ? cell.createdAt : this._now(),
          };
        }
      }

      /** @type {CustomerOrder[]} */
      const orders = [];
      if (Array.isArray(parsed.orders)) {
        for (const o of parsed.orders.slice(0, MAX_ORDERS)) {
          if (o && typeof o.targetTier === 'number' && o.targetTier >= 1 && o.targetTier <= MAX_TIER) {
            const isVip = Boolean(o.isVip);
            /** @type {CustomerOrder} */
            const ord = {
              id: typeof o.id === 'string' ? o.id : this._nextId(isVip ? 'vip' : 'ord'),
              catVariant: typeof o.catVariant === 'number' ? Math.abs(Math.floor(o.catVariant)) % CAT_VARIANTS.length : 0,
              targetTier: Math.floor(o.targetTier),
              baseRewardCoins: typeof o.baseRewardCoins === 'number' && o.baseRewardCoins > 0
                ? o.baseRewardCoins
                : Math.round(getDessert(o.targetTier).incomePerSec * 28 * (isVip ? VIP_REWARD_MULT : 1)),
              arrivedAt: typeof o.arrivedAt === 'number' ? o.arrivedAt : this._now(),
              isVip,
            };
            if (isVip) {
              ord.patienceSec = typeof o.patienceSec === 'number' ? Math.max(5, o.patienceSec) : VIP_DURATION_SEC;
              ord.maxPatienceSec = typeof o.maxPatienceSec === 'number' ? o.maxPatienceSec : VIP_DURATION_SEC;
            }
            orders.push(ord);
          }
        }
      }

      const highestTier = typeof parsed.highestTier === 'number'
        ? Math.max(1, Math.min(MAX_TIER, Math.floor(parsed.highestTier)))
        : 1;
      const discoveredHighestTier = typeof parsed.discoveredHighestTier === 'number'
        ? Math.max(highestTier, Math.min(MAX_TIER, Math.floor(parsed.discoveredHighestTier)))
        : highestTier;
      const ordersCompleted = typeof parsed.ordersCompleted === 'number' ? Math.max(0, Math.floor(parsed.ordersCompleted)) : 0;
      const mergesCompleted = typeof parsed.mergesCompleted === 'number' ? Math.max(0, Math.floor(parsed.mergesCompleted)) : 0;
      const totalEarned = typeof parsed.totalEarned === 'number' && Number.isFinite(parsed.totalEarned)
        ? Math.max(0, parsed.totalEarned)
        : fresh.totalEarned;
      const branchCount = typeof parsed.branchCount === 'number' ? Math.max(1, Math.floor(parsed.branchCount)) : 1;

      const catAffinity = new Array(CAT_VARIANTS.length).fill(0);
      if (Array.isArray(parsed.catAffinity)) {
        for (let i = 0; i < Math.min(CAT_VARIANTS.length, parsed.catAffinity.length); i++) {
          const val = parsed.catAffinity[i];
          if (typeof val === 'number' && Number.isFinite(val)) {
            catAffinity[i] = Math.max(0, Math.floor(val));
          }
        }
      }

      const validAchIds = new Set(ACHIEVEMENTS.map((a) => a.id));
      /** @type {string[]} */
      const achievements = [];
      if (Array.isArray(parsed.achievements)) {
        for (const id of parsed.achievements) {
          if (typeof id === 'string' && validAchIds.has(id) && !achievements.includes(id)) {
            achievements.push(id);
          }
        }
      }

      /** @type {ActiveCozyEvent | null} */
      let activeEvent = null;
      if (
        parsed.activeEvent &&
        typeof parsed.activeEvent === 'object' &&
        COZY_EVENTS.some((e) => e.id === parsed.activeEvent.id) &&
        typeof parsed.activeEvent.remainingSec === 'number' &&
        parsed.activeEvent.remainingSec > 0
      ) {
        activeEvent = {
          id: parsed.activeEvent.id,
          remainingSec: Math.min(EVENT_DURATION_SEC, parsed.activeEvent.remainingSec),
          durationSec: EVENT_DURATION_SEC,
        };
      }

      const todayKey = this.getDateKey(this._now());
      let daily = this._createDailyState(todayKey);
      if (parsed.daily && typeof parsed.daily === 'object') {
        const savedStreak = typeof parsed.daily.streak === 'number' && Number.isFinite(parsed.daily.streak)
          ? Math.max(0, Math.floor(parsed.daily.streak))
          : 0;
        const savedCheckIn = typeof parsed.daily.lastCheckInDate === 'string' ? parsed.daily.lastCheckInDate : '';
        if (parsed.daily.dateKey === todayKey && Array.isArray(parsed.daily.missions) && parsed.daily.missions.length === 3) {
          const validIds = new Set(DAILY_MISSION_POOL.map((m) => m.id));
          const sanitizedMissions = parsed.daily.missions.map((m, i) => {
            const fallback = daily.missions[i];
            if (!m || typeof m !== 'object' || !validIds.has(m.id)) return fallback;
            const def = DAILY_MISSION_POOL.find((p) => p.id === m.id) || DAILY_MISSION_POOL[0];
            return {
              id: def.id,
              metric: def.metric,
              target: def.target,
              secMult: def.secMult,
              progress: typeof m.progress === 'number' && Number.isFinite(m.progress)
                ? Math.max(0, Math.min(def.target, Math.floor(m.progress)))
                : 0,
              claimed: Boolean(m.claimed),
            };
          });
          daily = {
            dateKey: todayKey,
            streak: savedStreak,
            lastCheckInDate: savedCheckIn,
            missions: sanitizedMissions,
            bonusClaimed: Boolean(parsed.daily.bonusClaimed),
          };
        } else {
          daily.streak = savedStreak;
          daily.lastCheckInDate = savedCheckIn;
        }
      }

      const validDecorIds = new Set(BAKERY_DECOR.map((d) => d.id));
      /** @type {string[]} */
      const decor = [];
      if (Array.isArray(parsed.decor)) {
        for (const id of parsed.decor) {
          if (typeof id === 'string' && validDecorIds.has(id) && !decor.includes(id)) {
            decor.push(id);
          }
        }
      }

      this.state = {
        version: SAVE_VERSION,
        coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, parsed.coins) : fresh.coins,
        totalEarned,
        runEarned: typeof parsed.runEarned === 'number' && Number.isFinite(parsed.runEarned) ? Math.max(0, parsed.runEarned) : totalEarned,
        highestTier,
        discoveredHighestTier,
        board,
        upgrades,
        talents,
        decor,
        catAffinity,
        achievements,
        eventsTriggered: typeof parsed.eventsTriggered === 'number' ? Math.max(0, Math.floor(parsed.eventsTriggered)) : 0,
        balloonsPopped: typeof parsed.balloonsPopped === 'number' ? Math.max(0, Math.floor(parsed.balloonsPopped)) : 0,
        wheelTokens: typeof parsed.wheelTokens === 'number' && Number.isFinite(parsed.wheelTokens)
          ? Math.max(0, Math.min(WHEEL_MAX_TOKENS, Math.floor(parsed.wheelTokens)))
          : 1,
        wheelOrderProgress: typeof parsed.wheelOrderProgress === 'number' && Number.isFinite(parsed.wheelOrderProgress)
          ? Math.max(0, Math.min(WHEEL_ORDERS_PER_TOKEN - 1, Math.floor(parsed.wheelOrderProgress)))
          : 0,
        wheelSpinsCompleted: typeof parsed.wheelSpinsCompleted === 'number' && Number.isFinite(parsed.wheelSpinsCompleted)
          ? Math.max(0, Math.floor(parsed.wheelSpinsCompleted))
          : 0,
        activeEvent,
        daily,
        autoMergePaused: Boolean(parsed.autoMergePaused),
        orderRefreshCooldownSec: typeof parsed.orderRefreshCooldownSec === 'number' ? Math.max(0, parsed.orderRefreshCooldownSec) : 0,
        orders: orders.length > 0 ? orders : fresh.orders,
        ordersCompleted,
        totalOrdersCompleted: typeof parsed.totalOrdersCompleted === 'number' ? Math.max(ordersCompleted, Math.floor(parsed.totalOrdersCompleted)) : ordersCompleted,
        mergesCompleted,
        totalMergesCompleted: typeof parsed.totalMergesCompleted === 'number' ? Math.max(mergesCompleted, Math.floor(parsed.totalMergesCompleted)) : mergesCompleted,
        bestCombo: typeof parsed.bestCombo === 'number' ? Math.max(0, Math.floor(parsed.bestCombo)) : 0,
        totalUpgradesBought: typeof parsed.totalUpgradesBought === 'number'
          ? Math.max(0, Math.floor(parsed.totalUpgradesBought))
          : Object.values(upgrades).reduce((a, b) => a + b, 0),
        giftsOpened: typeof parsed.giftsOpened === 'number' ? Math.max(0, Math.floor(parsed.giftsOpened)) : 0,
        vipOrdersCompleted: typeof parsed.vipOrdersCompleted === 'number' ? Math.max(0, Math.floor(parsed.vipOrdersCompleted)) : 0,
        critBakesCount: typeof parsed.critBakesCount === 'number' ? Math.max(0, Math.floor(parsed.critBakesCount)) : 0,
        questIndex: typeof parsed.questIndex === 'number' ? Math.max(0, Math.floor(parsed.questIndex)) : 0,
        repeatQuestBaseOrders: typeof parsed.repeatQuestBaseOrders === 'number' ? Math.max(0, Math.floor(parsed.repeatQuestBaseOrders)) : 0,
        prestigeStars: typeof parsed.prestigeStars === 'number' ? Math.max(0, Math.floor(parsed.prestigeStars)) : 0,
        branchCount,
        activeThemeIndex: typeof parsed.activeThemeIndex === 'number'
          ? Math.abs(Math.floor(parsed.activeThemeIndex)) % BRANCH_THEMES.length
          : (branchCount - 1) % BRANCH_THEMES.length,
        branchElapsedSec: typeof parsed.branchElapsedSec === 'number' ? Math.max(0, parsed.branchElapsedSec) : 0,
        fastestBranchSec: typeof parsed.fastestBranchSec === 'number' && parsed.fastestBranchSec > 0 ? parsed.fastestBranchSec : null,
        feverProgress: typeof parsed.feverProgress === 'number' ? Math.max(0, Math.min(FEVER_THRESHOLD, parsed.feverProgress)) : 0,
        feverRemainingSec: typeof parsed.feverRemainingSec === 'number' ? Math.max(0, parsed.feverRemainingSec) : 0,
        boostRemainingSec: typeof parsed.boostRemainingSec === 'number' ? Math.max(0, parsed.boostRemainingSec) : 0,
        boostCooldownSec: typeof parsed.boostCooldownSec === 'number' ? Math.max(0, parsed.boostCooldownSec) : 0,
        lastSavedAt: typeof parsed.lastSavedAt === 'number' ? parsed.lastSavedAt : this._now(),
        muted: Boolean(parsed.muted),
        bgmMuted: Boolean(parsed.bgmMuted),
        sfxVolume: typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : 0.85,
        bgmVolume: typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume)
          ? Math.max(0, Math.min(1, parsed.bgmVolume))
          : 0.75,
        locale: fresh.locale,
      };
      this._checkAchievements(true);
      this.lockedCellIdx = -1;
      return true;
    } catch {
      return false;
    }
  }
}
