// @ts-check
/**
 * Procedural cozy vector art drawn directly onto Canvas 2D (v1.1).
 * Includes 12 desserts, 5 cats (+ VIP crown), Mystery Gift Box, hearts & stars.
 */

import { CAT_VARIANTS, getDessert } from '../core/config.js';

/**
 * Draw a rounded rectangle path.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x
 * @param {number} y
 * @param {number} w
 * @param {number} h
 * @param {number} r
 */
export function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/**
 * Draw a cute heart particle.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} size
 * @param {string} fill
 */
export function drawHeart(ctx, cx, cy, size, fill) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.45);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.15, -size * 0.55, -size * 0.95, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.55, -size * 0.95, size * 0.9, -size * 0.15, 0, size * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draw a 5-point star.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {string} fill
 * @param {string} stroke
 */
export function drawStar(ctx, cx, cy, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(ang) * rad;
    const y = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(1.2, r * 0.14);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw a glowing, wiggling Mystery Gift Box on the bakery tray.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} time
 */
export function drawGiftBox(ctx, cx, cy, r, time) {
  const wobble = Math.sin(time * 6) * 0.09;
  const pulse = 1 + Math.sin(time * 4.5) * 0.06;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(wobble);
  ctx.scale(pulse, pulse);

  // Soft golden aura
  const aura = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 0.98);
  aura.addColorStop(0, 'rgba(255, 209, 102, 0.55)');
  aura.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.98, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#5C3D2E';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.07);
  ctx.lineJoin = 'round';

  // Box body
  roundRectPath(ctx, -r * 0.54, -r * 0.24, r * 1.08, r * 0.8, r * 0.14);
  ctx.fillStyle = '#FF8FA3';
  ctx.fill();
  ctx.stroke();

  // Lid
  roundRectPath(ctx, -r * 0.62, -r * 0.44, r * 1.24, r * 0.28, r * 0.1);
  ctx.fillStyle = '#FF758F';
  ctx.fill();
  ctx.stroke();

  // Vertical golden ribbon
  ctx.fillStyle = '#FFD166';
  ctx.fillRect(-r * 0.13, -r * 0.44, r * 0.26, r * 1.0);
  ctx.strokeRect(-r * 0.13, -r * 0.44, r * 0.26, r * 1.0);

  // Ribbon bow loops on top
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.ellipse(-r * 0.22, -r * 0.54, r * 0.22, r * 0.13, -0.35, 0, Math.PI * 2);
  ctx.ellipse(r * 0.22, -r * 0.54, r * 0.22, r * 0.13, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Center "?" sparkle
  drawStar(ctx, r * 0.48, -r * 0.52, r * 0.16, '#FFF3B0', outline);

  ctx.restore();
}

/**
 * Draw any of the 12 dessert tiers centered at (cx, cy) with radius `r`.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} tier 1..12
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {{ showBadge?: boolean, time?: number, silhouette?: boolean }} [opts]
 */
