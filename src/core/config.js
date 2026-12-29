// @ts-check
/**
 * Core game configuration and balance tables for Whisker Bakery: Merge & Idle.
 * Pure data module with zero DOM dependencies (portable to WeChat/Douyin/Web).
 */

export const BOARD_COLS = 4;
export const BOARD_ROWS = 4;
export const BOARD_SIZE = BOARD_COLS * BOARD_ROWS;
export const MAX_TIER = 12;
export const MAX_ORDERS = 2;
export const FEVER_THRESHOLD = 100;
export const FEVER_DURATION_SEC = 20;
export const FEVER_MULTIPLIER = 2;
export const BOOST_DURATION_SEC = 60;
export const BOOST_MULTIPLIER = 2;
export const BOOST_COOLDOWN_SEC = 90;
export const OFFLINE_MAX_SEC = 8 * 3600; // 8 hours cap
export const OFFLINE_MIN_MODAL_SEC = 15;
export const OFFLINE_EFFICIENCY = 0.6;
export const SAVE_VERSION = 1;
export const SAVE_STORAGE_KEY = 'whisker_bakery_save_v1';

/**
 * 12-tier dessert evolution chain.
 * Each merge yields >2.5x income/sec to strongly reward merging over hoarding.
 */
export const DESSERTS = [
  { tier: 1,  id: 'dough',      en: 'Butter Dough',     zh: '奶油面团',   incomePerSec: 1,     primary: '#F6E2B3', accent: '#E6C27A' },
  { tier: 2,  id: 'cookie',     en: 'Choco Cookie',     zh: '曲奇饼干',   incomePerSec: 2.6,   primary: '#D99B52', accent: '#6B3E26' },
  { tier: 3,  id: 'donut',      en: 'Berry Donut',      zh: '草莓甜甜圈', incomePerSec: 6.5,   primary: '#FF8FA3', accent: '#F4C078' },
  { tier: 4,  id: 'cupcake',    en: 'Vanilla Cupcake',  zh: '香草纸杯',   incomePerSec: 16,    primary: '#FFF3E0', accent: '#FF6B8B' },
  { tier: 5,  id: 'mochi',      en: 'Berry Mochi',      zh: '草莓大福',   incomePerSec: 40,    primary: '#FFE5EC', accent: '#E63946' },
  { tier: 6,  id: 'matcha',     en: 'Matcha Roll',      zh: '抹茶瑞士卷', incomePerSec: 100,   primary: '#80B918', accent: '#F4FCE3' },
  { tier: 7,  id: 'pudding',    en: 'Caramel Pudding',  zh: '焦糖布丁',   incomePerSec: 260,   primary: '#FFD166', accent: '#9C4A1A' },
  { tier: 8,  id: 'tart',       en: 'Blueberry Tart',   zh: '蓝莓芝士挞', incomePerSec: 680,   primary: '#7B6CF6', accent: '#F2C57C' },
  { tier: 9,  id: 'macaron',    en: 'Macaron Tower',    zh: '马卡龙塔',   incomePerSec: 1800,  primary: '#FF99C8', accent: '#A9DEF9' },
  { tier: 10, id: 'croissant',  en: 'Golden Croissant', zh: '黄金可颂',   incomePerSec: 4800,  primary: '#F4A261', accent: '#FFF1D0' },
  { tier: 11, id: 'crepe',      en: 'Rainbow Crepe',    zh: '彩虹千层',   incomePerSec: 13000, primary: '#FFADAD', accent: '#9BF6FF' },
  { tier: 12, id: 'crown_cake', en: 'Royal Crown Cake', zh: '黄金皇冠蛋糕', incomePerSec: 36000, primary: '#FFD700', accent: '#FF5C8A' },
];

export const CAT_VARIANTS = [
  { id: 0, en: 'Marmalade', zh: '小橘', body: '#F4A261', ear: '#E76F51', stripe: '#D67B34', collar: '#4ECDC4' },
  { id: 1, en: 'Mochi',     zh: '三花', body: '#FFF8F0', ear: '#F4A261', stripe: '#4A3728', collar: '#FF6B8B' },
  { id: 2, en: 'Cloud',     zh: '布偶', body: '#F1EFEA', ear: '#8D7B68', stripe: '#A4907C', collar: '#7B6CF6' },
  { id: 3, en: 'Oreo',      zh: '奶牛', body: '#3D3B40', ear: '#252428', stripe: '#FFFFFF', collar: '#FFB703' },
  { id: 4, en: 'Latte',     zh: '暹罗', body: '#EEDCC6', ear: '#5C4033', stripe: '#6F4E37', collar: '#E63946' },
];

/**
 * Upgrade definitions and scaling curves.
 */
export const UPGRADES = {
  ovenSpeed: {
    key: 'ovenSpeed',
    icon: '🔥',
    baseCost: 25,
    costGrowth: 1.55,
    maxLevel: 15,
  },
  baseTier: {
    key: 'baseTier',
    icon: '✨',
    baseCost: 120,
    costGrowth: 3.2,
    maxLevel: 5,
  },
  autoMerge: {
    key: 'autoMerge',
    icon: '🐾',
    baseCost: 80,
    costGrowth: 1.75,
    maxLevel: 12,
  },
  profitMult: {
    key: 'profitMult',
    icon: '💰',
    baseCost: 60,
    costGrowth: 1.65,
    maxLevel: 20,
  },
};

export const UPGRADE_KEYS = /** @type {const} */ (['ovenSpeed', 'baseTier', 'autoMerge', 'profitMult']);

/**
 * @param {number} tier
 */
export function getDessert(tier) {
  const clamped = Math.max(1, Math.min(MAX_TIER, Math.floor(tier)));
  return DESSERTS[clamped - 1];
}

/**
 * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult'} key
 * @param {number} currentLevel
 */
export function getUpgradeCost(key, currentLevel) {
  const def = UPGRADES[key];
  return Math.floor(def.baseCost * Math.pow(def.costGrowth, currentLevel));
}

/**
 * @param {number} level
 */
export function getOvenIntervalSec(level) {
  return Math.max(0.75, +(4.0 - level * 0.22).toFixed(2));
}

/**
 * @param {number} level
 */
export function getSpawnTier(level) {
  return Math.min(6, 1 + level);
}

/**
 * @param {number} level
 */
export function getAutoMergeIntervalSec(level) {
  if (level <= 0) return Infinity;
  return Math.max(1.5, +(8.5 - level * 0.58).toFixed(2));
}

/**
 * @param {number} level
 */
export function getProfitMultiplier(level) {
  return Math.pow(1.35, level);
}
