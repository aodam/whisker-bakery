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

export const SERVICE_STREAK_WINDOW_MS = 25000;
export const SERVICE_STREAK_MAX = 5;
export const SERVICE_STREAK_BONUS_PER_STEP = 0.08; // +8% order tip per consecutive order (up to +32%)

export const CRIT_BAKE_BASE_CHANCE = 0.06;
export const CRIT_BAKE_EVENT_BONUS = 0.08;
export const CRIT_BAKE_TALENT_BONUS = 0.08;
export const CRIT_BAKE_HEAT_BONUS = 0.12;
export const OVEN_HEAT_THRESHOLD = 0.72;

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

export const EVENT_MIN_INTERVAL_SEC = 68;
export const EVENT_MAX_INTERVAL_SEC = 96;
export const EVENT_DURATION_SEC = 24;

export const BALLOON_MIN_INTERVAL_SEC = 52;
export const BALLOON_MAX_INTERVAL_SEC = 82;
export const BALLOON_TRAVEL_SEC = 11.5;

export const WHEEL_ORDERS_PER_TOKEN = 5;
export const WHEEL_MAX_TOKENS = 5;

/**
 * 6 generous zero-loss slices for the Cozy Lucky Paw Pastry Wheel (v2.4).
 * @type {{ id: 'coins_90' | 'fever' | 'gift' | 'event' | 'cat_love' | 'jackpot', icon: string, color: string, en: string, zh: string }[]}
 */
export const WHEEL_SLICES = [
  { id: 'coins_90', icon: '💰', color: '#FFF3B0', en: '90s Coins',  zh: '90秒金币' },
  { id: 'fever',    icon: '🔥', color: '#FFD6E0', en: 'Fever 2×',   zh: '瞬间狂热' },
  { id: 'gift',     icon: '🎁', color: '#E2F0CB', en: 'Gift Box',   zh: '空投礼盒' },
  { id: 'event',    icon: '🎉', color: '#D4E4FF', en: 'Cozy Event', zh: '烘焙事件' },
  { id: 'cat_love', icon: '💖', color: '#FCE1F6', en: 'All Cats+2♥', zh: '全员好感+2' },
  { id: 'jackpot',  icon: '⭐', color: '#FFE082', en: '180s Gold!', zh: '180秒大奖' },
];

export const DAILY_CHECKIN_DAYS = [
  { day: 1, secMult: 40,  bonus: null,    en: 'Day 1', zh: '第1天' },
  { day: 2, secMult: 55,  bonus: null,    en: 'Day 2', zh: '第2天' },
  { day: 3, secMult: 75,  bonus: 'fever', en: 'Day 3', zh: '第3天' },
  { day: 4, secMult: 90,  bonus: null,    en: 'Day 4', zh: '第4天' },
  { day: 5, secMult: 110, bonus: 'event', en: 'Day 5', zh: '第5天' },
  { day: 6, secMult: 130, bonus: null,    en: 'Day 6', zh: '第6天' },
  { day: 7, secMult: 180, bonus: 'gift',  en: 'Day 7', zh: '第7天' },
];

/**
 * Pool of rotating Daily Bakery Missions (3 deterministically chosen each calendar day).
 * @type {{ id: string, metric: 'merges' | 'orders' | 'combo' | 'gifts' | 'balloons' | 'upgrades', target: number, secMult: number, en: string, zh: string }[]}
 */
export const DAILY_MISSION_POOL = [
  { id: 'dm_merges',   metric: 'merges',   target: 12, secMult: 45, en: 'Complete 12 merges today',         zh: '今日完成 12 次甜品合并' },
  { id: 'dm_orders',   metric: 'orders',   target: 5,  secMult: 55, en: 'Serve 5 cat customers today',      zh: '今日招待 5 位猫咪顾客' },
  { id: 'dm_combo',    metric: 'combo',    target: 3,  secMult: 50, en: 'Reach a ×3 merge combo today',     zh: '今日达成 1 次 ×3 合并连击' },
  { id: 'dm_upgrades', metric: 'upgrades', target: 3,  secMult: 45, en: 'Buy 3 bakery upgrades today',      zh: '今日购买 3 次烘焙屋升级' },
  { id: 'dm_gifts',    metric: 'gifts',    target: 2,  secMult: 55, en: 'Open 2 Mystery Gift Boxes today',  zh: '今日拆开 2 个神秘空投礼盒' },
  { id: 'dm_balloons', metric: 'balloons', target: 1,  secMult: 60, en: 'Pop 1 Lucky Cat Balloon today',    zh: '今日戳破 1 只招财气球猫' },
];

