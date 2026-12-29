// @ts-check
/**
 * Procedural cozy vector art drawn directly onto Canvas 2D.
 * Zero external image assets required: sharp at any DPR, tiny bundle, 0 copyright risk.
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
      // Butter Dough (plump golden dough ball + tiny butter pat)
      ctx.fillStyle = '#F7E3B5';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.1, r * 0.68, r * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Highlight
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.22, -r * 0.12, r * 0.2, r * 0.1, -0.4, 0, Math.PI * 2);
      ctx.fill();

      // Butter square on top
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

      // Inner warm baked ring
      ctx.fillStyle = '#E8B36F';
      ctx.beginPath();
      ctx.arc(-r * 0.04, 0, r * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Chocolate chips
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

      // Pink icing scallop
      ctx.fillStyle = '#FF8FA3';
      ctx.beginPath();
      ctx.arc(0, -r * 0.01, r * 0.61, 0, Math.PI * 2);
      ctx.fill();

      // Center hole
      ctx.fillStyle = '#FFF5E8';
      ctx.beginPath();
      ctx.arc(0, r * 0.04, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Sprinkles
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
        ctx.rotate(ang);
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
      // Paper liner
      ctx.fillStyle = '#F4A261';
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, r * 0.06);
      ctx.lineTo(r * 0.48, r * 0.06);
      ctx.lineTo(r * 0.36, r * 0.64);
      ctx.lineTo(-r * 0.36, r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pleat lines
      ctx.strokeStyle = 'rgba(92,61,46,0.35)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.16, r * 0.12);
      ctx.lineTo(-r * 0.12, r * 0.6);
      ctx.moveTo(r * 0.16, r * 0.12);
      ctx.lineTo(r * 0.12, r * 0.6);
      ctx.stroke();
      ctx.strokeStyle = outline;

      // Cream frosting swirl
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

      // Cherry on top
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

      // Cute blush cheeks on mochi
      ctx.fillStyle = 'rgba(255, 143, 163, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.34, r * 0.24, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
      ctx.ellipse(r * 0.34, r * 0.24, r * 0.12, r * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();

      // Strawberry tucked on top
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.6);
      ctx.quadraticCurveTo(r * 0.34, -r * 0.3, r * 0.22, -r * 0.02);
      ctx.quadraticCurveTo(0, r * 0.1, -r * 0.22, -r * 0.02);
      ctx.quadraticCurveTo(-r * 0.34, -r * 0.3, 0, -r * 0.6);
      ctx.fill();
      ctx.stroke();

      // Mint leaf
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

      // Cream face
      ctx.fillStyle = '#F7FDE8';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.06, r * 0.52, r * 0.43, 0, 0, Math.PI * 2);
      ctx.fill();

      // Green spiral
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

      // Little cream dollop + red bean on top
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

      // Glossy caramel sauce cap with drips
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

      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.18, -r * 0.28, r * 0.14, r * 0.05, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 8: {
      // Blueberry Cheese Tart
      // Crust shell
      ctx.fillStyle = '#E5B26B';
      ctx.beginPath();
      ctx.moveTo(-r * 0.66, r * 0.05);
      ctx.lineTo(r * 0.66, r * 0.05);
      ctx.lineTo(r * 0.5, r * 0.58);
      ctx.quadraticCurveTo(0, r * 0.68, -r * 0.5, r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cream cheese filling
      ctx.fillStyle = '#FFF9EC';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.04, r * 0.62, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blueberries cluster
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
      // Stacked Pastel Macaron Tower (3 macarons)
      const layers = [
        { y: 0.34, col: '#A9DEF9', cream: '#FFFDF7' },
        { y: -0.02, col: '#FFD6A5', cream: '#FFFDF7' },
        { y: -0.38, col: '#FF99C8', cream: '#FFFDF7' },
      ];
      for (const l of layers) {
        // Bottom shell
        ctx.fillStyle = l.col;
        roundRectPath(ctx, -r * 0.54, r * (l.y + 0.06), r * 1.08, r * 0.18, r * 0.09);
        ctx.fill();
        ctx.stroke();
        // Cream filling
        ctx.fillStyle = l.cream;
        roundRectPath(ctx, -r * 0.48, r * (l.y - 0.02), r * 0.96, r * 0.1, r * 0.05);
        ctx.fill();
        // Top dome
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
      // Golden Butter Croissant with sparkle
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

      // Glaze highlight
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
      // Outline cake rectangle
      roundRectPath(ctx, -r * 0.56, topY, r * 1.12, sliceH, r * 0.1);
      ctx.stroke();

      // Whipped cream top + gold star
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
      // Royal Crown Cake (Tier 12 Masterpiece!)
      // Subtle animated golden aura
      const pulse = 1 + Math.sin(time * 4) * 0.06;
      const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 0.95 * pulse);
      grad.addColorStop(0, 'rgba(255, 215, 0, 0.45)');
      grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.95 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // Bottom tier
      ctx.fillStyle = '#FFF5F8';
      roundRectPath(ctx, -r * 0.62, r * 0.06, r * 1.24, r * 0.52, r * 0.12);
      ctx.fill();
      ctx.stroke();

      // Pink ribbon band
      ctx.fillStyle = '#FF5C8A';
      ctx.fillRect(-r * 0.6, r * 0.24, r * 1.2, r * 0.16);

      // Top tier
      ctx.fillStyle = '#FFF9EC';
      roundRectPath(ctx, -r * 0.44, -r * 0.28, r * 0.88, r * 0.36, r * 0.1);
      ctx.fill();
      ctx.stroke();

      // Golden Crown on top!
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

      // Ruby gem in crown
      ctx.fillStyle = '#E63946';
      ctx.beginPath();
      ctx.arc(0, -r * 0.42, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Tier badge pill in bottom-right corner
  if (showBadge && !silhouette) {
    const dessert = getDessert(tier);
    const bx = r * 0.58;
    const by = r * 0.56;
    const br = Math.max(9, r * 0.26);
    ctx.fillStyle = tier >= 10 ? '#FFD700' : tier >= 6 ? '#FF8FA3' : '#FFF8EC';
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.5, r * 0.05);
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
 * Draw an adorable cat customer bust with blinking animation and happy state.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} variantId
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} time
 * @param {boolean} excited
 */
