// @ts-check
/**
 * Unified Pointer Events controller for mouse & touch interaction on the Canvas.
 * Supports:
 * - Dragging desserts to merge / move / swap
 * - Dragging a dessert directly onto a matching Cat Customer to deliver
 * - Tapping a Cat Customer card to auto-deliver a matching dessert from the board
 * - Tapping the Magic Oven button to speed up baking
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

    this._onDown = this._handleDown.bind(this);
    this._onMove = this._handleMove.bind(this);
    this._onUp = this._handleUp.bind(this);

    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
  }

  /**
   * Convert client coordinates into logical canvas CSS coordinates.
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

    // 1. Magic Oven tap
    if (this._inRect(pt, this.renderer.layout.ovenRect)) {
      const res = this.engine.tapOven();
      if (res.boardFull) {
        this.sound.playError();
      } else {
        this.sound.playOvenTap();
      }
      return;
    }

    // 2. Tap Cat Customer card to auto-deliver matching dessert
    const orderId = this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrderByClick(orderId);
      if (!res.success) {
        this.sound.playError();
      }
      return;
    }

    // 3. Pick up dessert from board cell to drag
    const cellIdx = this._hitCell(pt);
    if (cellIdx >= 0) {
      const item = this.engine.state.board[cellIdx];
      if (item) {
        this._activePointerId = e.pointerId;
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore if synthetic pointer event
        }
        this.renderer.dragState = {
          cellIdx,
          tier: item.tier,
          x: pt.x,
          y: pt.y,
          hoverCell: cellIdx,
          hoverOrderId: null,
        };
      }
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

    // Check drop on Cat Customer order
    const orderId = this._hitOrder(pt);
    if (orderId) {
      const res = this.engine.deliverOrder(drag.cellIdx, orderId);
      if (!res.success) {
        this.sound.playError();
      }
      return;
    }

    // Check drop on board cell
    const targetCell = this._hitCell(pt);
    if (targetCell >= 0 && targetCell !== drag.cellIdx) {
      this.engine.tryMoveOrMerge(drag.cellIdx, targetCell);
    }
  }
}