export const CAT_AFFINITY_THRESHOLDS = [0, 3, 8, 16, 28, 45];
export const CAT_MAX_AFFINITY_LEVEL = 5;

export const ACHIEVEMENT_BONUS_PER_BADGE = 0.025; // +2.5% permanent profit per unlocked badge (up to +60%)

export const PRESTIGE_MIN_TIER = 9;
export const STAR_BONUS_PER_STAR = 0.5; // +50% permanent global multiplier per star

export const OFFLINE_MAX_SEC = 8 * 3600; // 8 hours cap (12h with Night Shift talent)
export const OFFLINE_NIGHT_SHIFT_MAX_SEC = 12 * 3600;
export const OFFLINE_MIN_MODAL_SEC = 15;
export const OFFLINE_EFFICIENCY = 0.6;
export const OFFLINE_NIGHT_SHIFT_EFFICIENCY = 0.9;

export const SAVE_VERSION = 4;
export const SAVE_STORAGE_KEY = 'whisker_bakery_save_v1';

/**
 * 12-tier dessert evolution chain.
 */
export const DESSERTS = [
  { tier: 1,  id: 'dough',      en: 'Butter Dough',     zh: '奶油面团',   incomePerSec: 1,     primary: '#F6E2B3', accent: '#E6C27A', loreEn: 'Kneaded by tiny paws with farm-fresh sweet cream butter.', loreZh: '由小猫肉垫反复轻揉而成，带着清晨黄油的温暖奶香。' },
  { tier: 2,  id: 'cookie',     en: 'Choco Cookie',     zh: '曲奇饼干',   incomePerSec: 2.6,   primary: '#D99B52', accent: '#6B3E26', loreEn: 'Crisp golden edges packed with melty dark cocoa chips.', loreZh: '刚出炉时边缘酥脆，内里藏着半融化的黑巧豆。' },
  { tier: 3,  id: 'donut',      en: 'Berry Donut',      zh: '草莓甜甜圈', incomePerSec: 6.5,   primary: '#FF8FA3', accent: '#F4C078', loreEn: 'Fluffy ring dipped in strawberry glaze and rainbow sprinkles.', loreZh: '蓬松绵软的甜圈裹满草莓糖霜，是小橘的心头好。' },
  { tier: 4,  id: 'cupcake',    en: 'Vanilla Cupcake',  zh: '香草纸杯',   incomePerSec: 16,    primary: '#FFF3E0', accent: '#FF6B8B', loreEn: 'Swirled Madagascar vanilla frosting crowned with a bright cherry.', loreZh: '旋转挤出的香草奶油云朵，顶着一颗晶莹甜樱桃。' },
  { tier: 5,  id: 'mochi',      en: 'Berry Mochi',      zh: '草莓大福',   incomePerSec: 40,    primary: '#FFE5EC', accent: '#E63946', loreEn: 'Pillow-soft rice mochi hugging a juicy winter strawberry.', loreZh: '软糯拉丝的雪媚娘外皮，包裹一整颗爆汁红颜草莓。' },
  { tier: 6,  id: 'matcha',     en: 'Matcha Roll',      zh: '抹茶瑞士卷', incomePerSec: 100,   primary: '#80B918', accent: '#F4FCE3', loreEn: 'Stone-ground Uji matcha sponge rolled with whipped Hokkaido cream.', loreZh: '石磨宇治抹茶戚风卷入绵密生乳，微苦回甘超治愈。' },
  { tier: 7,  id: 'pudding',    en: 'Caramel Pudding',  zh: '焦糖布丁',   incomePerSec: 260,   primary: '#FFD166', accent: '#9C4A1A', loreEn: 'Silky custard with a wobbling amber burnt-caramel glaze.', loreZh: '勺子轻敲就会晃动的嫩滑蛋奶布丁，淋满琥珀焦糖。' },
  { tier: 8,  id: 'tart',       en: 'Blueberry Tart',   zh: '蓝莓芝士挞', incomePerSec: 680,   primary: '#7B6CF6', accent: '#F2C57C', loreEn: 'Toasted almond crust layered with tangy cheese and wild berries.', loreZh: '酥香杏仁塔底配绵润流心芝士，铺满饱满野生蓝莓。' },
  { tier: 9,  id: 'macaron',    en: 'Macaron Tower',    zh: '马卡龙塔',   incomePerSec: 1800,  primary: '#FF99C8', accent: '#A9DEF9', loreEn: 'A pastel Parisian trio of rose, peach, and sea-salt ganache.', loreZh: '玫瑰、白桃与海盐三色法式甜点叠成的小巧梦幻塔。' },
  { tier: 10, id: 'croissant',  en: 'Golden Croissant', zh: '黄金可颂',   incomePerSec: 4800,  primary: '#F4A261', accent: '#FFF1D0', loreEn: '27 flaky honeycomb layers laminated to golden-brown perfection.', loreZh: '历经 27 层折叠起酥，轻轻一咬满屋飘散焦香黄油味。' },
  { tier: 11, id: 'crepe',      en: 'Rainbow Crepe',    zh: '彩虹千层',   incomePerSec: 13000, primary: '#FFADAD', accent: '#9BF6FF', loreEn: 'Paper-thin pastel crepes stacked with featherlight fruit cream.', loreZh: '二十余层薄如蝉翼的彩虹班戟，夹着清新果香奶油。' },
  { tier: 12, id: 'crown_cake', en: 'Royal Crown Cake', zh: '黄金皇冠蛋糕', incomePerSec: 36000, primary: '#FFD700', accent: '#FF5C8A', loreEn: 'The legendary Whisker Bakery masterpiece crowned in edible gold.', loreZh: '喵呜烘焙屋的镇店传奇，缀以可食用金箔皇冠的梦幻蛋糕。' },
];

