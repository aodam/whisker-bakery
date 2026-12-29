// @ts-check
/**
 * Bilingual localization (EN / ZH) and compact number formatting (v1.1).
 */

export const MESSAGES = {
  en: {
    gameTitle: 'Whisker Bakery',
    subtitle: 'Merge & Idle',
    perSec: '/s',
    fever: 'FEVER',
    feverActive: 'FEVER 2×!',
    boostReady: '2× Boost',
    boostActive: '2× Active',
    boostCooldown: 'Boost',
    recipeBook: 'Recipes',
    shopTitle: 'Bakery Upgrades',
    ovenTap: 'TAP OVEN!',
    ovenReady: 'BAKING...',
    boardFull: 'Tray Full! Merge or Sell',
    sortBtn: 'Sort',
    sellBtn: 'Sell',
    sellDrop: '+{v} G',
    soldToast: 'Sold +{v} G',
    giftDrop: 'Mystery Gift!',
    giftCoins: 'Gift +{v} G!',
    vipBadge: 'VIP 3×',
    vipArrived: 'VIP Cat Arrived!',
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
    claim: 'Claim',
    questPrefix: 'Goal',
    repeatQuest: 'Serve {n} more cat orders',
    branchLabel: 'Branch #{n}',
    branchBtn: 'New Branch',
    branchLocked: 'Lv.9 → Branch #{n}',
    prestigeTitle: 'Open Branch #{n}?',
    prestigeDesc: 'Move to "{theme}"! Keeps your Recipe Book, Quests & 5×4 Tray. Resets coins, board & standard upgrades in exchange for permanent Bakery Stars.',
    prestigeGain: '+{stars} ★  (Total ×{mult} Profit)',
    prestigeConfirm: 'Open New Branch!',
    dataTitle: 'Save & Settings',
    exportSave: 'Copy Save Code',
    exportCopied: 'Copied!',
    importSave: 'Import Save Code',
    importPlaceholder: 'Paste WB2:... save code here',
    importSuccess: 'Save restored!',
    importFailed: 'Invalid save code.',
    resetSave: 'Reset Bakery',
    resetConfirmTitle: 'Start a Fresh Bakery?',
    resetConfirmDesc: 'This clears all coins, desserts, upgrades, stars, and recipes. This cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Yes, Reset',
    offlineTitle: 'Welcome Back, Chef!',
    offlineDesc: 'Your cats kept baking while you were away for {time}.',
    collect: 'Collect',
    collectDouble: '2× Collect',
    tutorialHint: 'Drag matching desserts (or double-tap)!',
    mobileUpgrades: 'Upgrades',
    mobileBranch: 'Branch',
    mobileMore: 'Save',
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
      expandBoard: {
        name: 'Expand Tray',
        desc: 'Unlock 5×4 tray (20 slots, kept forever)',
        effect: '{v} slots',
      },
    },
  },
  zh: {
    gameTitle: '喵呜烘焙屋',
    subtitle: '合成 · 挂机经营',
    perSec: '/秒',
    fever: '狂热条',
    feverActive: '狂热 2×!',
    boostReady: '2× 加速',
    boostActive: '2× 加速中',
    boostCooldown: '冷却中',
    recipeBook: '甜品图鉴',
    shopTitle: '烘焙屋升级',
    ovenTap: '点击烤箱!',
    ovenReady: '烘焙中...',
    boardFull: '烤盘满啦！合并或拖去回收',
    sortBtn: '整理',
    sellBtn: '回收',
    sellDrop: '+{v} G',
    soldToast: '回收 +{v} G',
    giftDrop: '神秘礼盒！',
    giftCoins: '礼盒 +{v} G!',
    vipBadge: 'VIP 3×',
    vipArrived: 'VIP 贵宾猫光临！',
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
    claim: '领取',
    questPrefix: '目标',
    repeatQuest: '再完成 {n} 个猫咪订单',
    branchLabel: '第 {n} 分店',
    branchBtn: '开新分店',
    branchLocked: 'Lv.9 解锁第 {n} 分店',
    prestigeTitle: '开设第 {n} 家分店？',
    prestigeDesc: '迁入全新「{theme}」！永久保留甜品图鉴、任务进度与 5×4 烤盘扩容；重置当前金币、烤盘与常规升级，换取永久烘焙星级倍率。',
    prestigeGain: '+{stars} ★ （总计 ×{mult} 永久收益）',
    prestigeConfirm: '立刻开业！',
    dataTitle: '存档与设置',
    exportSave: '复制存档码',
    exportCopied: '已复制！',
    importSave: '导入存档码',
    importPlaceholder: '在此粘贴 WB2:... 存档码',
    importSuccess: '存档已恢复！',
    importFailed: '存档码无效，请检查是否复制完整。',
    resetSave: '重置存档',
    resetConfirmTitle: '重新开一家新店？',
    resetConfirmDesc: '将清空当前所有金币、甜品、升级、星级与图鉴进度，且无法恢复。',
    cancel: '取消',
    confirmReset: '确认重置',
    offlineTitle: '欢迎回来，店长！',
    offlineDesc: '在你离开的 {time} 里，猫咪店员们一直在努力营业！',
    collect: '领取收益',
    collectDouble: '2× 翻倍领取',
    tutorialHint: '拖动合并（或双击同级甜品）！',
    mobileUpgrades: '升级',
    mobileBranch: '分店',
    mobileMore: '存档',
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
      expandBoard: {
        name: '烤盘扩容 5×4',
        desc: '解锁第 5 行（20 格，开分店永久保留）',
        effect: '{v} 格',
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
 * Format large currency numbers cleanly (e.g. 950, 1.25K, 964.9K, 3.4M).
 * - rounding = 'floor' (default): safe for player balance (never over-reports coins).
 * - rounding = 'ceil': safe for prices/costs (never under-reports required coins).
 * Mathematical guarantee: whenever coins < cost, formatCoins(coins, 'floor') < formatCoins(cost, 'ceil').
 * @param {number} value
 * @param {'floor' | 'ceil'} [rounding]
 */
export function formatCoins(value, rounding = 'floor') {
  if (!Number.isFinite(value) || value < 0) return '0';
  if (value < 1000) {
    if (rounding === 'ceil') {
      return String(Math.ceil(value - 1e-9));
    }
    if (value < 10 && value !== Math.floor(value)) {
      return value.toFixed(1).replace(/\.0$/, '');
    }
    return String(Math.floor(value + 1e-9));
  }
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi'];
  let v = value;
  let unitIdx = -1;
  while (v >= 1000 && unitIdx < units.length - 1) {
    v /= 1000;
    unitIdx++;
  }
  let decimals = v >= 100 ? 1 : 2;
  let factor = Math.pow(10, decimals);
  let rounded = rounding === 'ceil'
    ? Math.ceil(v * factor - 1e-9) / factor
    : Math.floor(v * factor + 1e-9) / factor;

  if (rounded >= 1000 && unitIdx < units.length - 1) {
    rounded /= 1000;
    unitIdx++;
    decimals = rounded >= 100 ? 1 : 2;
    factor = Math.pow(10, decimals);
    rounded = rounding === 'ceil'
      ? Math.ceil(rounded * factor - 1e-9) / factor
      : Math.floor(rounded * factor + 1e-9) / factor;
  }

  return `${rounded.toFixed(decimals).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')}${units[unitIdx]}`;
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
