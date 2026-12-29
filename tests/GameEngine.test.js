// @ts-check
/**
 * Automated unit test suite for Whisker Bakery core GameEngine & i18n.
 * Runs cleanly as native ES Module in tests/test.html (zero external deps).
 */

import { GameEngine } from '../src/core/GameEngine.js';
import { MAX_TIER, OFFLINE_MAX_SEC, OFFLINE_EFFICIENCY, getUpgradeCost } from '../src/core/config.js';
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
    assert(engine.state.board[5]?.tier === 1, 'cell 5 should have tier 1');
    assert(engine.state.board[6]?.tier === 1, 'cell 6 should have tier 1');
    assert(engine.state.orders.length === 1, 'should start with 1 cat order');
    assert(engine.state.orders[0].targetTier === 2, 'first order should want tier 2');
  });

  test('Merge logic: identical tiers merge & unlock highestTier', () => {
    let clock = 10000;
    const engine = new GameEngine({ now: () => clock, rng: () => 0.2 });
    const coinsBefore = engine.state.coins;
    const res = engine.tryMoveOrMerge(5, 6);
    assert(res.action === 'merge', 'action should be merge');
    assert(res.tier === 2, 'new tier should be 2');
    assert(engine.state.board[5] === null, 'source cell should become empty');
    assert(engine.state.board[6]?.tier === 2, 'target cell should hold tier 2');
    assert(engine.state.highestTier === 2, 'highestTier should advance to 2');
    assert(engine.state.coins > coinsBefore, 'merge should award bonus coins');
  });

  test('Merge logic: max tier items swap instead of overflowing', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.board[0] = { id: 'a', tier: MAX_TIER, createdAt: 1 };
    engine.state.board[1] = { id: 'b', tier: MAX_TIER, createdAt: 2 };
    const res = engine.tryMoveOrMerge(0, 1);
    assert(res.action === 'swap', 'max tier items should swap, not merge past MAX_TIER');
    assert(engine.state.board[0]?.id === 'b' && engine.state.board[1]?.id === 'a', 'items swapped');
  });

  test('Move & swap logic work cleanly on empty and mismatched cells', () => {
    const engine = new GameEngine({ now: () => 10000 });
    // Move cell 5 to empty cell 0
    const moveRes = engine.tryMoveOrMerge(5, 0);
    assert(moveRes.action === 'move', 'should move into empty cell');
    assert(engine.state.board[0]?.tier === 1 && engine.state.board[5] === null, 'moved properly');

    // Place tier 3 at cell 1 and swap with cell 0
    engine.state.board[1] = { id: 't3', tier: 3, createdAt: 2 };
    const swapRes = engine.tryMoveOrMerge(0, 1);
    assert(swapRes.action === 'swap', 'different tiers should swap');
    assert(engine.state.board[0]?.tier === 3 && engine.state.board[1]?.tier === 1, 'swapped properly');
  });

  test('Idle economy & upgrade purchases scale income correctly', () => {
    const engine = new GameEngine({ now: () => 10000 });
    const baseRate = engine.getBaseIncomePerSec(); // 2 x Lv.1 = 2/sec
    assert(baseRate === 2, `expected 2/s, got ${baseRate}`);

    const beforeCoins = engine.state.coins;
    engine.tick(1.0);
    assert(Math.abs(engine.state.coins - (beforeCoins + 2)) < 0.001, '1 second tick should earn 2 coins');

    // Insufficient coins rejected
    const failBuy = engine.buyUpgrade('profitMult');
    assert(!failBuy.success, 'should reject purchase with insufficient coins');

    // Grant exact cost and purchase profitMult
    const cost = getUpgradeCost('profitMult', 0);
    engine.state.coins = cost;
    const okBuy = engine.buyUpgrade('profitMult');
    assert(okBuy.success && okBuy.newLevel === 1, 'should buy profitMult level 1');
    assert(engine.state.coins === 0, 'exact coins deducted');
    assert(engine.getBaseIncomePerSec() > baseRate, 'income multiplier should increase rate');
  });

  test('Order delivery awards reward, rejects wrong tier, and triggers Fever at 100%', () => {
    const engine = new GameEngine({ now: () => 10000 });
    const orderId = engine.state.orders[0].id; // wants tier 2

    // Wrong tier rejected
    const bad = engine.deliverOrder(5, orderId); // cell 5 is tier 1
    assert(!bad.success, 'wrong tier must be rejected');

    // Merge 5 -> 6 to create tier 2, then deliver
    engine.tryMoveOrMerge(5, 6);
    const coinsBefore = engine.state.coins;
    const ok = engine.deliverOrder(6, orderId);
    assert(ok.success && (ok.reward || 0) > 0, 'matching tier should deliver order');
    assert(engine.state.board[6] === null, 'delivered dessert removed from board');
    assert(engine.state.coins > coinsBefore, 'coins increased by order reward');
    assert(engine.state.ordersCompleted === 1, 'ordersCompleted incremented');
    assert(engine.state.feverProgress > 0, 'fever progress increased');

    // Push fever over threshold
    engine.state.feverProgress = 90;
    engine.state.board[0] = { id: 'x', tier: 2, createdAt: 1 };
    engine.state.orders = [{ id: 'ord_fever', catVariant: 1, targetTier: 2, baseRewardCoins: 100, arrivedAt: 1 }];
    engine.deliverOrder(0, 'ord_fever');
    assert(engine.state.feverRemainingSec > 0, 'fever mode should activate');
    assert(engine.getTotalMultiplier() >= 2, 'fever should double multiplier');
  });

  test('Cat Auto-Merge helper merges lowest matching pair automatically', () => {
    const engine = new GameEngine({ now: () => 10000 });
    engine.state.upgrades.autoMerge = 1;
    const merged = engine.performAutoMerge();
    assert(merged === true, 'should auto-merge starter Lv.1 pair');
    const items = engine.state.board.filter(Boolean);
    assert(items.length === 1 && items[0]?.tier === 2, 'board should now have single Lv.2');
  });

  test('Offline earnings compute accurately and cap at 8 hours', () => {
    const startMs = 1_000_000;
    const engine = new GameEngine({ now: () => startMs });
    engine.state.lastSavedAt = startMs;
    const rate = engine.getBaseIncomePerSec(); // 2/s

    // 2 hours away
    const twoHours = engine.calculateOfflineEarnings(startMs + 2 * 3600 * 1000);
    const expected2h = Math.floor(rate * 2 * 3600 * OFFLINE_EFFICIENCY);
    assert(twoHours.baseCoins === expected2h, `2h offline expected ${expected2h}, got ${twoHours.baseCoins}`);
    assert(twoHours.doubledCoins === expected2h * 2, 'doubledCoins is 2x baseCoins');
    assert(twoHours.shouldShowModal === true, 'should show modal for 2h away');

    // 24 hours away should clamp to 8 hours
    const dayAway = engine.calculateOfflineEarnings(startMs + 24 * 3600 * 1000);
    const expectedCap = Math.floor(rate * OFFLINE_MAX_SEC * OFFLINE_EFFICIENCY);
    assert(dayAway.elapsedSec === OFFLINE_MAX_SEC, 'elapsedSec clamped to 8h');
    assert(dayAway.baseCoins === expectedCap, 'coins clamped to 8h cap');
  });

  test('Save serialization round-trip and corrupted JSON fallback', () => {
    const engine1 = new GameEngine({ now: () => 50000, initialLocale: 'zh' });
    engine1.tryMoveOrMerge(5, 6);
    engine1.state.coins = 777;
    const raw = engine1.serialize(55000);

    const engine2 = new GameEngine({ now: () => 55000 });
    const loaded = engine2.loadSerialized(raw);
    assert(loaded === true, 'valid save should load');
    assert(engine2.state.coins === 777, 'coins restored');
    assert(engine2.state.highestTier === 2, 'highestTier restored');
    assert(engine2.state.board[6]?.tier === 2, 'board restored');
    assert(engine2.state.locale === 'zh', 'locale restored');

    // Corrupted JSON must not throw and should return false
    const badLoaded = engine2.loadSerialized('{broken json');
    assert(badLoaded === false, 'corrupted JSON returns false safely');
  });

  test('Number & duration formatting helpers', () => {
    assert(formatCoins(999) === '999', '999 formatted');
    assert(formatCoins(1250) === '1.25K', '1.25K formatted');
    assert(formatCoins(3_400_000) === '3.4M', '3.4M formatted');
    assert(formatDuration(3720, 'en') === '1h 2m', 'EN duration formatted');
    assert(formatDuration(3720, 'zh') === '1小时2分钟', 'ZH duration formatted');
  });

  return results;
}
