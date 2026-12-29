// @ts-check
/**
 * Bilingual localization (EN / ZH) and strict floor/ceil coin formatting (v1.2).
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
    recipeBook: 'Archive',
    tabRecipes: 'Recipes',
    tabDaily: 'Daily',
    tabCats: 'Cats',
    tabTalents: 'Talents',
    tabBadges: 'Badges',
    tabStats: 'Stats',
    dailyCheckInTitle: '7-Day Cozy Bakery Stamp Card',
    dailyStreakLabel: 'Check-In Streak: {n} day(s)',
    dailyCheckInBtn: 'Stamp Today!',
    dailyCheckedIn: 'Stamped ✓',
    dailyMissionsTitle: "Today's 3 Bakery Commissions",
    dailyAllBonusTitle: 'Full-Attendance Daily Chest',
    dailyAllBonusDesc: 'Claim all 3 daily commissions for huge coins + instant Fever 2×!',
    dailyClaimed: 'Done ✓',
    balloonCoins: 'Lucky Balloon +{v} G!',
    balloonFever: 'Lucky Fever Surge!',
    balloonEvent: 'Lucky Event Triggered!',
    balloonGift: 'Lucky Gift Box Drop!',
    wheelTitle: 'Lucky Paw Pastry Wheel',
    wheelTokensLabel: 'Free Spins: {t}/5 · Next Free Spin: {p}/5 orders',
    wheelSpinBtn: 'Spin Free! (1 🐾)',
    wheelSpinning: 'Spinning...',
    wheelNoTokens: 'Serve {n} more orders for a free spin!',
    wheelOpenBtn: 'Lucky Wheel',
    wheelWonCoins: 'Won +{v} G!',
    wheelWonLabel: '🎉 {name}!',
    wheelTokenReady: '🎡 +1 Free Wheel Spin!',
    catsNote: 'Serve regular cats to raise Bond Level for permanent bakery perks! Serving their favorite dessert grants bonus ♥.',
    catFav: 'Fav: Lv.{tier} {name}',
    catLv: 'Bond Lv.{lv}/5',
    catMax: 'MAX ♥',
    catLevelUpToast: '{cat} Bond Lv.{lv}!',
    catPerks: {
      orderTips: '+{v}% Order Tips',
      globalProfit: '+{v}% All Income',
      feverCharge: '+{v}% Fever Charge',
      ovenSpeed: '+{v}% Oven Speed',
      mergeBonus: '+{v}% Merge Bonus',
    },
    badgesHeader: 'Unlocked: {done}/{total} · Permanent Profit +{pct}%',
    badgesNote: 'Every unlocked badge permanently adds +2.5% global profit across all branches (up to +60%)!',
    badgeUnlockedToast: 'Badge Unlocked!',
    eventStarted: 'Event: {name}!',
    shopTitle: 'Bakery Upgrades',
    ovenTap: 'TAP OVEN!',
    ovenHot: 'GOLDEN HEAT! +12% CRIT',
    ovenReady: 'BAKING...',
    boardFull: 'Tray Full! Merge or Sell',
    sortBtn: 'Sort',
    mergeBtn: 'Merge',
    sellBtn: 'Sell',
    serviceStreak: 'STREAK',
    buyMode1x: '×1',
    buyModeMax: 'MAX',
    sellDrop: '+{v} G',
    soldToast: 'Sold +{v} G',
    evolvedToast: 'Upgraded to Lv.{v}!',
    critBakeToast: 'Golden Crit! Lv.{v}',
    orderRefreshedToast: 'New Order!',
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
    helperActive: '⏸ Pause',
    helperPaused: '▶ Paused',
    branchLabel: 'Branch #{n}',
    branchBtn: 'New Branch',
    branchLocked: 'Lv.9 → Branch #{n}',
    prestigeTitle: 'Open Branch #{n}?',
    prestigeDesc: 'Move to "{theme}"! Keeps your Recipe Book, Quests, Talents & 5×4 Tray. Resets coins, board & standard upgrades in exchange for permanent Bakery Stars + Talent Points.',
    prestigeGain: '+{stars} ★  (Total ×{mult} Profit)',
    prestigeConfirm: 'Open New Branch!',
    talentsHeader: 'Available Points: {avail} / {total} ★',
    talentsNote: 'Spending points NEVER reduces your permanent +50%/★ profit bonus!',
    talentsRespec: '↺ Reset Points (Free)',
    wardrobeTitle: 'Bakery Theme & Music Wardrobe',
    wardrobeHint: 'Switch freely between unlocked branch décors & musical keys!',
    wardrobeUnlockAt: 'Branch #{n}',
    wardrobeActive: 'Active',
    decorTitle: 'Cozy Bakery Décor Shop (Kept Forever)',
    decorHint: 'Each collectible physically decorates your bakery stage & grants permanent perks!',
    decorOwned: 'Placed ✓',
    breakdownDecor: 'Bakery Décor Collectibles',
    recipeTapHint: 'Tap any unlocked dessert to read its cozy tasting notes!',
    recipeLiveRate: 'Live Income: +{v}/s · Recycle: +{s} G',
    recipeFavBy: 'Favorite of: 🐱 {cat}',
    recipeProgress: 'Collection Progress: {done} / {total} ({pct}%)',
    chefPurr: 'Purrr~ ♥ +{v} G',
    chimeRing: '♪ Ting-a-ling~',
    talentOwned: 'Unlocked',
    talentUnlock: 'Unlock',
    talents: {
      starterHelper: {
        name: 'Veteran Cat Crew',
        desc: 'Start every branch with Cat Helper Lv.1 automatically.',
      },
      vipMagnet: {
        name: 'VIP Magnet',
        desc: 'Doubles VIP Cat arrival chance (28% → 56%).',
      },
      richGifts: {
        name: 'Deluxe Gift Boxes',
        desc: 'Gifts always drop a +2 tier dessert & arrive 25% faster.',
      },
      quickBoost: {
        name: 'Turbo Espresso',
        desc: 'Cuts 2× Boost cooldown in half (90s → 45s).',
      },
      nightShift: {
        name: 'Night Shift Cats',
        desc: 'Offline baking increases to 90% efficiency & 12h cap.',
      },
    },
    stats: {
      totalEarned: 'Lifetime Coins',
      starBonus: 'Star Profit Bonus',
      branches: 'Branches Opened',
      totalMerges: 'Total Merges',
      bestCombo: 'Best Merge Combo',
      totalOrders: 'Orders Served',
      vipOrders: 'VIP Cats Served',
      giftsOpened: 'Gifts Opened',
      critBakes: 'Golden Crit Bakes',
      balloonsPopped: 'Lucky Balloons',
      wheelSpins: 'Lucky Wheel Spins',
      decorOwned: 'Bakery Décor',
      eventsTriggered: 'Cozy Events',
      fastestBranch: 'Fastest Branch Run',
      notYet: '—',
      shortcutsTitle: 'Keyboard Shortcuts (PC)',
      shortcutsDesc: 'Space: Oven · F: Smart Merge · S: Sort · 1/2: Serve · Q: Claim · E: Boost · W: Wheel · M/B: Audio · Esc: Close',
    },
    shareCardBtn: 'Save Bakery Card (PNG)',
    shareCardSaved: 'Bakery Card ready & downloaded!',
    dataTitle: 'Save & Settings',
    audioMixerTitle: 'Audio Volume Mixer',
    sfxVolLabel: 'SFX Volume',
    bgmVolLabel: 'Music Volume',
    breakdownTitle: 'Live Income Multiplier Breakdown',
    breakdownBase: 'Tray Desserts Base',
    breakdownRecipe: 'Golden Recipe Upgrade',
    breakdownStars: 'Bakery Prestige Stars',
    breakdownCatBond: 'Mochi Cat Bond Aura',
    breakdownBadges: 'Achievement Badges',
    breakdownFever: 'Fever Time',
    breakdownBoost: '2× Boost',
    breakdownTotal: 'Live Total Income',
    rateTooltip: 'Click to inspect live multipliers',
    exportSave: 'Copy Save Code',
    exportCopied: 'Copied!',
    downloadJson: 'Download .json',
    uploadJson: 'Load .json File',
    jsonDownloaded: 'Backup file downloaded!',
    importSave: 'Import Save Code',
    importPlaceholder: 'Paste WB2:... save code here',
    importSuccess: 'Save restored!',
    importFailed: 'Invalid save code.',
    resetSave: 'Reset Bakery',
    resetConfirmTitle: 'Start a Fresh Bakery?',
    resetConfirmDesc: 'This clears all coins, desserts, upgrades, stars, talents, and recipes. This cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Yes, Reset',
    offlineTitle: 'Welcome Back, Chef!',
    offlineDesc: 'Your cats kept baking while you were away for {time}.',
    collect: 'Collect',
    collectDouble: '2× Collect',
    tutorialHint: 'Drag matching desserts (or double-tap)!',
    tutorialServe: 'Tap the waiting cat (or drag dessert) to serve!',
    tutorialUpgrade: 'Nice! Try buying your first Bakery Upgrade →',
    mobileUpgrades: 'Upgrades',
    mobileBranch: 'Branch',
    mobileMore: 'Save',
    upgrades: {
      ovenSpeed: {
        name: 'Turbo Oven',
        desc: 'Auto-bake faster',
        effect: '{v}s / bake',
        effectNext: '{v}s → {n}s',
      },
      baseTier: {
        name: 'Starter Quality',
        desc: 'Bake higher tier & evolve older ones',
        effect: 'Lv.{v}',
        effectNext: 'Lv.{v} → Lv.{n}',
      },
      autoMerge: {
        name: 'Cat Helper',
        desc: 'Auto-merges pairs (protects orders)',
        effectOff: 'Off → Every {n}s',
        effect: 'Every {v}s',
        effectNext: '{v}s → {n}s',
      },
      profitMult: {
        name: 'Golden Recipe',
        desc: 'Boosts all coins & tips',
        effect: '×{v}',
        effectNext: '×{v} → ×{n}',
      },
      expandBoard: {
        name: 'Expand Tray',
        desc: 'Unlock 5×4 tray (kept forever)',
        effect: '{v} slots',
        effectNext: '{v} → {n} slots',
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
    recipeBook: '档案',
    tabRecipes: '甜品图鉴',
    tabDaily: '每日福利',
    tabCats: '猫咪羁绊',
    tabTalents: '分店天赋',
    tabBadges: '成就墙',
    tabStats: '生涯统计',
    dailyCheckInTitle: '7 天猫咪盖章签到卡',
    dailyStreakLabel: '累计连续签到：{n} 天',
    dailyCheckInBtn: '今日盖章领取',
    dailyCheckedIn: '今日已签到 ✓',
    dailyMissionsTitle: '今日 3 项烘焙委托',
    dailyAllBonusTitle: '每日全勤大礼包',
    dailyAllBonusDesc: '领完今日全部 3 项委托，立获巨额金币 + 瞬间狂热 2×！',
    dailyClaimed: '已领取 ✓',
    balloonCoins: '招财气球 +{v} G!',
    balloonFever: '招财猫助威 · 狂热飙升！',
    balloonEvent: '招财猫惊喜 · 触发烘焙事件！',
    balloonGift: '招财猫空投神秘礼盒！',
    wheelTitle: '幸运猫爪甜品转盘',
    wheelTokensLabel: '免费次数：{t}/5 · 再服务 {p}/5 单得 1 次',
    wheelSpinBtn: '免费抽奖！(1 🐾)',
    wheelSpinning: '旋转中...',
    wheelNoTokens: '再服务 {n} 个订单即可获得免费抽奖！',
    wheelOpenBtn: '幸运转盘',
    wheelWonCoins: '恭喜获得 +{v} G！',
    wheelWonLabel: '🎉 抽中「{name}」！',
    wheelTokenReady: '🎡 获得 1 次免费转盘！',
    catsNote: '招待常客猫咪可永久提升羁绊等级并解锁店铺光环！交付最爱甜品额外 +1 ♥。',
    catFav: '最爱：Lv.{tier} {name}',
    catLv: '羁绊 Lv.{lv}/5',
    catMax: '已满级 ♥',
    catLevelUpToast: '{cat} 羁绊升至 Lv.{lv}！',
    catPerks: {
      orderTips: '订单小费 +{v}%',
      globalProfit: '全店收益 +{v}%',
      feverCharge: '狂热积攒 +{v}%',
      ovenSpeed: '烤箱提速 +{v}%',
      mergeBonus: '合成金币 +{v}%',
    },
    badgesHeader: '已解锁：{done}/{total} · 永久全店收益 +{pct}%',
    badgesNote: '每解锁 1 枚成就徽章，永久增加 +2.5% 全店收益（24 枚满额 +60%，跨分店保留）！',
    badgeUnlockedToast: '成就解锁！',
    eventStarted: '烘焙事件：{name}！',
    shopTitle: '烘焙屋升级',
    ovenTap: '点击烤箱!',
    ovenHot: '黄金温区! 暴击 +12%',
    ovenReady: '烘焙中...',
    boardFull: '烤盘满啦！合并或拖去回收',
    sortBtn: '整理',
    mergeBtn: '合并',
    sellBtn: '回收',
    serviceStreak: '连单',
    buyMode1x: '×1',
    buyModeMax: 'MAX',
    sellDrop: '+{v} G',
    soldToast: '回收 +{v} G',
    evolvedToast: '全盘蜕变 Lv.{v}！',
    critBakeToast: '黄金暴击出炉 Lv.{v}！',
    orderRefreshedToast: '已换新订单！',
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
    helperActive: '⏸ 暂停',
    helperPaused: '▶ 已暂停',
    branchLabel: '第 {n} 分店',
    branchBtn: '开新分店',
    branchLocked: 'Lv.9 解锁第 {n} 分店',
    prestigeTitle: '开设第 {n} 家分店？',
    prestigeDesc: '迁入全新「{theme}」！永久保留甜品图鉴、任务、星级天赋与 5×4 扩容；重置当前金币、烤盘与常规升级，换取永久烘焙星级倍率与天赋点。',
    prestigeGain: '+{stars} ★ （总计 ×{mult} 永久收益）',
    prestigeConfirm: '立刻开业！',
    talentsHeader: '可用天赋点：{avail} / {total} ★',
    talentsNote: '消耗天赋点绝不会降低永久 +50%/★ 收益倍率，随时免费洗点！',
    talentsRespec: '↺ 免费洗点',
    wardrobeTitle: '分店主题与专属调式衣橱',
    wardrobeHint: '已解锁的分店装潢与专属音乐可随时自由切换！',
    wardrobeUnlockAt: '第 {n} 分店解锁',
    wardrobeActive: '使用中',
    decorTitle: '治愈烘焙屋装潢商店（跨分店永久保留）',
    decorHint: '每件装潢都会直接摆放在你的烘焙屋场景中，并带来永久增益！',
    decorOwned: '已摆放 ✓',
    breakdownDecor: '烘焙屋永久装潢加成',
    recipeTapHint: '点击任意已解锁甜品，查看风味手账与实时产金！',
    recipeLiveRate: '当前产金：+{v}/秒 · 回收价：+{s} G',
    recipeFavBy: '最爱它的猫咪：🐱 {cat}',
    recipeProgress: '图鉴收集进度：{done} / {total}（{pct}%）',
    chefPurr: '呼噜噜~ ♥ +{v} G',
    chimeRing: '♪ 叮铃铃~ 好运来',
    talentOwned: '已激活',
    talentUnlock: '解锁',
    talents: {
      starterHelper: {
        name: '老员工班底',
        desc: '每家新分店开局自动拥有猫咪合成店员 Lv.1。',
      },
      vipMagnet: {
        name: '贵宾猫招牌',
        desc: 'VIP 贵宾猫出现概率翻倍（28% → 56%）。',
      },
      richGifts: {
        name: '豪华神秘礼盒',
        desc: '空投礼盒必定开出 +2 级高阶甜品，且刷新快 25%。',
      },
      quickBoost: {
        name: '浓缩双倍咖啡',
        desc: '2× 营业加速冷却时间减半（90秒 → 45秒）。',
      },
      nightShift: {
        name: '夜班猫咪执勤',
        desc: '离线收益效率提升至 90%，离线累计上限扩至 12 小时。',
      },
    },
    stats: {
      totalEarned: '历史总营收',
      starBonus: '星级永久倍率',
      branches: '已开分店数',
      totalMerges: '累计合成次数',
      bestCombo: '最高连击记录',
      totalOrders: '累计完成订单',
      vipOrders: '服务 VIP 贵宾猫',
      giftsOpened: '拆开神秘礼盒',
      critBakes: '黄金暴击出炉',
      balloonsPopped: '戳破招财气球',
      wheelSpins: '幸运转盘次数',
      decorOwned: '烘焙屋装潢',
      eventsTriggered: '触发烘焙事件',
      fastestBranch: '最快开分店纪录',
      notYet: '暂无',
      shortcutsTitle: '桌面端快捷键',
      shortcutsDesc: 'Space 烤箱 · F 智能合并 · S 整理 · 1/2 交订单 · Q 领目标 · E 加速 · W 转盘 · M/B 音频 · Esc 关闭',
    },
    shareCardBtn: '生成并保存分店成就海报 (PNG)',
    shareCardSaved: '分店成就海报已生成并开始下载！',
    dataTitle: '存档与设置',
    audioMixerTitle: '独立音量混音器',
    sfxVolLabel: '音效音量 (SFX)',
    bgmVolLabel: '背景音乐 (BGM)',
    breakdownTitle: '实时收益倍率透视面板',
    breakdownBase: '烤盘甜品基础产金',
    breakdownRecipe: '黄金秘方升级倍率',
    breakdownStars: '分店星级永久倍率',
    breakdownCatBond: '三花猫咪羁绊光环',
    breakdownBadges: '成就徽章永久加成',
    breakdownFever: '狂热时刻',
    breakdownBoost: '2× 营业加速',
    breakdownTotal: '当前实时总产速',
    rateTooltip: '点击查看详细收益倍率',
    exportSave: '复制存档码',
    exportCopied: '已复制！',
    downloadJson: '下载 .json 备份',
    uploadJson: '读取 .json 文件',
    jsonDownloaded: '存档文件已开始下载！',
    importSave: '导入存档码',
    importPlaceholder: '在此粘贴 WB2:... 存档码',
    importSuccess: '存档已恢复！',
    importFailed: '存档码无效，请检查是否复制完整。',
    resetSave: '重置存档',
    resetConfirmTitle: '重新开一家新店？',
    resetConfirmDesc: '将清空当前所有金币、甜品、升级、星级、天赋与图鉴进度，且无法恢复。',
    cancel: '取消',
    confirmReset: '确认重置',
    offlineTitle: '欢迎回来，店长！',
    offlineDesc: '在你离开的 {time} 里，猫咪店员们一直在努力营业！',
    collect: '领取收益',
    collectDouble: '2× 翻倍领取',
    tutorialHint: '拖动合并（或双击同级甜品）！',
    tutorialServe: '点击上方猫咪（或拖甜品过去）即可交付订单！',
    tutorialUpgrade: '太棒啦！快试试购买你的第一个烘焙屋升级吧 →',
    mobileUpgrades: '升级',
    mobileBranch: '分店',
    mobileMore: '存档',
    upgrades: {
      ovenSpeed: {
        name: '魔法烤箱提速',
        desc: '缩短自动出炉间隔',
        effect: '每 {v} 秒',
        effectNext: '{v}秒 → {n}秒',
      },
      baseTier: {
        name: '初始甜品品质',
        desc: '直出高阶并蜕变旧甜品',
        effect: 'Lv.{v}',
        effectNext: 'Lv.{v} → Lv.{n}',
      },
      autoMerge: {
        name: '猫咪合成店员',
        desc: '自动合成（智能保护订单）',
        effectOff: '未雇佣 → 每 {n} 秒',
        effect: '每 {v} 秒',
        effectNext: '{v}秒 → {n}秒',
      },
      profitMult: {
        name: '黄金秘方',
        desc: '所有产出与顾客小费翻倍',
        effect: '×{v}',
        effectNext: '×{v} → ×{n}',
      },
      expandBoard: {
        name: '烤盘扩容 5×4',
        desc: '解锁 20 格（永久保留）',
        effect: '{v} 格',
        effectNext: '{v} → {n} 格',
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
 * @param {number} value
 * @param {'floor' | 'ceil'} [rounding]
 */
