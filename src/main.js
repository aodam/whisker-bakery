// @ts-check
/**
 * Main entry point for Whisker Bakery: Merge & Idle (v1.1).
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
  adapter.loadingStart?.();
  await adapter.init();

  const engine = new GameEngine();
  const saveManager = new SaveManager(engine, adapter);
  const hadSave = saveManager.load();

  const sound = new SoundSynth();
  sound.setMuted(engine.state.muted);
  sound.setBgmMuted(engine.state.bgmMuted);
  sound.setSfxVolume(engine.state.sfxVolume);
  sound.setBgmVolume(engine.state.bgmVolume);
  sound.setMusicMood(engine.state.activeThemeIndex, engine.state.feverRemainingSec > 0);

  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game-canvas'));
  const stageWrap = /** @type {HTMLElement} */ (document.getElementById('stage-wrap'));
  const renderer = new CanvasRenderer(canvas, engine);
  const ui = new UIOverlay(engine, adapter, sound, saveManager);
  new InputController(canvas, engine, renderer, sound, {
    onAudioToggle: () => {
      saveManager.saveNow();
      ui.updateHUD();
    },
    onEscapeModal: () => {
      ui.closeTopModal();
    },
    onQuickQuest: () => {
      ui.triggerQuickQuest();
    },
    onQuickBoost: () => {
      ui.triggerQuickBoost();
    },
    onQuickWheel: () => {
      ui.triggerQuickWheel();
    },
  });

  // Sync portal-level mute settings (e.g. CrazyGames mute button)
  adapter.onAudioMuteChange?.((portalMuted) => {
    sound.setMuted(portalMuted || engine.state.muted);
    sound.setBgmMuted(portalMuted || engine.state.bgmMuted);
  });

  // Register lightweight PWA Service Worker only at top-level (never inside game portal iframes)
  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    window.self === window.top &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')
  ) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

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
        adapter.loadingStop?.();
  adapter.gameplayStart();
      }
    }
  });

  if (hadSave) {
    const offline = engine.calculateOfflineEarnings();
    if (offline.shouldShowModal) {
      ui.showOfflineModal(offline);
    } else {
      engine.state.lastSavedAt = Date.now();
    }
  }

  adapter.loadingStop?.();
  adapter.gameplayStart();

  /** @type {any} */ (window).__WHISKER_BAKERY__ = { engine, renderer, ui, adapter, saveManager, sound };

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
        sound.setMusicMood(engine.state.activeThemeIndex, engine.state.feverRemainingSec > 0);
        ui.updateHUD();
        saveManager.maybeAutoSave();
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootstrap();