export const CAT_QUIPS = {
  normalEn: ['Purr-fectly sweet!', 'So warm & cozy~', 'Yum! Best bakery!', 'Meow-velous!', 'Baked with love~'],
  normalZh: ['好香甜喵~', '刚出炉太治愈啦！', '全镇最好吃的店！', '喵呜~ 幸福感满满', '下次还来光顾喵~'],
  favEn: ['My absolute favorite! ♥', 'How did you know?! ♥', 'Dream pastry!! Purrr~ ♥'],
  favZh: ['这是我最爱的甜品喵！♥', '店长太懂我啦！♥', '开心到踩奶喵~ ♥'],
  vipEn: ['Royal perfection! 👑', 'Exquisite craftsmanship!', 'Worth every gold coin!'],
  vipZh: ['御膳级美味！👑', '这手艺值得三倍小费！', '不愧是招牌名店喵！'],
};

export const CAT_VARIANTS = [
  { id: 0, en: 'Marmalade', zh: '小橘', body: '#F4A261', ear: '#E76F51', stripe: '#D67B34', collar: '#4ECDC4', favTier: 3, perkKey: 'orderTips',   perkPerLv: 0.06 },
  { id: 1, en: 'Mochi',     zh: '三花', body: '#FFF8F0', ear: '#F4A261', stripe: '#4A3728', collar: '#FF6B8B', favTier: 5, perkKey: 'globalProfit', perkPerLv: 0.05 },
  { id: 2, en: 'Cloud',     zh: '布偶', body: '#F1EFEA', ear: '#8D7B68', stripe: '#A4907C', collar: '#7B6CF6', favTier: 6, perkKey: 'feverCharge', perkPerLv: 0.08 },
  { id: 3, en: 'Oreo',      zh: '奶牛', body: '#3D3B40', ear: '#252428', stripe: '#FFFFFF', collar: '#FFB703', favTier: 7, perkKey: 'ovenSpeed',   perkPerLv: 0.06 },
  { id: 4, en: 'Latte',     zh: '暹罗', body: '#EEDCC6', ear: '#5C4033', stripe: '#6F4E37', collar: '#E63946', favTier: 9, perkKey: 'mergeBonus',  perkPerLv: 0.08 },
];

/**
 * Positive random Cozy Bakery Events (zero penalty, boosts mid-late pacing).
 */
