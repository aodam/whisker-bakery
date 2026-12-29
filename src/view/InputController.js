// @ts-check
/**
 * Unified Pointer + Keyboard controller for Whisker Bakery (v1.2).
 * Supports:
 * - Dragging desserts (with engine drag-lock so Cat Helper never steals dragged items!)
 * - Double-click / double-tap quick merge
 * - Dragging a dessert to the Recycle/Sell Bin
 * - Tapping Mystery Gift Box, Sort button, Magic Oven, Cat Order & Order Refresh (↻)
 * - Desktop hover tooltip tracking
 * - PC Keyboard shortcuts: Space (Oven), S (Sort), M (Mute SFX), B (Toggle Music)
 */

export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../core/GameEngine.js').GameEngine} engine
   * @param {import('./CanvasRenderer.js').CanvasRenderer} renderer
   * @param {import('./SoundSynth.js').SoundSynth} sound
   * @param {{ onAudioToggle?: () => void, onEscapeModal?: () => void, onQuickQuest?: () => void, onQuickBoost?: () => void, onQuickWheel?: () => void }} [hooks]
   */
  constructor(canvas, engine, renderer, sound, hooks = {}) {
    this.canvas = canvas;
    this.engine = engine;
    this.renderer = renderer;
    this.sound = sound;
    this.hooks = hooks;

    /** @type {number | null} */
    this._activePointerId = null;
    this._downX = 0;
    this._downY = 0;
    this._lastTapCell = -1;
    this._lastTapTime = 0;

    this._onDown = this._handleDown.bind(this);
    this._onMove = this._handleMove.bind(this);
    this._onUp = this._handleUp.bind(this);
    this._onLeave = this._handleLeave.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);

    canvas.addEventListener('pointerdown', this._onDown);
    canvas.addEventListener('pointerleave', this._onLeave);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
    window.addEventListener('keydown', this._onKeyDown);
  }

  /**
   * @param {PointerEvent} e
   */
  _getPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  /**
   * @param {{ x: number, y: number }} pt
   * @param {{ x: number, y: number, w: number, h: number }} rect
   */
  _inRect(pt, rect) {
    return pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h;
  }

  /**
   * Exact cell hit-test, with optional magnetic gutter snapping when dragging a dessert.
   * Prefers a nearby merge-compatible neighbor if dropped right on a cell border!
   * @param {{ x: number, y: number }} pt
   * @param {{ snapTier?: number, excludeCell?: number }} [snapOpts]
   */
  _hitCell(pt, snapOpts) {
    const cells = this.renderer.layout.cellRects;
    for (let i = 0; i < cells.length; i++) {
      if (this._inRect(pt, cells[i])) return i;
    }
    if (!snapOpts) return -1;

    // Smart magnetic drop assist within 16px of cell edges (great for touch screens!)
    const maxSnapDist = Math.max(16, this.renderer.layout.cellSize * 0.62);
    let bestIdx = -1;
    let bestScore = Infinity;
    for (let i = 0; i < cells.length; i++) {
      if (i === snapOpts.excludeCell) continue;
      const c = cells[i];
      const cx = c.x + c.w / 2;
      const cy = c.y + c.h / 2;
      const dist = Math.hypot(pt.x - cx, pt.y - cy);
      if (dist > maxSnapDist) continue;
      const it = this.engine.state.board[i];
      const isMergeMatch = Boolean(
        snapOpts.snapTier && it && !it.isGift && it.tier === snapOpts.snapTier && it.tier < 12
      );
      const score = isMergeMatch ? dist * 0.72 : dist;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  /**
   * @param {{ x: number, y: number }} pt
   */
  _hitOrderRefresh(pt) {
    for (const slot of this.renderer.layout.orderRects) {
      if (slot.refreshRect && this._inRect(pt, slot.refreshRect)) return slot.orderId;
    }
    return null;
  }

  /**
   * @param {{ x: number, y: number }} pt
   */
  _hitOrder(pt) {
    for (const slot of this.renderer.layout.orderRects) {
      if (this._inRect(pt, slot.rect)) return slot.orderId;
    }
    return null;
  }

  _handleLeave() {
    this.renderer.hoverCellIdx = -1;
  }

  /**
   * @param {PointerEvent} e
   */
  _handleDown(e) {
    if (this._activePointerId !== null) return;
    this.sound.unlock();
    this.renderer.markUserActive();
    const pt = this._getPoint(e);
    this._downX = pt.x;
    this._downY = pt.y;

    // 0. Floating Lucky Cat Balloon Visitor (checked first so it's effortless to pop!)
    const balloonPos = this.renderer.getBalloonScreenPos();
    if (balloonPos && Math.hypot(pt.x - balloonPos.x, pt.y - balloonPos.y) <= balloonPos.r * 1.45) {
      const res = this.engine.popLuckyBalloon();
      if (res.popped) this.sound.playBalloonPop();
      return;
    }

    // 0b. Playful Easter Egg: Pet the on-stage Chef Cat Helper!
    const chefPos = this.renderer.getChefHelperPos();
    if (chefPos && Math.hypot(pt.x - chefPos.x, pt.y - chefPos.y) <= chefPos.r * 1.35) {
      const res = this.engine.petChefHelper();
      if (res.petted) this.sound.playCatPurr();
      return;
    }

    // 0c. Playful Easter Egg: Ring owned Lucky Glass Wind Chime hanging on top-right awning!
    if (
      (this.engine.state.decor || []).includes('wind_chime') &&
      Math.hypot(pt.x - (this.renderer.width - 24), pt.y - (Math.max(14, this.renderer.layout.counterRect.y - 6) + 12)) <= 22
    ) {
      this.sound.playWindChime();
      this.renderer.ringWindChimeFx();
      return;
    }

    // 1. Magic Oven tap
    if (this._inRect(pt, this.renderer.layout.ovenRect)) {
      const res = this.engine.tapOven();
      if (res.boardFull) this.sound.playError();
      else this.sound.playOvenTap(this.engine.getOvenHeat());
      return;
    }

    // 2. Smart 1-tap safe Merge button
    if (this._inRect(pt, this.renderer.layout.mergeRect)) {
      this.renderer.mergeBtnScale = 0.86;
      const res = this.engine.mergeBestPair();
      if (res.action !== 'merge') this.sound.playError();
      return;
    }

    // 3. One-tap Sort button
    if (this._inRect(pt, this.renderer.layout.sortRect)) {
      this.engine.sortBoard();
      this.sound.playSort();
      return;
    }

    // 3. Order Refresh (↻) button on normal order card (check BEFORE card tap-to-deliver!)
    const refreshOrderId = this._hitOrderRefresh(pt);
    if (refreshOrderId) {
      const res = this.engine.refreshOrder(refreshOrderId);
      if (res.refreshed) this.sound.playSort();
      else this.sound.playError();
      return;
    }

    // 4. Tap Cat Customer card to auto-deliver matching dessert
    const orderId = this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrderByClick(orderId);
      if (!res.success) this.sound.playError();
      return;
    }

    // 5. Board cell interaction (Gift Box tap OR Dessert drag/double-tap)
    const cellIdx = this._hitCell(pt);
    if (cellIdx >= 0) {
      const item = this.engine.state.board[cellIdx];
      if (!item) return;

      if (item.isGift) {
        const res = this.engine.openGiftBox(cellIdx);
        if (res.opened) this.sound.playGiftOpen();
        return;
      }

      this._activePointerId = e.pointerId;
      this.engine.setLockedCell(cellIdx);
      this.renderer.hoverCellIdx = -1;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
      const liftY = e.pointerType === 'touch' ? -26 : 0;
      this.renderer.dragState = {
        cellIdx,
        tier: item.tier,
        x: pt.x,
        y: pt.y + liftY,
        liftY,
        hoverCell: cellIdx,
        hoverOrderId: null,
        hoverSell: false,
      };
    }
  }

  /**
   * @param {PointerEvent} e
   */
  _handleMove(e) {
    const pt = this._getPoint(e);

    // Passive mouse hover tracking for live dessert income tooltip
    if (this._activePointerId === null) {
      if (e.pointerType === 'mouse' || !e.pointerType) {
        this.renderer.hoverCellIdx = this._hitCell(pt);
      }
      return;
    }

    if (e.pointerId !== this._activePointerId || !this.renderer.dragState) return;
    const visualPt = { x: pt.x, y: pt.y + (this.renderer.dragState.liftY || 0) };
    this.renderer.dragState.x = visualPt.x;
    this.renderer.dragState.y = visualPt.y;
    this.renderer.dragState.hoverCell = this._hitCell(visualPt, {
      snapTier: this.renderer.dragState.tier,
      excludeCell: this.renderer.dragState.cellIdx,
    });
    this.renderer.dragState.hoverOrderId = this._hitOrder(visualPt) || this._hitOrder(pt);
    this.renderer.dragState.hoverSell =
      this._inRect(pt, this.renderer.layout.sellRect) || this._inRect(visualPt, this.renderer.layout.sellRect);
  }

  /**
   * @param {PointerEvent} e
   */
  _handleUp(e) {
    if (this._activePointerId === null || e.pointerId !== this._activePointerId) return;
    const drag = this.renderer.dragState;
    this._activePointerId = null;
    this.renderer.dragState = null;
    this.engine.setLockedCell(-1);
    if (!drag) return;

    const pt = this._getPoint(e);
    const visualPt = { x: pt.x, y: pt.y + (drag.liftY || 0) };
    const movedDist = Math.hypot(pt.x - this._downX, pt.y - this._downY);

    // 1. Drop onto Recycle/Sell Bin
    if (this._inRect(pt, this.renderer.layout.sellRect) || this._inRect(visualPt, this.renderer.layout.sellRect)) {
      const res = this.engine.sellItem(drag.cellIdx);
      if (res.sold) this.sound.playSell();
      else this.sound.playError();
      this._lastTapCell = -1;
      return;
    }

    // 2. Drop onto Cat Customer order
    const orderId = this._hitOrder(visualPt) || this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrder(drag.cellIdx, orderId);
      if (!res.success) this.sound.playError();
      this._lastTapCell = -1;
      return;
    }

    // 3. Drop onto another board cell (with touch-friendly magnetic snap)
    const exactCell = this._hitCell(pt);
    const targetCell = movedDist < 12
      ? exactCell
      : this._hitCell(visualPt, { snapTier: drag.tier, excludeCell: drag.cellIdx });
    if (targetCell >= 0 && targetCell !== drag.cellIdx) {
      this.engine.tryMoveOrMerge(drag.cellIdx, targetCell);
      this._lastTapCell = -1;
      return;
    }

    // 4. Quick Double-Tap / Double-Click Merge on same cell
    if (movedDist < 12 && exactCell === drag.cellIdx) {
      const now = performance.now();
      if (this._lastTapCell === drag.cellIdx && now - this._lastTapTime <= 340) {
        this._lastTapCell = -1;
        this._lastTapTime = 0;
        const res = this.engine.quickMergeAt(drag.cellIdx);
        if (res.action === 'none') {
          this.sound.playError();
        }
      } else {
        this._lastTapCell = drag.cellIdx;
        this._lastTapTime = now;
      }
    }
  }

  /**
   * PC Keyboard shortcuts (ignored while typing in text inputs or when a modal is open).
   * @param {KeyboardEvent} e
   */
  _handleKeyDown(e) {
    if (e.code === 'Escape') {
      this.hooks.onEscapeModal?.();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = /** @type {HTMLElement | null} */ (document.activeElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    // Ignore when any modal dialog is open
    if (document.querySelector('.modal-backdrop:not(.hidden)')) return;

    if (e.code === 'Space') {
      e.preventDefault();
      this.sound.unlock();
      this.renderer.markUserActive();
      const res = this.engine.tapOven();
      if (res.boardFull) this.sound.playError();
      else this.sound.playOvenTap(this.engine.getOvenHeat());
    } else if (e.code === 'KeyF') {
      this.sound.unlock();
      this.renderer.markUserActive();
      this.renderer.mergeBtnScale = 0.86;
      const res = this.engine.mergeBestPair();
      if (res.action !== 'merge') this.sound.playError();
    } else if (e.code === 'KeyS') {
      this.sound.unlock();
      this.renderer.markUserActive();
      this.engine.sortBoard();
      this.sound.playSort();
    } else if (e.code === 'Digit1' || e.code === 'Digit2') {
      this.sound.unlock();
      this.renderer.markUserActive();
      const ord = this.engine.state.orders[e.code === 'Digit1' ? 0 : 1];
      if (ord) {
        const res = this.engine.deliverOrderByClick(ord.id);
        if (!res.success) this.sound.playError();
      }
    } else if (e.code === 'KeyQ') {
      this.sound.unlock();
      this.renderer.markUserActive();
      this.hooks.onQuickQuest?.();
    } else if (e.code === 'KeyE') {
      this.sound.unlock();
      this.renderer.markUserActive();
      this.hooks.onQuickBoost?.();
    } else if (e.code === 'KeyW') {
      this.sound.unlock();
      this.renderer.markUserActive();
      this.hooks.onQuickWheel?.();
    } else if (e.code === 'KeyM') {
      const next = !this.engine.state.muted;
      this.engine.setMuted(next);
      this.sound.setMuted(next);
      this.hooks.onAudioToggle?.();
    } else if (e.code === 'KeyB') {
      const next = !this.engine.state.bgmMuted;
      this.engine.setBgmMuted(next);
      this.sound.setBgmMuted(next);
      this.hooks.onAudioToggle?.();
    }
  }
}
