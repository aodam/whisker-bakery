// @ts-check
/**
 * Main entry point for Whisker Bakery: Merge & Idle.
 */

import { GameEngine } from './core/GameEngine.js';
import { SaveManager } from './core/SaveManager.js';
import { createPlatformAdapter } from './platform/PlatformAdapter.js';
import { SoundSynth } from './view/SoundSynth.js';
import { CanvasRenderer } from './view/CanvasRenderer.js';
import { InputController } from './view/InputController.js';
import { UIOverlay } from './view/UIOverlay.js';

async function bootstrap() {
  const adapter = createPlatformAdapter();
  await adapter.init();

  const engine = new GameEngine();
  const saveManager = new SaveManager(engine, adapter);
  const hadSave = saveManager.load();

  const sound = new SoundSynth();
  sound.setMuted(engine.state.muted);

  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game-canvas'));
  const stageWrap = /** @type {HTMLElement} */ (document.getElementById('stage-wrap'));
  const renderer = new CanvasRenderer(canvas, engine);
  new InputController(canvas, engine, renderer, sound);
  const ui = new UIOverlay(engine, adapter, sound, saveManager);

  // Sync canvas dimensions to container cleanly on resize / orientation change
  const syncSize = () => {
    const rect = stageWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      renderer.resize(rect.width, rect.height);
    }
  };
  syncSize();
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(syncSize).observe(stageWrap);
  } else {
    window.addEventListener('resize', syncSize);
  }

  // Handle tab visibility changes (auto-mute, auto-save, offline catch-up)
  let paused = false;
  adapter.onVisibilityChange((hidden) => {
    paused = hidden;
    sound.setHidden(hidden);
    if (hidden) {
      saveManager.saveNow();
      adapter.gameplayStop();
    } else {
      const offline = engine.calculateOfflineEarnings();
      if (offline.shouldShowModal) {
        ui.showOfflineModal(offline);
      } else {
        engine.state.lastSavedAt = Date.now();
        adapter.gameplayStart();
      }
    }
  });

  // Check offline earnings on initial load from an existing save
  if (hadSave) {
    const offline = engine.calculateOfflineEarnings();
    if (offline.shouldShowModal) {
      ui.showOfflineModal(offline);
    } else {
      engine.state.lastSavedAt = Date.now();
    }
  }

  adapter.gameplayStart();

  // Expose debug handle for automated QA verification
  /** @type {any} */ (window).__WHISKER_BAKERY__ = { engine, renderer, ui, adapter, saveManager };

  // Main animation & simulation loop
  let lastFrameMs = performance.now();
  let hudAccumulator = 0;

  /**
   * @param {number} nowMs
   */
  function frame(nowMs) {
    const dtSec = Math.min(0.1, Math.max(0, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    if (!paused) {
      engine.tick(dtSec);
      renderer.render(dtSec);

      hudAccumulator += dtSec;
      if (hudAccumulator >= 0.15) {
        hudAccumulator = 0;
        ui.updateHUD();
        saveManager.maybeAutoSave();
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootstrap();
