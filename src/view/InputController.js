// @ts-check
/**
 * Unified Pointer Events controller for mouse & touch interaction on the Canvas (v1.1).
 * Supports:
 * - Dragging desserts to merge / move / swap
 * - Double-click / double-tap a dessert to quick-merge with its nearest identical partner
 * - Dragging a dessert to the Recycle/Sell Bin to sell for coins
 * - Tapping a Mystery Gift Box to pop it open
 * - Tapping the Sort button to organize the tray by tier
 * - Dragging or tapping a Cat Customer card to deliver matching dessert
 * - Tapping the Magic Oven button to accelerate baking
 */

export class InputController {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {import('../core/GameEngine.js').GameEngine} engine
   * @param {import('./CanvasRenderer.js').CanvasRenderer} renderer
   * @param {import('./SoundSynth.js').SoundSynth} sound
   */
  constructor(canvas, engine, renderer, sound) {
    this.canvas = canvas;
    this.engine = engine;
    this.renderer = renderer;
    this.sound = sound;

    /** @type {number | null} */
    this._activePointerId = null;
    this._downX = 0;
    this._downY = 0;
    this._lastTapCell = -1;
    this._lastTapTime = 0;

    this._onDown = this._handleDown.bind(this);
    this._onMove = this._handleMove.bind(this);
    this._onUp = this._handleUp.bind(this);

    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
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
   * @param {{ x: number, y: number }} pt
   */
  _hitCell(pt) {
    const cells = this.renderer.layout.cellRects;
    for (let i = 0; i < cells.length; i++) {
      if (this._inRect(pt, cells[i])) return i;
    }
    return -1;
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

  /**
   * @param {PointerEvent} e
   */
  _handleDown(e) {
    if (this._activePointerId !== null) return;
    this.sound.unlock();
    const pt = this._getPoint(e);
    this._downX = pt.x;
    this._downY = pt.y;

    // 1. Magic Oven tap
    if (this._inRect(pt, this.renderer.layout.ovenRect)) {
      const res = this.engine.tapOven();
      if (res.boardFull) this.sound.playError();
      else this.sound.playOvenTap();
      return;
    }

    // 2. One-tap Sort button
    if (this._inRect(pt, this.renderer.layout.sortRect)) {
      this.engine.sortBoard();
      this.sound.playSort();
      return;
    }

    // 3. Tap Cat Customer card to auto-deliver matching dessert
    const orderId = this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrderByClick(orderId);
      if (!res.success) this.sound.playError();
      return;
    }

    // 4. Board cell interaction (Gift Box tap OR Dessert drag/double-tap)
    const cellIdx = this._hitCell(pt);
    if (cellIdx >= 0) {
      const item = this.engine.state.board[cellIdx];
      if (!item) return;

      // Tap Mystery Gift Box to pop it open immediately!
      if (item.isGift) {
        const res = this.engine.openGiftBox(cellIdx);
        if (res.opened) this.sound.playGiftOpen();
        return;
      }

      this._activePointerId = e.pointerId;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore synthetic events
      }
      this.renderer.dragState = {
        cellIdx,
        tier: item.tier,
        x: pt.x,
        y: pt.y,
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
    if (this._activePointerId === null || e.pointerId !== this._activePointerId) return;
    if (!this.renderer.dragState) return;
    const pt = this._getPoint(e);
    this.renderer.dragState.x = pt.x;
    this.renderer.dragState.y = pt.y;
    this.renderer.dragState.hoverCell = this._hitCell(pt);
    this.renderer.dragState.hoverOrderId = this._hitOrder(pt);
    this.renderer.dragState.hoverSell = this._inRect(pt, this.renderer.layout.sellRect);
  }

  /**
   * @param {PointerEvent} e
   */
  _handleUp(e) {
    if (this._activePointerId === null || e.pointerId !== this._activePointerId) return;
    const drag = this.renderer.dragState;
    this._activePointerId = null;
    this.renderer.dragState = null;
    if (!drag) return;

    const pt = this._getPoint(e);
    const movedDist = Math.hypot(pt.x - this._downX, pt.y - this._downY);

    // 1. Drop onto Recycle/Sell Bin
    if (this._inRect(pt, this.renderer.layout.sellRect)) {
      const res = this.engine.sellItem(drag.cellIdx);
      if (res.sold) this.sound.playSell();
      else this.sound.playError();
      this._lastTapCell = -1;
      return;
    }

    // 2. Drop onto Cat Customer order
    const orderId = this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrder(drag.cellIdx, orderId);
      if (!res.success) this.sound.playError();
      this._lastTapCell = -1;
      return;
    }

    // 3. Drop onto another board cell
    const targetCell = this._hitCell(pt);
    if (targetCell >= 0 && targetCell !== drag.cellIdx) {
      this.engine.tryMoveOrMerge(drag.cellIdx, targetCell);
      this._lastTapCell = -1;
      return;
    }

    // 4. Quick Double-Tap / Double-Click Merge on same cell
    if (movedDist < 12 && targetCell === drag.cellIdx) {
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
}
