// @ts-check
/**
 * Default web adapter for itch.io, GitHub Pages, Cloudflare Pages, and local play.
 */
export class WebAdapter {
  constructor() {
    /** @type {'web'} */
    this.name = 'web';
    this.supportsAds = false;
  }

  async init() {
    // Nothing async needed on plain web
  }

  loadingStart() {
    // Mapped to CrazyGames/Poki loading hooks when available
  }

  loadingStop() {
    // Mapped to CrazyGames/Poki loading hooks when available
  }

  gameplayStart() {
    // Hook available for analytics if desired
  }

  gameplayStop() {
    // Hook available for analytics if desired
  }

  happyTime() {
    // Celebration hook (mapped to SDK happytime on CrazyGames/Poki)
  }

  /**
   * Subscribe to external portal mute toggle (e.g. CrazyGames settings.muteAudio).
   * @param {(muted: boolean) => void} _cb
   */
  onAudioMuteChange(_cb) {
    return () => {};
  }

  /**
   * On plain web / itch.io without ad SDK, rewarded placements grant immediately
   * (gated by natural in-game cooldowns).
   * @param {string} _placement
   */
  async showRewardedAd(_placement) {
    return true;
  }

  /**
   * @param {string} key
   */
  loadStorage(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  /**
   * @param {string} key
   * @param {string} value
   */
  saveStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage restrictions inside sandboxed iframes
    }
  }

  /**
   * @param {(hidden: boolean) => void} cb
   */
  onVisibilityChange(cb) {
    const onVis = () => cb(document.hidden);
    const onBlur = () => cb(true);
    const onFocus = () => cb(false);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }
}
