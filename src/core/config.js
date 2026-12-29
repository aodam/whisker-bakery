// @ts-check
/**
 * Core game configuration and balance tables for Whisker Bakery: Merge & Idle (v1.2).
 * Pure data module with zero DOM dependencies (portable to WeChat/Douyin/Web).
 */

export const BOARD_COLS = 4;
export const BASE_BOARD_ROWS = 4;
export const MAX_BOARD_ROWS = 5;
export const BASE_BOARD_SIZE = BOARD_COLS * BASE_BOARD_ROWS;
export const MAX_BOARD_SIZE = BOARD_COLS * MAX_BOARD_ROWS;
export const MAX_TIER = 12;
export const MAX_ORDERS = 2;

export const FEVER_THRESHOLD = 100;
export const FEVER_DURATION_SEC = 20;
export const FEVER_MULTIPLIER = 2;

export const COMBO_WINDOW_MS = 3200;
export const COMBO_MAX = 10;
export const COMBO_BONUS_PER_STEP = 0.2; // +20% merge coins per combo step above 1

export const BOOST_DURATION_SEC = 60;
export const BOOST_MULTIPLIER = 2;
export const BOOST_COOLDOWN_SEC = 90;

export const VIP_DURATION_SEC = 45;
export const VIP_REWARD_MULT = 3.0;
export const VIP_FEVER_GAIN = 60;
export const VIP_SPAWN_CHANCE = 0.28;

export const ORDER_REFRESH_COOLDOWN_SEC = 15;

export const GIFT_MIN_INTERVAL_SEC = 42;
export const GIFT_MAX_INTERVAL_SEC = 62;

export const PRESTIGE_MIN_TIER = 9;
export const STAR_BONUS_PER_STAR = 0.5; // +50% permanent global multiplier per star

export const OFFLINE_MAX_SEC = 8 * 3600; // 8 hours cap (12h with Night Shift talent)
export const OFFLINE_NIGHT_SHIFT_MAX_SEC = 12 * 3600;
export const OFFLINE_MIN_MODAL_SEC = 15;
export const OFFLINE_EFFICIENCY = 0.6;
export const OFFLINE_NIGHT_SHIFT_EFFICIENCY = 0.9;

export const SAVE_VERSION = 3;
export const SAVE_STORAGE_KEY = 'whisker_bakery_save_v1';

/**
 * 12-tier dessert evolution chain.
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
 * Branch visual themes unlocked when opening new branches (Prestige).
 */
export const BRANCH_THEMES = [
  {
    id: 'strawberry',
    en: 'Strawberry Cream Bakery',
    zh: '草莓奶油屋',
    awning: '#FF8FA3',
    awningAlt: '#FFFDF9',
    bgTop: '#FFF9F0',
    bgBot: '#FDECD8',
    counter: '#F6DFC2',
    counterStroke: '#D9B186',
    board: '#EAD2B7',
    boardStroke: '#C99E72',
    cell: '#FFF7EB',
    cellStroke: '#DFC19E',
  },
  {
    id: 'matcha',
    en: 'Kyoto Matcha House',
    zh: '京都抹茶屋',
    awning: '#6BBF59',
    awningAlt: '#FAFDF7',
    bgTop: '#F3FBF0',
    bgBot: '#E1F2D9',
    counter: '#DCEAC9',
    counterStroke: '#9AC082',
    board: '#CFE1BC',
    boardStroke: '#89B070',
    cell: '#FAFDF6',
    cellStroke: '#C3D7AF',
  },
  {
    id: 'starlight',
    en: 'Starlight Berry Café',
    zh: '星光蓝莓屋',
    awning: '#7B6CF6',
    awningAlt: '#FAF9FF',
    bgTop: '#F5F3FF',
    bgBot: '#E4E0FA',
    counter: '#DFDAF7',
    counterStroke: '#A79EE0',
    board: '#D4CDF2',
    boardStroke: '#9285D6',
    cell: '#FBFBFF',
    cellStroke: '#C9C1EB',
  },
  {
    id: 'honey',
    en: 'Royal Honey Salon',
    zh: '黄金蜂蜜屋',
    awning: '#F4A261',
    awningAlt: '#FFFDF5',
    bgTop: '#FFFDF0',
    bgBot: '#FBEBC4',
    counter: '#F5DFAD',
    counterStroke: '#D6A856',
    board: '#EED39B',
    boardStroke: '#C7943A',
    cell: '#FFFBF0',
    cellStroke: '#E2C58A',
  },
];

