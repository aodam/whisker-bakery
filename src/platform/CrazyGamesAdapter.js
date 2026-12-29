// @ts-check
/**
 * CrazyGames SDK v3 adapter (v1.5).
 * Automatically activated when window.CrazyGames.SDK is injected by CrazyGames.
 * Implements loadingStart/Stop, gameplayStart/Stop, happytime, muteAudio sync & rewarded ads.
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
    this._gameplayActive = false;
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

  loadingStart() {
    try {
      this._sdk?.game?.loadingStart?.();
    } catch {
      // no-op
    }
  }

  loadingStop() {
    try {
      this._sdk?.game?.loadingStop?.();
    } catch {
      // no-op
    }
  }

  gameplayStart() {
    if (this._gameplayActive) return;
    this._gameplayActive = true;
    try {
      this._sdk?.game?.gameplayStart?.();
    } catch {
      // no-op
    }
  }

  gameplayStop() {
    if (!this._gameplayActive) return;
    this._gameplayActive = false;
    try {
      this._sdk?.game?.gameplayStop?.();
    } catch {
      // no-op
    }
  }

  happyTime() {
    try {
      this._sdk?.game?.happytime?.();
    } catch {
      // no-op
    }
  }

  /**
   * Sync CrazyGames portal muteAudio setting with in-game audio.
   * @param {(muted: boolean) => void} cb
   */
  onAudioMuteChange(cb) {
    try {
      if (typeof this._sdk?.game?.settings?.muteAudio === 'boolean') {
        cb(this._sdk.game.settings.muteAudio);
      }
      if (typeof this._sdk?.game?.addSettingsChangeListener === 'function') {
        const listener = (/** @type {any} */ settings) => {
          if (typeof settings?.muteAudio === 'boolean') {
            cb(settings.muteAudio);
          }
        };
        this._sdk.game.addSettingsChangeListener(listener);
        return () => {
          try {
            this._sdk?.game?.removeSettingsChangeListener?.(listener);
          } catch {
            // no-op
          }
        };
      }
    } catch {
      // no-op
    }
    return () => {};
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
          adStarted: () => this.gameplayStop(),
          adFinished: () => {
            this.gameplayStart();
            resolve(true);
          },
          adError: () => {
            this.gameplayStart();
            resolve(false);
          },
        });
      } catch {
        this.gameplayStart();
        resolve(false);
      }
    });
  }
}