export const COZY_EVENTS = [
  {
    id: 'tea_rush',
    icon: '☕',
    color: '#D97706',
    en: 'Afternoon Tea Rush',
    zh: '下午茶高峰',
    descEn: 'Order rewards ×1.5',
    descZh: '订单收益 ×1.5',
  },
  {
    id: 'golden_oven',
    icon: '🔥',
    color: '#EA580C',
    en: 'Golden Oven Glow',
    zh: '黄金烘烤时刻',
    descEn: 'Oven bakes 1.5× faster',
    descZh: '烤箱出炉加速 1.5×',
  },
  {
    id: 'cat_parade',
    icon: '🐾',
    color: '#DB2777',
    en: 'Purr-fect Parade',
    zh: '猫咪甜品大游行',
    descEn: 'Merge coins & Fever ×1.5',
    descZh: '合成金币与狂热 ×1.5',
  },
];

/**
 * 24 permanent Milestone Achievements (+2.5% global profit each, up to +60%).
 * @type {{ id: string, icon: string, metric: 'merges' | 'orders' | 'vip' | 'combo' | 'gifts' | 'tier' | 'upgrades' | 'expand' | 'branch' | 'catLv' | 'events' | 'crits' | 'balloons' | 'streak', target: number, en: string, zh: string }[]}
 */
