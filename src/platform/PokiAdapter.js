// @ts-check
/**
 * Poki SDK v2 adapter.
 * Automatically activated when window.PokiSDK is injected on Poki.com.
 */
import { WebAdapter } from './WebAdapter.js';

export class PokiAdapter extends WebAdapter {
  constructor() {
    super();
    /** @type {'poki'} */
    this.name = 'poki';
    this.supportsAds = true;
    /** @type {any} */
    this._sdk = null;
    this._gameplayActive = false;
  }

  async init() {
    /** @type {any} */
    const w = window;
    if (w.PokiSDK) {
      this._sdk = w.PokiSDK;
      try {
        await this._sdk.init();
      } catch {
        // Fallback gracefully if blocked by adblock
      }
    }
  }

  loadingStop() {
    try {
      this._sdk?.gameLoadingFinished?.();
    } catch {
      // no-op
    }
  }

  gameplayStart() {
    if (this._gameplayActive) return;
    this._gameplayActive = true;
    try {
      this._sdk?.gameplayStart?.();
    } catch {
      // no-op
    }
  }

  gameplayStop() {
    if (!this._gameplayActive) return;
    this._gameplayActive = false;
    try {
      this._sdk?.gameplayStop?.();
    } catch {
      // no-op
    }
  }

  /**
   * @param {string} _placement
   */
  async showRewardedAd(_placement) {
    if (!this._sdk?.rewardedBreak) return true;
    try {
      this.gameplayStop();
      const granted = await this._sdk.rewardedBreak();
      this.gameplayStart();
      return Boolean(granted);
    } catch {
      this.gameplayStart();
      return false;
    }
  }
}
