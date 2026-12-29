// @ts-check
/**
 * PlatformAdapter contract and auto-detector.
 * Decouples storage, ads, and lifecycle hooks so the same game runs on:
 * - itch.io / standalone web (WebAdapter)
 * - CrazyGames / Poki (CrazyGamesAdapter)
 * - WeChat / Douyin Mini Games (WeChatAdapter)
 */

/**
 * @typedef {{
 *   readonly name: 'web' | 'crazygames' | 'poki' | 'wechat',
 *   readonly supportsAds: boolean,
 *   init(): Promise<void>,
 *   loadingStart?(): void,
 *   loadingStop?(): void,
 *   gameplayStart(): void,
 *   gameplayStop(): void,
 *   happyTime(): void,
 *   onAudioMuteChange?(cb: (muted: boolean) => void): () => void,
 *   showRewardedAd(placement: string): Promise<boolean>,
 *   loadStorage(key: string): string | null,
 *   saveStorage(key: string, value: string): void,
 *   onVisibilityChange(cb: (hidden: boolean) => void): () => void
 * }} PlatformAdapter
 */

import { WebAdapter } from './WebAdapter.js';
import { CrazyGamesAdapter } from './CrazyGamesAdapter.js';
import { PokiAdapter } from './PokiAdapter.js';
import { WeChatAdapter } from './WeChatAdapter.js';

/**
 * Auto-detect runtime environment and return the appropriate PlatformAdapter.
 * @returns {PlatformAdapter}
 */
export function createPlatformAdapter() {
  if (typeof window !== 'undefined') {
    /** @type {any} */
    const w = window;
    if (w.CrazyGames && w.CrazyGames.SDK) {
      return new CrazyGamesAdapter();
    }
    if (w.PokiSDK) {
      return new PokiAdapter();
    }
    if (w.wx && typeof w.wx.getStorageSync === 'function') {
      return new WeChatAdapter();
    }
  }
  return new WebAdapter();
}