export const ACHIEVEMENTS = [
  { id: 'ach_first_merge',  icon: '🍪', metric: 'merges',   target: 1,   en: 'First Whisk',        zh: '烘焙初体验' },
  { id: 'ach_merge_50',     icon: '✨', metric: 'merges',   target: 50,  en: 'Master Whisk',       zh: '合成达人' },
  { id: 'ach_merge_250',    icon: '🌟', metric: 'merges',   target: 250, en: 'Pastry Alchemist',   zh: '甜品炼金师' },
  { id: 'ach_combo_3',      icon: '🔥', metric: 'combo',    target: 3,   en: 'Hot Streak ×3',      zh: '三连手速' },
  { id: 'ach_combo_6',      icon: '⚡', metric: 'combo',    target: 6,   en: 'Blazing Hands ×6',   zh: '极速六连击' },
  { id: 'ach_orders_10',    icon: '🛎️', metric: 'orders',   target: 10,  en: 'Cozy Regulars',      zh: '常客盈门' },
  { id: 'ach_orders_50',    icon: '🏆', metric: 'orders',   target: 50,  en: 'Five-Star Service',  zh: '五星级服务' },
  { id: 'ach_orders_150',   icon: '🎖️', metric: 'orders',   target: 150, en: 'Legendary Host',     zh: '传奇甜品师' },
  { id: 'ach_vip_1',        icon: '👑', metric: 'vip',      target: 1,   en: 'Royal Welcome',      zh: '首迎贵宾猫' },
  { id: 'ach_vip_10',       icon: '💎', metric: 'vip',      target: 10,  en: 'VIP Whisperer',      zh: '贵宾猫挚友' },
  { id: 'ach_gift_5',       icon: '🎁', metric: 'gifts',    target: 5,   en: 'Lucky Unboxer',      zh: '拆盒幸运星' },
  { id: 'ach_crit_1',       icon: '🌟', metric: 'crits',    target: 1,   en: 'Golden Spark',       zh: '首次黄金暴击' },
  { id: 'ach_crit_15',      icon: '🌠', metric: 'crits',    target: 15,  en: 'Crit Bake Master',   zh: '暴击烘焙师' },
  { id: 'ach_balloon_1',    icon: '🎈', metric: 'balloons', target: 1,   en: 'Sky Catcher',        zh: '气球捕手' },
  { id: 'ach_balloon_10',   icon: '🎊', metric: 'balloons', target: 10,  en: 'Lucky Sky Hunter',   zh: '招财猎手' },
  { id: 'ach_checkin_3',    icon: '📅', metric: 'streak',   target: 3,   en: 'Cozy Regular',       zh: '三日老友' },
  { id: 'ach_expand',       icon: '📐', metric: 'expand',   target: 1,   en: 'Grand Tray 5×4',     zh: '豪华大烤盘' },
  { id: 'ach_event_3',      icon: '🎉', metric: 'events',   target: 3,   en: 'Festival Host',      zh: '派对烘焙师' },
  { id: 'ach_cat_lv2',      icon: '💖', metric: 'catLv',    target: 2,   en: 'Purring Bond',       zh: '猫咪羁绊' },
  { id: 'ach_cat_lv5',      icon: '💞', metric: 'catLv',    target: 5,   en: 'Cat Soulmate Lv.5',  zh: '满级猫挚友' },
  { id: 'ach_tier_9',       icon: '🗼', metric: 'tier',     target: 9,   en: 'Macaron Artisan',    zh: '马卡龙大师' },
  { id: 'ach_branch_2',     icon: '🏪', metric: 'branch',   target: 2,   en: 'Bakery Franchise',   zh: '连锁分店开幕' },
  { id: 'ach_branch_4',     icon: '🏰', metric: 'branch',   target: 4,   en: 'Grand Bakery Chain', zh: '四店传奇大亨' },
  { id: 'ach_tier_12',      icon: '🎂', metric: 'tier',     target: 12,  en: 'Royal Crown Legend', zh: '黄金皇冠传说' },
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
 * 6 Permanent Cozy Bakery Décor Collectibles (rendered live on Canvas & kept forever across Branches!).
 * @type {{ id: string, icon: string, cost: number, perkKey: 'globalProfit' | 'feverDuration' | 'balloonBonus' | 'orderTips' | 'mergeBonus', perkVal: number, en: string, zh: string, perkEn: string, perkZh: string }[]}
 */
export const BAKERY_DECOR = [
  { id: 'plant',        icon: '🪴', cost: 800,    perkKey: 'globalProfit',  perkVal: 0.05, en: 'Cat-Ear Plant',      zh: '猫耳小盆栽',   perkEn: '+5% All Income',         perkZh: '全店收益 +5%' },
  { id: 'fairy_lights', icon: '✨', cost: 3500,   perkKey: 'feverDuration', perkVal: 0.20, en: 'Warm Fairy Lights',  zh: '暖光星星灯串', perkEn: '+20% Fever Time',        perkZh: '狂热时长 +20%' },
  { id: 'wind_chime',   icon: '🎐', cost: 12000,  perkKey: 'balloonBonus',  perkVal: 0.25, en: 'Lucky Wind Chime',   zh: '招财玻璃风铃', perkEn: '+25% Balloon Bonus',     perkZh: '招财气球收益 +25%' },
  { id: 'espresso',     icon: '☕', cost: 45000,  perkKey: 'orderTips',     perkVal: 0.10, en: 'Paw Espresso Bar',   zh: '猫爪意式咖啡机', perkEn: '+10% Order Tips',      perkZh: '顾客订单小费 +10%' },
  { id: 'vinyl',        icon: '🎵', cost: 160000, perkKey: 'mergeBonus',    perkVal: 0.15, en: 'Cozy Vinyl Player',  zh: '复古黑胶唱机', perkEn: '+15% Merge Bonus',       perkZh: '合成金币奖励 +15%' },
  { id: 'trophy',       icon: '🏆', cost: 650000, perkKey: 'globalProfit',  perkVal: 0.15, en: 'Golden Paw Trophy',  zh: '黄金猫爪奖杯', perkEn: '+15% All Income',        perkZh: '全店收益 +15%' },
];

/**
 * Upgrade definitions and scaling curves (calibrated for 10-20 min active run to Lv.9).
 */
export const UPGRADES = {
  ovenSpeed: {
    key: 'ovenSpeed',
    icon: '🔥',
    baseCost: 40,
    costGrowth: 1.82,
    maxLevel: 15,
  },
  baseTier: {
    key: 'baseTier',
    icon: '✨',
    baseCost: 1800,
    costGrowth: 13.5,
    maxLevel: 5,
  },
  autoMerge: {
    key: 'autoMerge',
    icon: '🐾',
    baseCost: 120,
    costGrowth: 1.9,
    maxLevel: 12,
  },
  profitMult: {
    key: 'profitMult',
    icon: '💰',
    baseCost: 110,
    costGrowth: 2.08,
    maxLevel: 20,
  },
  expandBoard: {
    key: 'expandBoard',
    icon: '📐',
    baseCost: 2800,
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
 * Compute Cat Affinity level (0..5) from accumulated heart points.
 * @param {number} points
 */
export function getCatAffinityLevel(points) {
  let lv = 0;
  for (let i = 1; i < CAT_AFFINITY_THRESHOLDS.length; i++) {
    if (points >= CAT_AFFINITY_THRESHOLDS[i]) lv = i;
  }
  return Math.min(CAT_MAX_AFFINITY_LEVEL, lv);
}

/**
 * Permanent profit multiplier granted by unlocked achievements.
 * @param {number} unlockedCount
 */
export function getAchievementMultiplier(unlockedCount) {
  return 1 + Math.max(0, unlockedCount) * ACHIEVEMENT_BONUS_PER_BADGE;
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
