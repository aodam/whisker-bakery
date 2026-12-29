// @ts-check
/**
 * SaveManager handles throttled persistence via the active PlatformAdapter.
 */
import { SAVE_STORAGE_KEY } from './config.js';

export class SaveManager {
  /**
   * @param {import('./GameEngine.js').GameEngine} engine
   * @param {import('../platform/PlatformAdapter.js').PlatformAdapter} adapter
   */
  constructor(engine, adapter) {
    this.engine = engine;
    this.adapter = adapter;
    this._dirty = false;
    this._lastWriteMs = 0;
    this._throttleMs = 5000;
  }

  /**
   * Load existing save from platform storage if present.
   * @returns {boolean}
   */
  load() {
    const raw = this.adapter.loadStorage(SAVE_STORAGE_KEY);
    return this.engine.loadSerialized(raw);
  }

  /**
   * Mark state dirty so it gets flushed on next throttle window.
   */
  markDirty() {
    this._dirty = true;
  }

  /**
   * Flush immediately to storage.
   */
  saveNow() {
    try {
      const json = this.engine.serialize();
      this.adapter.saveStorage(SAVE_STORAGE_KEY, json);
      this._dirty = false;
      this._lastWriteMs = Date.now();
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }

  /**
   * Called periodically by main loop to flush dirty state safely.
   */
  maybeAutoSave() {
    const now = Date.now();
    if (now - this._lastWriteMs >= this._throttleMs) {
      this.saveNow();
    }
  }
}
