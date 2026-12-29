// @ts-check
/**
 * HUD Overlay & Modals controller.
 * Manages:
 * - Top status bar (coins, G/s, Fever bar, Boost button, Recipe Book, Locale, Mute, Reset)
 * - Upgrade Shop cards (live affordability & next-level preview)
 * - Recipe Book modal with real procedural Canvas dessert thumbnails
 * - Offline Earnings modal (1x & 2x rewarded boost)
 * - Discovery toast notification
 */

import {
  DESSERTS,
  FEVER_THRESHOLD,
  UPGRADES,
  UPGRADE_KEYS,
  getAutoMergeIntervalSec,
  getOvenIntervalSec,
  getProfitMultiplier,
  getSpawnTier,
  getUpgradeCost,
} from '../core/config.js';
import { formatCoins, formatDuration, t } from '../core/i18n.js';
import { drawDessert } from './ProceduralArt.js';

export class UIOverlay {
  /**
   * @param {import('../core/GameEngine.js').GameEngine} engine
   * @param {import('../platform/PlatformAdapter.js').PlatformAdapter} adapter
   * @param {import('./SoundSynth.js').SoundSynth} sound
   * @param {import('../core/SaveManager.js').SaveManager} saveManager
   */
  constructor(engine, adapter, sound, saveManager) {
    this.engine = engine;
    this.adapter = adapter;
    this.sound = sound;
    this.saveManager = saveManager;

    this._cacheElements();
    this._buildUpgradeCards();
    this._bindInteractions();
    this._bindEngineEvents();
    this.refreshTexts();
    this.updateHUD();
  }

  _cacheElements() {
    const byId = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
    this.elTitle = byId('ui-title');
    this.elSubtitle = byId('ui-subtitle');
    this.elCoins = byId('ui-coins');
    this.elRate = byId('ui-rate');
    this.elFeverFill = byId('ui-fever-fill');
    this.elFeverLabel = byId('ui-fever-label');
    this.elOrdersStat = byId('ui-orders-stat');
    this.elDiscoveredStat = byId('ui-discovered-stat');
    this.elShopTitle = byId('ui-shop-title');
    this.elUpgradesList = byId('ui-upgrades-list');

    this.btnBoost = /** @type {HTMLButtonElement} */ (byId('btn-boost'));
    this.btnRecipes = /** @type {HTMLButtonElement} */ (byId('btn-recipes'));
    this.btnLang = /** @type {HTMLButtonElement} */ (byId('btn-lang'));
    this.btnMute = /** @type {HTMLButtonElement} */ (byId('btn-mute'));
    this.btnReset = /** @type {HTMLButtonElement} */ (byId('btn-reset'));

    this.toastDiscovery = byId('toast-discovery');
    this.toastTitle = byId('toast-discovery-title');
    this.toastName = byId('toast-discovery-name');
    this.toastCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('toast-discovery-canvas'));

    this.modalRecipes = byId('modal-recipes');
    this.modalRecipesTitle = byId('modal-recipes-title');
    this.recipesGrid = byId('recipes-grid');
    this.btnRecipesClose = /** @type {HTMLButtonElement} */ (byId('btn-recipes-close'));

    this.modalOffline = byId('modal-offline');
    this.offlineTitle = byId('offline-title');
    this.offlineDesc = byId('offline-desc');
    this.offlineAmount = byId('offline-amount');
    this.btnOfflineCollect = /** @type {HTMLButtonElement} */ (byId('btn-offline-collect'));
    this.btnOfflineDouble = /** @type {HTMLButtonElement} */ (byId('btn-offline-double'));

    this.modalReset = byId('modal-reset');
    this.resetTitle = byId('reset-title');
    this.resetDesc = byId('reset-desc');
    this.btnResetCancel = /** @type {HTMLButtonElement} */ (byId('btn-reset-cancel'));
    this.btnResetConfirm = /** @type {HTMLButtonElement} */ (byId('btn-reset-confirm'));

