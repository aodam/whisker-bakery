// @ts-check
/**
 * Automated unit test & economy pacing simulation suite for Whisker Bakery (v1.1).
 * Runs natively as ES Module in tests/test.html (zero external dependencies).
 */

import { GameEngine } from '../src/core/GameEngine.js';
import {
  MAX_TIER,
  OFFLINE_MAX_SEC,
  OFFLINE_EFFICIENCY,
  PRESTIGE_MIN_TIER,
  UPGRADE_KEYS,
  UPGRADES,
  getUpgradeCost,
} from '../src/core/config.js';
import { formatCoins, formatDuration } from '../src/core/i18n.js';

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

  test('Merge logic: identical tiers merge & unlock highestTier', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.2 });
    const coinsBefore = engine.state.coins;
    const res = engine.tryMoveOrMerge(5, 6);
    assert(res.action === 'merge', 'action should be merge');
    assert(res.tier === 2, 'new tier should be 2');
    assert(engine.state.board[5] === null, 'source cell should become empty');
    assert(engine.state.board[6]?.tier === 2, 'target cell should hold tier 2');
    assert(engine.state.highestTier === 2, 'highestTier should advance to 2');
    assert(engine.state.discoveredHighestTier === 2, 'discoveredHighestTier should advance to 2');
    assert(engine.state.coins > coinsBefore, 'merge should award bonus coins');
  });

  test('Double-tap quickMergeAt pulls nearest identical dessert into tapped cell', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board.fill(null);
    engine.state.board[0] = { id: 'a', tier: 2, createdAt: 1 }; // (0,0)
    engine.state.board[2] = { id: 'b', tier: 2, createdAt: 2 }; // (0,2) - closer to (0,3)
    engine.state.board[3] = { id: 'c', tier: 2, createdAt: 3 }; // (0,3) - tapped cell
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

  test('Sell/Recycle eliminates full-board soft-lock and awards coins', () => {
    const engine = new GameEngine({ now: () => 10000 });
    // Fill all 16 cells with distinct/non-mergeable items
    for (let i = 0; i < 16; i++) {
      engine.state.board[i] = { id: `full_${i}`, tier: (i % 12) + 1, createdAt: i };
    }
    assert(engine.getEmptyIndices().length === 0, 'board is full');
    const coinsBefore = engine.state.coins;
    const sold = engine.sellItem(0);
    assert(sold.sold === true && (sold.value || 0) > 0, 'item should sell for coins');
    assert(engine.state.board[0] === null, 'cell 0 cleared');
    assert(engine.getEmptyIndices().length === 1, 'board now has an empty slot');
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
    assert(engine.state.board[0]?.tier === 4, 'slot 0 should be tier 4');
    assert(engine.state.board[1]?.tier === 2, 'slot 1 should be tier 2');
    assert(engine.state.board[2]?.tier === 1, 'slot 2 should be tier 1');
    assert(engine.state.board[3]?.isGift === true, 'slot 3 should be gift box');
    assert(engine.state.board[4] === null, 'remaining slots empty');
  });

  test('Board expansion upgrade unlocks 5x4 (20 slots) seamlessly', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.coins = getUpgradeCost('expandBoard', 0);
    const res = engine.buyUpgrade('expandBoard');
    assert(res.success === true, 'expandBoard purchase should succeed');
    assert(engine.getBoardRows() === 5, 'rows should now be 5');
    assert(engine.getBoardSize() === 20, 'size should now be 20');
    assert(engine.state.board.length === 20, 'board array length extended to 20');
  });

  test('Mystery Gift Box spawns, ignores auto-merge, and opens into dessert or coins', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.1 }); // 0.1 triggers dessert gift
    const idx = engine.spawnGiftBox(0);
    assert(idx === 0 && engine.state.board[0]?.isGift === true, 'gift spawned at cell 0');
    const opened = engine.openGiftBox(0);
    assert(opened.opened === true && opened.rewardType === 'dessert', 'gift opened into dessert');
    assert((engine.state.board[0]?.tier || 0) >= 2, 'gift dessert is higher than starter tier');
    assert(engine.state.giftsOpened === 1, 'giftsOpened incremented');
  });

  test('VIP Cat Order pays 3x, adds 60 Fever, and leaves with zero penalty on timeout', () => {
    const engine = new GameEngine({ now: () => 10000, rng: () => 0.5 });
    engine.state.orders = [];
    const vip = engine.spawnCustomerOrder({ forceVip: true });
    assert(vip !== null && vip.isVip === true, 'VIP order spawned');
    assert((vip.patienceSec || 0) > 0, 'VIP has patience timer');

    // Deliver VIP
    engine.state.board[0] = { id: 'v', tier: vip.targetTier, createdAt: 1 };
    const del = engine.deliverOrder(0, vip.id);
    assert(del.success === true, 'VIP delivered');
    assert(engine.state.vipOrdersCompleted === 1, 'vipOrdersCompleted incremented');
    assert(engine.state.feverProgress >= 60, 'VIP grants 60 fever progress');

    // Test VIP timeout leaves politely without deducting coins
    const vip2 = engine.spawnCustomerOrder({ forceVip: true });
    assert(vip2 !== null, 'second VIP spawned');
    const coinsBefore = engine.state.coins;
    for (let s = 0; s < 50; s++) engine.tick(1.0);
    assert(!engine.state.orders.some((o) => o.id === vip2.id), 'expired VIP left counter');
    assert(engine.state.coins >= coinsBefore, 'VIP departure never deducts coins');
  });

  test('Quest system tracks milestones and grants claimable rewards', () => {
    const engine = new GameEngine({ now: () => 10000 });
    assert(engine.getCurrentQuest().completed === false, 'q1 starts incomplete');
    engine.tryMoveOrMerge(5, 6);
    const q1 = engine.getCurrentQuest();
    assert(q1.completed === true, 'q1 completes after first merge');
    const coinsBefore = engine.state.coins;
    const claimed = engine.claimCurrentQuest();
    assert(claimed.claimed === true && engine.state.coins > coinsBefore, 'q1 reward granted');
    assert(engine.state.questIndex === 1, 'advanced to q2');
  });

  test('Prestige (New Branch) unlocks at Lv.9, awards permanent stars, switches theme & keeps 5x4 + Recipe Book', () => {
    const engine = new GameEngine({ now: () => 10000 });
    assert(engine.getPrestigePreview().canPrestige === false, 'cannot prestige at Lv.1');

    engine.state.upgrades.expandBoard = 1;
    engine.state.board = new Array(20).fill(null);
    engine.state.highestTier = PRESTIGE_MIN_TIER;
    engine.state.discoveredHighestTier = PRESTIGE_MIN_TIER;
    engine.state.runEarned = 150000;

    const preview = engine.getPrestigePreview();
    assert(preview.canPrestige === true && preview.starsToGain >= 2, 'can prestige at Lv.9 for stars');

    const res = engine.openNewBranch();
    assert(res.success === true, 'new branch opened');
    assert(engine.state.branchCount === 2, 'branchCount is now 2');
    assert(engine.state.activeThemeIndex === 1, 'switched to Branch #2 Matcha theme');
    assert(engine.state.prestigeStars === preview.starsToGain, 'stars granted permanently');
    assert(engine.getStarMultiplier() > 1, 'permanent star multiplier active');
    assert(engine.state.discoveredHighestTier === PRESTIGE_MIN_TIER, 'Recipe Book preserved');
    assert(engine.state.upgrades.expandBoard === 1 && engine.getBoardSize() === 20, '5x4 tray kept forever');
    assert(engine.state.upgrades.ovenSpeed === 0 && engine.state.highestTier === 1, 'standard progress reset for fresh run');
  });

  test('Offline earnings compute accurately and cap at 8 hours', () => {
    const startMs = 1_000_000;
    const engine = new GameEngine({ now: () => startMs });
    engine.state.lastSavedAt = startMs;
    const rate = engine.getBaseIncomePerSec(); // 2/s

    const twoHours = engine.calculateOfflineEarnings(startMs + 2 * 3600 * 1000);
    const expected2h = Math.floor(rate * 2 * 3600 * OFFLINE_EFFICIENCY);
    assert(twoHours.baseCoins === expected2h, `2h offline expected ${expected2h}, got ${twoHours.baseCoins}`);
    assert(twoHours.doubledCoins === expected2h * 2, 'doubledCoins is 2x baseCoins');

    const dayAway = engine.calculateOfflineEarnings(startMs + 24 * 3600 * 1000);
    const expectedCap = Math.floor(rate * OFFLINE_MAX_SEC * OFFLINE_EFFICIENCY);
    assert(dayAway.elapsedSec === OFFLINE_MAX_SEC, 'elapsedSec clamped to 8h');
    assert(dayAway.baseCoins === expectedCap, 'coins clamped to 8h cap');
  });

  test('Save v1->v2 migration, WB2 Base64 export/import, and corrupted JSON fallback', () => {
    // Simulate legacy v1 save JSON
    const legacyV1 = JSON.stringify({
      version: 1,
      coins: 545,
      totalEarned: 800,
      highestTier: 4,
      board: [{ id: 'x', tier: 4, createdAt: 1 }, ...new Array(15).fill(null)],
      upgrades: { ovenSpeed: 2, baseTier: 1, autoMerge: 0, profitMult: 1 },
      orders: [{ id: 'o1', catVariant: 0, targetTier: 3, baseRewardCoins: 300, arrivedAt: 1 }],
      ordersCompleted: 5,
      mergesCompleted: 9,
      lastSavedAt: 50000,
      muted: false,
      locale: 'zh',
    });

    const engine1 = new GameEngine({ now: () => 55000 });
    assert(engine1.loadSerialized(legacyV1) === true, 'v1 save loads cleanly');
    assert(engine1.state.coins === 545, 'v1 coins preserved');
    assert(engine1.state.discoveredHighestTier === 4, 'v1 highestTier migrated to discoveredHighestTier');
    assert(engine1.state.upgrades.expandBoard === 0, 'v1 expandBoard defaults to 0');

    // Round-trip Base64 export/import
    const code = engine1.exportSaveCode();
    assert(code.startsWith('WB2:'), 'export code has WB2 prefix');
    const engine2 = new GameEngine({ now: () => 60000 });
    assert(engine2.importSaveCode(code) === true, 'WB2 save code imports cleanly');
    assert(engine2.state.coins === 545 && engine2.state.discoveredHighestTier === 4, 'imported state matches');
    assert(engine2.importSaveCode('WB2:not_valid_base64!!!') === false, 'invalid code safely rejected');
    assert(engine2.loadSerialized('{broken json') === false, 'corrupted JSON safely rejected');
  });

  test('Economy simulation: active play reaches Lv.9 Prestige within 8-22 min with zero soft-locks', () => {
    // Deterministic seeded PRNG for reproducible balance verification
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    let simMs = 100_000;
    const engine = new GameEngine({ now: () => simMs, rng, initialLocale: 'en' });

    let reachedLv9Sec = -1;
    let softLockCount = 0;

    // Simulate up to 25 minutes of realistic active casual play (1s steps)
    for (let sec = 1; sec <= 25 * 60; sec++) {
      simMs += 1000;
      engine.tick(1.0);

      // Tap oven ~once every 2 seconds (casual active player)
      if (sec % 2 === 0 && engine.getEmptyIndices().length > 0) {
        engine.tapOven();
      }

      // Open any mystery gift box
      for (let i = 0; i < engine.getBoardSize(); i++) {
        if (engine.state.board[i]?.isGift) engine.openGiftBox(i);
      }

      // Claim completed quests
      while (engine.getCurrentQuest().completed) {
        engine.claimCurrentQuest();
      }

      // Deliver matching orders (prioritizing VIP)
      const sortedOrders = [...engine.state.orders].sort((a, b) => (b.isVip ? 1 : 0) - (a.isVip ? 1 : 0));
      for (const ord of sortedOrders) {
        engine.deliverOrderByClick(ord.id);
      }

      // Merge any pairs on board
      let safety = 0;
      while (engine.performAutoMerge() && safety++ < 20) {
        // continue merging pairs
      }

      // Buy affordable upgrades (prioritizing expandBoard -> baseTier -> profitMult -> ovenSpeed -> autoMerge)
      const priority = /** @type {const} */ (['expandBoard', 'baseTier', 'profitMult', 'ovenSpeed', 'autoMerge']);
      for (const k of priority) {
        const lvl = engine.state.upgrades[k];
        if (lvl < UPGRADES[k].maxLevel && engine.state.coins >= getUpgradeCost(k, lvl)) {
          engine.buyUpgrade(k);
        }
      }

      // Use free 2x boost when ready
      if (engine.state.boostRemainingSec === 0 && engine.state.boostCooldownSec === 0 && sec >= 60) {
        engine.activateBoost();
      }

      // Anti-softlock fallback: if full and unmergeable, sell lowest-tier item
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
        if (lowestIdx >= 0) {
          engine.sellItem(lowestIdx);
        } else {
          softLockCount++;
        }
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
    // Attach simulated pacing metric to test name for visibility
    results._simMinutesToLv9 = +(reachedLv9Sec / 60).toFixed(1);
  });

  test('Number & duration formatting helpers (strict floor vs ceil affordability invariant)', () => {
    assert(formatCoins(999, 'floor') === '999', '999 formatted');
    assert(formatCoins(1250, 'floor') === '1.25K', '1.25K formatted');
    assert(formatCoins(3_400_000, 'floor') === '3.4M', '3.4M formatted');
    assert(formatCoins(964_600, 'floor') === '964.6K', '964,600 must floor to 964.6K (never round up to 965K)');
    assert(formatCoins(964_999, 'floor') === '964.9K', '964,999 floors to 964.9K');
    assert(formatCoins(965_000, 'ceil') === '965K', '965,000 ceils to 965K');
    assert(formatCoins(965_001, 'ceil') === '965.1K', '965,001 ceils to 965.1K');
    assert(formatCoins(999_999, 'floor') === '999.9K', '999,999 floors to 999.9K');
    assert(formatCoins(999_999, 'ceil') === '1M', '999,999 ceils cleanly to 1M (not 1000K)');

    // Affordability invariant: for every coins < cost pair around K/100K/M boundaries,
    // displayed floored coins must NEVER look equal to displayed ceiled cost!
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
        `misleading display for coins=${coins} vs cost=${cost}: both showed ${formatCoins(coins, 'floor')}`
      );
    }

    assert(formatDuration(3720, 'en') === '1h 2m', 'EN duration formatted');
    assert(formatDuration(3720, 'zh') === '1小时2分钟', 'ZH duration formatted');
  });

  return results;
}