export function formatCoins(value, rounding = 'floor') {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 1000) {
    if (rounding === 'ceil') {
      const ceiled = Math.ceil(value - 1e-9);
      return ceiled >= 1000 ? '1K' : String(ceiled);
    }
    if (value < 10 && value !== Math.floor(value)) {
      return value.toFixed(1).replace(/\.0$/, '');
    }
    return String(Math.floor(value + 1e-9));
  }
  const units = ['K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx'];
  let v = value;
  let unitIdx = -1;
  while (v >= 1000 && unitIdx < units.length - 1) {
    v /= 1000;
    unitIdx++;
  }
  let decimals = v >= 100 ? 1 : 2;
  let factor = Math.pow(10, decimals);
  let scaled = v * factor;
  let eps = Math.max(1e-14, Math.abs(scaled) * Number.EPSILON * 8);
  let rounded = rounding === 'ceil'
    ? Math.ceil(scaled - eps) / factor
    : Math.floor(scaled + eps) / factor;

  if (rounded >= 1000 && unitIdx < units.length - 1) {
    rounded /= 1000;
    unitIdx++;
    decimals = rounded >= 100 ? 1 : 2;
    factor = Math.pow(10, decimals);
    scaled = rounded * factor;
    eps = Math.max(1e-14, Math.abs(scaled) * Number.EPSILON * 8);
    rounded = rounding === 'ceil'
      ? Math.ceil(scaled - eps) / factor
      : Math.floor(scaled + eps) / factor;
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