/**
 * 5 transformative Star Talents (zero-anxiety dual track: spending talent points
 * NEVER reduces permanent +50%/★ profit multiplier!).
 */
export const BRANCH_TALENTS = {
  starterHelper: {
    key: 'starterHelper',
    icon: '🐾',
    cost: 1,
  },
  vipMagnet: {
    key: 'vipMagnet',
    icon: '👑',
    cost: 1,
  },
  richGifts: {
    key: 'richGifts',
    icon: '🎁',
    cost: 2,
  },
  quickBoost: {
    key: 'quickBoost',
    icon: '⚡',
    cost: 2,
  },
  nightShift: {
    key: 'nightShift',
    icon: '🌙',
    cost: 2,
  },
};

export const TALENT_KEYS = /** @type {const} */ ([
  'starterHelper',
  'vipMagnet',
  'richGifts',
  'quickBoost',
  'nightShift',
]);

/**
 * Upgrade definitions and scaling curves (calibrated for 10-20 min active run to Lv.9).
 */
export const UPGRADES = {
  ovenSpeed: {
    key: 'ovenSpeed',
    icon: '🔥',
    baseCost: 35,
    costGrowth: 1.75,
    maxLevel: 15,
  },
  baseTier: {
    key: 'baseTier',
    icon: '✨',
    baseCost: 800,
    costGrowth: 9.5,
    maxLevel: 5,
  },
  autoMerge: {
    key: 'autoMerge',
    icon: '🐾',
    baseCost: 110,
    costGrowth: 1.85,
    maxLevel: 12,
  },
  profitMult: {
    key: 'profitMult',
    icon: '💰',
    baseCost: 90,
    costGrowth: 1.9,
    maxLevel: 20,
  },
  expandBoard: {
    key: 'expandBoard',
    icon: '📐',
    baseCost: 2400,
    costGrowth: 1,
    maxLevel: 1,
  },
};

export const UPGRADE_KEYS = /** @type {const} */ ([
  'ovenSpeed',
  'baseTier',
  'autoMerge',
  'profitMult',
  'expandBoard',
]);

/**
 * Progressive milestone quests shown in the single-line quest bar.
 * @type {{ id: string, metric: 'merges' | 'orders' | 'tier' | 'upgrades' | 'gifts' | 'vip' | 'expand' | 'branch', target: number, reward: number, en: string, zh: string }[]}
 */
