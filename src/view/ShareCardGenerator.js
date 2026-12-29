// @ts-check
/**
 * Pure Canvas 2D Shareable Bakery Achievement Card generator (v1.5).
 * Produces a cozy 900x520 PNG postcard summarizing the player's bakery progress.
 */

import { ACHIEVEMENTS, BAKERY_DECOR, DESSERTS, getDessert } from '../core/config.js';
import { formatCoins, t } from '../core/i18n.js';
import { drawCatCustomer, drawDessert, drawStar, roundRectPath } from './ProceduralArt.js';

/**
 * Render a shareable Bakery Postcard to an offscreen canvas and return its PNG data URL.
 * @param {import('../core/GameEngine.js').GameEngine} engine
 * @returns {{ dataUrl: string, filename: string }}
 */
export function generateBakeryCardPng(engine) {
  const st = engine.state;
  const loc = st.locale;
  const theme = engine.getActiveTheme();

  const W = 900;
  const H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D context unavailable for share card');
  }

  // Background gradient matching active branch theme
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Scalloped bakery awning
  const stripeW = 45;
  const awningH = 52;
  for (let i = 0; i < Math.ceil(W / stripeW) + 1; i++) {
    const sx = i * stripeW;
    ctx.fillStyle = i % 2 === 0 ? theme.awning : theme.awningAlt;
    ctx.beginPath();
    ctx.rect(sx, 0, stripeW, awningH - 12);
    ctx.arc(sx + stripeW / 2, awningH - 12, stripeW / 2, 0, Math.PI);
    ctx.fill();
  }

  // Twinkling fairy lights across postcard awning if player owns Fairy Lights decor!
  if ((st.decor || []).includes('fairy_lights')) {
    for (let i = 1; i < 16; i++) {
      const lx = (i / 16) * W;
      const ly = awningH + (i % 2 === 1 ? 6 : 0);
      ctx.fillStyle = 'rgba(255, 224, 102, 0.45)';
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Outer cozy frame
  roundRectPath(ctx, 26, 68, W - 52, H - 94, 28);
  ctx.fillStyle = '#FFFAF2';
  ctx.fill();
  ctx.strokeStyle = '#5C3D2E';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Header Title & Branch Info
  ctx.fillStyle = '#4A2C1D';
  ctx.font = '900 34px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`🐱 ${t(loc, 'gameTitle')}`, 56, 118);

  const themeName = loc === 'zh' ? theme.zh : theme.en;
  ctx.fillStyle = '#85614D';
  ctx.font = '800 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.fillText(`${t(loc, 'branchLabel', { n: st.branchCount })} · ${themeName}`, 58, 154);

  // Star Multiplier Pill (top-right inside card)
  const starText = `★ ${st.prestigeStars}  (×${engine.getStarMultiplier().toFixed(1)})`;
  roundRectPath(ctx, W - 270, 96, 214, 52, 26);
  ctx.fillStyle = '#FFF3D1';
  ctx.fill();
  ctx.strokeStyle = '#D98C00';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.fillStyle = '#8C5300';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(starText, W - 163, 123);

  // Left Showcase Pedestal (Highest Discovered Dessert + 2 Cute Cats)
  roundRectPath(ctx, 56, 186, 300, 274, 22);
  ctx.fillStyle = theme.counter;
  ctx.fill();
  ctx.strokeStyle = theme.counterStroke;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  const bestDessert = getDessert(st.discoveredHighestTier);
  drawCatCustomer(ctx, 0, 122, 268, 38, 0, true, st.prestigeStars >= 1);
  drawCatCustomer(ctx, 1, 290, 268, 38, 0, true, false);
  drawDessert(ctx, bestDessert.tier, 206, 336, 74, { showBadge: true, time: 1.2 });
  drawStar(ctx, 94, 216, 12, '#FFD700', '#5C3D2E');
  drawStar(ctx, 322, 216, 11, '#FF8FA3', '#5C3D2E');

  ctx.fillStyle = '#4A2C1D';
  ctx.font = '900 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const bestLabel = loc === 'zh'
    ? `招牌甜品：Lv.${bestDessert.tier} ${bestDessert.zh}`
    : `Signature: Lv.${bestDessert.tier} ${bestDessert.en}`;
  ctx.fillText(bestLabel, 206, 424, 278);

  // Owned Cozy Décor collectible icon ribbon along bottom of showcase pedestal
  const ownedDecorIcons = BAKERY_DECOR
    .filter((d) => (st.decor || []).includes(d.id))
    .map((d) => d.icon)
    .join(' ');
  if (ownedDecorIcons) {
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(ownedDecorIcons, 206, 449);
  }

  // Right 2x3 Stats Grid
  const stats = [
    { label: t(loc, 'stats.totalEarned'), value: `${formatCoins(st.totalEarned, 'floor')} G` },
    { label: t(loc, 'discovered'),        value: `${st.discoveredHighestTier} / ${DESSERTS.length}` },
    { label: t(loc, 'stats.totalOrders'), value: st.totalOrdersCompleted.toLocaleString() },
    { label: t(loc, 'stats.decorOwned'),  value: `${(st.decor || []).length} / ${BAKERY_DECOR.length}` },
    { label: t(loc, 'stats.bestCombo'),   value: st.bestCombo > 0 ? `×${st.bestCombo}` : '—' },
    { label: t(loc, 'tabBadges'),         value: `${st.achievements.length} / ${ACHIEVEMENTS.length}` },
  ];

  const gridX = 382;
  const gridY = 186;
  const tileW = 224;
  const tileH = 82;
  const gapX = 16;
  const gapY = 14;

  for (let i = 0; i < stats.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = gridX + col * (tileW + gapX);
    const ty = gridY + row * (tileH + gapY);

    roundRectPath(ctx, tx, ty, tileW, tileH, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E4C5A0';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#85614D';
    ctx.font = '700 14px "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillText(stats[i].label, tx + 16, ty + 28, tileW - 32);

    ctx.fillStyle = '#4A2C1D';
    ctx.font = '900 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(stats[i].value, tx + 16, ty + 58, tileW - 32);
  }

  // Footer Watermark
  ctx.fillStyle = '#9C7B63';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Whisker Bakery: Merge & Idle · aodam.github.io/whisker-bakery', W - 52, H - 40);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `whisker-bakery-branch-${st.branchCount}.png`,
  };
}