export function drawCatCustomer(ctx, variantId, cx, cy, r, time, excited) {
  const cat = CAT_VARIANTS[variantId % CAT_VARIANTS.length];
  const bob = Math.sin(time * (excited ? 9 : 3) + variantId) * r * (excited ? 0.08 : 0.03);
  const blinking = !excited && Math.sin(time * 1.7 + variantId * 2.1) > 0.96;

  ctx.save();
  ctx.translate(cx, cy + bob);

  const outline = '#4A2C1D';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(1.8, r * 0.075);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Ears
  ctx.fillStyle = cat.ear;
  // Left ear
  ctx.beginPath();
  ctx.moveTo(-r * 0.68, -r * 0.25);
  ctx.lineTo(-r * 0.56, -r * 0.88);
  ctx.lineTo(-r * 0.12, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Right ear
  ctx.beginPath();
  ctx.moveTo(r * 0.68, -r * 0.25);
  ctx.lineTo(r * 0.56, -r * 0.88);
  ctx.lineTo(r * 0.12, -r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner pink ears
  ctx.fillStyle = '#FFB3C1';
  ctx.beginPath();
  ctx.moveTo(-r * 0.55, -r * 0.34);
  ctx.lineTo(-r * 0.5, -r * 0.7);
  ctx.lineTo(-r * 0.24, -r * 0.5);
  ctx.closePath();
  ctx.moveTo(r * 0.55, -r * 0.34);
  ctx.lineTo(r * 0.5, -r * 0.7);
  ctx.lineTo(r * 0.24, -r * 0.5);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = cat.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.76, r * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Forehead stripes / patch
  ctx.fillStyle = cat.stripe;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.42, r * 0.16, r * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (excited) {
    // Happy ^_^ eyes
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

  // Nose + "w" mouth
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

  // Collar + golden bell
  ctx.fillStyle = cat.collar;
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