export const QUESTS = [
  { id: 'q1',  metric: 'merges',   target: 1,  reward: 30,     en: 'Merge your first dessert',        zh: '完成首次甜品合并' },
  { id: 'q2',  metric: 'orders',   target: 1,  reward: 60,     en: 'Serve 1 cat customer',            zh: '完成第 1 个猫咪订单' },
  { id: 'q3',  metric: 'tier',     target: 3,  reward: 140,    en: 'Unlock Berry Donut (Lv.3)',       zh: '解锁草莓甜甜圈 (Lv.3)' },
  { id: 'q4',  metric: 'upgrades', target: 2,  reward: 200,    en: 'Buy 2 bakery upgrades',           zh: '购买 2 次烘焙屋升级' },
  { id: 'q5',  metric: 'merges',   target: 12, reward: 320,    en: 'Complete 12 merges',              zh: '累计合并 12 次甜品' },
  { id: 'q6',  metric: 'orders',   target: 5,  reward: 500,    en: 'Serve 5 cat customers',           zh: '累计完成 5 个订单' },
  { id: 'q7',  metric: 'tier',     target: 5,  reward: 950,    en: 'Unlock Berry Mochi (Lv.5)',       zh: '解锁草莓大福 (Lv.5)' },
  { id: 'q8',  metric: 'expand',   target: 1,  reward: 1400,   en: 'Expand tray to 5×4 (20 slots)',   zh: '扩容烤盘至 5×4（20格）' },
  { id: 'q9',  metric: 'gifts',    target: 1,  reward: 1800,   en: 'Open 1 Mystery Gift Box',         zh: '拆开 1 个神秘空投礼盒' },
  { id: 'q10', metric: 'vip',      target: 1,  reward: 3200,   en: 'Serve 1 VIP Cat order',           zh: '完成 1 个 VIP 贵宾猫订单' },
  { id: 'q11', metric: 'tier',     target: 7,  reward: 6500,   en: 'Unlock Caramel Pudding (Lv.7)',   zh: '解锁焦糖布丁 (Lv.7)' },
  { id: 'q12', metric: 'orders',   target: 18, reward: 14000,  en: 'Serve 18 cat customers',          zh: '累计完成 18 个订单' },
  { id: 'q13', metric: 'tier',     target: 9,  reward: 35000,  en: 'Unlock Macaron Tower (Lv.9)',     zh: '解锁马卡龙塔 (Lv.9)' },
  { id: 'q14', metric: 'branch',   target: 2,  reward: 2500,   en: 'Open Branch #2 (Prestige ★)',     zh: '开设第 2 家分店（获得 ★）' },
  { id: 'q15', metric: 'tier',     target: 11, reward: 180000, en: 'Unlock Rainbow Crepe (Lv.11)',    zh: '解锁彩虹千层 (Lv.11)' },
  { id: 'q16', metric: 'tier',     target: 12, reward: 800000, en: 'Craft Royal Crown Cake (Lv.12)',  zh: '合成黄金皇冠蛋糕 (Lv.12)' },
];

/**
 * @param {number} tier
 */
export function getDessert(tier) {
  const clamped = Math.max(1, Math.min(MAX_TIER, Math.floor(tier)));
  return DESSERTS[clamped - 1];
}

/**
 * @param {number} themeIndex
 */
export function getBranchTheme(themeIndex) {
  const idx = ((Math.floor(themeIndex) % BRANCH_THEMES.length) + BRANCH_THEMES.length) % BRANCH_THEMES.length;
  return BRANCH_THEMES[idx];
}

/**
 * @param {'ovenSpeed' | 'baseTier' | 'autoMerge' | 'profitMult' | 'expandBoard'} key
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
  return Math.max(1.2, +(4.0 - level * 0.19).toFixed(2));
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
  return Math.max(1.8, +(8.5 - level * 0.54).toFixed(2));
}

/**
 * @param {number} level
 */
export function getProfitMultiplier(level) {
  return Math.pow(1.26, level);
}

/**
 * Permanent profit multiplier granted by Bakery Stars (Prestige).
 * @param {number} stars
 */
export function getStarMultiplier(stars) {
  return 1 + Math.max(0, stars) * STAR_BONUS_PER_STAR;
}

/**
 * Coin payout when selling/recycling a dessert into the bin.
 * @param {number} tier
 * @param {number} totalMultiplier
 */
export function getSellValue(tier, totalMultiplier) {
  return Math.max(4, Math.round(getDessert(tier).incomePerSec * 12 * totalMultiplier));
}

/**
 * Calculate Bakery Stars earned when opening a new branch.
 * @param {number} runHighestTier
 * @param {number} runEarned
 */
export function calculatePrestigeStars(runHighestTier, runEarned) {
  if (runHighestTier < PRESTIGE_MIN_TIER) return 0;
  /** @type {Record<number, number>} */
  const tierBase = { 9: 2, 10: 4, 11: 7, 12: 12 };
  const base = tierBase[Math.min(12, runHighestTier)] || 2;
  const earnBonus = Math.max(0, Math.floor(Math.log10(Math.max(1, runEarned)) - 4));
  return base + earnBonus;
}
