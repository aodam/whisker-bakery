// @ts-check
/**
 * CrazyGames SDK v3 adapter skeleton.
 * Automatically activated when window.CrazyGames.SDK is injected by CrazyGames.
 */
import { WebAdapter } from './WebAdapter.js';

export class CrazyGamesAdapter extends WebAdapter {
  constructor() {
    super();
    /** @type {'crazygames'} */
    this.name = 'crazygames';
    this.supportsAds = true;
    /** @type {any} */
    this._sdk = null;
  }

  async init() {
    /** @type {any} */
    const w = window;
    if (w.CrazyGames && w.CrazyGames.SDK) {
      this._sdk = w.CrazyGames.SDK;
      try {
        await this._sdk.init();
      } catch {
        // Fallback gracefully if running outside CrazyGames QA tool
      }
    }
  }

  gameplayStart() {
    try {
      this._sdk?.game?.gameplayStart();
    } catch {
      // no-op
    }
  }

  gameplayStop() {
    try {
      this._sdk?.game?.gameplayStop();
    } catch {
      // no-op
    }
  }

  happyTime() {
    try {
      this._sdk?.game?.happytime();
    } catch {
      // no-op
    }
  }

  /**
   * Request a rewarded video ad through CrazyGames SDK.
   * @param {string} _placement
   */
  async showRewardedAd(_placement) {
    if (!this._sdk?.ad?.requestAd) return true;
    return new Promise((resolve) => {
      try {
        this._sdk.ad.requestAd('rewarded', {
          adFinished: () => resolve(true),
          adError: () => resolve(false),
        });
      } catch {
        resolve(false);
      }
    });
  }
}