    /** @type {Record<string, { card: HTMLElement, name: HTMLElement, desc: HTMLElement, level: HTMLElement, effect: HTMLElement, btn: HTMLButtonElement }>} */
    this.upgradeEls = {};
    this._toastTimer = 0;
  }

  _buildUpgradeCards() {
    this.elUpgradesList.innerHTML = '';
    for (const key of UPGRADE_KEYS) {
      const def = UPGRADES[key];
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-icon">${def.icon}</div>
        <div class="upgrade-info">
          <div class="upgrade-top">
            <span class="upgrade-name"></span>
            <span class="upgrade-level"></span>
          </div>
          <div class="upgrade-desc"></div>
          <div class="upgrade-effect"></div>
        </div>
        <button class="upgrade-buy-btn" type="button"></button>
      `;
      const btn = /** @type {HTMLButtonElement} */ (card.querySelector('.upgrade-buy-btn'));
      btn.addEventListener('click', () => {
        this.sound.unlock();
        const res = this.engine.buyUpgrade(key);
        if (res.success) {
          this.sound.playUpgrade();
          this.saveManager.saveNow();
          this.updateHUD();
        } else {
          this.sound.playError();
        }
      });

      this.upgradeEls[key] = {
        card,
        name: /** @type {HTMLElement} */ (card.querySelector('.upgrade-name')),
        desc: /** @type {HTMLElement} */ (card.querySelector('.upgrade-desc')),
        level: /** @type {HTMLElement} */ (card.querySelector('.upgrade-level')),
        effect: /** @type {HTMLElement} */ (card.querySelector('.upgrade-effect')),
        btn,
      };
      this.elUpgradesList.appendChild(card);
    }
  }

  _bindInteractions() {
    this.btnBoost.addEventListener('click', async () => {
      this.sound.unlock();
      if (this.engine.state.boostRemainingSec > 0 || this.engine.state.boostCooldownSec > 0) return;
      this.adapter.gameplayStop();
      const granted = await this.adapter.showRewardedAd('boost_2x');
      this.adapter.gameplayStart();
      if (granted && this.engine.activateBoost()) {
        this.sound.playFever();
        this.saveManager.saveNow();
        this.updateHUD();
      }
    });

    this.btnRecipes.addEventListener('click', () => {
      this.sound.unlock();
      this.openRecipeBook();
    });
    this.btnRecipesClose.addEventListener('click', () => this.closeModal(this.modalRecipes));

    this.btnLang.addEventListener('click', () => {
      this.sound.unlock();
      const next = this.engine.state.locale === 'zh' ? 'en' : 'zh';
      this.engine.setLocale(next);
      this.saveManager.saveNow();
    });

    this.btnMute.addEventListener('click', () => {
      const nextMuted = !this.engine.state.muted;
      this.engine.setMuted(nextMuted);
      this.sound.setMuted(nextMuted);
      if (!nextMuted) this.sound.playOvenTap();
      this.saveManager.saveNow();
      this.updateHUD();
    });

    this.btnReset.addEventListener('click', () => {
      this.sound.unlock();
      this.openModal(this.modalReset);
    });
    this.btnResetCancel.addEventListener('click', () => this.closeModal(this.modalReset));
    this.btnResetConfirm.addEventListener('click', () => {
      this.engine.reset();
      this.saveManager.saveNow();
      this.closeModal(this.modalReset);
      this.updateHUD();
    });

    this.btnOfflineCollect.addEventListener('click', () => {
      this.sound.unlock();
      this.engine.claimOfflineEarnings(false);
      this.sound.playOrderDelivered();
      this.saveManager.saveNow();
      this.closeModal(this.modalOffline);
      this.updateHUD();
    });

    this.btnOfflineDouble.addEventListener('click', async () => {
      this.sound.unlock();
      const granted = await this.adapter.showRewardedAd('offline_2x');
      this.engine.claimOfflineEarnings(Boolean(granted));
      this.sound.playDiscovery();
      this.saveManager.saveNow();
      this.closeModal(this.modalOffline);
      this.updateHUD();
    });

    // Click backdrop to close modals (except offline earnings)
    for (const modal of [this.modalRecipes, this.modalReset]) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeModal(modal);
      });
    }
  }

  _bindEngineEvents() {
    this.engine.on('localeChanged', () => {
      this.refreshTexts();
      this.updateHUD();
    });
    this.engine.on('newDiscovery', ({ tier, dessert }) => {
      this.sound.playDiscovery();
      this.adapter.happyTime();
      this.showDiscoveryToast(tier, dessert);
    });
    this.engine.on('merge', ({ tier, combo }) => {
      this.sound.playMerge(tier, combo);
      this.saveManager.markDirty();
    });
    this.engine.on('spawn', () => {
      this.sound.playSpawn();
    });
    this.engine.on('orderDelivered', () => {
      this.sound.playOrderDelivered();
      this.saveManager.saveNow();
    });
    this.engine.on('feverStart', () => {
      this.sound.playFever();
      this.adapter.happyTime();
    });
  }

  /**
   * @param {HTMLElement} modalEl
   */
  openModal(modalEl) {
    modalEl.classList.remove('hidden');
    this.adapter.gameplayStop();
  }

  /**
   * @param {HTMLElement} modalEl
   */
  closeModal(modalEl) {
    modalEl.classList.add('hidden');
    this.adapter.gameplayStart();
  }

  /**
   * Show offline earnings dialog if away long enough.
   * @param {{ elapsedSec: number, baseCoins: number, doubledCoins: number, shouldShowModal: boolean }} summary
   */
  showOfflineModal(summary) {
    if (!summary.shouldShowModal) return;
    const loc = this.engine.state.locale;
    this.offlineTitle.textContent = t(loc, 'offlineTitle');
    this.offlineDesc.textContent = t(loc, 'offlineDesc', {
      time: formatDuration(summary.elapsedSec, loc),
    });
    this.offlineAmount.innerHTML = `<span class="coin-badge" aria-hidden="true">G</span> +${formatCoins(summary.baseCoins)}`;
    this.btnOfflineCollect.textContent = t(loc, 'collect');
    this.btnOfflineDouble.textContent = `${t(loc, 'collectDouble')} (+${formatCoins(summary.doubledCoins)})`;
    this.openModal(this.modalOffline);
  }

  openRecipeBook() {
    const loc = this.engine.state.locale;
    this.modalRecipesTitle.textContent = `📖 ${t(loc, 'recipeBook')} (${this.engine.state.highestTier}/${DESSERTS.length})`;
    this.btnRecipesClose.textContent = t(loc, 'close');
    this.recipesGrid.innerHTML = '';

    for (const d of DESSERTS) {
      const unlocked = d.tier <= this.engine.state.highestTier;
      const itemEl = document.createElement('div');
      itemEl.className = `recipe-item ${unlocked ? 'unlocked' : 'locked'}`;

      const cv = document.createElement('canvas');
      cv.width = 112;
      cv.height = 112;
      cv.className = 'recipe-thumb';
      const ctx = cv.getContext('2d');
      if (ctx) {
        drawDessert(ctx, d.tier, 56, 56, 38, { showBadge: unlocked, silhouette: !unlocked });
      }

      const nameEl = document.createElement('div');
      nameEl.className = 'recipe-name';
      nameEl.textContent = unlocked ? (loc === 'zh' ? d.zh : d.en) : `Lv.${d.tier} ???`;

      const rateEl = document.createElement('div');
      rateEl.className = 'recipe-rate';
      rateEl.textContent = unlocked
        ? `${formatCoins(d.incomePerSec)}${t(loc, 'perSec')}`
        : t(loc, 'locked');

      itemEl.appendChild(cv);
      itemEl.appendChild(nameEl);
      itemEl.appendChild(rateEl);
      this.recipesGrid.appendChild(itemEl);
    }

    this.openModal(this.modalRecipes);
  }

  /**
   * @param {number} tier
   * @param {typeof DESSERTS[number]} dessert
   */
  showDiscoveryToast(tier, dessert) {
    const loc = this.engine.state.locale;
    this.toastTitle.textContent = `✨ ${t(loc, 'newDiscovery')}`;
    this.toastName.textContent = `Lv.${tier} ${loc === 'zh' ? dessert.zh : dessert.en}`;
    const ctx = this.toastCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.toastCanvas.width, this.toastCanvas.height);
      drawDessert(ctx, tier, 36, 36, 26, { showBadge: true });
    }
    this.toastDiscovery.classList.remove('hidden');
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this.toastDiscovery.classList.add('hidden');
    }, 3200);
  }

  refreshTexts() {
    const loc = this.engine.state.locale;
    document.title = `${t(loc, 'gameTitle')} — ${t(loc, 'subtitle')}`;
    this.elTitle.textContent = `🐱 ${t(loc, 'gameTitle')}`;
    this.elSubtitle.textContent = t(loc, 'subtitle');
    this.elShopTitle.textContent = `🏪 ${t(loc, 'shopTitle')}`;
    this.btnRecipes.textContent = `📖 ${t(loc, 'recipeBook')}`;
    this.btnLang.textContent = loc === 'zh' ? 'EN' : '中文';
    this.btnReset.textContent = `↺ ${t(loc, 'resetSave')}`;

    this.resetTitle.textContent = t(loc, 'resetConfirmTitle');
    this.resetDesc.textContent = t(loc, 'resetConfirmDesc');
    this.btnResetCancel.textContent = t(loc, 'cancel');
    this.btnResetConfirm.textContent = t(loc, 'confirmReset');
  }

  /**
   * Update live numeric HUD counters and upgrade button states.
   */
  updateHUD() {
    const st = this.engine.state;
    const loc = st.locale;

    this.elCoins.textContent = formatCoins(st.coins);
    this.elRate.textContent = `+${formatCoins(this.engine.getLiveIncomePerSec())}${t(loc, 'perSec')}`;
    this.elOrdersStat.textContent = `${t(loc, 'ordersDone')}: ${st.ordersCompleted}`;
    this.elDiscoveredStat.textContent = `${t(loc, 'discovered')}: ${st.highestTier}/${DESSERTS.length}`;
    this.btnMute.textContent = st.muted ? '🔇' : '🔊';

    // Fever progress bar
    if (st.feverRemainingSec > 0) {
      const pct = Math.min(100, (st.feverRemainingSec / 20) * 100);
      this.elFeverFill.style.width = `${pct}%`;
      this.elFeverFill.classList.add('active');
      this.elFeverLabel.textContent = `🔥 ${t(loc, 'feverActive')} (${Math.ceil(st.feverRemainingSec)}s)`;
    } else {
      const pct = Math.min(100, (st.feverProgress / FEVER_THRESHOLD) * 100);
      this.elFeverFill.style.width = `${pct}%`;
      this.elFeverFill.classList.remove('active');
      this.elFeverLabel.textContent = `${t(loc, 'fever')} ${Math.floor(pct)}%`;
    }

    // 2x Boost button state
    if (st.boostRemainingSec > 0) {
      this.btnBoost.disabled = true;
      this.btnBoost.className = 'pill-btn boost-btn active';
      this.btnBoost.textContent = `⚡ ${t(loc, 'boostActive')} ${Math.ceil(st.boostRemainingSec)}s`;
    } else if (st.boostCooldownSec > 0) {
      this.btnBoost.disabled = true;
      this.btnBoost.className = 'pill-btn boost-btn cooldown';
      this.btnBoost.textContent = `⏳ ${t(loc, 'boostCooldown')} ${Math.ceil(st.boostCooldownSec)}s`;
    } else {
      this.btnBoost.disabled = false;
      this.btnBoost.className = 'pill-btn boost-btn ready';
      this.btnBoost.textContent = `⚡ ${t(loc, 'boostReady')}`;
    }

    // Upgrade cards
    for (const key of UPGRADE_KEYS) {
      const def = UPGRADES[key];
      const level = st.upgrades[key];
      const isMax = level >= def.maxLevel;
      const cost = getUpgradeCost(key, level);
      const canAfford = !isMax && st.coins >= cost;
      const els = this.upgradeEls[key];

      els.name.textContent = t(loc, `upgrades.${key}.name`);
      els.desc.textContent = t(loc, `upgrades.${key}.desc`);
      els.level.textContent = `Lv.${level}/${def.maxLevel}`;

      // Current effect label
      if (key === 'ovenSpeed') {
        els.effect.textContent = t(loc, 'upgrades.ovenSpeed.effect', { v: getOvenIntervalSec(level) });
      } else if (key === 'baseTier') {
        els.effect.textContent = t(loc, 'upgrades.baseTier.effect', { v: getSpawnTier(level) });
      } else if (key === 'autoMerge') {
        els.effect.textContent = level === 0
          ? t(loc, 'upgrades.autoMerge.effectOff')
          : t(loc, 'upgrades.autoMerge.effect', { v: getAutoMergeIntervalSec(level) });
      } else if (key === 'profitMult') {
        els.effect.textContent = t(loc, 'upgrades.profitMult.effect', { v: getProfitMultiplier(level).toFixed(2) });
      }

      if (isMax) {
        els.btn.disabled = true;
        els.btn.textContent = t(loc, 'maxLevel');
        els.card.classList.remove('affordable');
      } else {
        els.btn.disabled = !canAfford;
        els.btn.innerHTML = `<span class="coin-badge sm" aria-hidden="true">G</span><span>${formatCoins(cost)}</span>`;
        els.card.classList.toggle('affordable', canAfford);
      }
    }
  }
}
