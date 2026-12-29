// @ts-check
/**
 * WeChat / Douyin Mini Game adapter skeleton.
 * Ready to wire up rewarded video adUnitId once software copyright & ICP filing are approved.
 */
export class WeChatAdapter {
  /**
   * @param {{ rewardedAdUnitId?: string }} [config]
   */
  constructor(config = {}) {
    /** @type {'wechat'} */
    this.name = 'wechat';
    this.supportsAds = true;
    this._adUnitId = config.rewardedAdUnitId || '';
    /** @type {any} */
    this._wx = typeof window !== 'undefined' ? /** @type {any} */ (window).wx : null;
  }

  async init() {
    // Enable share menu in WeChat Mini Game
    try {
      this._wx?.showShareMenu?.({ withShareTicket: true });
    } catch {
      // no-op
    }
  }

  gameplayStart() {}
  gameplayStop() {}
  happyTime() {}

  /**
   * @param {string} _placement
   */
  async showRewardedAd(_placement) {
    if (!this._wx?.createRewardedVideoAd || !this._adUnitId) {
      return true;
    }
    return new Promise((resolve) => {
      try {
        const videoAd = this._wx.createRewardedVideoAd({ adUnitId: this._adUnitId });
        const onClose = (/** @type {any} */ res) => {
          videoAd.offClose(onClose);
          resolve(!res || res.isEnded);
        };
        videoAd.onClose(onClose);
        videoAd.show().catch(() => {
          videoAd.load().then(() => videoAd.show()).catch(() => resolve(false));
        });
      } catch {
        resolve(false);
      }
    });
  }

  /**
   * @param {string} key
   */
  loadStorage(key) {
    try {
      const val = this._wx?.getStorageSync?.(key);
      return typeof val === 'string' && val.length > 0 ? val : null;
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
      this._wx?.setStorageSync?.(key, value);
    } catch {
      // no-op
    }
  }

  /**
   * @param {(hidden: boolean) => void} cb
   */
  onVisibilityChange(cb) {
    const onHide = () => cb(true);
    const onShow = () => cb(false);
    this._wx?.onHide?.(onHide);
    this._wx?.onShow?.(onShow);
    return () => {
      this._wx?.offHide?.(onHide);
      this._wx?.offShow?.(onShow);
    };
  }
}
