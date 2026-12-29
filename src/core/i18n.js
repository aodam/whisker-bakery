// @ts-check
/**
 * Bilingual localization (EN / ZH) and compact number formatting.
 */

export const MESSAGES = {
  en: {
    gameTitle: 'Whisker Bakery',
    subtitle: 'Merge & Idle',
    perSec: '/s',
    fever: 'FEVER',
    feverActive: 'FEVER 2×!',
    boostReady: '2× Boost (60s)',
    boostActive: '2× Active',
    boostCooldown: 'Boost',
    recipeBook: 'Recipes',
    shopTitle: 'Bakery Upgrades',
    ovenTap: 'TAP OVEN!',
    ovenReady: 'BAKING...',
    boardFull: 'Tray Full! Merge desserts',
    ordersDone: 'Orders',
    discovered: 'Discovered',
    dropToServe: 'Serve!',
    tapToServe: 'Tap!',
    newDiscovery: 'New Dessert Unlocked!',
    combo: 'COMBO',
    maxLevel: 'MAX',
    buy: 'Upgrade',
    locked: 'Locked',
    close: 'Close',
    resetSave: 'Reset',
    resetConfirmTitle: 'Start a Fresh Bakery?',
    resetConfirmDesc: 'This will clear all coins, desserts, upgrades, and recipes. This action cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Yes, Reset',
    offlineTitle: 'Welcome Back, Chef!',
    offlineDesc: 'Your cats kept baking while you were away for {time}.',
    collect: 'Collect',
    collectDouble: '2× Collect',
    tutorialHint: 'Drag matching desserts together!',
    upgrades: {
      ovenSpeed: {
        name: 'Turbo Oven',
        desc: 'Auto-bake faster',
        effect: '{v}s / bake',
      },
      baseTier: {
        name: 'Starter Quality',
        desc: 'Bake higher tier directly',
        effect: 'Lv.{v}',
      },
      autoMerge: {
        name: 'Cat Helper',
        desc: 'Auto-merges matching pairs',
        effectOff: 'Off',
        effect: 'Every {v}s',
      },
      profitMult: {
        name: 'Golden Recipe',
        desc: 'Boosts all coins & tips',
        effect: '×{v}',
      },
    },
  },
  zh: {
    gameTitle: '喵呜烘焙屋',
    subtitle: '合成 · 挂机经营',
    perSec: '/秒',
    fever: '狂热条',
    feverActive: '狂热 2×!',
    boostReady: '2× 营业加速',
    boostActive: '2× 加速中',
    boostCooldown: '加速冷却',
    recipeBook: '甜品图鉴',
    shopTitle: '烘焙屋升级',
    ovenTap: '点击烤箱加速!',
    ovenReady: '烘焙中...',
    boardFull: '烤盘满啦！快合并甜品',
    ordersDone: '已完成订单',
    discovered: '图鉴解锁',
    dropToServe: '松手交付!',
    tapToServe: '点击交付!',
    newDiscovery: '解锁全新甜品！',
    combo: '连击',
    maxLevel: '已满级',
    buy: '升级',
    locked: '未解锁',
    close: '关闭',
    resetSave: '重置',
    resetConfirmTitle: '重新开一家新店？',
    resetConfirmDesc: '将清空当前所有金币、甜品、升级与图鉴进度，且无法恢复。',
    cancel: '取消',
    confirmReset: '确认重置',
    offlineTitle: '欢迎回来，店长！',
    offlineDesc: '在你离开的 {time} 里，猫咪店员们一直在努力营业！',
    collect: '领取收益',
    collectDouble: '2× 翻倍领取',
    tutorialHint: '拖动两个相同的甜品合并！',
    upgrades: {
      ovenSpeed: {
        name: '魔法烤箱提速',
        desc: '缩短自动出炉间隔',
        effect: '每 {v} 秒',
      },
      baseTier: {
        name: '初始甜品品质',
        desc: '直接烤出更高等级甜品',
        effect: 'Lv.{v}',
      },
      autoMerge: {
        name: '猫咪合成店员',
        desc: '定时自动合并一对同级甜品',
        effectOff: '未雇佣',
        effect: '每 {v} 秒',
      },
      profitMult: {
        name: '黄金秘方',
        desc: '所有产出与顾客小费翻倍',
        effect: '×{v}',
      },
    },
  },
};

/**
 * Detect preferred locale safely even outside browsers.
 * @returns {'en' | 'zh'}
 */
export function detectDefaultLocale() {
  try {
    const lang = (typeof navigator !== 'undefined' && navigator.language) ? navigator.language.toLowerCase() : 'en';
    return lang.startsWith('zh') ? 'zh' : 'en';
  } catch {
    return 'en';
  }
}

/**
 * Translate a dot-separated key with optional template params.
 * @param {'en' | 'zh'} locale
 * @param {string} key
 * @param {Record<string, string | number>} [params]
 */
export function t(locale, key, params) {
  const dict = MESSAGES[locale] || MESSAGES.en;
  const parts = key.split('.');
  /** @type {any} */
  let cur = dict;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && part in cur) {
      cur = cur[part];
    } else {
      return key;
    }
  }
  if (typeof cur !== 'string') return key;
  if (!params) return cur;
  return cur.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}

/**
 * Format large currency numbers cleanly (e.g. 950, 1.25K, 3.4M, 8.9B).
 * @param {number} value
 */
export function formatCoins(value) {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value < 1000) {
    if (value < 10 && value !== Math.floor(value)) {
      return value.toFixed(1).replace(/\.0$/, '');
    }
    return String(Math.floor(value));
  }
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let v = value;
  let unitIdx = -1;
  while (v >= 1000 && unitIdx < units.length - 1) {
    v /= 1000;
    unitIdx++;
  }
  const decimals = v >= 100 ? 0 : v >= 10 ? 1 : 2;
  return `${v.toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}${units[unitIdx]}`;
}

/**
 * Format duration in seconds into friendly EN/ZH string.
 * @param {number} totalSec
 * @param {'en' | 'zh'} locale
 */
export function formatDuration(totalSec, locale) {
  const sec = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (locale === 'zh') {
    if (h > 0) return `${h}小时${m}分钟`;
    if (m > 0) return `${m}分${s}秒`;
    return `${s}秒`;
  }
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