export function drawDessert(ctx, tier, cx, cy, r, opts = {}) {
  const { showBadge = true, time = 0, silhouette = false } = opts;
  ctx.save();
  ctx.translate(cx, cy);

  if (silhouette) {
    ctx.filter = 'brightness(0.18) opacity(0.38)';
  }

  // Soft plate shadow under dessert
  ctx.fillStyle = 'rgba(92, 61, 46, 0.14)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.68, r * 0.66, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#5C3D2E';
  const lw = Math.max(1.6, r * 0.065);
  ctx.lineWidth = lw;
  ctx.strokeStyle = outline;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (tier) {
    case 1: {
      // Butter Dough
      ctx.fillStyle = '#F7E3B5';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, -r * 0.12, r * 0.2, r * 0.1, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(r * 0.04, -r * 0.34);
      ctx.rotate(-0.15);
      roundRectPath(ctx, -r * 0.22, -r * 0.12, r * 0.44, r * 0.24, r * 0.06);
      ctx.fillStyle = '#FFE169';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 2: {
      // Choco Chip Cookie
      ctx.fillStyle = '#D99B52';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E8B36F';
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5C3118';
      const chips = [
        [-0.25, -0.22, 0.11],
        [0.22, -0.18, 0.1],
        [-0.02, 0.08, 0.12],
        [-0.3, 0.22, 0.09],
        [0.26, 0.2, 0.1],
        [0.02, -0.35, 0.08],
      ];
      for (const [dx, dy, cr] of chips) {
        ctx.beginPath();
        ctx.arc(r * dx, r * dy, r * cr, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 3: {
      // Strawberry Frosted Donut
      ctx.fillStyle = '#F2BC79';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF8FA3';
      ctx.beginPath();
      ctx.arc(0, -r * 0.01, r * 0.61, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF5E8';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const spr = [
        [-0.38, -0.12, '#FFF3B0', 0.4],
        [0.36, -0.14, '#A8E6CF', -0.5],
        [-0.12, -0.42, '#FFFFFF', 0.1],
        [0.18, 0.36, '#FFD166', 0.6],
        [-0.28, 0.3, '#A9DEF9', -0.3],
      ];
      ctx.lineWidth = Math.max(2, r * 0.08);
      for (const [dx, dy, col, ang] of spr) {
        ctx.save();
        ctx.translate(r * dx, r * dy);
        ctx.rotate(/** @type {number} */ (ang));
        ctx.strokeStyle = /** @type {string} */ (col);
        ctx.beginPath();
        ctx.moveTo(-r * 0.08, 0);
        ctx.lineTo(r * 0.08, 0);
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 4: {
      // Vanilla Berry Cupcake
      ctx.fillStyle = '#F4A261';
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, r * 0.06);
      ctx.lineTo(r * 0.48, r * 0.06);
      ctx.lineTo(r * 0.36, r * 0.64);
      ctx.lineTo(-r * 0.36, r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92,61,46,0.35)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.12);
      ctx.lineTo(-r * 0.12, r * 0.6);
      ctx.moveTo(r * 0.16, r * 0.12);
      ctx.lineTo(r * 0.12, r * 0.6);
      ctx.stroke();
      ctx.strokeStyle = outline;

      ctx.fillStyle = '#FFF8F0';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.6, r * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE5EC';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.24, r * 0.42, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(0, -r * 0.48, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-r * 0.06, -r * 0.53, r * 0.05, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 5: {
      // Strawberry Daifuku Mochi
      ctx.fillStyle = '#FFF0F5';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.14, r * 0.68, r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 143, 163, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, r * 0.24, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.34, r * 0.24, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.3, r * 0.22, -r * 0.02);
      ctx.quadraticCurveTo(0, r * 0.1, -r * 0.22, -r * 0.02);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.3, 0, -r * 0.6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#52B788';
      ctx.beginPath();
      ctx.ellipse(r * 0.2, -r * 0.44, r * 0.16, r * 0.08, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 6: {
      // Matcha Swiss Roll
      ctx.fillStyle = '#70A92A';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 0.68, r * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7FDE8';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 0.52, r * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#5B8E1D';
      ctx.lineWidth = Math.max(2.5, r * 0.12);
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 4.2; a += 0.2) {
        const sr = (a / (Math.PI * 4.2)) * r * 0.42;
        const px = Math.cos(a) * sr;
        const py = r * 0.06 + Math.sin(a) * sr * 0.85;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.lineWidth = lw;
      ctx.strokeStyle = outline;
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(0, -r * 0.48, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 7: {
      // Caramel Custard Pudding
      ctx.fillStyle = '#FFE082';
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, -r * 0.36);
      ctx.lineTo(r * 0.42, -r * 0.36);
      ctx.lineTo(r * 0.64, r * 0.56);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.64, r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8D3B12';
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.34);
      ctx.quadraticCurveTo(0, -r * 0.52, r * 0.44, -r * 0.34);
      ctx.lineTo(r * 0.5, -r * 0.04);
      ctx.quadraticCurveTo(r * 0.32, r * 0.12, r * 0.18, -r * 0.04);
      ctx.quadraticCurveTo(0, r * 0.18, -r * 0.18, -r * 0.04);
      ctx.quadraticCurveTo(-r * 0.34, r * 0.1, -r * 0.5, -r * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.28, r * 0.14, r * 0.05, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 8: {
      // Blueberry Cheese Tart
      ctx.fillStyle = '#E5B26B';
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, r * 0.05);
      ctx.lineTo(r * 0.66, r * 0.05);
      ctx.lineTo(r * 0.5, r * 0.58);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.5, r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF9EC';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.04, r * 0.62, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const berries = [[-0.26, -0.08], [0.26, -0.08], [0, -0.24], [-0.14, 0.05], [0.14, 0.05]];
      for (const [bx, by] of berries) {
        ctx.fillStyle = '#5E60CE';
        ctx.beginPath();
        ctx.arc(r * bx, r * by, r * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#BDB2FF';
        ctx.beginPath();
        ctx.arc(r * bx - r * 0.04, r * by - r * 0.05, r * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 9: {
      // Stacked Pastel Macaron Tower
      const layers = [
        { y: 0.34, col: '#A9DEF9', cream: '#FFFDF7' },
        { y: -0.02, col: '#FFD6A5', cream: '#FFFDF7' },
        { y: -0.38, col: '#FF99C8', cream: '#FFFDF7' },
      ];
      for (const l of layers) {
        ctx.fillStyle = l.col;
        roundRectPath(ctx, -r * 0.54, r * (l.y + 0.06), r * 1.08, r * 0.18, r * 0.09);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = l.cream;
        roundRectPath(ctx, -r * 0.48, r * (l.y - 0.02), r * 0.96, r * 0.1, r * 0.05);
        ctx.fill();
        ctx.fillStyle = l.col;
        ctx.beginPath();
        ctx.ellipse(0, r * (l.y - 0.06), r * 0.54, r * 0.16, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 10: {
      // Golden Butter Croissant
      ctx.fillStyle = '#F4A261';
      ctx.beginPath();
      ctx.ellipse(-r * 0.42, r * 0.24, r * 0.24, r * 0.18, -0.5, 0, Math.PI * 2);
      ctx.ellipse(r * 0.42, r * 0.24, r * 0.24, r * 0.18, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F7B267';
      ctx.beginPath();
      ctx.ellipse(-r * 0.24, r * 0.06, r * 0.32, r * 0.28, -0.35, 0, Math.PI * 2);
      ctx.ellipse(r * 0.24, r * 0.06, r * 0.32, r * 0.28, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFC875';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.08, r * 0.34, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.06, -r * 0.2, r * 0.14, r * 0.07, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 11: {
      // Rainbow Mille Crepe Cake Slice
      const stripes = ['#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#BDB2FF'];
      const topY = -r * 0.36;
      const sliceH = r * 0.92;
      const bandH = sliceH / stripes.length;
      for (let i = 0; i < stripes.length; i++) {
        ctx.fillStyle = stripes[i];
        ctx.fillRect(-r * 0.56, topY + i * bandH, r * 1.12, bandH + 1);
      }
      roundRectPath(ctx, -r * 0.56, topY, r * 1.12, sliceH, r * 0.1);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, topY, r * 0.58, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      drawStar(ctx, 0, topY - r * 0.2, r * 0.18, '#FFD166', outline);
      break;
    }

    case 12:
    default: {
      // Royal Crown Cake
      const pulse = 1 + Math.sin(time * 4) * 0.06;
      const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 0.95 * pulse);
      grad.addColorStop(0, 'rgba(255, 215, 0, 0.48)');
      grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF5F8';
      roundRectPath(ctx, -r * 0.62, r * 0.06, r * 1.24, r * 0.52, r * 0.12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FF5C8A';
      ctx.fillRect(-r * 0.6, r * 0.24, r * 1.2, r * 0.16);

      ctx.fillStyle = '#FFF9EC';
      roundRectPath(ctx, -r * 0.44, -r * 0.28, r * 0.88, r * 0.36, r * 0.1);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.28);
      ctx.lineTo(-r * 0.36, -r * 0.62);
      ctx.lineTo(-r * 0.14, -r * 0.44);
      ctx.lineTo(0, -r * 0.72);
      ctx.lineTo(r * 0.14, -r * 0.44);
      ctx.lineTo(r * 0.36, -r * 0.62);
      ctx.lineTo(r * 0.3, -r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(0, -r * 0.42, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Subtle twinkle for high-tier desserts (Lv.7+ gentle glow, Lv.9+ golden star)
  if (!silhouette && tier >= 7 && time > 0) {
    const sp = 0.5 + 0.5 * Math.sin(time * 4.5 + tier * 1.3);
    if (sp > 0.32) {
      ctx.save();
      ctx.globalAlpha = sp * (tier >= 9 ? 0.9 : 0.65);
      drawStar(ctx, -r * 0.52, -r * 0.5, r * (tier >= 9 ? 0.14 : 0.11), '#FFF9C4', '#D98C00');
      if (tier >= 10) {
        const sp2 = 0.5 + 0.5 * Math.cos(time * 5.2 + tier);
        ctx.globalAlpha = sp2 * 0.8;
        drawStar(ctx, r * 0.48, -r * 0.44, r * 0.1, '#FFE5EC', '#FF5C8A');
      }
      ctx.restore();
    }
  }

  // Tier badge pill
  if (showBadge && !silhouette) {
    const dessert = getDessert(tier);
    const bx = r * 0.56;
    const by = r * 0.54;
    const br = Math.max(5.8, Math.min(r * 0.34, Math.max(6.2, r * 0.28)));
    ctx.fillStyle = tier >= 10 ? '#FFD700' : tier >= 6 ? '#FF8FA3' : '#FFF8EC';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.2, r * 0.05);
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4A2C1D';
    ctx.font = `800 ${Math.round(br * 1.15)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(dessert.tier), bx, by + 0.5);
  }

  ctx.restore();
}

/**
 * Draw an adorable cat customer bust with blinking animation, happy state, and optional VIP crown.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} variantId
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} time
 * @param {boolean} excited
 * @param {boolean} [isVip]
 */
export function drawCatCustomer(ctx, variantId, cx, cy, r, time, excited, isVip = false) {
  const cat = CAT_VARIANTS[variantId % CAT_VARIANTS.length];
  const bob = Math.sin(time * (excited ? 9 : 3) + variantId) * r * (excited ? 0.08 : 0.03);
  const earTwitch = Math.sin(time * 2.3 + variantId * 3.7) > 0.94 ? 0.14 : 0;
  const blinking = !excited && Math.sin(time * 1.7 + variantId * 2.1) > 0.96;

  ctx.save();
  ctx.translate(cx, cy + bob);

  // Floating mini heart when cat sees its desired dessert ready on the tray!
  if (excited && time > 0) {
    const hp = (time * 1.2 + variantId * 0.37) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(hp * Math.PI) * 0.88;
    drawHeart(ctx, r * 0.72, -r * 0.45 - hp * r * 0.55, r * 0.18, '#FF758F');
    ctx.restore();
  }

  if (isVip) {
    const aura = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.15);
    aura.addColorStop(0, 'rgba(255, 215, 0, 0.45)');
    aura.addColorStop(1, 'rgba(255, 215, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  const outline = '#4A2C1D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.075);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ears (with playful right-ear twitch!)
  ctx.fillStyle = cat.ear;
  ctx.beginPath();
  ctx.moveTo(-r * 0.68, -r * 0.25);
  ctx.lineTo(-r * 0.56, -r * 0.88);
  ctx.lineTo(-r * 0.12, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.rotate(earTwitch);
  ctx.beginPath();
  ctx.moveTo(r * 0.68, -r * 0.25);
  ctx.lineTo(r * 0.56, -r * 0.88);
  ctx.lineTo(r * 0.12, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#FFB3C1';
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.34);
  ctx.lineTo(-r * 0.5, -r * 0.7);
  ctx.lineTo(-r * 0.24, -r * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.rotate(earTwitch);
  ctx.beginPath();
  ctx.moveTo(r * 0.55, -r * 0.34);
  ctx.lineTo(r * 0.5, -r * 0.7);
  ctx.lineTo(r * 0.24, -r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Head
  ctx.fillStyle = cat.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.76, r * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cat.stripe;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.42, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // VIP Crown
  if (isVip) {
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, -r * 0.56);
    ctx.lineTo(-r * 0.38, -r * 0.96);
    ctx.lineTo(-r * 0.14, -r * 0.74);
    ctx.lineTo(0, -r * 1.05);
    ctx.lineTo(r * 0.14, -r * 0.74);
    ctx.lineTo(r * 0.38, -r * 0.96);
    ctx.lineTo(r * 0.32, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  if (excited) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.02, r * 0.13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.28, -r * 0.02, r * 0.13, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else if (blinking) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.38, -r * 0.02);
    ctx.lineTo(-r * 0.18, -r * 0.02);
    ctx.moveTo(r * 0.18, -r * 0.02);
    ctx.lineTo(r * 0.38, -r * 0.02);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.04, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.04, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.31, -r * 0.08, r * 0.04, 0, Math.PI * 2);
    ctx.arc(r * 0.25, -r * 0.08, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Blush
  ctx.fillStyle = 'rgba(255, 130, 155, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.44, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.44, r * 0.14, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nose & mouth
  ctx.fillStyle = '#FF758F';
  ctx.beginPath();
  ctx.moveTo(-r * 0.08, r * 0.06);
  ctx.lineTo(r * 0.08, r * 0.06);
  ctx.lineTo(0, r * 0.14);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  ctx.arc(-r * 0.08, r * 0.18, r * 0.08, 0, Math.PI);
  ctx.arc(r * 0.08, r * 0.18, r * 0.08, 0, Math.PI);
  ctx.stroke();

  // Cute whiskers
  ctx.strokeStyle = 'rgba(74, 44, 29, 0.55)';
  ctx.lineWidth = Math.max(1.1, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, r * 0.06);
  ctx.lineTo(-r * 0.86, r * 0.01);
  ctx.moveTo(-r * 0.52, r * 0.18);
  ctx.lineTo(-r * 0.84, r * 0.22);
  ctx.moveTo(r * 0.52, r * 0.06);
  ctx.lineTo(r * 0.86, r * 0.01);
  ctx.moveTo(r * 0.52, r * 0.18);
  ctx.lineTo(r * 0.84, r * 0.22);
  ctx.stroke();

  // Collar + golden bell
  ctx.fillStyle = isVip ? '#FFD700' : cat.collar;
  roundRectPath(ctx, -r * 0.44, r * 0.52, r * 0.88, r * 0.18, r * 0.08);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, r * 0.66, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the floating Golden Lucky Cat Balloon visitor (Cookie-Clicker-style bonus surprise!).
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} time
 */
export function drawLuckyBalloon(ctx, cx, cy, r, time) {
  const sway = Math.sin(time * 4.2) * 0.11;
  const outline = '#5C3D2E';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(sway);

  // Soft radiant golden glow
  const glow = ctx.createRadialGradient(0, -r * 0.25, r * 0.15, 0, -r * 0.25, r * 1.45);
  glow.addColorStop(0, 'rgba(255, 224, 102, 0.58)');
  glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, -r * 0.25, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Balloon string
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.5, r * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, r * 0.28);
  ctx.quadraticCurveTo(r * 0.16, r * 0.55, 0, r * 0.82);
  ctx.stroke();

  // Balloon body (glossy golden-pink cat-eared balloon!)
  ctx.fillStyle = '#FFB703';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.075);
  // Little cat ears on top of the balloon
  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.62);
  ctx.lineTo(-r * 0.44, -r * 1.05);
  ctx.lineTo(-r * 0.12, -r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(r * 0.52, -r * 0.62);
  ctx.lineTo(r * 0.44, -r * 1.05);
  ctx.lineTo(r * 0.12, -r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -r * 0.3, r * 0.72, r * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glossy shine highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.26, -r * 0.52, r * 0.2, r * 0.11, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Cute golden "G" coin badge on balloon belly
  ctx.fillStyle = '#FFF8DC';
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#B45309';
  ctx.font = `900 ${Math.round(r * 0.34)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, -r * 0.23);

  // Dangling mini gift pouch charm
  roundRectPath(ctx, -r * 0.24, r * 0.78, r * 0.48, r * 0.38, r * 0.1);
  ctx.fillStyle = '#FF758F';
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the on-stage animated Chef Cat Helper wearing a mini chef hat!
 * - Patrolling: smiling eyes + little radial auto-merge charge ring
 * - Paused: curled cozy nap with floating "Zzz"
 * - Dashing/Merging: starry ecstatic expression
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} time
 * @param {{ paused: boolean, progress: number, dashing: boolean }} state
 */
export function drawChefHelperCat(ctx, cx, cy, r, time, state) {
  const { paused, progress, dashing } = state;
  const bounce = paused ? Math.sin(time * 2) * r * 0.03 : Math.abs(Math.sin(time * (dashing ? 14 : 6))) * -r * 0.12;
  const outline = '#4A2C1D';

  ctx.save();
  ctx.translate(cx, cy + bounce);

  // Subtle charge progress ring around helper cat when active
  if (!paused && progress > 0.02) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.strokeStyle = dashing ? '#FFB703' : '#52B788';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Soft cream backdrop plate
  ctx.fillStyle = 'rgba(255, 250, 240, 0.92)';
  ctx.strokeStyle = paused ? '#C9A986' : '#5C3D2E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Mini ears
  ctx.fillStyle = '#F4A261';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.4, r * 0.075);
  ctx.beginPath();
  ctx.moveTo(-r * 0.56, -r * 0.14);
  ctx.lineTo(-r * 0.48, -r * 0.62);
  ctx.lineTo(-r * 0.14, -r * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(r * 0.56, -r * 0.14);
  ctx.lineTo(r * 0.48, -r * 0.62);
  ctx.lineTo(r * 0.14, -r * 0.36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute round head
  ctx.fillStyle = '#FFF7EB';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.08, r * 0.62, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Puffy white Chef Toque Hat!
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.58, r * 0.2, 0, Math.PI * 2);
  ctx.arc(r * 0.2, -r * 0.58, r * 0.2, 0, Math.PI * 2);
  ctx.arc(0, -r * 0.68, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -r * 0.32, -r * 0.52, r * 0.64, r * 0.2, r * 0.06);
  ctx.fill();
  ctx.stroke();

  // Eyes (sleepy curves if paused, happy arcs if dashing, bright dots otherwise)
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  if (paused) {
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.08, r * 0.11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.22, r * 0.08, r * 0.11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // Floating Zzz bubble
    const zp = (time * 0.8) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(zp * Math.PI);
    ctx.fillStyle = '#7B6CF6';
    ctx.font = `900 ${Math.round(r * 0.45)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('z', r * 0.72, -r * 0.3 - zp * r * 0.6);
    ctx.restore();
  } else if (dashing) {
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.08, r * 0.1, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.22, r * 0.08, r * 0.1, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath();
    ctx.arc(-r * 0.22, r * 0.06, r * 0.09, 0, Math.PI * 2);
    ctx.arc(r * 0.22, r * 0.06, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pink blush & nose
  ctx.fillStyle = 'rgba(255, 130, 155, 0.55)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, r * 0.2, r * 0.09, r * 0.055, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.36, r * 0.2, r * 0.09, r * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF758F';
  ctx.beginPath();
  ctx.arc(0, r * 0.16, r * 0.055, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draw all owned permanent Cozy Bakery Décor collectibles directly onto the live stage!
 * Designed cleanly around the awning & board perimeter so they never obstruct gameplay cells.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Set<string>} owned
 * @param {{ width: number, height: number, counterRect: {x:number,y:number,w:number,h:number}, boardRect: {x:number,y:number,w:number,h:number} }} layout
 * @param {number} time
 */
export function drawBakeryDecor(ctx, owned, layout, time) {
  if (!owned || owned.size === 0) return;
  const outline = '#5C3D2E';
  const awningY = Math.max(14, layout.counterRect.y - 6);

  // 1. Warm Fairy Lights draped gracefully across the awning!
  if (owned.has('fairy_lights')) {
    ctx.save();
    ctx.strokeStyle = 'rgba(92, 61, 46, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const segs = Math.max(4, Math.floor(layout.width / 82));
    const segW = layout.width / segs;
    for (let i = 0; i < segs; i++) {
      const x0 = i * segW;
      const x1 = (i + 1) * segW;
      ctx.moveTo(x0, awningY - 2);
      ctx.quadraticCurveTo((x0 + x1) / 2, awningY + 9, x1, awningY - 2);
    }
    ctx.stroke();

    const bulbs = segs * 2;
    for (let i = 1; i < bulbs; i++) {
      const bx = (i / bulbs) * layout.width;
      const frac = (i % 2) === 1 ? 1 : 0.15;
      const by = awningY + frac * 5.5;
      const glow = 0.65 + 0.35 * Math.sin(time * 4 + i * 1.1);
      ctx.fillStyle = `rgba(255, 224, 102, ${glow * 0.45})`;
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#FFF3B0' : '#FFD166';
      ctx.beginPath();
      ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Swaying Lucky Glass Wind Chime hanging on top-right awning!
  if (owned.has('wind_chime')) {
    const wx = layout.width - 24;
    const wy = awningY;
    const sway = Math.sin(time * 2.6) * 0.14;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(sway);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    // Glass bell dome
    ctx.fillStyle = '#A9DEF9';
    ctx.beginPath();
    ctx.arc(0, 8, 8.5, Math.PI, 0);
    ctx.lineTo(8.5, 13);
    ctx.lineTo(-8.5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hanging red wishing paper strip
    ctx.fillStyle = '#FF758F';
    roundRectPath(ctx, -3.5, 16, 7, 15, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Cute Cat-Ear Potted Plant on the left side of the tray (when space allows)
  const leftMargin = layout.boardRect.x;
  const rightMargin = layout.width - (layout.boardRect.x + layout.boardRect.w);
  if (owned.has('plant') && leftMargin >= 24) {
    const px = Math.max(16, leftMargin * 0.5);
    const py = layout.boardRect.y + layout.boardRect.h - 24;
    ctx.save();
    ctx.translate(px, py);
    // Leaves
    ctx.fillStyle = '#52B788';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    const leafSway = Math.sin(time * 2.2) * 0.08;
    ctx.save();
    ctx.rotate(-0.35 + leafSway);
    ctx.beginPath();
    ctx.ellipse(-4, -14, 5, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.3 + leafSway);
    ctx.beginPath();
    ctx.ellipse(5, -13, 5, 9.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    // Cat-ear ceramic pot
    ctx.fillStyle = '#F4A261';
    roundRectPath(ctx, -10, -4, 20, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -3);
    ctx.lineTo(-7, -9);
    ctx.lineTo(-3, -4);
    ctx.moveTo(9, -3);
    ctx.lineTo(7, -9);
    ctx.lineTo(3, -4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 4. Steaming Pastel Espresso Maker on right side of the tray
  if (owned.has('espresso') && rightMargin >= 24) {
    const ex = layout.boardRect.x + layout.boardRect.w + Math.min(24, rightMargin * 0.5);
    const ey = layout.boardRect.y + layout.boardRect.h - 26;
    ctx.save();
    ctx.translate(ex, ey);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    // Machine body
    ctx.fillStyle = '#FF8FA3';
    roundRectPath(ctx, -11, -14, 22, 26, 5);
    ctx.fill();
    ctx.stroke();
    // Espresso bay + little white mug
    ctx.fillStyle = '#4A2C1D';
    ctx.fillRect(-7, -2, 14, 10);
    ctx.fillStyle = '#FFFFFF';
    roundRectPath(ctx, -4, 1, 8, 7, 2);
    ctx.fill();
    // Gentle rising steam wisp
    const sp = (time * 0.9) % 1;
    ctx.globalAlpha = Math.sin(sp * Math.PI) * 0.7;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -17 - sp * 12, 3 + sp * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 5. Spinning Vintage Vinyl Player at upper-left side of tray
  if (owned.has('vinyl') && leftMargin >= 24) {
    const vx = Math.max(16, leftMargin * 0.5);
    const vy = layout.boardRect.y + 44;
    ctx.save();
    ctx.translate(vx, vy);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    ctx.fillStyle = '#D99B52';
    roundRectPath(ctx, -12, -10, 24, 20, 4);
    ctx.fill();
    ctx.stroke();
    // Spinning record disc
    ctx.save();
    ctx.rotate(time * 2.5);
    ctx.fillStyle = '#2B1B12';
    ctx.beginPath();
    ctx.arc(-1, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF8FA3';
    ctx.beginPath();
    ctx.arc(-1, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Floating musical note
    const np = (time * 0.75) % 1;
    ctx.globalAlpha = Math.sin(np * Math.PI) * 0.85;
    ctx.fillStyle = '#7B6CF6';
    ctx.font = '900 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♪', 4 + Math.sin(np * 5) * 4, -12 - np * 16);
    ctx.restore();
  }

  // 6. Gleaming Golden Paw Trophy at upper-right side of tray (or awning corner)
  if (owned.has('trophy')) {
    const tx = rightMargin >= 24
      ? layout.boardRect.x + layout.boardRect.w + Math.min(24, rightMargin * 0.5)
      : layout.width - 46;
    const ty = rightMargin >= 24 ? layout.boardRect.y + 44 : awningY + 8;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.5;
    // Cup & pedestal
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(-9, -10);
    ctx.lineTo(9, -10);
    ctx.quadraticCurveTo(8, 4, 0, 5);
    ctx.quadraticCurveTo(-8, 4, -9, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8C5300';
    roundRectPath(ctx, -7, 6, 14, 6, 2);
    ctx.fill();
    ctx.stroke();
    drawStar(ctx, 0, -4, 4.2, '#FFF9C4', '#B45309');
    ctx.restore();
  }
}
