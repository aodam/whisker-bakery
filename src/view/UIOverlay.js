// @ts-check
/**
 * HUD Overlay & Modals controller (v1.2).
 * - Zero innerHTML thrashing in updateHUD() (dirty-checked textContent only!)
 * - Upgrade current -> next diff previews + Cat Helper Pause/Resume inline toggle
 * - 3-Tab Bakery Archive modal (Recipes | Star Talents | Career Stats)
 * - Golden badge when unspent Talent Points are available
 * - Prestige modal, Save Export/Import, Offline Earnings & Mobile zero-scroll drawer
 */

import {
  ACHIEVEMENT_BONUS_PER_BADGE,
  BAKERY_DECOR,
  BRANCH_TALENTS,
  BRANCH_THEMES,
  CAT_VARIANTS,
  DESSERTS,
  FEVER_THRESHOLD,
  TALENT_KEYS,
  UPGRADES,
  UPGRADE_KEYS,
  getAutoMergeIntervalSec,
  getDessert,
  getOvenIntervalSec,
  getProfitMultiplier,
  getSellValue,
  getSpawnTier,
  getUpgradeCost,
} from '../core/config.js';
import { formatCoins, formatDuration, t } from '../core/i18n.js';
import { drawCatCustomer, drawDessert } from './ProceduralArt.js';
import { generateBakeryCardPng } from './ShareCardGenerator.js';
import { WheelRenderer } from './WheelRenderer.js';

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
    /** @type {'recipes' | 'daily' | 'cats' | 'talents' | 'badges' | 'stats'} */
    this._activeArchiveTab = 'recipes';
    this._selectedRecipeTier = 1;
    /** @type {'1x' | 'max'} */
    this._buyMode = '1x';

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
    this.elBranchBadge = byId('ui-branch-badge');
    this.elCoins = byId('ui-coins');
    this.elRate = byId('ui-rate');
    this.elFeverFill = byId('ui-fever-fill');
    this.elFeverLabel = byId('ui-fever-label');
    this.elOrdersStat = byId('ui-orders-stat');
    this.elDiscoveredStat = byId('ui-discovered-stat');
    this.elShopTitle = byId('ui-shop-title');
    this.elUpgradesList = byId('ui-upgrades-list');

    // Quest bar
    this.elQuestBar = byId('quest-bar');
    this.elQuestText = byId('quest-text');
    this.elQuestProgress = byId('quest-progress');
    this.btnQuestClaim = /** @type {HTMLButtonElement} */ (byId('btn-quest-claim'));
    this.elQuestClaimLabel = byId('quest-claim-label');
    this.elQuestClaimCost = byId('quest-claim-cost');
    this.btnWheelQuick = /** @type {HTMLButtonElement} */ (byId('btn-wheel-quick'));
    this.elWheelQuickCount = byId('wheel-quick-count');

    // Header actions
    this.btnBoost = /** @type {HTMLButtonElement} */ (byId('btn-boost'));
    this.btnRecipes = /** @type {HTMLButtonElement} */ (byId('btn-recipes'));
    this.elRecipesLabel = byId('btn-recipes-label');
    this.elRecipesTalentBadge = byId('recipes-talent-badge');
    this.btnLang = /** @type {HTMLButtonElement} */ (byId('btn-lang'));
    this.btnBgm = /** @type {HTMLButtonElement} */ (byId('btn-bgm'));
    this.btnMute = /** @type {HTMLButtonElement} */ (byId('btn-mute'));

    // Side panel & Mobile drawer
    this.sidePanel = byId('side-panel');
    this.drawerBackdrop = byId('drawer-backdrop');
    this.btnBuyMode = /** @type {HTMLButtonElement} */ (byId('btn-buy-mode'));
    this.btnDrawerClose = /** @type {HTMLButtonElement} */ (byId('btn-drawer-close'));
    this.btnPrestige = /** @type {HTMLButtonElement} */ (byId('btn-prestige'));
    this.btnData = /** @type {HTMLButtonElement} */ (byId('btn-data'));

    // Mobile bottom dock
    this.btnMobileUpgrades = /** @type {HTMLButtonElement} */ (byId('btn-mobile-upgrades'));
    this.elMobileUpgradeBadge = byId('mobile-upgrade-badge');
    this.btnMobileBranch = /** @type {HTMLButtonElement} */ (byId('btn-mobile-branch'));
    this.btnMobileData = /** @type {HTMLButtonElement} */ (byId('btn-mobile-data'));

    // Discovery / Badge Toast
    this.toastDiscovery = byId('toast-discovery');
    this.toastTitle = byId('toast-discovery-title');
    this.toastName = byId('toast-discovery-name');
    this.toastCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('toast-discovery-canvas'));
    this.toastIcon = byId('toast-discovery-icon');

    // 5-Tab Bakery Archive modal
    this.modalRecipes = byId('modal-recipes');
    this.btnRecipesClose = /** @type {HTMLButtonElement} */ (byId('btn-recipes-close'));
    this.tabRecipes = /** @type {HTMLButtonElement} */ (byId('tab-recipes'));
    this.tabDaily = /** @type {HTMLButtonElement} */ (byId('tab-daily'));
    this.elTabDailyLabel = byId('tab-daily-label');
    this.elTabDailyBadge = byId('tab-daily-badge');
    this.tabCats = /** @type {HTMLButtonElement} */ (byId('tab-cats'));
    this.tabTalents = /** @type {HTMLButtonElement} */ (byId('tab-talents'));
    this.elTabTalentsLabel = byId('tab-talents-label');
    this.elTabTalentsBadge = byId('tab-talents-badge');
    this.tabBadges = /** @type {HTMLButtonElement} */ (byId('tab-badges'));
    this.tabStats = /** @type {HTMLButtonElement} */ (byId('tab-stats'));
    this.panelRecipes = byId('panel-recipes');
    this.panelDaily = byId('panel-daily');
    this.panelCats = byId('panel-cats');
    this.panelTalents = byId('panel-talents');
    this.panelBadges = byId('panel-badges');
    this.panelStats = byId('panel-stats');
    this.elDailyCheckInTitle = byId('daily-checkin-title');
    this.elDailyStreakLabel = byId('daily-streak-label');
    this.btnDailyCheckIn = /** @type {HTMLButtonElement} */ (byId('btn-daily-checkin'));
    this.elDailyDaysGrid = byId('daily-days-grid');
    this.elDailyMissionsTitle = byId('daily-missions-title');
    this.elDailyMissionsList = byId('daily-missions-list');
    this.elDailyAllBonus = byId('daily-all-bonus');
    this.elDailyBonusTitle = byId('daily-bonus-title');
    this.elDailyBonusDesc = byId('daily-bonus-desc');
    this.btnDailyBonus = /** @type {HTMLButtonElement} */ (byId('btn-daily-bonus'));
    this.elDailyWheelTitle = byId('daily-wheel-title');
    this.elDailyWheelSub = byId('daily-wheel-sub');
    this.btnOpenWheelDaily = /** @type {HTMLButtonElement} */ (byId('btn-open-wheel-daily'));

    // Lucky Paw Pastry Wheel modal
    this.modalWheel = byId('modal-wheel');
    this.elWheelTitle = byId('wheel-title');
    this.btnWheelClose = /** @type {HTMLButtonElement} */ (byId('btn-wheel-close'));
    this.elWheelTokensLabel = byId('wheel-tokens-label');
    this.elWheelResult = byId('wheel-result');
    this.btnWheelSpin = /** @type {HTMLButtonElement} */ (byId('btn-wheel-spin'));
    const wheelCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('wheel-canvas'));
    this.wheelRenderer = new WheelRenderer(wheelCanvas, {
      onPegTick: () => this.sound.playWheelTick(),
    });
    this.recipesGrid = byId('recipes-grid');
    this.elRecipeProgressText = byId('recipe-progress-text');
    this.elRecipeProgressFill = byId('recipe-progress-fill');
    this.elRecipeDetailCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('recipe-detail-canvas'));
    this.elRecipeDetailTitle = byId('recipe-detail-title');
    this.elRecipeDetailLore = byId('recipe-detail-lore');
    this.elRecipeDetailMeta = byId('recipe-detail-meta');
    this.elCatsNote = byId('cats-note');
    this.elCatsList = byId('cats-list');
    this.elWardrobeTitle = byId('wardrobe-title');
    this.elWardrobeHint = byId('wardrobe-hint');
    this.elWardrobeGrid = byId('wardrobe-grid');
    this.elTalentsHeader = byId('talents-header');
    this.elTalentsNote = byId('talents-note');
    this.btnTalentsRespec = /** @type {HTMLButtonElement} */ (byId('btn-talents-respec'));
    this.elTalentsList = byId('talents-list');
    this.elDecorTitle = byId('decor-title');
    this.elDecorHint = byId('decor-hint');
    this.elDecorGrid = byId('decor-grid');
    this.elBadgesHeader = byId('badges-header');
    this.elBadgesNote = byId('badges-note');
    this.elBadgesGrid = byId('badges-grid');
    this.elStatsGrid = byId('stats-grid');
    this.btnShareCard = /** @type {HTMLButtonElement} */ (byId('btn-share-card'));
    this.elShareCardStatus = byId('share-card-status');
    this.imgShareCardPreview = /** @type {HTMLImageElement} */ (document.getElementById('share-card-preview'));
    this.elStatsShortcutsTitle = byId('stats-shortcuts-title');
    this.elStatsShortcutsDesc = byId('stats-shortcuts-desc');

    // Prestige modal
    this.modalPrestige = byId('modal-prestige');
    this.prestigeTitle = byId('prestige-title');
    this.prestigeDesc = byId('prestige-desc');
    this.prestigeGain = byId('prestige-gain');
    this.prestigeSwatch = byId('prestige-swatch');
    this.btnPrestigeCancel = /** @type {HTMLButtonElement} */ (byId('btn-prestige-cancel'));
    this.btnPrestigeConfirm = /** @type {HTMLButtonElement} */ (byId('btn-prestige-confirm'));

    // Save Export/Import & Settings modal (+ Audio Volume Mixer)
    this.modalData = byId('modal-data');
    this.dataTitle = byId('data-title');
    this.btnDataClose = /** @type {HTMLButtonElement} */ (byId('btn-data-close'));
    this.elAudioMixerTitle = byId('audio-mixer-title');
    this.elSfxVolLabel = byId('sfx-vol-label');
    this.elBgmVolLabel = byId('bgm-vol-label');
    this.inputSfxVol = /** @type {HTMLInputElement} */ (document.getElementById('input-sfx-vol'));
    this.inputBgmVol = /** @type {HTMLInputElement} */ (document.getElementById('input-bgm-vol'));
    this.elSfxVolVal = byId('sfx-vol-val');
    this.elBgmVolVal = byId('bgm-vol-val');
    this.btnExportSave = /** @type {HTMLButtonElement} */ (byId('btn-export-save'));
    this.btnDownloadJson = /** @type {HTMLButtonElement} */ (byId('btn-download-json'));
    this.btnUploadJson = /** @type {HTMLButtonElement} */ (byId('btn-upload-json'));
    this.inputUploadJson = /** @type {HTMLInputElement} */ (document.getElementById('input-upload-json'));
    this.inputImportSave = /** @type {HTMLTextAreaElement} */ (document.getElementById('input-import-save'));
    this.btnImportSave = /** @type {HTMLButtonElement} */ (byId('btn-import-save'));
    this.elDataStatus = byId('data-status');
    this.btnOpenReset = /** @type {HTMLButtonElement} */ (byId('btn-open-reset'));

    // Live Income Multiplier Breakdown modal
    this.modalBreakdown = byId('modal-breakdown');
    this.elBreakdownTitle = byId('breakdown-title');
    this.btnBreakdownClose = /** @type {HTMLButtonElement} */ (byId('btn-breakdown-close'));
    this.elBreakdownRows = byId('breakdown-rows');

    // Offline modal
    this.modalOffline = byId('modal-offline');
    this.offlineTitle = byId('offline-title');
    this.offlineDesc = byId('offline-desc');
    this.offlineAmount = byId('offline-amount');
    this.btnOfflineCollect = /** @type {HTMLButtonElement} */ (byId('btn-offline-collect'));
    this.btnOfflineDouble = /** @type {HTMLButtonElement} */ (byId('btn-offline-double'));

    // Reset Confirm modal
    this.modalReset = byId('modal-reset');
    this.resetTitle = byId('reset-title');
    this.resetDesc = byId('reset-desc');
    this.btnResetCancel = /** @type {HTMLButtonElement} */ (byId('btn-reset-cancel'));
    this.btnResetConfirm = /** @type {HTMLButtonElement} */ (byId('btn-reset-confirm'));

    /** @type {Record<string, { card: HTMLElement, name: HTMLElement, desc: HTMLElement, level: HTMLElement, effect: HTMLElement, btn: HTMLButtonElement, btnBadge: HTMLElement, btnCostText: HTMLElement, pauseBtn?: HTMLButtonElement }>} */
    this.upgradeEls = {};
    this._toastTimer = 0;
  }

  _buildUpgradeCards() {
    this.elUpgradesList.innerHTML = '';
    for (const key of UPGRADE_KEYS) {
      const def = UPGRADES[key];
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      const pauseHtml = key === 'autoMerge'
        ? '<button class="helper-pause-btn hidden" type="button"></button>'
        : '';
      card.innerHTML = `
        <div class="upgrade-icon">${def.icon}</div>
        <div class="upgrade-info">
          <div class="upgrade-top">
            <span class="upgrade-name"></span>
            <div class="upgrade-meta">
              ${pauseHtml}
              <span class="upgrade-level"></span>
            </div>
          </div>
          <div class="upgrade-desc"></div>
          <div class="upgrade-effect"></div>
        </div>
        <button class="upgrade-buy-btn" type="button">
          <span class="coin-badge sm" aria-hidden="true">G</span>
          <span class="upgrade-cost-text"></span>
        </button>
      `;
      const btn = /** @type {HTMLButtonElement} */ (card.querySelector('.upgrade-buy-btn'));
      const btnBadge = /** @type {HTMLElement} */ (btn.querySelector('.coin-badge'));
      const btnCostText = /** @type {HTMLElement} */ (btn.querySelector('.upgrade-cost-text'));
      const pauseBtn = /** @type {HTMLButtonElement | null} */ (card.querySelector('.helper-pause-btn'));

      if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
          this.sound.unlock();
          this.engine.setAutoMergePaused(!this.engine.state.autoMergePaused);
          this.sound.playOvenTap();
          this.saveManager.saveNow();
          this.updateHUD();
        });
      }

      btn.addEventListener('click', () => {
        this.sound.unlock();
        const res = this._buyMode === 'max' ? this.engine.buyUpgradeMax(key) : this.engine.buyUpgrade(key);
        if (res.success) {
          this.sound.playUpgrade();
          this.saveManager.saveNow();
          card.classList.remove('just-bought');
          void card.offsetWidth;
          card.classList.add('just-bought');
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
        btnBadge,
        btnCostText,
        pauseBtn: pauseBtn || undefined,
      };
      this.elUpgradesList.appendChild(card);
    }
  }

  _bindInteractions() {
    this.btnQuestClaim.addEventListener('click', () => {
      this.sound.unlock();
      const res = this.engine.claimCurrentQuest();
      if (res.claimed) {
        this.sound.playQuestClaim();
        this.saveManager.saveNow();
        this.updateHUD();
      }
    });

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

    // 5-Tab Bakery Archive (clicking top-left branch subtitle opens Theme Wardrobe & Talents directly!)
    this.elBranchBadge.addEventListener('click', () => {
      this.sound.unlock();
      this.openArchiveModal('talents');
    });
    this.btnRecipes.addEventListener('click', () => {
      this.sound.unlock();
      this.openArchiveModal(this._activeArchiveTab);
    });
    this.btnRecipesClose.addEventListener('click', () => this.closeModal(this.modalRecipes));
    this.tabRecipes.addEventListener('click', () => this.switchArchiveTab('recipes'));
    this.tabDaily.addEventListener('click', () => this.switchArchiveTab('daily'));
    this.tabCats.addEventListener('click', () => this.switchArchiveTab('cats'));
    this.tabTalents.addEventListener('click', () => this.switchArchiveTab('talents'));
    this.tabBadges.addEventListener('click', () => this.switchArchiveTab('badges'));
    this.tabStats.addEventListener('click', () => this.switchArchiveTab('stats'));

    this.btnDailyCheckIn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.engine.claimDailyCheckIn().claimed) {
        this.sound.playDiscovery();
        this.saveManager.saveNow();
        this._renderDailyTab();
        this.updateHUD();
      }
    });

    this.btnDailyBonus.addEventListener('click', () => {
      this.sound.unlock();
      if (this.engine.claimDailyAllBonus().claimed) {
        this.sound.playPrestige();
        this.saveManager.saveNow();
        this._renderDailyTab();
        this.updateHUD();
      }
    });

    // Lucky Paw Pastry Wheel interactions
    const openWheelModal = () => {
      this.sound.unlock();
      this.closeModal(this.modalRecipes);
      this.elWheelResult.textContent = '';
      this._renderWheelModal();
      this.openModal(this.modalWheel);
    };
    this.btnWheelQuick.addEventListener('click', openWheelModal);
    this.btnOpenWheelDaily.addEventListener('click', openWheelModal);
    this.btnWheelClose.addEventListener('click', () => {
      if (!this.wheelRenderer.isSpinning()) this.closeModal(this.modalWheel);
    });
    this.btnWheelSpin.addEventListener('click', async () => {
      this.sound.unlock();
      if (this.wheelRenderer.isSpinning() || this.engine.state.wheelTokens <= 0) return;
      const loc = this.engine.state.locale;
      const res = this.engine.spinLuckyWheel();
      if (!res.spun || typeof res.sliceIndex !== 'number' || !res.slice) return;
      this.saveManager.saveNow();
      this.btnWheelSpin.disabled = true;
      this.btnWheelClose.disabled = true;
      this.btnWheelSpin.textContent = t(loc, 'wheelSpinning');
      this.elWheelResult.textContent = '';
      await this.wheelRenderer.spinTo(res.sliceIndex, loc);
      this.sound.playWheelWin();
      this.adapter.happyTime();
      const sliceName = loc === 'zh' ? res.slice.zh : res.slice.en;
      const extra = res.coins && res.coins > 0 ? ` (+${formatCoins(res.coins, 'floor')} G)` : '';
      this.elWheelResult.textContent = `${t(loc, 'wheelWonLabel', { name: sliceName })}${extra}`;
      this.btnWheelClose.disabled = false;
      this._renderWheelModal();
      this.updateHUD();
    });

    this.btnTalentsRespec.addEventListener('click', () => {
      this.sound.unlock();
      if (this.engine.respecTalents()) {
        this.sound.playSort();
        this.saveManager.saveNow();
        this._renderTalentsTab();
        this.updateHUD();
      }
    });

    this.btnShareCard.addEventListener('click', () => {
      this.sound.unlock();
      try {
        const { dataUrl, filename } = generateBakeryCardPng(this.engine);
        this.imgShareCardPreview.src = dataUrl;
        this.imgShareCardPreview.classList.remove('hidden');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        this.sound.playQuestClaim();
        this.elShareCardStatus.textContent = t(this.engine.state.locale, 'shareCardSaved');
        this.elShareCardStatus.className = 'data-status ok';
      } catch {
        this.sound.playError();
      }
    });

    this.btnLang.addEventListener('click', () => {
      this.sound.unlock();
      const next = this.engine.state.locale === 'zh' ? 'en' : 'zh';
      this.engine.setLocale(next);
      this.saveManager.saveNow();
    });

    this.btnBgm.addEventListener('click', () => {
      const nextBgmMuted = !this.engine.state.bgmMuted;
      this.engine.setBgmMuted(nextBgmMuted);
      this.sound.setBgmMuted(nextBgmMuted);
      this.saveManager.saveNow();
      this.updateHUD();
    });

    this.btnMute.addEventListener('click', () => {
      const nextMuted = !this.engine.state.muted;
      this.engine.setMuted(nextMuted);
      this.sound.setMuted(nextMuted);
      if (!nextMuted) this.sound.playOvenTap();
      this.saveManager.saveNow();
      this.updateHUD();
    });

    // ×1 / MAX Upgrade batch-buy toggle
    this.btnBuyMode.addEventListener('click', () => {
      this.sound.unlock();
      this._buyMode = this._buyMode === '1x' ? 'max' : '1x';
      this.sound.playOvenTap();
      this.updateHUD();
    });

    // Mobile Upgrade Drawer
    const openDrawer = () => {
      this.sound.unlock();
      this.sidePanel.classList.add('drawer-open');
      this.drawerBackdrop.classList.remove('hidden');
    };
    const closeDrawer = () => {
      this.sidePanel.classList.remove('drawer-open');
      this.drawerBackdrop.classList.add('hidden');
    };
    this.btnMobileUpgrades.addEventListener('click', openDrawer);
    this.btnDrawerClose.addEventListener('click', closeDrawer);
    this.drawerBackdrop.addEventListener('click', closeDrawer);

    // Prestige / New Branch modal
    const openPrestigeModal = () => {
      this.sound.unlock();
      const preview = this.engine.getPrestigePreview();
      if (!preview.canPrestige) {
        this.sound.playError();
        return;
      }
      closeDrawer();
      const loc = this.engine.state.locale;
      const themeName = loc === 'zh' ? preview.nextTheme.zh : preview.nextTheme.en;
      this.prestigeTitle.textContent = `🌟 ${t(loc, 'prestigeTitle', { n: preview.nextBranchNumber })}`;
      this.prestigeDesc.textContent = t(loc, 'prestigeDesc', { theme: themeName });
      this.prestigeGain.textContent = t(loc, 'prestigeGain', {
        stars: preview.starsToGain,
        mult: preview.nextStarMult.toFixed(1),
      });
      this.prestigeSwatch.style.background = `linear-gradient(135deg, ${preview.nextTheme.awning} 0%, ${preview.nextTheme.bgBot} 100%)`;
      this.btnPrestigeCancel.textContent = t(loc, 'cancel');
      this.btnPrestigeConfirm.textContent = t(loc, 'prestigeConfirm');
      this.openModal(this.modalPrestige);
    };
    this.btnPrestige.addEventListener('click', openPrestigeModal);
    this.btnMobileBranch.addEventListener('click', openPrestigeModal);
    this.btnPrestigeCancel.addEventListener('click', () => this.closeModal(this.modalPrestige));
    this.btnPrestigeConfirm.addEventListener('click', () => {
      const res = this.engine.openNewBranch();
      if (res.success) {
        this.sound.playPrestige();
        this.adapter.happyTime();
        this.saveManager.saveNow();
        this.closeModal(this.modalPrestige);
        this.updateHUD();
      }
    });

    // Save Export / Import & Settings modal (+ Audio Volume Mixer sliders)
    const syncMixerUI = () => {
      const sfxPct = Math.round(this.engine.state.sfxVolume * 100);
      const bgmPct = Math.round(this.engine.state.bgmVolume * 100);
      this.inputSfxVol.value = String(sfxPct);
      this.inputBgmVol.value = String(bgmPct);
      this.elSfxVolVal.textContent = `${sfxPct}%`;
      this.elBgmVolVal.textContent = `${bgmPct}%`;
    };
    this.inputSfxVol.addEventListener('input', () => {
      const v = Number(this.inputSfxVol.value) / 100;
      this.engine.setSfxVolume(v);
      this.sound.setSfxVolume(v);
      this.elSfxVolVal.textContent = `${Math.round(v * 100)}%`;
      this.saveManager.markDirty();
    });
    this.inputSfxVol.addEventListener('change', () => {
      this.sound.unlock();
      this.sound.playOvenTap();
      this.saveManager.saveNow();
    });
    this.inputBgmVol.addEventListener('input', () => {
      const v = Number(this.inputBgmVol.value) / 100;
      this.engine.setBgmVolume(v);
      this.sound.setBgmVolume(v);
      this.elBgmVolVal.textContent = `${Math.round(v * 100)}%`;
      this.saveManager.markDirty();
    });
    this.inputBgmVol.addEventListener('change', () => {
      this.saveManager.saveNow();
    });

    const openDataModal = () => {
      this.sound.unlock();
      closeDrawer();
      syncMixerUI();
      this.elDataStatus.textContent = '';
      this.elDataStatus.className = 'data-status';
      this.inputImportSave.value = '';
      this.openModal(this.modalData);
    };
    this.btnData.addEventListener('click', openDataModal);
    this.btnMobileData.addEventListener('click', openDataModal);
    this.btnDataClose.addEventListener('click', () => this.closeModal(this.modalData));

    // Click live G/s badge to inspect Income Multiplier Breakdown!
    this.elRate.addEventListener('click', () => {
      this.sound.unlock();
      this._renderBreakdownModal();
      this.openModal(this.modalBreakdown);
    });
    this.btnBreakdownClose.addEventListener('click', () => this.closeModal(this.modalBreakdown));

    this.btnExportSave.addEventListener('click', async () => {
      const code = this.engine.exportSaveCode();
      this.inputImportSave.value = code;
      this.inputImportSave.select();
      try {
        await navigator.clipboard.writeText(code);
      } catch {
        // Fallback: text stays selected
      }
      this.elDataStatus.textContent = t(this.engine.state.locale, 'exportCopied');
      this.elDataStatus.className = 'data-status ok';
    });

    this.btnDownloadJson.addEventListener('click', () => {
      this.sound.unlock();
      const json = JSON.stringify(JSON.parse(this.engine.serialize()), null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `whisker-bakery-save-${this.engine.getDateKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.sound.playQuestClaim();
      this.elDataStatus.textContent = t(this.engine.state.locale, 'jsonDownloaded');
      this.elDataStatus.className = 'data-status ok';
    });

    this.btnUploadJson.addEventListener('click', () => {
      this.inputUploadJson.value = '';
      this.inputUploadJson.click();
    });

    this.inputUploadJson.addEventListener('change', () => {
      const file = this.inputUploadJson.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const ok = this.engine.importSaveCode(text);
        const loc = this.engine.state.locale;
        if (ok) {
          this.sound.playUpgrade();
          this.saveManager.saveNow();
          this.refreshTexts();
          this.updateHUD();
          this.elDataStatus.textContent = t(loc, 'importSuccess');
          this.elDataStatus.className = 'data-status ok';
        } else {
          this.sound.playError();
          this.elDataStatus.textContent = t(loc, 'importFailed');
          this.elDataStatus.className = 'data-status err';
        }
      };
      reader.readAsText(file);
    });

    this.btnImportSave.addEventListener('click', () => {
      const ok = this.engine.importSaveCode(this.inputImportSave.value);
      const loc = this.engine.state.locale;
      if (ok) {
        this.sound.playUpgrade();
        this.saveManager.saveNow();
        this.refreshTexts();
        this.updateHUD();
        this.elDataStatus.textContent = t(loc, 'importSuccess');
        this.elDataStatus.className = 'data-status ok';
      } else {
        this.sound.playError();
        this.elDataStatus.textContent = t(loc, 'importFailed');
        this.elDataStatus.className = 'data-status err';
      }
    });

    this.btnOpenReset.addEventListener('click', () => {
      this.closeModal(this.modalData);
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

    for (const modal of [this.modalRecipes, this.modalReset, this.modalPrestige, this.modalData, this.modalBreakdown, this.modalWheel]) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          if (modal === this.modalWheel && this.wheelRenderer.isSpinning()) return;
          this.closeModal(modal);
        }
      });
    }
  }

  _bindEngineEvents() {
    this.engine.on('localeChanged', () => {
      this.refreshTexts();
      this.updateHUD();
      if (!this.modalRecipes.classList.contains('hidden')) {
        this.switchArchiveTab(this._activeArchiveTab);
      }
    });
    this.engine.on('newDiscovery', ({ tier, dessert }) => {
      this.sound.playDiscovery();
      this.adapter.happyTime();
      this.showDiscoveryToast(tier, dessert);
    });
    this.engine.on('merge', ({ tier, combo }) => {
      this.sound.playMerge(tier, combo);
      this.saveManager.markDirty();
      this.updateHUD();
    });
    this.engine.on('comboMilestone', ({ combo }) => {
      this.sound.playComboMilestone(combo);
    });
    this.engine.on('spawn', ({ isCrit }) => {
      if (isCrit) this.sound.playCritBake();
      else this.sound.playSpawn();
    });
    this.engine.on('orderDelivered', ({ serviceStreak }) => {
      this.sound.playOrderDelivered(serviceStreak || 1);
      this.saveManager.saveNow();
      this.updateHUD();
    });
    this.engine.on('itemSold', () => {
      this.saveManager.markDirty();
      this.updateHUD();
    });
    this.engine.on('giftOpened', () => {
      this.saveManager.markDirty();
      this.updateHUD();
    });
    this.engine.on('feverStart', () => {
      this.sound.playFever();
      this.adapter.happyTime();
      this.updateHUD();
    });
    this.engine.on('eventStarted', () => {
      this.sound.playEventFanfare();
      this.updateHUD();
    });
    this.engine.on('catLevelUp', () => {
      this.sound.playQuestClaim();
      this.saveManager.markDirty();
      this.updateHUD();
    });
    this.engine.on('achievementUnlocked', ({ achievement }) => {
      this.sound.playBadgeUnlock();
      this.showBadgeToast(achievement);
      this.saveManager.markDirty();
      this.updateHUD();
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
   * Close any currently open non-blocking modal (wired to Escape shortcut).
   */
  closeTopModal() {
    for (const modal of [this.modalReset, this.modalWheel, this.modalBreakdown, this.modalData, this.modalPrestige, this.modalRecipes]) {
      if (!modal.classList.contains('hidden')) {
        if (modal === this.modalWheel && this.wheelRenderer.isSpinning()) return;
        this.closeModal(modal);
        return;
      }
    }
    if (this.sidePanel.classList.contains('drawer-open')) {
      this.sidePanel.classList.remove('drawer-open');
      this.drawerBackdrop.classList.add('hidden');
    }
  }

  /**
   * Keyboard shortcut helper (Q): claim current milestone quest if completed.
   */
  triggerQuickQuest() {
    const res = this.engine.claimCurrentQuest();
    if (res.claimed) {
      this.sound.playQuestClaim();
      this.saveManager.saveNow();
      this.updateHUD();
    }
  }

  /**
   * Keyboard shortcut helper (E): trigger 2x Boost if ready.
   */
  triggerQuickBoost() {
    if (!this.btnBoost.disabled) {
      this.btnBoost.click();
    }
  }

  /**
   * Keyboard shortcut helper (W): open Lucky Paw Pastry Wheel modal.
   */
  triggerQuickWheel() {
    this.elWheelResult.textContent = '';
    this._renderWheelModal();
    this.openModal(this.modalWheel);
  }

  /**
   * @param {{ elapsedSec: number, baseCoins: number, doubledCoins: number, shouldShowModal: boolean }} summary
   */
  showOfflineModal(summary) {
    if (!summary.shouldShowModal) return;
    const loc = this.engine.state.locale;
    this.offlineTitle.textContent = t(loc, 'offlineTitle');
    this.offlineDesc.textContent = t(loc, 'offlineDesc', {
      time: formatDuration(summary.elapsedSec, loc),
    });
    this.offlineAmount.innerHTML = `<span class="coin-badge" aria-hidden="true">G</span> +${formatCoins(summary.baseCoins, 'floor')}`;
    this.btnOfflineCollect.textContent = t(loc, 'collect');
    this.btnOfflineDouble.textContent = `${t(loc, 'collectDouble')} (+${formatCoins(summary.doubledCoins, 'floor')})`;
    this.openModal(this.modalOffline);
  }

  /**
   * Open the 6-tab Bakery Archive modal on the requested tab.
   * @param {'recipes' | 'daily' | 'cats' | 'talents' | 'badges' | 'stats'} [tab]
   */
  openArchiveModal(tab = 'recipes') {
    this.switchArchiveTab(tab);
    this.openModal(this.modalRecipes);
  }

  /**
   * @param {'recipes' | 'daily' | 'cats' | 'talents' | 'badges' | 'stats'} tab
   */
  switchArchiveTab(tab) {
    this._activeArchiveTab = tab;
    const loc = this.engine.state.locale;
    this.btnRecipesClose.textContent = t(loc, 'close');
    this.tabRecipes.textContent = `📖 ${t(loc, 'tabRecipes')}`;
    this.elTabDailyLabel.textContent = `📅 ${t(loc, 'tabDaily')}`;
    this.tabCats.textContent = `🐱 ${t(loc, 'tabCats')}`;
    this.elTabTalentsLabel.textContent = `🌟 ${t(loc, 'tabTalents')}`;
    this.tabBadges.textContent = `🏆 ${t(loc, 'tabBadges')}`;
    this.tabStats.textContent = `📊 ${t(loc, 'tabStats')}`;

    this.tabRecipes.classList.toggle('active', tab === 'recipes');
    this.tabDaily.classList.toggle('active', tab === 'daily');
    this.tabCats.classList.toggle('active', tab === 'cats');
    this.tabTalents.classList.toggle('active', tab === 'talents');
    this.tabBadges.classList.toggle('active', tab === 'badges');
    this.tabStats.classList.toggle('active', tab === 'stats');

    this.tabRecipes.setAttribute('aria-selected', String(tab === 'recipes'));
    this.tabDaily.setAttribute('aria-selected', String(tab === 'daily'));
    this.tabCats.setAttribute('aria-selected', String(tab === 'cats'));
    this.tabTalents.setAttribute('aria-selected', String(tab === 'talents'));
    this.tabBadges.setAttribute('aria-selected', String(tab === 'badges'));
    this.tabStats.setAttribute('aria-selected', String(tab === 'stats'));

    this.panelRecipes.classList.toggle('hidden', tab !== 'recipes');
    this.panelDaily.classList.toggle('hidden', tab !== 'daily');
    this.panelCats.classList.toggle('hidden', tab !== 'cats');
    this.panelTalents.classList.toggle('hidden', tab !== 'talents');
    this.panelBadges.classList.toggle('hidden', tab !== 'badges');
    this.panelStats.classList.toggle('hidden', tab !== 'stats');

    if (tab === 'recipes') this._renderRecipesTab();
    else if (tab === 'daily') this._renderDailyTab();
    else if (tab === 'cats') this._renderCatsTab();
    else if (tab === 'talents') this._renderTalentsTab();
    else if (tab === 'badges') this._renderBadgesTab();
    else this._renderStatsTab();
  }

  _renderDailyTab() {
    const loc = this.engine.state.locale;
    const summary = this.engine.getDailySummary();
    this.elDailyCheckInTitle.textContent = `📅 ${t(loc, 'dailyCheckInTitle')}`;
    this.elDailyStreakLabel.textContent = t(loc, 'dailyStreakLabel', { n: summary.streak });
    this.btnDailyCheckIn.disabled = !summary.canCheckIn;
    this.btnDailyCheckIn.textContent = summary.canCheckIn ? `🐾 ${t(loc, 'dailyCheckInBtn')}` : t(loc, 'dailyCheckedIn');

    this.elDailyDaysGrid.innerHTML = '';
    for (const day of summary.days) {
      const tile = document.createElement('div');
      tile.className = `day-stamp${day.claimed ? ' claimed' : day.isCurrent ? ' current' : ''}`;
      const iconHtml = day.claimed
        ? '🐾'
        : day.bonus === 'fever'
          ? '🔥'
          : day.bonus === 'event'
            ? '🎉'
            : day.bonus === 'gift'
              ? '🎁'
              : '<span class="coin-badge sm" aria-hidden="true">G</span>';
      tile.innerHTML = `
        <div>${loc === 'zh' ? day.zh : day.en}</div>
        <div class="day-stamp-icon">${iconHtml}</div>
        <div>+${formatCoins(day.coins, 'floor')}</div>
      `;
      this.elDailyDaysGrid.appendChild(tile);
    }

    this.elDailyMissionsTitle.textContent = `🎯 ${t(loc, 'dailyMissionsTitle')}`;
    this.elDailyMissionsList.innerHTML = '';
    for (const m of summary.missions) {
      const row = document.createElement('div');
      row.className = `talent-card ${m.claimed ? 'owned' : m.completed ? 'available' : ''}`;
      row.innerHTML = `
        <div class="talent-icon">${m.claimed ? '✓' : '📋'}</div>
        <div class="talent-info">
          <div class="talent-name">${loc === 'zh' ? m.zh : m.en}</div>
          <div class="talent-desc">${m.progress} / ${m.target} · +${formatCoins(m.reward, 'floor')} G</div>
        </div>
        <button class="talent-buy-btn" type="button"></button>
      `;
      const btn = /** @type {HTMLButtonElement} */ (row.querySelector('.talent-buy-btn'));
      if (m.claimed) {
        btn.disabled = true;
        btn.textContent = t(loc, 'dailyClaimed');
      } else {
        btn.disabled = !m.completed;
        btn.textContent = `${t(loc, 'claim')} +${formatCoins(m.reward, 'floor')}`;
        btn.addEventListener('click', () => {
          this.sound.unlock();
          if (this.engine.claimDailyMission(m.id).claimed) {
            this.sound.playQuestClaim();
            this.saveManager.saveNow();
            this._renderDailyTab();
            this.updateHUD();
          }
        });
      }
      this.elDailyMissionsList.appendChild(row);
    }

    this.elDailyAllBonus.classList.toggle('done', summary.bonusClaimed);
    this.elDailyBonusTitle.textContent = t(loc, 'dailyAllBonusTitle');
    this.elDailyBonusDesc.textContent = t(loc, 'dailyAllBonusDesc');
    this.btnDailyBonus.disabled = !summary.canClaimBonus;
    this.btnDailyBonus.textContent = summary.bonusClaimed
      ? t(loc, 'dailyClaimed')
      : `${t(loc, 'claim')} +${formatCoins(summary.bonusReward, 'floor')}`;

    this.elDailyWheelTitle.textContent = `🎡 ${t(loc, 'wheelTitle')}`;
    this.elDailyWheelSub.textContent = t(loc, 'wheelTokensLabel', {
      t: this.engine.state.wheelTokens,
      p: this.engine.state.wheelOrderProgress,
    });
    this.btnOpenWheelDaily.textContent = this.engine.state.wheelTokens > 0
      ? `🎡 ${t(loc, 'wheelOpenBtn')} (${this.engine.state.wheelTokens})`
      : t(loc, 'wheelOpenBtn');
  }

  _renderWheelModal() {
    const loc = this.engine.state.locale;
    const st = this.engine.state;
    this.elWheelTitle.textContent = `🎡 ${t(loc, 'wheelTitle')}`;
    this.btnWheelClose.textContent = t(loc, 'close');
    this.elWheelTokensLabel.textContent = t(loc, 'wheelTokensLabel', {
      t: st.wheelTokens,
      p: st.wheelOrderProgress,
    });
    this.wheelRenderer.draw(loc);
    if (!this.wheelRenderer.isSpinning()) {
      this.btnWheelSpin.disabled = st.wheelTokens <= 0;
      this.btnWheelSpin.textContent = st.wheelTokens > 0
        ? `🐾 ${t(loc, 'wheelSpinBtn')}`
        : t(loc, 'wheelNoTokens', { n: Math.max(1, 5 - st.wheelOrderProgress) });
    }
  }

  _renderCatsTab() {
    const loc = this.engine.state.locale;
    this.elCatsNote.textContent = t(loc, 'catsNote');
    this.elCatsList.innerHTML = '';

    for (let i = 0; i < CAT_VARIANTS.length; i++) {
      const info = this.engine.getCatAffinityInfo(i);
      const { cat, points, level, curThreshold, nextThreshold, perkBonus } = info;
      const fav = getDessert(cat.favTier);
      const favName = loc === 'zh' ? fav.zh : fav.en;

      const card = document.createElement('div');
      card.className = `cat-card ${level > 0 ? 'bonded' : ''}`;

      const cv = document.createElement('canvas');
      cv.width = 108;
      cv.height = 108;
      cv.className = 'cat-avatar-canvas';
      const ctx = cv.getContext('2d');
      if (ctx) {
        drawCatCustomer(ctx, cat.id, 54, 58, 36, 0, level >= 3, level >= 5);
      }

      const pct = nextThreshold === null
        ? 100
        : Math.max(0, Math.min(100, ((points - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100));
      const lvLabel = nextThreshold === null ? t(loc, 'catMax') : t(loc, 'catLv', { lv: level });
      const perkPct = Math.round(perkBonus * 100);
      const nextPerkPct = Math.round((level + 1) * cat.perkPerLv * 100);
      const perkStr = nextThreshold === null
        ? t(loc, `catPerks.${cat.perkKey}`, { v: perkPct })
        : `${t(loc, `catPerks.${cat.perkKey}`, { v: perkPct })} → +${nextPerkPct}%`;

      const infoEl = document.createElement('div');
      infoEl.className = 'cat-info';
      infoEl.innerHTML = `
        <div class="cat-top">
          <span class="cat-name">${loc === 'zh' ? cat.zh : cat.en}</span>
          <span class="cat-lv-pill">♥ ${lvLabel}</span>
        </div>
        <div class="cat-fav">${t(loc, 'catFav', { tier: fav.tier, name: favName })} · ♥ ${points}${nextThreshold !== null ? `/${nextThreshold}` : ''}</div>
        <div class="cat-perk">${perkStr}</div>
        <div class="mini-progress-track"><div class="mini-progress-fill" style="width:${pct.toFixed(1)}%"></div></div>
      `;

      card.appendChild(cv);
      card.appendChild(infoEl);
      this.elCatsList.appendChild(card);
    }
  }

  _renderBadgesTab() {
    const loc = this.engine.state.locale;
    const list = this.engine.getAchievementList();
    const done = list.filter((a) => a.unlocked).length;
    const pctBonus = +(done * ACHIEVEMENT_BONUS_PER_BADGE * 100).toFixed(1);

    this.elBadgesHeader.textContent = t(loc, 'badgesHeader', { done, total: list.length, pct: pctBonus });
    this.elBadgesNote.textContent = t(loc, 'badgesNote');
    this.elBadgesGrid.innerHTML = '';

    const perBadgePct = +(ACHIEVEMENT_BONUS_PER_BADGE * 100).toFixed(1);
    for (const ach of list) {
      const card = document.createElement('div');
      card.className = `badge-card ${ach.unlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="badge-icon">${ach.icon}</div>
        <div class="badge-info">
          <div class="badge-name">${loc === 'zh' ? ach.zh : ach.en}</div>
          <div class="badge-prog">${ach.unlocked ? `✓ +${perBadgePct}%` : `${ach.progress} / ${ach.target}`}</div>
        </div>
      `;
      this.elBadgesGrid.appendChild(card);
    }
  }

  _renderRecipesTab() {
    const loc = this.engine.state.locale;
    const maxDisc = this.engine.state.discoveredHighestTier;
    const pct = Math.round((maxDisc / DESSERTS.length) * 100);
    this.elRecipeProgressText.textContent = t(loc, 'recipeProgress', {
      done: maxDisc,
      total: DESSERTS.length,
      pct,
    });
    this.elRecipeProgressFill.style.width = `${pct}%`;
    if (this._selectedRecipeTier > maxDisc || this._selectedRecipeTier < 1) {
      this._selectedRecipeTier = maxDisc;
    }

    this._renderRecipeDetail(this._selectedRecipeTier);
    this.recipesGrid.innerHTML = '';

    for (const d of DESSERTS) {
      const unlocked = d.tier <= maxDisc;
      const itemEl = document.createElement('div');
      itemEl.className = `recipe-item ${unlocked ? 'unlocked' : 'locked'}${unlocked && d.tier === this._selectedRecipeTier ? ' selected' : ''}`;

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
        ? `${formatCoins(d.incomePerSec, 'floor')}${t(loc, 'perSec')}`
        : t(loc, 'locked');

      if (unlocked) {
        itemEl.addEventListener('click', () => {
          this._selectedRecipeTier = d.tier;
          this.sound.playOvenTap();
          this._renderRecipesTab();
        });
      }

      itemEl.appendChild(cv);
      itemEl.appendChild(nameEl);
      itemEl.appendChild(rateEl);
      this.recipesGrid.appendChild(itemEl);
    }
  }

  /**
   * @param {number} tier
   */
  _renderRecipeDetail(tier) {
    const loc = this.engine.state.locale;
    const d = getDessert(tier);
    const ctx = this.elRecipeDetailCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.elRecipeDetailCanvas.width, this.elRecipeDetailCanvas.height);
      drawDessert(ctx, d.tier, 48, 48, 34, { showBadge: true, time: 1.0 });
    }
    this.elRecipeDetailTitle.textContent = `Lv.${d.tier} ${loc === 'zh' ? d.zh : d.en}`;
    this.elRecipeDetailLore.textContent = loc === 'zh' ? d.loreZh : d.loreEn;

    const liveRate = d.incomePerSec * this.engine.getTotalMultiplier();
    const sellVal = getSellValue(d.tier, this.engine.getTotalMultiplier());
    const favCat = CAT_VARIANTS.find((c) => c.favTier === d.tier);
    const baseMeta = t(loc, 'recipeLiveRate', {
      v: formatCoins(liveRate, 'floor'),
      s: formatCoins(sellVal, 'floor'),
    });
    this.elRecipeDetailMeta.textContent = favCat
      ? `${baseMeta} · ${t(loc, 'recipeFavBy', { cat: loc === 'zh' ? favCat.zh : favCat.en })}`
      : baseMeta;
  }

  _renderTalentsTab() {
    const loc = this.engine.state.locale;
    const unlockedThemes = this.engine.getUnlockedThemeCount();
    this.elWardrobeTitle.textContent = `🎨 ${t(loc, 'wardrobeTitle')}`;
    this.elWardrobeHint.textContent = t(loc, 'wardrobeHint');
    this.elWardrobeGrid.innerHTML = '';

    BRANCH_THEMES.forEach((th, idx) => {
      const unlocked = idx < unlockedThemes;
      const isActive = this.engine.state.activeThemeIndex === idx;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-chip${isActive ? ' active' : ''}`;
      btn.disabled = !unlocked;
      const subText = isActive
        ? `✓ ${t(loc, 'wardrobeActive')}`
        : unlocked
          ? (loc === 'zh' ? '点击切换' : 'Tap to equip')
          : `🔒 ${t(loc, 'wardrobeUnlockAt', { n: idx + 1 })}`;
      btn.innerHTML = `
        <span class="theme-dot" style="background:linear-gradient(135deg, ${th.awning}, ${th.bgBot})"></span>
        <span class="theme-chip-text">
          <div class="theme-chip-name">${loc === 'zh' ? th.zh : th.en}</div>
          <div class="theme-chip-sub">${subText}</div>
        </span>
      `;
      if (unlocked && !isActive) {
        btn.addEventListener('click', () => {
          this.sound.unlock();
          if (this.engine.setActiveTheme(idx)) {
            this.sound.setMusicMood(idx, this.engine.state.feverRemainingSec > 0);
            this.sound.playSort();
            this.saveManager.saveNow();
            this._renderTalentsTab();
            this.updateHUD();
          }
        });
      }
      this.elWardrobeGrid.appendChild(btn);
    });

    const avail = this.engine.getAvailableTalentPoints();
    const total = this.engine.state.prestigeStars;
    const spent = this.engine.getSpentTalentPoints();

    this.elTalentsHeader.textContent = t(loc, 'talentsHeader', { avail, total });
    this.elTalentsNote.textContent = t(loc, 'talentsNote');
    this.btnTalentsRespec.textContent = t(loc, 'talentsRespec');
    this.btnTalentsRespec.disabled = spent === 0;
    this.elTalentsList.innerHTML = '';

    for (const key of TALENT_KEYS) {
      const def = BRANCH_TALENTS[key];
      const owned = Boolean(this.engine.state.talents[key]);
      const canBuy = !owned && avail >= def.cost;

      const row = document.createElement('div');
      row.className = `talent-card ${owned ? 'owned' : canBuy ? 'available' : ''}`;
      row.innerHTML = `
        <div class="talent-icon">${def.icon}</div>
        <div class="talent-info">
          <div class="talent-name">${t(loc, `talents.${key}.name`)}</div>
          <div class="talent-desc">${t(loc, `talents.${key}.desc`)}</div>
        </div>
        <button class="talent-buy-btn" type="button"></button>
      `;
      const btn = /** @type {HTMLButtonElement} */ (row.querySelector('.talent-buy-btn'));
      if (owned) {
        btn.disabled = true;
        btn.textContent = `✓ ${t(loc, 'talentOwned')}`;
      } else {
        btn.disabled = !canBuy;
        btn.textContent = `${def.cost} ★ ${t(loc, 'talentUnlock')}`;
        btn.addEventListener('click', () => {
          this.sound.unlock();
          if (this.engine.buyTalent(key).success) {
            this.sound.playDiscovery();
            this.saveManager.saveNow();
            this._renderTalentsTab();
            this.updateHUD();
          } else {
            this.sound.playError();
          }
        });
      }
      this.elTalentsList.appendChild(row);
    }

    // Cozy Bakery Décor Collectibles Shop
    this.elDecorTitle.textContent = `🏡 ${t(loc, 'decorTitle')}`;
    this.elDecorHint.textContent = t(loc, 'decorHint');
    this.elDecorGrid.innerHTML = '';
    const ownedDecor = new Set(this.engine.state.decor || []);
    for (const d of BAKERY_DECOR) {
      const owned = ownedDecor.has(d.id);
      const canBuy = !owned && this.engine.state.coins >= d.cost;
      const card = document.createElement('div');
      card.className = `talent-card ${owned ? 'owned' : canBuy ? 'available' : ''}`;
      card.innerHTML = `
        <div class="talent-icon">${d.icon}</div>
        <div class="talent-info">
          <div class="talent-name">${loc === 'zh' ? d.zh : d.en}</div>
          <div class="talent-desc">${loc === 'zh' ? d.perkZh : d.perkEn}</div>
        </div>
        <button class="talent-buy-btn" type="button"></button>
      `;
      const btn = /** @type {HTMLButtonElement} */ (card.querySelector('.talent-buy-btn'));
      if (owned) {
        btn.disabled = true;
        btn.textContent = t(loc, 'decorOwned');
      } else {
        btn.disabled = !canBuy;
        btn.textContent = `${formatCoins(d.cost, 'ceil')} G`;
        btn.addEventListener('click', () => {
          this.sound.unlock();
          if (this.engine.buyDecor(d.id).success) {
            this.sound.playDecorUnlock();
            this.saveManager.saveNow();
            this._renderTalentsTab();
            this.updateHUD();
          } else {
            this.sound.playError();
          }
        });
      }
      this.elDecorGrid.appendChild(card);
    }
  }

  _renderStatsTab() {
    const st = this.engine.state;
    const loc = st.locale;
    const rows = [
      { label: t(loc, 'stats.totalEarned'),   val: `${formatCoins(st.totalEarned, 'floor')} G` },
      { label: t(loc, 'stats.starBonus'),     val: `×${this.engine.getStarMultiplier().toFixed(1)} (★${st.prestigeStars})` },
      { label: t(loc, 'stats.branches'),      val: String(st.branchCount) },
      { label: t(loc, 'stats.totalMerges'),   val: st.totalMergesCompleted.toLocaleString() },
      { label: t(loc, 'stats.bestCombo'),     val: st.bestCombo > 0 ? `×${st.bestCombo}` : t(loc, 'stats.notYet') },
      { label: t(loc, 'stats.totalOrders'),   val: st.totalOrdersCompleted.toLocaleString() },
      { label: t(loc, 'stats.vipOrders'),       val: st.vipOrdersCompleted.toLocaleString() },
      { label: t(loc, 'stats.giftsOpened'),     val: st.giftsOpened.toLocaleString() },
      { label: t(loc, 'stats.critBakes'),       val: st.critBakesCount.toLocaleString() },
      { label: t(loc, 'stats.balloonsPopped'),  val: st.balloonsPopped.toLocaleString() },
      { label: t(loc, 'stats.wheelSpins'),      val: st.wheelSpinsCompleted.toLocaleString() },
      { label: t(loc, 'stats.decorOwned'),      val: `${(st.decor || []).length}/${BAKERY_DECOR.length}` },
      { label: t(loc, 'stats.eventsTriggered'), val: st.eventsTriggered.toLocaleString() },
      { label: t(loc, 'stats.fastestBranch'),   val: st.fastestBranchSec ? formatDuration(st.fastestBranchSec, loc) : t(loc, 'stats.notYet') },
    ];

    this.elStatsGrid.innerHTML = '';
    for (const r of rows) {
      const tile = document.createElement('div');
      tile.className = 'stat-tile';
      tile.innerHTML = `<div class="stat-label">${r.label}</div><div class="stat-value">${r.val}</div>`;
      this.elStatsGrid.appendChild(tile);
    }

    this.btnShareCard.textContent = `📸 ${t(loc, 'shareCardBtn')}`;
    this.elStatsShortcutsTitle.textContent = `⌨ ${t(loc, 'stats.shortcutsTitle')}`;
    this.elStatsShortcutsDesc.textContent = t(loc, 'stats.shortcutsDesc');
  }

  /**
   * @param {number} tier
   * @param {typeof DESSERTS[number]} dessert
   */
  showDiscoveryToast(tier, dessert) {
    const loc = this.engine.state.locale;
    this.toastCanvas.classList.remove('hidden');
    this.toastIcon.classList.add('hidden');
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

  /**
   * @param {{ icon: string, en: string, zh: string }} achievement
   */
  showBadgeToast(achievement) {
    const loc = this.engine.state.locale;
    const perBadgePct = +(ACHIEVEMENT_BONUS_PER_BADGE * 100).toFixed(1);
    this.toastCanvas.classList.add('hidden');
    this.toastIcon.classList.remove('hidden');
    this.toastIcon.textContent = achievement.icon;
    this.toastTitle.textContent = `🏆 ${t(loc, 'badgeUnlockedToast')} (+${perBadgePct}%)`;
    this.toastName.textContent = loc === 'zh' ? achievement.zh : achievement.en;
    this.toastDiscovery.classList.remove('hidden');
    window.clearTimeout(this._toastTimer);
    this._toastTimer = window.setTimeout(() => {
      this.toastDiscovery.classList.add('hidden');
    }, 3000);
  }

  _renderBreakdownModal() {
    const loc = this.engine.state.locale;
    const b = this.engine.getIncomeBreakdown();
    this.elBreakdownTitle.textContent = `📈 ${t(loc, 'breakdownTitle')}`;
    this.btnBreakdownClose.textContent = t(loc, 'close');

    const rows = [
      { label: t(loc, 'breakdownBase'),    val: `+${formatCoins(b.baseTrayIncome, 'floor')}${t(loc, 'perSec')}`, cls: '' },
      { label: t(loc, 'breakdownRecipe'),  val: `×${b.goldenRecipeMult.toFixed(2)}`, cls: b.goldenRecipeMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownStars'),   val: `×${b.starMult.toFixed(2)} (★${this.engine.state.prestigeStars})`, cls: b.starMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownCatBond'), val: `×${b.catBondMult.toFixed(2)}`, cls: b.catBondMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownBadges'),  val: `×${b.badgeMult.toFixed(2)} (${this.engine.state.achievements.length})`, cls: b.badgeMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownDecor'),   val: `×${b.decorMult.toFixed(2)} (${this.engine.state.decor.length}/${BAKERY_DECOR.length})`, cls: b.decorMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownFever'),   val: `×${b.feverMult}`, cls: b.feverMult > 1 ? 'active-buff' : '' },
      { label: t(loc, 'breakdownBoost'),   val: `×${b.boostMult}`, cls: b.boostMult > 1 ? 'active-buff' : '' },
      { label: `${t(loc, 'breakdownTotal')} (×${b.totalMult.toFixed(2)})`, val: `+${formatCoins(b.liveIncomePerSec, 'floor')}${t(loc, 'perSec')}`, cls: 'total' },
    ];

    this.elBreakdownRows.innerHTML = '';
    for (const r of rows) {
      const div = document.createElement('div');
      div.className = `breakdown-row ${r.cls}`;
      div.innerHTML = `<span>${r.label}</span><strong>${r.val}</strong>`;
      this.elBreakdownRows.appendChild(div);
    }
  }

  refreshTexts() {
    const loc = this.engine.state.locale;
    document.title = `${t(loc, 'gameTitle')} — ${t(loc, 'subtitle')}`;
    this.elTitle.textContent = `🐱 ${t(loc, 'gameTitle')}`;
    this.elShopTitle.textContent = `🏪 ${t(loc, 'shopTitle')}`;
    this.elRecipesLabel.textContent = `📖 ${t(loc, 'recipeBook')}`;
    this.btnLang.textContent = loc === 'zh' ? 'EN' : '中文';
    this.btnData.textContent = `⚙ ${t(loc, 'dataTitle')}`;

    this.dataTitle.textContent = `⚙ ${t(loc, 'dataTitle')}`;
    this.elAudioMixerTitle.textContent = `🔊 ${t(loc, 'audioMixerTitle')}`;
    this.elSfxVolLabel.textContent = t(loc, 'sfxVolLabel');
    this.elBgmVolLabel.textContent = t(loc, 'bgmVolLabel');
    this.elRate.title = t(loc, 'rateTooltip');
    this.btnDataClose.textContent = t(loc, 'close');
    this.btnExportSave.textContent = `📋 ${t(loc, 'exportSave')}`;
    this.btnDownloadJson.textContent = `💾 ${t(loc, 'downloadJson')}`;
    this.btnUploadJson.textContent = `📂 ${t(loc, 'uploadJson')}`;
    this.btnImportSave.textContent = `📥 ${t(loc, 'importSave')}`;
    this.inputImportSave.placeholder = t(loc, 'importPlaceholder');
    this.btnOpenReset.textContent = `↺ ${t(loc, 'resetSave')}`;

    this.resetTitle.textContent = t(loc, 'resetConfirmTitle');
    this.resetDesc.textContent = t(loc, 'resetConfirmDesc');
    this.btnResetCancel.textContent = t(loc, 'cancel');
    this.btnResetConfirm.textContent = t(loc, 'confirmReset');

    const mobUpgLabel = this.btnMobileUpgrades.querySelector('.dock-label');
    if (mobUpgLabel) mobUpgLabel.textContent = t(loc, 'mobileUpgrades');
    const mobBranchLabel = this.btnMobileBranch.querySelector('.dock-label');
    if (mobBranchLabel) mobBranchLabel.textContent = t(loc, 'mobileBranch');
    const mobDataLabel = this.btnMobileData.querySelector('.dock-label');
    if (mobDataLabel) mobDataLabel.textContent = t(loc, 'mobileMore');
  }

  /**
   * Only write textContent when changed so buttons never lose click targets mid-click.
   * @param {HTMLElement} el
   * @param {string} next
   */
  _setText(el, next) {
    if (el.textContent !== next) {
      el.textContent = next;
    }
  }

  updateHUD() {
    const st = this.engine.state;
    const loc = st.locale;
    const theme = this.engine.getActiveTheme();

    this._setText(
      this.elBranchBadge,
      `${t(loc, 'branchLabel', { n: st.branchCount })} · ${loc === 'zh' ? theme.zh : theme.en} · ★${st.prestigeStars}`
    );
    this._setText(this.elCoins, formatCoins(st.coins, 'floor'));
    this._setText(this.elRate, `+${formatCoins(this.engine.getLiveIncomePerSec(), 'floor')}${t(loc, 'perSec')}`);
    this._setText(this.elOrdersStat, `${t(loc, 'ordersDone')}: ${st.totalOrdersCompleted}`);
    this._setText(this.elDiscoveredStat, `${t(loc, 'discovered')}: ${st.discoveredHighestTier}/${DESSERTS.length}`);
    this._setText(this.btnMute, st.muted ? '🔇' : '🔊');
    this._setText(this.btnBgm, st.bgmMuted ? '♪✕' : '🎵');
    this.btnMute.setAttribute('aria-pressed', String(st.muted));
    this.btnBgm.setAttribute('aria-pressed', String(st.bgmMuted));
    this.btnBgm.classList.toggle('muted-pill', st.bgmMuted);

    // Unspent Talent Points + Claimable Daily Rewards badge on Archive button & tabs
    const availTalents = this.engine.getAvailableTalentPoints();
    const dailyClaimable = this.engine.getDailySummary().claimableCount;
    const totalArchiveAlert = availTalents + dailyClaimable;
    this._setText(this.elRecipesTalentBadge, String(totalArchiveAlert));
    this.elRecipesTalentBadge.classList.toggle('hidden', totalArchiveAlert === 0);
    this._setText(this.elTabDailyBadge, String(dailyClaimable));
    this.elTabDailyBadge.classList.toggle('hidden', dailyClaimable === 0);
    this._setText(this.elTabTalentsBadge, String(availTalents));
    this.elTabTalentsBadge.classList.toggle('hidden', availTalents === 0);

    // Fever bar
    if (st.feverRemainingSec > 0) {
      const pct = Math.min(100, (st.feverRemainingSec / 20) * 100);
      this.elFeverFill.style.width = `${pct}%`;
      this.elFeverFill.classList.add('active');
      this._setText(this.elFeverLabel, `🔥 ${t(loc, 'feverActive')} (${Math.ceil(st.feverRemainingSec)}s)`);
    } else {
      const pct = Math.min(100, (st.feverProgress / FEVER_THRESHOLD) * 100);
      this.elFeverFill.style.width = `${pct}%`;
      this.elFeverFill.classList.remove('active');
      this._setText(this.elFeverLabel, `${t(loc, 'fever')} ${Math.floor(pct)}%`);
    }

    // 2x Boost button
    if (st.boostRemainingSec > 0) {
      this.btnBoost.disabled = true;
      this.btnBoost.className = 'pill-btn boost-btn active';
      this._setText(this.btnBoost, `⚡ ${t(loc, 'boostActive')} ${Math.ceil(st.boostRemainingSec)}s`);
    } else if (st.boostCooldownSec > 0) {
      this.btnBoost.disabled = true;
      this.btnBoost.className = 'pill-btn boost-btn cooldown';
      this._setText(this.btnBoost, `⏳ ${t(loc, 'boostCooldown')} ${Math.ceil(st.boostCooldownSec)}s`);
    } else {
      this.btnBoost.disabled = false;
      this.btnBoost.className = 'pill-btn boost-btn ready';
      this._setText(this.btnBoost, `⚡ ${t(loc, 'boostReady')}`);
    }

    // Single-line Quest bar
    const q = this.engine.getCurrentQuest();
    this._setText(this.elQuestText, `🎯 ${loc === 'zh' ? q.zh : q.en}`);
    this._setText(this.elQuestProgress, `${q.progress}/${q.target}`);
    this.elQuestBar.classList.toggle('ready', q.completed);
    this.btnQuestClaim.disabled = !q.completed;
    this._setText(this.elQuestClaimLabel, q.completed ? t(loc, 'claim') : '');
    this.elQuestClaimLabel.classList.toggle('hidden', !q.completed);
    this._setText(this.elQuestClaimCost, formatCoins(q.reward, 'floor'));

    // Quick Lucky Wheel button on Quest Bar when free spin token(s) are ready
    const wheelToks = st.wheelTokens;
    this.btnWheelQuick.classList.toggle('hidden', wheelToks <= 0);
    this._setText(this.elWheelQuickCount, String(wheelToks));

    // Prestige / New Branch button
    const prestige = this.engine.getPrestigePreview();
    this.btnPrestige.disabled = !prestige.canPrestige;
    this.btnPrestige.classList.toggle('ready', prestige.canPrestige);
    this._setText(
      this.btnPrestige,
      prestige.canPrestige
        ? `🌟 ${t(loc, 'branchBtn')} (+${prestige.starsToGain} ★)`
        : `🔒 ${t(loc, 'branchLocked', { n: prestige.nextBranchNumber })}`
    );
    this.btnMobileBranch.classList.toggle('ready', prestige.canPrestige);
    this.btnMobileBranch.disabled = !prestige.canPrestige;

    // Mobile Upgrade affordable badge
    const affordableCount = this.engine.getAffordableUpgradeCount();
    this._setText(this.elMobileUpgradeBadge, String(affordableCount));
    this.elMobileUpgradeBadge.classList.toggle('hidden', affordableCount === 0);

    // ×1 / MAX toggle label
    const isMaxMode = this._buyMode === 'max';
    this._setText(this.btnBuyMode, isMaxMode ? t(loc, 'buyModeMax') : t(loc, 'buyMode1x'));
    this.btnBuyMode.classList.toggle('max-mode', isMaxMode);

    // Upgrade cards with current -> next preview + Cat Helper pause toggle
    for (const key of UPGRADE_KEYS) {
      const def = UPGRADES[key];
      const level = st.upgrades[key];
      const isMax = level >= def.maxLevel;
      const singleCost = getUpgradeCost(key, level);
      const maxPlan = isMaxMode && !isMax ? this.engine.getMaxAffordableUpgrade(key) : null;
      const buyCount = maxPlan && maxPlan.count > 0 ? maxPlan.count : 1;
      const cost = maxPlan && maxPlan.count > 0 ? maxPlan.totalCost : singleCost;
      const canAfford = !isMax && st.coins >= cost;
      const els = this.upgradeEls[key];

      this._setText(els.name, t(loc, `upgrades.${key}.name`));
      this._setText(els.desc, t(loc, `upgrades.${key}.desc`));
      this._setText(els.level, `Lv.${level}/${def.maxLevel}`);

      if (key === 'autoMerge' && els.pauseBtn) {
        els.pauseBtn.classList.toggle('hidden', level === 0);
        els.pauseBtn.classList.toggle('paused', st.autoMergePaused);
        this._setText(els.pauseBtn, st.autoMergePaused ? t(loc, 'helperPaused') : t(loc, 'helperActive'));
      }

      if (key === 'ovenSpeed') {
        const cur = getOvenIntervalSec(level);
        const eff = isMax
          ? t(loc, 'upgrades.ovenSpeed.effect', { v: cur })
          : t(loc, 'upgrades.ovenSpeed.effectNext', { v: cur, n: getOvenIntervalSec(level + 1) });
        this._setText(els.effect, eff);
      } else if (key === 'baseTier') {
        const cur = getSpawnTier(level);
        const eff = isMax
          ? t(loc, 'upgrades.baseTier.effect', { v: cur })
          : t(loc, 'upgrades.baseTier.effectNext', { v: cur, n: getSpawnTier(level + 1) });
        this._setText(els.effect, eff);
      } else if (key === 'autoMerge') {
        let eff = '';
        if (level === 0) {
          eff = t(loc, 'upgrades.autoMerge.effectOff', { n: getAutoMergeIntervalSec(1) });
        } else if (isMax) {
          eff = t(loc, 'upgrades.autoMerge.effect', { v: getAutoMergeIntervalSec(level) });
        } else {
          eff = t(loc, 'upgrades.autoMerge.effectNext', {
            v: getAutoMergeIntervalSec(level),
            n: getAutoMergeIntervalSec(level + 1),
          });
        }
        this._setText(els.effect, eff);
      } else if (key === 'profitMult') {
        const cur = getProfitMultiplier(level).toFixed(2);
        const eff = isMax
          ? t(loc, 'upgrades.profitMult.effect', { v: cur })
          : t(loc, 'upgrades.profitMult.effectNext', { v: cur, n: getProfitMultiplier(level + 1).toFixed(2) });
        this._setText(els.effect, eff);
      } else if (key === 'expandBoard') {
        const eff = isMax
          ? t(loc, 'upgrades.expandBoard.effect', { v: 20 })
          : t(loc, 'upgrades.expandBoard.effectNext', { v: 16, n: 20 });
        this._setText(els.effect, eff);
      }

      if (isMax) {
        els.btn.disabled = true;
        els.btnBadge.classList.add('hidden');
        this._setText(els.btnCostText, t(loc, 'maxLevel'));
        els.btn.title = '';
        els.card.classList.remove('affordable');
      } else {
        els.btn.disabled = !canAfford;
        els.btnBadge.classList.remove('hidden');
        const costStr = formatCoins(cost, 'ceil');
        this._setText(els.btnCostText, buyCount > 1 ? `+${buyCount} · ${costStr}` : costStr);
        if (!canAfford) {
          const shortBy = Math.ceil(cost - st.coins);
          els.btn.title = loc === 'zh'
            ? `需要 ${cost.toLocaleString()} G（还差 ${shortBy.toLocaleString()} G）`
            : `Cost: ${cost.toLocaleString()} G (Need ${shortBy.toLocaleString()} more)`;
        } else {
          els.btn.title = '';
        }
        els.card.classList.toggle('affordable', canAfford);
      }
    }
  }
}
