// @ts-check
/**
 * Automated unit test & economy pacing simulation suite for Whisker Bakery (v1.2).
 * Runs natively as ES Module in tests/test.html (zero external dependencies).
 */

import { GameEngine } from '../src/core/GameEngine.js';
import {
  MAX_TIER,
  OFFLINE_MAX_SEC,
  OFFLINE_NIGHT_SHIFT_MAX_SEC,
  OFFLINE_EFFICIENCY,
  OFFLINE_NIGHT_SHIFT_EFFICIENCY,
  ORDER_REFRESH_COOLDOWN_SEC,
  PRESTIGE_MIN_TIER,
  UPGRADES,
  getUpgradeCost,
} from '../src/core/config.js';
import { MESSAGES, formatCoins, formatDuration } from '../src/core/i18n.js';

/** @type {{ name: string, passed: boolean, error?: string }[]} */
export const results = [];

/**
 * @param {boolean} condition
 * @param {string} message
 */
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

/**
 * @param {string} name
 * @param {() => void} fn
 */
function test(name, fn) {
  try {
    fn();
    results.push({ name, passed: true });
  } catch (err) {
    results.push({ name, passed: false, error: err instanceof Error ? err.message : String(err) });
  }
}

export function runAllTests() {
  results.length = 0;

  test('Fresh state places two starter Lv.1 desserts and initial order', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.1, initialLocale: 'en' });
    assert(engine.getBoardSize() === 16, 'initial board size should be 16');
    assert(engine.state.board[5]?.tier === 1, 'cell 5 should have tier 1');
    assert(engine.state.board[6]?.tier === 1, 'cell 6 should have tier 1');
    assert(engine.state.orders.length === 1, 'should start with 1 cat order');
    assert(engine.state.orders[0].targetTier === 2, 'first order should want tier 2');
  });

  test('Merge logic: identical tiers merge, unlock highestTier & track bestCombo', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.2 });
    const coinsBefore = engine.state.coins;
    const res = engine.tryMoveOrMerge(5, 6);
    assert(res.action === 'merge', 'action should be merge');
    assert(res.tier === 2, 'new tier should be 2');
    assert(engine.state.board[5] === null, 'source cell should become empty');
    assert(engine.state.board[6]?.tier === 2, 'target cell should hold tier 2');
    assert(engine.state.highestTier === 2, 'highestTier should advance to 2');
    assert(engine.state.discoveredHighestTier === 2, 'discoveredHighestTier should advance to 2');
    assert(engine.state.bestCombo === 1, 'bestCombo tracked');
    assert(engine.state.coins > coinsBefore, 'merge should award bonus coins');
  });

  test('Double-tap quickMergeAt pulls nearest identical dessert into tapped cell', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'a', tier: 2, createdAt: 1 };
    engine.state.board[2] = { id: 'b', tier: 2, createdAt: 2 };
    engine.state.board[3] = { id: 'c', tier: 2, createdAt: 3 };
    const res = engine.quickMergeAt(3);
    assert(res.action === 'merge' && res.tier === 3, 'should merge into tier 3');
    assert(engine.state.board[2] === null, 'nearest partner cell 2 should be consumed');
    assert(engine.state.board[0]?.tier === 2, 'farther cell 0 should remain untouched');
    assert(engine.state.board[3]?.tier === 3, 'tapped cell 3 should hold merged tier 3');
  });

  test('Merge logic: max tier items swap instead of overflowing', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board[0] = { id: 'a', tier: MAX_TIER, createdAt: 1 };
    engine.state.board[1] = { id: 'b', tier: MAX_TIER, createdAt: 2 };
    const res = engine.tryMoveOrMerge(0, 1);
    assert(res.action === 'swap', 'max tier items should swap, not merge past MAX_TIER');
    assert(engine.state.board[0]?.id === 'b' && engine.state.board[1]?.id === 'a', 'items swapped');
  });

  test('Cat Helper respects drag-lock, smartly protects active orders, and obeys pause toggle', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board.fill(null);
    engine.state.orders = [{ id: 'ord_t3', catVariant: 0, targetTier: 3, baseRewardCoins: 200, arrivedAt: 1 }];
    // Two Lv.3 items matching current order -> Cat Helper must PROTECT and NOT merge them!
    engine.state.board[0] = { id: 'a', tier: 3, createdAt: 1 };
    engine.state.board[1] = { id: 'b', tier: 3, createdAt: 2 };
    assert(engine.performAutoMerge({ protectOrders: true }) === false, 'must protect <=2 items matching active order');

    // Adding a 3rd Lv.3 item -> Cat Helper merges 2 into Lv.4 AND leaves 1 Lv.3 for the customer!
    engine.state.board[2] = { id: 'c', tier: 3, createdAt: 3 };
    assert(engine.performAutoMerge({ protectOrders: true }) === true, 'merges when 3 exist, leaving 1 for order');
    const remainingT3 = engine.state.board.filter((it) => it && it.tier === 3).length;
    assert(remainingT3 === 1, 'exactly 1 Lv.3 remains for cat order');

    // Drag-lock prevents stealing dragged item
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'd1', tier: 1, createdAt: 1 };
    engine.state.board[1] = { id: 'd2', tier: 1, createdAt: 2 };
    engine.setLockedCell(0);
    assert(engine.performAutoMerge({ protectOrders: true }) === false, 'must not merge locked dragged cell');
    engine.setLockedCell(-1);

    // Pause toggle halts autoMerge inside tick()
    engine.state.upgrades.autoMerge = 5;
    engine.setAutoMergePaused(true);
    for (let i = 0; i < 12; i++) engine.tick(1.0);
    assert(engine.state.board[0]?.tier === 1 && engine.state.board[1]?.tier === 1, 'paused helper must not merge during tick');
  });

  test('Starter Quality upgrade golden-evolves orphaned lower desserts & refreshes outdated orders', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'old1', tier: 1, createdAt: 1 };
    engine.state.board[1] = { id: 'old2', tier: 2, createdAt: 2 };
    engine.state.board[2] = { id: 'high', tier: 5, createdAt: 3 };
    engine.state.board[3] = { id: 'gift', tier: 0, isGift: true, createdAt: 4 };
    engine.state.orders = [{ id: 'old_ord', catVariant: 0, targetTier: 2, baseRewardCoins: 50, arrivedAt: 1 }];

    // Upgrade baseTier twice (spawnTier -> Lv.3)
    engine.state.coins = getUpgradeCost('baseTier', 0) + getUpgradeCost('baseTier', 1);
    engine.buyUpgrade('baseTier'); // spawnTier = 2
    const res2 = engine.buyUpgrade('baseTier'); // spawnTier = 3
    assert(res2.success === true && (res2.evolvedCount || 0) === 2, 'both lower items evolved to Lv.3');
    assert(engine.state.board[0]?.tier === 3 && engine.state.board[1]?.tier === 3, 'lower desserts upgraded to Lv.3');
    assert(engine.state.board[2]?.tier === 5, 'higher Lv.5 dessert untouched');
    assert(engine.state.board[3]?.isGift === true, 'gift box untouched');
    assert(engine.state.orders[0].targetTier >= 3, 'outdated Lv.2 order automatically refreshed');
  });

  test('Order refresh replaces normal orders on 15s cooldown and never replaces VIP orders', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.2 });
    engine.state.highestTier = 5;
    const oldId = engine.state.orders[0].id;
    const ref1 = engine.refreshOrder(oldId);
    assert(ref1.refreshed === true && ref1.newOrder && ref1.newOrder.id !== oldId, 'normal order refreshed');
    assert(ref1.newOrder.isVip === false, 'refreshed order must not exploit VIP');
    assert(engine.state.orderRefreshCooldownSec === ORDER_REFRESH_COOLDOWN_SEC, '15s cooldown set');

    // Cooldown blocks immediate second refresh
    const ref2 = engine.refreshOrder(ref1.newOrder.id);
    assert(ref2.refreshed === false, 'blocked during cooldown');

    // Advance cooldown and verify VIP rejection
    for (let s = 0; s < 16; s++) engine.tick(1.0);
    engine.state.orders = [];
    const vip = engine.spawnCustomerOrder({ forceVip: true });
    assert(vip !== null, 'vip spawned');
    assert(engine.refreshOrder(vip.id).refreshed === false, 'VIP order cannot be manually refreshed');
  });

  test('Sell/Recycle eliminates full-board soft-lock and awards coins', () => {
    const engine = new GameEngine({ now: () => 10000 });
    for (let i = 0; i < 16; i++) {
      engine.state.board[i] = { id: `full_${i}`, tier: (i % 12) + 1, createdAt: i };
    }
    const coinsBefore = engine.state.coins;
    const sold = engine.sellItem(0);
    assert(sold.sold === true && (sold.value || 0) > 0, 'item should sell for coins');
    assert(engine.state.board[0] === null && engine.getEmptyIndices().length === 1, 'cell cleared');
    assert(engine.state.coins > coinsBefore, 'coins increased');
  });

  test('Sort board orders desserts descending and places gift boxes cleanly after', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board.fill(null);
    engine.state.board[12] = { id: 'g', tier: 0, isGift: true, createdAt: 1 };
    engine.state.board[7] = { id: 't1', tier: 1, createdAt: 2 };
    engine.state.board[15] = { id: 't4', tier: 4, createdAt: 3 };
    engine.state.board[2] = { id: 't2', tier: 2, createdAt: 4 };
    engine.sortBoard();
    assert(engine.state.board[0]?.tier === 4 && engine.state.board[1]?.tier === 2 && engine.state.board[2]?.tier === 1, 'desserts sorted desc');
    assert(engine.state.board[3]?.isGift === true && engine.state.board[4] === null, 'gift box placed after desserts');
  });

  test('Board expansion upgrade unlocks 5x4 (20 slots) seamlessly', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.coins = getUpgradeCost('expandBoard', 0);
    const res = engine.buyUpgrade('expandBoard');
    assert(res.success === true && engine.getBoardRows() === 5 && engine.getBoardSize() === 20, 'expanded to 20 slots');
  });

  test('Mystery Gift Box opens into dessert/coins & Deluxe Gift talent guarantees +2 tier dessert', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.99 }); // 0.99 would normally give coins
    engine.state.prestigeStars = 4;
    assert(engine.buyTalent('richGifts').success === true, 'richGifts talent unlocked');
    engine.spawnGiftBox(0);
    const opened = engine.openGiftBox(0);
    assert(opened.opened === true && opened.rewardType === 'dessert', 'richGifts always gives dessert');
    assert(opened.tier === 3, 'richGifts gives spawnTier + 2 (Lv.3)');
  });

  test('VIP Cat Order pays 3x, adds 60 Fever, and leaves with zero penalty on timeout', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.5 });
    engine.state.orders = [];
    const vip = engine.spawnCustomerOrder({ forceVip: true });
    assert(vip !== null && vip.isVip === true, 'VIP spawned');

    engine.state.board[0] = { id: 'v', tier: vip.targetTier, createdAt: 1 };
    const del = engine.deliverOrder(0, vip.id);
    assert(del.success === true && engine.state.vipOrdersCompleted === 1 && engine.state.feverProgress >= 60, 'VIP delivered');

    const vip2 = engine.spawnCustomerOrder({ forceVip: true });
    assert(vip2 !== null, 'second VIP spawned');
    const coinsBefore = engine.state.coins;
    for (let s = 0; s < 50; s++) engine.tick(1.0);
    assert(!engine.state.orders.some((o) => o.id === vip2.id) && engine.state.coins >= coinsBefore, 'expired VIP leaves with zero penalty');
  });

  test('Quest system tracks milestones and grants claimable rewards', () => {
    const engine = new GameEngine({ now: () => 10000 });
    assert(engine.getCurrentQuest().completed === false, 'q1 starts incomplete');
    engine.tryMoveOrMerge(5, 6);
    assert(engine.getCurrentQuest().completed === true, 'q1 completes after merge');
    const coinsBefore = engine.state.coins;
    const claimed = engine.claimCurrentQuest();
    assert(claimed.claimed === true && engine.state.coins > coinsBefore && engine.state.questIndex === 1, 'q1 claimed');
  });

  test('Star Talent Tree: dual-track preserves +50%/★ multiplier, applies talents & supports free respec', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.prestigeStars = 5;
    const multBefore = engine.getStarMultiplier();
    assert(multBefore === 3.5, '5 stars = 3.5x permanent multiplier');
    assert(engine.getAvailableTalentPoints() === 5, '5 talent points available');

    // Buy starterHelper (1★) & quickBoost (2★) & nightShift (2★)
    assert(engine.buyTalent('starterHelper').success === true, 'bought starterHelper');
    assert(engine.state.upgrades.autoMerge === 1, 'starterHelper immediately grants Cat Helper Lv.1');
    assert(engine.buyTalent('quickBoost').success === true, 'bought quickBoost');
    assert(engine.buyTalent('nightShift').success === true, 'bought nightShift');
    assert(engine.getAvailableTalentPoints() === 0, 'all 5 points spent');
    assert(engine.getStarMultiplier() === multBefore, 'spending talent points NEVER reduces star multiplier!');

    // quickBoost halves boost cooldown (60 + 45 = 105s instead of 150s)
    assert(engine.activateBoost() === true && engine.state.boostCooldownSec === 105, 'quickBoost halved cooldown');

    // nightShift increases offline efficiency to 90% and cap to 12h
    const startMs = 1_000_000;
    engine.state.lastSavedAt = startMs;
    const rate = engine.getBaseIncomePerSec();
    const off12h = engine.calculateOfflineEarnings(startMs + 20 * 3600 * 1000);
    assert(off12h.elapsedSec === OFFLINE_NIGHT_SHIFT_MAX_SEC, 'nightShift extends offline cap to 12h');
    assert(off12h.baseCoins === Math.floor(rate * OFFLINE_NIGHT_SHIFT_MAX_SEC * OFFLINE_NIGHT_SHIFT_EFFICIENCY), 'nightShift uses 90% efficiency');

    // Free respec refunds all 5 points
    assert(engine.respecTalents() === true && engine.getAvailableTalentPoints() === 5, 'respec refunded all points');
  });

  test('Prestige (New Branch) records fastestBranchSec, carries starterHelper talent & switches theme', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.prestigeStars = 1;
    engine.buyTalent('starterHelper');
    engine.state.upgrades.expandBoard = 1;
    engine.state.board = new Array(20).fill(null);
    engine.state.highestTier = PRESTIGE_MIN_TIER;
    engine.state.discoveredHighestTier = PRESTIGE_MIN_TIER;
    engine.state.runEarned = 150000;
    engine.state.branchElapsedSec = 612;

    const res = engine.openNewBranch();
    assert(res.success === true, 'new branch opened');
    assert(engine.state.branchCount === 2 && engine.state.activeThemeIndex === 1, 'switched to Branch #2 Matcha theme');
    assert(engine.state.fastestBranchSec === 612, 'recorded fastest branch run time');
    assert(engine.state.upgrades.autoMerge === 1, 'starterHelper talent carried Cat Helper Lv.1 into new branch');
    assert(engine.state.upgrades.expandBoard === 1 && engine.getBoardSize() === 20, '5x4 tray kept forever');
  });

  test('Offline earnings default 60% & 8h cap without Night Shift', () => {
    const startMs = 1_000_000;
    const engine = new GameEngine({ now: () => startMs });
    engine.state.lastSavedAt = startMs;
    const rate = engine.getBaseIncomePerSec();
    const dayAway = engine.calculateOfflineEarnings(startMs + 24 * 3600 * 1000);
    assert(dayAway.elapsedSec === OFFLINE_MAX_SEC, 'elapsedSec clamped to 8h');
    assert(dayAway.baseCoins === Math.floor(rate * OFFLINE_MAX_SEC * OFFLINE_EFFICIENCY), '60% offline efficiency');
  });

  test('Save v1/v2->v3 lossless migration retroactively grants talent points from existing stars', () => {
    const legacyV2 = JSON.stringify({
      version: 2,
      coins: 545,
      totalEarned: 800,
      highestTier: 4,
      discoveredHighestTier: 9,
      prestigeStars: 3,
      branchCount: 2,
      board: [{ id: 'x', tier: 4, createdAt: 1 }, ...new Array(15).fill(null)],
      upgrades: { ovenSpeed: 2, baseTier: 1, autoMerge: 0, profitMult: 1, expandBoard: 0 },
      orders: [{ id: 'o1', catVariant: 0, targetTier: 3, baseRewardCoins: 300, arrivedAt: 1 }],
      ordersCompleted: 5,
      mergesCompleted: 9,
      lastSavedAt: 50000,
      muted: false,
      locale: 'zh',
    });

    const engine1 = new GameEngine({ now: () => 55000 });
    assert(engine1.loadSerialized(legacyV2) === true, 'v2 save loads cleanly');
    assert(engine1.state.prestigeStars === 3 && engine1.getAvailableTalentPoints() === 3, 'existing stars retroactively grant 3 talent points');

    const code = engine1.exportSaveCode();
    const engine2 = new GameEngine({ now: () => 60000 });
    assert(engine2.importSaveCode(code) === true && engine2.state.coins === 545, 'WB2 round-trip works');
    assert(engine2.importSaveCode('WB2:not_valid!!!') === false && engine2.loadSerialized('{broken') === false, 'corrupted saves safely rejected');
  });

  test('Economy simulation: active play reaches Lv.9 Prestige smoothly with zero soft-locks', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let simMs = 100_000;
    const engine = new GameEngine({ now: () => simMs, rng, initialLocale: 'en' });

    let reachedLv9Sec = -1;
    let softLockCount = 0;

    for (let sec = 1; sec <= 25 * 60; sec++) {
      simMs += 1000;
      engine.tick(1.0);

      if (sec % 2 === 0 && engine.getEmptyIndices().length > 0) {
        engine.tapOven();
      }
      for (let i = 0; i < engine.getBoardSize(); i++) {
        if (engine.state.board[i]?.isGift) engine.openGiftBox(i);
      }
      while (engine.getCurrentQuest().completed) {
        engine.claimCurrentQuest();
      }
      const sortedOrders = [...engine.state.orders].sort((a, b) => (b.isVip ? 1 : 0) - (a.isVip ? 1 : 0));
      for (const ord of sortedOrders) {
        engine.deliverOrderByClick(ord.id);
      }
      let safety = 0;
      while (engine.performAutoMerge({ protectOrders: false }) && safety++ < 20) {
        // active player merges pairs manually
      }
      const priority = /** @type {const} */ (['expandBoard', 'baseTier', 'profitMult', 'ovenSpeed', 'autoMerge']);
      for (const k of priority) {
        const lvl = engine.state.upgrades[k];
        if (lvl < UPGRADES[k].maxLevel && engine.state.coins >= getUpgradeCost(k, lvl)) {
          engine.buyUpgrade(k);
        }
      }
      if (engine.state.boostRemainingSec === 0 && engine.state.boostCooldownSec === 0 && sec >= 60) {
        engine.activateBoost();
      }
      if (engine.getEmptyIndices().length === 0) {
        let lowestIdx = -1;
        let lowestTier = 99;
        for (let i = 0; i < engine.getBoardSize(); i++) {
          const it = engine.state.board[i];
          if (it && !it.isGift && it.tier < lowestTier) {
            lowestTier = it.tier;
            lowestIdx = i;
          }
        }
        if (lowestIdx >= 0) engine.sellItem(lowestIdx);
        else softLockCount++;
      }
      if (reachedLv9Sec < 0 && engine.state.highestTier >= PRESTIGE_MIN_TIER) {
        reachedLv9Sec = sec;
        break;
      }
    }

    assert(softLockCount === 0, `encountered ${softLockCount} soft-locks`);
    assert(
      reachedLv9Sec >= 180 && reachedLv9Sec <= 25 * 60,
      `expected active player to reach Lv.9 in 3..25 min, got ${reachedLv9Sec}s (${(reachedLv9Sec / 60).toFixed(1)} min)`
    );
    results._simMinutesToLv9 = +(reachedLv9Sec / 60).toFixed(1);
  });

  test('Combo chain: escalates bonus coins, emits milestones, decays cleanly & isolates Cat Helper auto-merges', () => {
    let clock = 10_000;
    const engine = new GameEngine({ now: () => clock });
    engine.state.board.fill(null);
    for (let i = 0; i < 8; i++) {
      engine.state.board[i] = { id: `c_${i}`, tier: 1, createdAt: i };
    }
    /** @type {number[]} */
    const milestones = [];
    engine.on('comboMilestone', ({ combo }) => milestones.push(combo));

    const r1 = engine.tryMoveOrMerge(0, 1); // combo 1
    clock += 1000;
    const r2 = engine.tryMoveOrMerge(2, 3); // combo 2
    clock += 1000;
    const r3 = engine.tryMoveOrMerge(4, 5); // combo 3 -> milestone!
    assert(r1.combo === 1 && r2.combo === 2 && r3.combo === 3, 'combo increments on rapid merges');
    assert((r3.bonusCoins || 0) > (r1.bonusCoins || 0), 'combo x3 awards more bonus coins than x1');
    assert(milestones.includes(3), 'combo x3 triggers comboMilestone event');
    assert(engine.getComboState(clock).count === 3 && engine.getComboState(clock).bonusMult > 1.3, 'getComboState reports active streak');

    // Cat Helper auto-merge should NOT overwrite or inflate manual bestCombo
    engine.state.board[8] = { id: 'a1', tier: 1, createdAt: 9 };
    engine.state.board[9] = { id: 'a2', tier: 1, createdAt: 10 };
    assert(engine.performAutoMerge({ protectOrders: false }) === true, 'auto merge ran');
    assert(engine.state.bestCombo === 3, 'auto merge preserves manual bestCombo');

    // After > COMBO_WINDOW_MS (3.2s), combo state expires
    clock += 4000;
    assert(engine.getComboState(clock).count === 0, 'combo expires after window');
  });

  test('Cat Affinity bonds level up on served orders, reward favorite dessert & persist across Prestige', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    let levelUpFired = false;
    engine.on('catLevelUp', ({ catIdx, newLevel }) => {
      if (catIdx === 0 && newLevel === 1) levelUpFired = true;
    });
    // Cat 0 (Marmalade) loves Lv.3 Berry Donut (+2 hearts normal, +3 VIP!)
    engine.state.orders = [
      { id: 'fav1', catVariant: 0, targetTier: 3, baseRewardCoins: 100, arrivedAt: 1, isVip: false },
      { id: 'fav2', catVariant: 0, targetTier: 3, baseRewardCoins: 100, arrivedAt: 2, isVip: false },
    ];
    engine.state.board[0] = { id: 'd1', tier: 3, createdAt: 1 };
    engine.state.board[1] = { id: 'd2', tier: 3, createdAt: 2 };
    const r1 = engine.deliverOrder(0, 'fav1');
    assert(r1.success && r1.heartGain === 2, 'favorite dessert grants +2 hearts');
    const r2 = engine.deliverOrder(1, 'fav2');
    assert(r2.success && engine.getCatAffinityInfo(0).level === 1 && levelUpFired, 'reached Bond Lv.1 at 4 hearts');
    assert(engine.getCatPerkBonuses().orderTips > 0, 'Marmalade Lv.1 increases order tips');

    // Bond persists after Prestige
    engine.state.highestTier = PRESTIGE_MIN_TIER;
    engine.state.runEarned = 100000;
    assert(engine.openNewBranch().success === true, 'branch opened');
    assert(engine.getCatAffinityInfo(0).level === 1, 'cat affinity persists permanently across branches');
  });

  test('Cozy Bakery Events boost order payout, oven speed & merge rewards with zero penalty on expiry', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    const ord = engine.state.orders[0];
    const baseReward = engine.getOrderReward(ord);
    const baseOven = engine.getOvenInterval();

    engine.triggerCozyEvent('tea_rush');
    assert(engine.getOrderReward(ord) > baseReward * 1.4, 'tea_rush boosts order rewards by 1.5x');
    assert(engine.state.eventsTriggered === 1, 'eventsTriggered incremented');

    engine.triggerCozyEvent('golden_oven');
    assert(engine.getOvenInterval() < baseOven * 0.75, 'golden_oven speeds up oven');

    // Expire event cleanly
    for (let s = 0; s < 26; s++) engine.tick(1.0);
    assert(engine.getActiveEvent() === null, 'event expires cleanly after duration');
  });

  test('Achievements wall unlocks badges, grants permanent +2.5% profit each & migrates retroactively from v2/v3', () => {
    const legacyV3 = JSON.stringify({
      version: 3,
      coins: 999,
      totalEarned: 200000,
      highestTier: 9,
      discoveredHighestTier: 9,
      prestigeStars: 2,
      branchCount: 2,
      board: [{ id: 'x', tier: 9, createdAt: 1 }, ...new Array(15).fill(null)],
      upgrades: { ovenSpeed: 3, baseTier: 1, autoMerge: 1, profitMult: 2, expandBoard: 1 },
      orders: [{ id: 'o1', catVariant: 0, targetTier: 5, baseRewardCoins: 500, arrivedAt: 1 }],
      totalOrdersCompleted: 12,
      totalMergesCompleted: 55,
      bestCombo: 4,
      vipOrdersCompleted: 2,
      giftsOpened: 5,
      lastSavedAt: 50000,
    });
    const engine = new GameEngine({ now: () => 55000 });
    assert(engine.loadSerialized(legacyV3) === true, 'v3 save loads into v4');
    assert(engine.state.achievements.length >= 8, `retroactive badges unlocked: ${engine.state.achievements.length}`);
    assert(engine.getAchievementMultiplier() >= 1.2, 'badges grant permanent profit multiplier');
  });

  test('Multi-branch Prestige simulation: Branch #2 accelerates smoothly with Stars, Talents & Cat Bonds', () => {
    let seed = 1337;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let simMs = 500_000;
    const engine = new GameEngine({ now: () => simMs, rng, initialLocale: 'en' });

    const runBranchUntilLv9 = () => {
      for (let sec = 1; sec <= 25 * 60; sec++) {
        simMs += 1000;
        engine.tick(1.0);
        if (sec % 2 === 0 && engine.getEmptyIndices().length > 0) engine.tapOven();
        for (let i = 0; i < engine.getBoardSize(); i++) {
          if (engine.state.board[i]?.isGift) engine.openGiftBox(i);
        }
        while (engine.getCurrentQuest().completed) engine.claimCurrentQuest();
        for (const ord of [...engine.state.orders]) engine.deliverOrderByClick(ord.id);
        let guard = 0;
        while (engine.performAutoMerge({ protectOrders: false }) && guard++ < 20) {}
        for (const k of /** @type {const} */ (['expandBoard', 'baseTier', 'profitMult', 'ovenSpeed', 'autoMerge'])) {
          const lvl = engine.state.upgrades[k];
          if (lvl < UPGRADES[k].maxLevel && engine.state.coins >= getUpgradeCost(k, lvl)) {
            engine.buyUpgrade(k);
          }
        }
        if (engine.getEmptyIndices().length === 0) {
          let lowIdx = -1;
          let lowTier = 99;
          for (let i = 0; i < engine.getBoardSize(); i++) {
            const it = engine.state.board[i];
            if (it && !it.isGift && it.tier < lowTier) {
              lowTier = it.tier;
              lowIdx = i;
            }
          }
          if (lowIdx >= 0) engine.sellItem(lowIdx);
        }
        if (engine.state.highestTier >= PRESTIGE_MIN_TIER) return sec;
      }
      return -1;
    };

    const run1Sec = runBranchUntilLv9();
    assert(run1Sec > 0, `Branch #1 reached Lv.9 in ${run1Sec}s`);
    const badgesAfter1 = engine.state.achievements.length;
    const prestigeRes = engine.openNewBranch();
    assert(prestigeRes.success && engine.state.branchCount === 2, 'opened Branch #2');
    assert(engine.state.prestigeStars >= 2, 'gained >= 2 permanent stars');
    engine.buyTalent('starterHelper');
    engine.buyTalent('vipMagnet');

    const run2Sec = runBranchUntilLv9();
    assert(run2Sec > 0 && run2Sec < run1Sec, `Branch #2 (${run2Sec}s) faster than Branch #1 (${run1Sec}s)`);
    assert(engine.state.achievements.length >= badgesAfter1, 'achievements preserved across prestige');
    assert(Number.isFinite(engine.state.coins) && engine.state.coins >= 0, 'coins stay finite & non-negative');
  });

  test('Adversarial save sanitization: hostile/malformed fields recover cleanly without NaN or crashes', () => {
    const hostile = JSON.stringify({
      version: 99,
      coins: -500,
      totalEarned: null,
      highestTier: 999,
      board: [{ id: 'bad', tier: 999 }, { id: 'zero', tier: 0 }, null, 'corrupt'],
      upgrades: { ovenSpeed: 999, baseTier: -3, autoMerge: 'NaN', profitMult: 5, expandBoard: 1 },
      catAffinity: [-10, 12.9, 'oops', 9999, null, 1, 2, 3],
      achievements: ['ach_first_merge', 'ach_first_merge', 'nonexistent_id', 123],
      activeEvent: { id: 'fake_event', remainingSec: 9999 },
      orders: [{ targetTier: 99 }, { targetTier: 3, catVariant: -7, isVip: true, patienceSec: -5 }],
      locale: 'fr',
    });
    const engine = new GameEngine({ now: () => 50_000 });
    assert(engine.loadSerialized(hostile) === true, 'hostile JSON sanitized safely');
    assert(engine.state.coins === 0, 'negative coins clamped to 0');
    assert(engine.state.highestTier === MAX_TIER, 'highestTier clamped to MAX_TIER');
    assert(engine.state.upgrades.ovenSpeed === UPGRADES.ovenSpeed.maxLevel, 'upgrade clamped to maxLevel');
    assert(engine.state.upgrades.baseTier === 0, 'negative upgrade clamped to 0');
    assert(engine.state.catAffinity.length === 5 && engine.state.catAffinity[0] === 0 && engine.state.catAffinity[1] === 12, 'catAffinity sanitized');
    assert(engine.state.achievements.filter((a) => a === 'ach_first_merge').length === 1, 'duplicate achievements deduped');
    assert(!engine.state.achievements.includes('nonexistent_id'), 'invalid achievement dropped');
    assert(engine.state.activeEvent === null, 'invalid event dropped');
    assert(engine.state.orders.length === 1 && engine.state.orders[0].patienceSec === 5, 'invalid order dropped & VIP patience clamped');
  });

  test('Extreme big-number formatting preserves strict floor < ceil affordability invariant up to Qi/Sx', () => {
    assert(formatCoins(-10, 'floor') === '0' && formatCoins(NaN, 'ceil') === '0', 'negative/NaN safe');
    assert(formatCoins(999.4, 'ceil') === '1K', '999.4 ceils cleanly to 1K');
    assert(formatCoins(1e15, 'floor') === '1Qa' && formatCoins(1e18, 'floor') === '1Qi', 'Qa and Qi supported');
    assert(formatCoins(2.5e21, 'floor') === '2.5Sx', 'Sx supported');

    const extremePairs = [
      [999_999_999, 1_000_000_000],
      [999_949_999_999, 1_000_000_000_000],
      [42_500_000_000_000, 42_500_000_000_001],
      [999_900_000_000_000_000, 1_000_000_000_000_000_000],
    ];
    for (const [coins, cost] of extremePairs) {
      assert(
        formatCoins(coins, 'floor') !== formatCoins(cost, 'ceil'),
        `big-number invariant held for ${coins} vs ${cost}`
      );
    }
  });

  test('Simultaneous full-contention stress test (Cat Helper + VIP + Gift + Cozy Event + 5x4 Tray)', () => {
    let clock = 200_000;
    const engine = new GameEngine({ now: () => clock, rng: () => 0.35 });
    engine.state.upgrades.expandBoard = 1;
    engine.state.board = new Array(20).fill(null);
    engine.state.upgrades.autoMerge = 12;
    engine.state.upgrades.ovenSpeed = 15;
    engine.state.totalMergesCompleted = 10;
    engine.triggerCozyEvent('cat_parade');
    engine.spawnGiftBox(19);
    engine.spawnCustomerOrder({ forceVip: true });

    for (let s = 0; s < 300; s++) {
      clock += 1000;
      engine.tick(1.0);
      if (s % 15 === 0) engine.sortBoard();
      if (s % 25 === 0) {
        const gIdx = engine.state.board.findIndex((it) => it && it.isGift);
        if (gIdx >= 0) engine.openGiftBox(gIdx);
      }
      if (engine.getEmptyIndices().length === 0) {
        const idx = engine.state.board.findIndex((it) => it && !it.isGift);
        if (idx >= 0) engine.sellItem(idx);
      }
    }
    assert(engine.state.board.length === 20, '5x4 board invariant maintained');
    assert(Number.isFinite(engine.state.coins) && engine.state.coins > 0, 'coins healthy under max contention');
    const ids = engine.state.board.filter(Boolean).map((it) => it?.id);
    assert(new Set(ids).size === ids.length, 'zero duplicate item IDs on board');
  });

  test('Golden Critical Bake spawns +1 tier pastry, scales with Golden Oven event & richGifts talent', () => {
    const engine = new GameEngine({ now: () => 10_000, rng: () => 0.05 });
    engine.state.totalMergesCompleted = 1;
    const baseChance = engine.getCritBakeChance();
    engine.triggerCozyEvent('golden_oven');
    assert(engine.getCritBakeChance() > baseChance, 'golden_oven boosts crit bake chance');
    engine.state.prestigeStars = 2;
    engine.buyTalent('richGifts');
    assert(engine.getCritBakeChance() >= 0.2, 'richGifts + golden_oven reaches >= 20% crit chance');

    let critFired = false;
    engine.on('spawn', ({ item, isCrit }) => {
      if (isCrit && item.tier === 2) critFired = true;
    });
    const idx = engine.spawnFromOven(0, { forceCrit: true });
    assert(idx === 0 && engine.state.board[0]?.tier === 2 && critFired, 'forced crit spawns Lv.2 from Lv.1 oven');
    assert(engine.state.critBakesCount === 1, 'critBakesCount tracked');
  });

  test('Smart idle pair hint prioritizes pairs that craft active orders and protects sole order copies', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    engine.state.board.fill(null);
    engine.state.orders = [{ id: 'ord3', catVariant: 0, targetTier: 3, baseRewardCoins: 100, arrivedAt: 1 }];
    // Pair of Lv.1 and pair of Lv.2 (Lv.2 merges into Lv.3 which fulfills ord3!)
    engine.state.board[0] = { id: 'a1', tier: 1, createdAt: 1 };
    engine.state.board[1] = { id: 'a2', tier: 1, createdAt: 2 };
    engine.state.board[4] = { id: 'b1', tier: 2, createdAt: 3 };
    engine.state.board[5] = { id: 'b2', tier: 2, createdAt: 4 };
    const pair = engine.findHintPair();
    assert(pair !== null && pair[0] === 4 && pair[1] === 5, 'hint prioritizes crafting active order Lv.3');

    // If board only has 2 copies of Lv.3 (which IS the active order), hint must NOT suggest merging them away!
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'o1', tier: 3, createdAt: 1 };
    engine.state.board[1] = { id: 'o2', tier: 3, createdAt: 2 };
    assert(engine.findHintPair() === null, 'hint protects <=2 active order items from accidental merge');
  });

  test('Guided 3-step micro-onboarding progresses Merge -> Serve -> Upgrade -> Complete', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    assert(engine.getOnboardingStep() === 0, 'step 0: merge starter pair');
    engine.tryMoveOrMerge(5, 6);
    assert(engine.getOnboardingStep() === 1, 'step 1: serve first cat');
    engine.deliverOrderByClick(engine.state.orders[0].id);
    assert(engine.getOnboardingStep() === 2, 'step 2: buy first affordable upgrade');
    engine.buyUpgrade('ovenSpeed');
    assert(engine.getOnboardingStep() === -1, 'onboarding complete (-1)');
  });

  test('Theme Wardrobe allows switching freely among unlocked themes and rejects locked ones', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    assert(engine.getUnlockedThemeCount() === 1, 'Branch #1 unlocks 1 theme');
    assert(engine.setActiveTheme(1) === false, 'locked Matcha theme rejected on Branch #1');
    engine.state.branchCount = 3;
    assert(engine.getUnlockedThemeCount() === 3, 'Branch #3 unlocks 3 themes');
    assert(engine.setActiveTheme(2) === true && engine.state.activeThemeIndex === 2, 'switched to Starlight theme');
    assert(engine.setActiveTheme(0) === true && engine.state.activeThemeIndex === 0, 'switched back to Strawberry theme');
    assert(engine.setActiveTheme(3) === false, 'still rejects locked Honey theme (#4)');
  });

  test('Lucky Cat Balloon drifts across screen and grants joyful surprise rewards when popped', () => {
    const engine = new GameEngine({ now: () => 10_000, rng: () => 0.2 });
    const b = engine.spawnLuckyBalloon();
    assert(b !== null && engine.balloon !== null, 'balloon spawned');
    const coinsBefore = engine.state.coins;
    const pop = engine.popLuckyBalloon('coins');
    assert(pop.popped === true && pop.rewardType === 'coins' && engine.state.coins > coinsBefore, 'popped for coin shower');
    assert(engine.state.balloonsPopped === 1 && engine.balloon === null, 'balloonsPopped tracked and balloon cleared');

    // Fever surge balloon reward
    engine.spawnLuckyBalloon();
    const popFever = engine.popLuckyBalloon('fever');
    assert(popFever.popped === true && engine.state.feverProgress >= 50, 'fever balloon surges Fever bar');
  });

  test('Daily Check-In streak & 3 rotating Daily Missions refresh cleanly across calendar days', () => {
    let dayMs = new Date(2026, 11, 29, 10, 0, 0).getTime(); // 2026-12-29
    const engine = new GameEngine({ now: () => dayMs });
    const s1 = engine.getDailySummary(dayMs);
    assert(s1.canCheckIn === true && s1.missions.length === 3, 'day 1 ready with 3 daily missions');

    const c1 = engine.claimDailyCheckIn(dayMs);
    assert(c1.claimed === true && c1.streak === 1, 'day 1 stamped (streak 1)');
    assert(engine.claimDailyCheckIn(dayMs).claimed === false, 'cannot stamp twice same day');

    // Complete & claim all 3 missions -> unlocks Full-Attendance Chest!
    for (const m of engine.state.daily.missions) {
      m.progress = m.target;
      assert(engine.claimDailyMission(m.id).claimed === true, `claimed daily mission ${m.id}`);
    }
    const bonus = engine.claimDailyAllBonus();
    assert(bonus.claimed === true && (bonus.reward || 0) > 0, 'full-attendance daily chest claimed');

    // Advance 1 day (2026-12-30): streak continues to 2 and fresh 3 missions reset!
    dayMs += 24 * 3600 * 1000;
    const s2 = engine.getDailySummary(dayMs);
    assert(s2.canCheckIn === true && s2.missions.every((m) => m.progress === 0 && !m.claimed), 'new day refreshed missions');
    const c2 = engine.claimDailyCheckIn(dayMs);
    assert(c2.claimed === true && c2.streak === 2, 'consecutive day incremented streak to 2');
  });

  test('Income Breakdown math, Cat Helper patrol progress & independent SFX/BGM volumes persist cleanly', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    engine.state.prestigeStars = 2;
    engine.state.upgrades.profitMult = 2;
    engine.state.upgrades.autoMerge = 2;
    engine.autoMergeTimer = 3.0;
    const prog = engine.getAutoMergeProgress();
    assert(prog.active === true && !prog.paused && prog.progress > 0 && prog.progress < 1, 'autoMerge patrol progress tracked');

    const b = engine.getIncomeBreakdown();
    const product = b.goldenRecipeMult * b.starMult * b.catBondMult * b.badgeMult * b.decorMult * b.feverMult * b.boostMult;
    assert(Math.abs(product - b.totalMult) < 1e-9, 'breakdown factors multiply to exact totalMult');
    assert(Math.abs(b.baseTrayIncome * b.totalMult - b.liveIncomePerSec) < 1e-9, 'liveIncomePerSec matches breakdown');

    engine.setSfxVolume(0.4);
    engine.setBgmVolume(1.5); // clamped to 1
    const raw = engine.serialize();
    const engine2 = new GameEngine({ now: () => 11_000 });
    assert(engine2.loadSerialized(raw) === true, 'v2.0 save reloads cleanly');
    assert(engine2.state.sfxVolume === 0.4 && engine2.state.bgmVolume === 1, 'audio volumes persisted & clamped');
  });

  test('Oven Heat Streak enters Golden Heat Zone on rapid taps, boosts Crit chance & cools cleanly', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    const coldCrit = engine.getCritBakeChance();
    assert(engine.isOvenHot() === false, 'oven starts cool');
    for (let i = 0; i < 4; i++) engine.tapOven();
    assert(engine.isOvenHot() === true, '4 rapid taps enter Golden Heat Zone');
    assert(engine.getCritBakeChance() > coldCrit + 0.1, 'Golden Heat adds +12% crit chance');
    // Cool down over 10 idle seconds
    for (let s = 0; s < 10; s++) engine.tick(1.0);
    assert(engine.isOvenHot() === false && engine.getOvenHeat() === 0, 'oven cools cleanly when idle');
  });

  test('24-Badge Achievements Wall tracks crits, balloons & check-in streak and grants +2.5% each', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    assert(engine.getAchievementList().length === 24, '24 achievements registered');
    engine.spawnFromOven(0, { forceCrit: true });
    engine.spawnLuckyBalloon();
    engine.popLuckyBalloon('coins');
    engine.state.daily.streak = 3;
    engine._checkAchievements();
    const ids = new Set(engine.state.achievements);
    assert(ids.has('ach_crit_1') && ids.has('ach_balloon_1') && ids.has('ach_checkin_3'), 'new v2.1 badges unlock properly');
    assert(Math.abs(engine.getAchievementMultiplier() - (1 + engine.state.achievements.length * 0.025)) < 1e-9, '+2.5% per badge math accurate');
  });

  test('Order Service Streak escalates consecutive order tips, Smart mergeBestPair & Buy-Max work cleanly', () => {
    let clock = 10_000;
    const engine = new GameEngine({ now: () => clock });
    engine.state.orders = [
      { id: 's1', catVariant: 0, targetTier: 2, baseRewardCoins: 100, arrivedAt: 1 },
      { id: 's2', catVariant: 1, targetTier: 2, baseRewardCoins: 100, arrivedAt: 2 },
    ];
    engine.state.board[0] = { id: 'i1', tier: 2, createdAt: 1 };
    engine.state.board[1] = { id: 'i2', tier: 2, createdAt: 2 };
    const r1 = engine.deliverOrder(0, 's1');
    clock += 5000;
    const r2 = engine.deliverOrder(1, 's2');
    assert(r1.success && r2.success && r2.serviceStreak === 2, 'service streak reached x2');
    assert((r2.reward || 0) > (r1.reward || 0), 'streak x2 grants higher order payout');

    // Smart mergeBestPair merges safe pair cleanly
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'm1', tier: 1, createdAt: 1 };
    engine.state.board[1] = { id: 'm2', tier: 1, createdAt: 2 };
    const mRes = engine.mergeBestPair();
    assert(mRes.action === 'merge' && mRes.tier === 2, 'mergeBestPair safely merged Lv.1 -> Lv.2');

    // Buy-Max buys multiple levels atomically
    engine.state.coins = 5000;
    const plan = engine.getMaxAffordableUpgrade('ovenSpeed');
    assert(plan.count >= 4 && plan.totalCost <= 5000, 'getMaxAffordableUpgrade calculates exact multi-buy');
    const bought = engine.buyUpgradeMax('ovenSpeed');
    assert(bought.success && bought.bought === plan.count && engine.state.upgrades.ovenSpeed === plan.count, 'buyUpgradeMax purchased all affordable levels');
  });

  test('Cozy Bakery Décor Collectibles apply permanent perks, extend Fever & survive Prestige', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    assert(engine.buyDecor('plant').success === false, 'rejects unaffordable decor');
    engine.state.coins = 10_000;
    const baseMult = engine.getPermanentMultiplier();
    assert(engine.buyDecor('plant').success === true, 'bought Cat-Ear Plant (+5% profit)');
    assert(engine.buyDecor('plant').success === false, 'rejects duplicate decor buy');
    assert(engine.getPermanentMultiplier() > baseMult * 1.04, 'plant increased permanent profit');

    assert(engine.buyDecor('fairy_lights').success === true, 'bought Warm Fairy Lights (+20% fever duration)');
    engine._addFeverProgress(100);
    assert(engine.state.feverRemainingSec === 24, 'fairy lights extended Fever duration from 20s to 24s');

    // Décor survives Prestige!
    engine.state.highestTier = PRESTIGE_MIN_TIER;
    engine.state.runEarned = 100_000;
    assert(engine.openNewBranch().success === true, 'opened Branch #2');
    assert(engine.state.decor.includes('plant') && engine.state.decor.includes('fairy_lights'), 'decor kept forever across prestige');
  });

  test('Lucky Paw Pastry Wheel starts with 1 free spin, charges every 5 orders & awards zero-loss prizes', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    assert(engine.state.wheelTokens === 1, 'starts with 1 welcome spin token');
    const coinsBefore = engine.state.coins;
    const spin1 = engine.spinLuckyWheel(5); // jackpot slice
    assert(spin1.spun === true && engine.state.wheelTokens === 0 && engine.state.coins > coinsBefore, 'jackpot spin awarded coins');
    assert(engine.spinLuckyWheel(0).spun === false, 'blocks spin when 0 tokens');

    // Serving 5 orders earns +1 spin token!
    for (let i = 0; i < 5; i++) {
      engine.state.orders = [{ id: `wo_${i}`, catVariant: i % 5, targetTier: 2, baseRewardCoins: 100, arrivedAt: i }];
      engine.state.board[0] = { id: `wi_${i}`, tier: 2, createdAt: i };
      engine.deliverOrder(0, `wo_${i}`);
    }
    assert(engine.state.wheelTokens === 1, '5 served orders recharged 1 free wheel token');

    // All Cats +2♥ slice raises all 5 cat affinities at once!
    const spinCats = engine.spinLuckyWheel(4);
    assert(spinCats.spun === true && engine.state.catAffinity.every((pts) => pts >= 2), 'cat_love slice boosted all 5 cats');
  });

  test('Full v1 legacy save migrates cleanly into v2.6 with safe defaults for every system', () => {
    const legacyV1 = JSON.stringify({
      version: 1,
      coins: 321,
      totalEarned: 600,
      highestTier: 3,
      board: [{ id: 'old', tier: 3, createdAt: 1 }, ...new Array(15).fill(null)],
      upgrades: { ovenSpeed: 1, baseTier: 0, autoMerge: 0, profitMult: 1 },
      orders: [{ id: 'o1', catVariant: 1, targetTier: 3, baseRewardCoins: 180, arrivedAt: 1 }],
      ordersCompleted: 4,
      mergesCompleted: 7,
      lastSavedAt: 20000,
      locale: 'en',
    });
    const engine = new GameEngine({ now: () => 25000 });
    assert(engine.loadSerialized(legacyV1) === true, 'v1 save loads cleanly');
    assert(engine.state.coins === 321 && engine.state.highestTier === 3, 'core progress preserved');
    assert(Array.isArray(engine.state.decor) && engine.state.decor.length === 0, 'decor defaults to []');
    assert(engine.state.wheelTokens === 1 && engine.state.sfxVolume === 0.85 && engine.state.bgmVolume === 0.75, 'v2.x fields defaulted safely');
    assert(engine.state.daily && engine.state.daily.missions.length === 3, 'daily commissions initialized');
  });

  test('Bilingual EN/ZH i18n dictionary maintains 100% key parity with zero empty strings', () => {
    /**
     * @param {any} obj
     * @param {string} [prefix]
     * @returns {string[]}
     */
    const flattenKeys = (obj, prefix = '') => {
      /** @type {string[]} */
      let keys = [];
      for (const k of Object.keys(obj)) {
        const full = prefix ? `${prefix}.${k}` : k;
        if (obj[k] && typeof obj[k] === 'object' && !Array.isArray(obj[k])) {
          keys = keys.concat(flattenKeys(obj[k], full));
        } else {
          assert(typeof obj[k] === 'string' && obj[k].length > 0, `non-empty string at ${full}`);
          keys.push(full);
        }
      }
      return keys;
    };
    const enKeys = new Set(flattenKeys(MESSAGES.en));
    const zhKeys = new Set(flattenKeys(MESSAGES.zh));
    for (const k of enKeys) assert(zhKeys.has(k), `missing ZH key: ${k}`);
    for (const k of zhKeys) assert(enKeys.has(k), `missing EN key: ${k}`);
  });

  test('Lucky Wheel gracefully pays generous fallback coins when tray is full or event is already active', () => {
    const engine = new GameEngine({ now: () => 10_000 });
    engine.state.wheelTokens = 2;
    // Fill entire 4x4 board so gift slice cannot drop a box
    for (let i = 0; i < 16; i++) {
      engine.state.board[i] = { id: `f_${i}`, tier: 2, createdAt: i };
    }
    const coins1 = engine.state.coins;
    const rGift = engine.spinLuckyWheel(2); // gift slice
    assert(rGift.spun && (rGift.coins || 0) > 0 && engine.state.coins > coins1, 'full-tray gift spin pays fallback coins');

    // Start an active event so event slice pays fallback coins instead of wasting spin
    engine.triggerCozyEvent('tea_rush');
    const coins2 = engine.state.coins;
    const rEv = engine.spinLuckyWheel(3); // event slice
    assert(rEv.spun && (rEv.coins || 0) > 0 && engine.state.coins > coins2, 'active-event spin pays fallback coins');
  });

  test('Raw JSON save file import/export round-trip works alongside WB2 Base64 save codes', () => {
    const engine1 = new GameEngine({ now: () => 10_000 });
    engine1.state.coins = 7777;
    engine1.state.decor.push('plant');
    const prettyJson = JSON.stringify(JSON.parse(engine1.serialize()), null, 2);
    const engine2 = new GameEngine({ now: () => 12_000 });
    assert(engine2.importSaveCode(prettyJson) === true, 'raw pretty JSON file restores cleanly');
    assert(engine2.state.coins === 7777 && engine2.state.decor.includes('plant'), 'restored exact JSON state');
    assert(engine2.importSaveCode('not-json-at-all') === false, 'rejects invalid file content safely');
  });

  test('Petting on-stage Chef Cat Helper awards tip coins, boosts auto-merge charge & respects cooldown', () => {
    let clock = 50_000;
    const engine = new GameEngine({ now: () => clock });
    assert(engine.petChefHelper().petted === false, 'cannot pet before hiring Cat Helper');
    engine.state.upgrades.autoMerge = 2;
    const coinsBefore = engine.state.coins;
    const p1 = engine.petChefHelper();
    assert(p1.petted === true && (p1.tipCoins || 0) > 0 && engine.state.coins > coinsBefore, 'petting awards purr tip');
    assert(engine.autoMergeTimer > 0, 'petting nudges auto-merge charge forward');
    assert(engine.petChefHelper().petted === false, '1.2s cooldown prevents spam');
    clock += 1500;
    assert(engine.petChefHelper().petted === true, 'petting works again after cooldown');
  });

  test('Number & duration formatting helpers (strict floor vs ceil affordability invariant)', () => {
    assert(formatCoins(999, 'floor') === '999', '999 formatted');
    assert(formatCoins(1250, 'floor') === '1.25K', '1.25K formatted');
    assert(formatCoins(3_400_000, 'floor') === '3.4M', '3.4M formatted');
    assert(formatCoins(964_600, 'floor') === '964.6K', '964,600 floors to 964.6K');
    assert(formatCoins(964_999, 'floor') === '964.9K', '964,999 floors to 964.9K');
    assert(formatCoins(965_000, 'ceil') === '965K', '965,000 ceils to 965K');
    assert(formatCoins(965_001, 'ceil') === '965.1K', '965,001 ceils to 965.1K');
    assert(formatCoins(999_999, 'floor') === '999.9K', '999,999 floors to 999.9K');
    assert(formatCoins(999_999, 'ceil') === '1M', '999,999 ceils cleanly to 1M');

    const pairs = [
      [999, 1000],
      [964_600, 965_400],
      [964_999, 965_000],
      [965_001, 965_002],
      [999_950, 1_000_000],
      [1_582_030, 1_582_031],
    ];
    for (const [coins, cost] of pairs) {
      assert(
        formatCoins(coins, 'floor') !== formatCoins(cost, 'ceil'),
        `misleading display for coins=${coins} vs cost=${cost}`
      );
    }

    assert(formatDuration(3720, 'en') === '1h 2m', 'EN duration formatted');
    assert(formatDuration(3720, 'zh') === '1小时2分钟', 'ZH duration formatted');
  });

  return results;
}
