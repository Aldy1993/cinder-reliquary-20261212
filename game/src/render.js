// Canvas renderer for CINDER RELIQUARY. All art is drawn in code: the tower
// backdrop, warden, enemies, cards, map and every screen. Each draw rebuilds
// `hits` (clickable regions) for main.js input handling.
import { CARDS, RELICS, POTIONS } from './cards.js';
import { cardDef, cardName, cardText, intentLabel, reachable, canPlay } from './engine.js';

export const W = 1280;
export const H = 720;
export const hits = [];

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
const RARITY = { starter: '#9aa3ad', common: '#c8ccd2', uncommon: '#57b6e8', rare: '#ffc94d', curse: '#8a5aa8' };
const TYPE_COLOR = { attack: '#c0392b', skill: '#2471a3', power: '#7d3c98', curse: '#4a235a' };
const NODE_ICON = { battle: '⚔', elite: '☠', boss: '♥', rest: '🔥', shop: '🪙', event: '?' };
const NODE_LABEL = { battle: 'Battle', elite: 'ELITE', boss: 'THE HEART', rest: 'Rest', shop: 'Shop', event: 'Event' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color = '#f5ead9', align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function wrap(ctx, s, x, y, maxW, size, color, lh = size * 1.28, align = 'center') {
  ctx.font = `600 ${size}px ${FONT}`;
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if (ctx.measureText(`${line} ${w}`).width > maxW && line) { lines.push(line); line = w; }
    else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lh, size, color, align));
  return lines.length;
}

function hit(x, y, w, h, action, data = {}) { hits.push({ x, y, w, h, action, ...data }); }

function button(ctx, x, y, w, h, label, action, opts = {}) {
  const hot = opts.hot;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, opts.disabled ? '#4a4038' : hot ? '#b3541e' : '#7e3b14');
  grad.addColorStop(1, opts.disabled ? '#332b24' : hot ? '#8a3d10' : '#5d2a0e');
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = grad; ctx.fill();
  ctx.strokeStyle = opts.disabled ? '#5a4f44' : '#ffb066'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#9a8d7d' : '#ffe9cf', 'center', '800');
  if (!opts.disabled) hit(x, y, w, h, action, opts.data || {});
}

// ---------- backdrop ----------
export function drawBackdrop(ctx, t, mood = 'tower') {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'title') { g.addColorStop(0, '#1c0a12'); g.addColorStop(0.55, '#3d1220'); g.addColorStop(1, '#12060c'); }
  else { g.addColorStop(0, '#241016'); g.addColorStop(0.6, '#33161c'); g.addColorStop(1, '#170a10'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // great arched windows with ember glow
  for (let i = 0; i < 5; i += 1) {
    const x = 90 + i * 275;
    const wg = ctx.createLinearGradient(x, 60, x, 470);
    wg.addColorStop(0, 'rgba(255,150,70,0.30)');
    wg.addColorStop(1, 'rgba(255,90,40,0.05)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(x, 470); ctx.lineTo(x, 190);
    ctx.quadraticCurveTo(x + 70, 60, x + 140, 190);
    ctx.lineTo(x + 140, 470); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 70, 95); ctx.lineTo(x + 70, 470);
    ctx.moveTo(x, 300); ctx.lineTo(x + 140, 300);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 4; ctx.stroke();
  }
  // stone floor
  const fg = ctx.createLinearGradient(0, 470, 0, H);
  fg.addColorStop(0, '#2c1a1e'); fg.addColorStop(1, '#140a0e');
  ctx.fillStyle = fg; ctx.fillRect(0, 470, W, H - 470);
  ctx.strokeStyle = 'rgba(255,170,100,0.10)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath(); ctx.moveTo(i * 170 - 60, H); ctx.lineTo(430 + i * 55, 470); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 545); ctx.lineTo(W, 545);
  ctx.moveTo(0, 635); ctx.lineTo(W, 635); ctx.stroke();
  // drifting embers
  for (let i = 0; i < 46; i += 1) {
    const seed = i * 137.5;
    const x = (seed * 7.3 + Math.sin(t * 0.4 + seed) * 26) % W;
    const y = H - ((seed * 3.1 + t * (14 + (i % 5) * 5)) % H);
    const r = 1 + (i % 3);
    ctx.fillStyle = `rgba(255,${140 + (i % 4) * 24},60,${0.25 + 0.2 * Math.sin(t * 2 + seed)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 820);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// ---------- figures ----------
function shadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, 7); ctx.fill();
}

export function drawWarden(ctx, x, y, s, t, hurtFlash = 0) {
  shadow(ctx, x, y + 6, 62 * s);
  const bob = Math.sin(t * 2.2) * 3 * s;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  // cloak
  const cg = ctx.createLinearGradient(0, -190, 0, 0);
  cg.addColorStop(0, hurtFlash > 0 ? '#a33' : '#5b2333');
  cg.addColorStop(1, '#2a0f1c');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.quadraticCurveTo(-52, -120, -26, -168);
  ctx.quadraticCurveTo(0, -196, 26, -168);
  ctx.quadraticCurveTo(52, -120, 46, 0);
  ctx.quadraticCurveTo(0, -14, -46, 0); ctx.fill();
  ctx.strokeStyle = '#ff9a4d'; ctx.lineWidth = 3; ctx.stroke();
  // hood + face glow
  ctx.fillStyle = '#1c0a12';
  ctx.beginPath(); ctx.arc(0, -158, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.arc(-8, -160, 3.4, 0, 7); ctx.arc(8, -160, 3.4, 0, 7); ctx.fill();
  // ember core on chest
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.4);
  ctx.fillStyle = `rgba(255,140,50,${pulse})`;
  ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(11, -108); ctx.lineTo(0, -88); ctx.lineTo(-11, -108); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(0, -108, 4.5, 0, 7); ctx.fill();
  // lantern staff
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(58, -176); ctx.stroke();
  const lg = ctx.createRadialGradient(66, -168, 2, 66, -168, 46);
  lg.addColorStop(0, 'rgba(255,210,130,0.95)'); lg.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(66, -168, 46, 0, 7); ctx.fill();
  rr(ctx, 54, -186, 24, 34, 5); ctx.fillStyle = '#3a2415'; ctx.fill();
  ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ffcf8a'; ctx.beginPath(); ctx.arc(66, -169, 7, 0, 7); ctx.fill();
  // satchel of cards
  rr(ctx, -58, -78, 30, 40, 5); ctx.fillStyle = '#4a2c17'; ctx.fill();
  ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f5ead9'; ctx.fillRect(-52, -92, 18, 24);
  ctx.restore();
}

export function drawEnemy(ctx, e, x, y, s, t) {
  shadow(ctx, x, y + 6, 66 * s);
  const bob = Math.sin(t * 2 + x) * 4 * s;
  const lunge = e.lunge > 0 ? -Math.sin(Math.min(1, e.lunge) * Math.PI) * 34 * s : 0;
  ctx.save(); ctx.translate(x + lunge, y + bob); ctx.scale(s, s);
  const body = e.flash > 0 ? '#e8e0d8' : `hsl(${e.hue} 44% 33%)`;
  const dark = `hsl(${e.hue} 46% 19%)`;
  const glow = `hsl(${e.hue} 95% 62%)`;
  ctx.lineWidth = 3;
  const robe = (wTop, wBot, hgt) => {
    const g = ctx.createLinearGradient(0, -hgt, 0, 0);
    g.addColorStop(0, body); g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-wBot, 0); ctx.quadraticCurveTo(-wTop - 14, -hgt * 0.6, -wTop, -hgt);
    ctx.quadraticCurveTo(0, -hgt - 22, wTop, -hgt);
    ctx.quadraticCurveTo(wTop + 14, -hgt * 0.6, wBot, 0);
    ctx.quadraticCurveTo(0, -12, -wBot, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
  };
  const eyes = (ex, ey, gap, r = 4) => {
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(ex - gap, ey, r, 0, 7); ctx.arc(ex + gap, ey, r, 0, 7); ctx.fill();
  };
  if (e.art === 'imp') {
    robe(30, 44, 96);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-24, -112); ctx.lineTo(-46, -146); ctx.lineTo(-10, -122); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -112); ctx.lineTo(46, -146); ctx.lineTo(10, -122); ctx.closePath(); ctx.fill();
    eyes(0, -104, 11, 4.5);
    ctx.strokeStyle = glow; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -84, 13, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -60); ctx.quadraticCurveTo(76, -44, 70, -6); ctx.stroke();
  } else if (e.art === 'hound') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, -62, 66, 36, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-66, -92, 30, 24, -0.3, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-88, -108); ctx.lineTo(-104, -142); ctx.lineTo(-66, -118); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-52, -112); ctx.lineTo(-48, -148); ctx.lineTo(-28, -116); ctx.closePath(); ctx.fill();
    eyes(-72, -96, 10, 4);
    ctx.fillStyle = '#f5ead9';
    for (let i = 0; i < 4; i += 1) { ctx.beginPath(); ctx.moveTo(-92 + i * 11, -76); ctx.lineTo(-87 + i * 11, -62); ctx.lineTo(-82 + i * 11, -76); ctx.fill(); }
    ctx.strokeStyle = body; ctx.lineWidth = 13;
    for (const lx of [-42, -16, 26, 50]) { ctx.beginPath(); ctx.moveTo(lx, -36); ctx.lineTo(lx - 4, 0); ctx.stroke(); }
    ctx.strokeStyle = glow; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(62, -78); ctx.quadraticCurveTo(96, -96, 92, -128); ctx.stroke();
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(92, -132, 8, 0, 7); ctx.fill();
  } else if (e.art === 'wraith') {
    ctx.globalAlpha = 0.88;
    robe(34, 52, 150);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10,20,28,0.9)';
    ctx.beginPath(); ctx.arc(0, -138, 26, 0, 7); ctx.fill();
    eyes(0, -142, 10, 5);
    ctx.strokeStyle = glow; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-40, -90); ctx.quadraticCurveTo(-78, -70, -70, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -90); ctx.quadraticCurveTo(78, -70, 70, -34); ctx.stroke();
  } else if (e.art === 'golem' || e.art === 'brute') {
    const big = e.art === 'golem';
    ctx.fillStyle = body;
    rr(ctx, -56, -168, 112, 168, 22); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke();
    ctx.fillStyle = dark;
    rr(ctx, -88, -150, 34, 104, 15); ctx.fill(); ctx.stroke();
    rr(ctx, 54, -150, 34, 104, 15); ctx.fill(); ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(-62, -158, 30, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(62, -158, 30, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(0, -186, 32, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-44, -150); ctx.lineTo(-30, -128); ctx.lineTo(-42, -108); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(46, -146); ctx.lineTo(34, -122); ctx.stroke();
    eyes(0, -190, 12, 5);
    // furnace mouth / cracks
    ctx.fillStyle = glow;
    if (big) { rr(ctx, -26, -118, 52, 44, 8); ctx.fill(); ctx.fillStyle = dark; for (let i = 0; i < 3; i += 1) ctx.fillRect(-26, -106 + i * 13, 52, 5); }
    else {
      ctx.strokeStyle = glow; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-30, -130); ctx.lineTo(-8, -96); ctx.lineTo(-24, -64); ctx.lineTo(4, -34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, -140); ctx.lineTo(16, -104); ctx.lineTo(36, -72); ctx.stroke();
    }
  } else if (e.art === 'knight') {
    robe(38, 52, 158);
    ctx.fillStyle = `hsl(${e.hue} 30% 42%)`;
    rr(ctx, -30, -196, 60, 52, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.stroke();
    ctx.fillStyle = glow; ctx.fillRect(-22, -172, 44, 7);
    ctx.strokeStyle = glow; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -196); ctx.quadraticCurveTo(6, -232, 30, -240); ctx.stroke();
    // greatsword + shield
    ctx.strokeStyle = '#d8dee6'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(58, -40); ctx.lineTo(96, -168); ctx.stroke();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(46, -66); ctx.lineTo(72, -54); ctx.stroke();
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(-84, -140); ctx.lineTo(-40, -140); ctx.lineTo(-44, -52); ctx.quadraticCurveTo(-62, -30, -80, -52); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = glow; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '✦', -62, -98, 30, glow, 'center', '800');
  } else if (e.art === 'mother') {
    robe(52, 74, 168);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(0, -176, 30, 0, 7); ctx.fill();
    eyes(0, -180, 11, 4.5);
    const fg2 = ctx.createRadialGradient(0, -84, 4, 0, -84, 52);
    fg2.addColorStop(0, '#ffd9a0'); fg2.addColorStop(0.5, '#ff7a2e'); fg2.addColorStop(1, 'rgba(180,40,20,0.15)');
    ctx.fillStyle = fg2;
    ctx.beginPath(); ctx.ellipse(0, -84, 42, 52, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = body; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.moveTo(-52, -130); ctx.quadraticCurveTo(-92, -96, -84, -48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, -130); ctx.quadraticCurveTo(92, -96, 84, -48); ctx.stroke();
  } else if (e.art === 'heartboss') {
    // chains
    ctx.strokeStyle = 'rgba(200,190,180,0.55)'; ctx.lineWidth = 5; ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(-150, -330); ctx.lineTo(-34, -196); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(150, -330); ctx.lineTo(34, -196); ctx.stroke();
    ctx.setLineDash([]);
    const pulse = 1 + 0.045 * Math.sin(t * 3.6);
    ctx.scale(pulse, pulse);
    const hg = ctx.createRadialGradient(-24, -196, 12, 0, -150, 130);
    hg.addColorStop(0, e.flash > 0 ? '#fff' : '#ff8a7a');
    hg.addColorStop(0.55, '#c22e3e'); hg.addColorStop(1, '#5d0f1e');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.bezierCurveTo(-108, -128, -92, -238, -40, -244);
    ctx.bezierCurveTo(-14, -247, 0, -226, 0, -210);
    ctx.bezierCurveTo(0, -226, 14, -247, 40, -244);
    ctx.bezierCurveTo(92, -238, 108, -128, 0, -52);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,4,10,0.8)'; ctx.lineWidth = 4; ctx.stroke();
    // reliquary cage ribs + core eye
    ctx.strokeStyle = 'rgba(255,190,90,0.8)'; ctx.lineWidth = 5;
    for (const dx of [-56, -28, 0, 28, 56]) {
      ctx.beginPath(); ctx.moveTo(dx, -238 + Math.abs(dx) * 0.5);
      ctx.quadraticCurveTo(dx * 1.25, -150, dx * 0.35, -66); ctx.stroke();
    }
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(0, -158, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#3d0a12'; ctx.beginPath(); ctx.arc(0, -158, 8, 0, 7); ctx.fill();
  } else { // acolyte and any fallback: robed cultist
    robe(34, 50, 148);
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.arc(0, -140, 27, 0, 7); ctx.fill();
    eyes(0, -144, 10, 4.5);
    ctx.strokeStyle = glow; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(62, -168); ctx.stroke();
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(64, -176, 7 + Math.sin(t * 5) * 1.5, 0, 7); ctx.fill();
    text(ctx, '☾', 0, -92, 34, glow, 'center', '800');
  }
  ctx.restore();
}

// ---------- cards ----------
const ART_GLYPH = {
  blade: '🗡', shield: '🛡', sparks: '✦✦', lash: '〰', brand: '♨', wave: '🌊', spark: '✦',
  edge: '⚔', veil: '☁', breath: '💨', stone: '🪨', fan: '🪭', sift: '⏳', immolate: '🔥',
  arc: '🌙', pyre: '♜', wind: '🍃', chant: '♪', rhythm: '♩', heart: '♥', nova: '☀',
  exec: '⚖', phoenix: '🕊', coal: '⬢', curse: '☠',
};

export function drawCard(ctx, card, x, y, w, opts = {}) {
  const d = cardDef(card);
  const h = w * 1.42;
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  if (opts.dim) ctx.globalAlpha = 0.55;
  // body
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#3a2430'); g.addColorStop(0.5, '#2a1822'); g.addColorStop(1, '#1d1018');
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffd94d' : RARITY[d.rarity];
  ctx.lineWidth = opts.selected ? 5 : 3; ctx.stroke();
  // art panel
  const ah = h * 0.40;
  const ag = ctx.createRadialGradient(x + w / 2, y + 34 + ah / 2, 6, x + w / 2, y + 34 + ah / 2, w * 0.62);
  const hue = d.type === 'attack' ? 14 : d.type === 'skill' ? 205 : d.type === 'power' ? 275 : 265;
  ag.addColorStop(0, `hsl(${hue} 85% 58%)`);
  ag.addColorStop(0.6, `hsl(${hue} 65% 32%)`);
  ag.addColorStop(1, `hsl(${hue} 55% 16%)`);
  rr(ctx, x + 7, y + 34, w - 14, ah, 8);
  ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, ART_GLYPH[d.art] || '✦', x + w / 2, y + 36 + ah / 2, w * 0.34, '#fff3da', 'center', '400');
  // name banner
  {
    let ns = Math.min(19, w * 0.125);
    ctx.font = `800 ${ns}px ${FONT}`;
    while (ctx.measureText(cardName(card)).width > w - 52 && ns > 11) { ns -= 1; ctx.font = `800 ${ns}px ${FONT}`; }
    text(ctx, cardName(card), x + w / 2 + 13, y + 18, ns, card.upgraded ? '#8ef0a0' : '#ffe9cf', 'center', '800');
  }
  // type ribbon
  const ty = y + 40 + ah;
  rr(ctx, x + w * 0.24, ty - 11, w * 0.52, 22, 11);
  ctx.fillStyle = TYPE_COLOR[d.type]; ctx.fill();
  text(ctx, d.type.toUpperCase(), x + w / 2, ty + 1, 12.5, '#fff', 'center', '800');
  // rules text
  wrap(ctx, cardText(card), x + w / 2, ty + 26, w - 20, Math.max(13, w * 0.093), '#f0e2cc', Math.max(16, w * 0.115));
  // rarity gem
  ctx.fillStyle = RARITY[d.rarity];
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h - 16); ctx.lineTo(x + w / 2 + 7, y + h - 8);
  ctx.lineTo(x + w / 2, y + h - 1); ctx.lineTo(x + w / 2 - 7, y + h - 8); ctx.closePath(); ctx.fill();
  // cost orb
  const cr = w * 0.155;
  const cg = ctx.createRadialGradient(x + 6, y + 2, 2, x + 10, y + 8, cr * 1.6);
  cg.addColorStop(0, '#ffe9a8'); cg.addColorStop(0.55, '#ff9a2e'); cg.addColorStop(1, '#b3541e');
  ctx.beginPath(); ctx.arc(x + 10, y + 8, cr, 0, 7);
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#5d2a0e'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, String(d.cost), x + 10, y + 9, cr * 1.15, '#fff8ea', 'center', '900');
  ctx.restore();
  return h;
}

// ---------- shared chrome ----------
export function drawTopBar(ctx, run, ui) {
  ctx.fillStyle = 'rgba(12,5,9,0.82)';
  ctx.fillRect(0, 0, W, 52);
  ctx.strokeStyle = 'rgba(255,170,100,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(W, 52); ctx.stroke();
  text(ctx, '♥', 26, 27, 24, '#ff5a6e', 'center', '900');
  text(ctx, `${run.hp} / ${run.maxHp}`, 48, 27, 21, run.hp <= 20 ? '#ff8a8a' : '#ffe9cf', 'left', '800');
  // hp bar
  rr(ctx, 150, 18, 170, 17, 8); ctx.fillStyle = '#3a1420'; ctx.fill();
  rr(ctx, 150, 18, 170 * Math.max(0, run.hp / run.maxHp), 17, 8); ctx.fillStyle = '#c22e3e'; ctx.fill();
  text(ctx, `🪙 ${run.gold}`, 352, 27, 20, '#ffd94d', 'left', '800');
  text(ctx, `Floor ${Math.max(1, run.floor)} / 9`, 468, 27, 19, '#e8d8c0', 'left', '700');
  text(ctx, `Deck ${run.deck.length}`, 592, 27, 19, '#e8d8c0', 'left', '700');
  hit(584, 6, 104, 40, 'deckView');
  text(ctx, `Score ${run.score}`, 706, 27, 19, '#e8d8c0', 'left', '700');
  // relics
  run.relics.forEach((id, i) => {
    const x = 838 + i * 40;
    rr(ctx, x, 8, 36, 36, 9); ctx.fillStyle = '#2c1a24'; ctx.fill();
    ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, RELICS[id].icon, x + 18, 27, 19, '#ffd9a0', 'center', '400');
    hit(x, 8, 36, 36, 'relicInfo', { id });
  });
  text(ctx, ui.muted ? '🔇 M' : '🔊 M', 1196, 27, 18, '#cbb79e', 'center', '700');
  hit(1160, 6, 72, 40, 'mute');
  if (ui.toast) {
    const a = Math.min(1, ui.toast.t);
    ctx.globalAlpha = a;
    rr(ctx, W / 2 - 330, 62, 660, 42, 12);
    ctx.fillStyle = 'rgba(20,10,14,0.92)'; ctx.fill();
    ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, ui.toast.msg, W / 2, 84, 19, '#ffe9cf', 'center', '700');
    ctx.globalAlpha = 1;
  }
}

function statusChips(ctx, list, x, y, alignRight = false) {
  let cx = x;
  for (const [label, color] of list) {
    ctx.font = `800 14px ${FONT}`;
    const w = ctx.measureText(label).width + 18;
    const bx = alignRight ? cx - w : cx;
    rr(ctx, bx, y, w, 24, 12);
    ctx.fillStyle = 'rgba(14,7,11,0.88)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, label, bx + w / 2, y + 13, 14, color, 'center', '800');
    cx += alignRight ? -(w + 6) : w + 6;
  }
}

// ---------- combat ----------
export function drawCombat(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  const c = run.combat;
  // player
  drawWarden(ctx, 215, 492, 1.06, t, ui.hurtFlash);
  // player plate
  rr(ctx, 82, 500, 222, 40, 10);
  ctx.fillStyle = 'rgba(14,7,11,0.85)'; ctx.fill();
  ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, `EMBER WARDEN  ♥ ${run.hp}/${run.maxHp}`, 193, 521, 16, '#ffe9cf', 'center', '800');
  if (c.block > 0) {
    ctx.beginPath(); ctx.arc(306, 452, 25, 0, 7);
    ctx.fillStyle = '#2471a3'; ctx.fill();
    ctx.strokeStyle = '#a8d8f0'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '🛡', 306, 444, 17, '#fff', 'center', '400');
    text(ctx, String(c.block), 306, 464, 16, '#fff', 'center', '900');
  }
  const pChips = [];
  if (c.str) pChips.push([`STR ${c.str}`, '#ffb066']);
  if (c.dex) pChips.push([`DEX ${c.dex}`, '#8ef0a0']);
  if (c.thorns) pChips.push([`Thorns ${c.thorns}`, '#c8e88a']);
  if (c.weak) pChips.push([`Weak ${c.weak}`, '#b8a8d8']);
  if (c.vuln) pChips.push([`Vulnerable ${c.vuln}`, '#ff8a8a']);
  if (c.regen) pChips.push([`Regen ${c.regen}`, '#8ef0a0']);
  statusChips(ctx, pChips, 96, 548);

  // enemies
  const n = c.enemies.length;
  const slots = n === 1 ? [880] : n === 2 ? [720, 1010] : [610, 880, 1120];
  c.enemies.forEach((e, i) => {
    const x = slots[i];
    const s = e.boss ? 1.25 : e.elite ? 1.12 : 1.0;
    if (e.dead) {
      ctx.globalAlpha = 0.35;
      text(ctx, '✦ ash ✦', x, 452, 22, '#cbb79e', 'center', '700');
      ctx.globalAlpha = 1;
      return;
    }
    if (ui.selected !== null && ui.hoverEnemy === i) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(x, 380, 104 * s, 140 * s, 0, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawEnemy(ctx, e, x, 492, s, t);
    // intent bubble
    const label = intentLabel(e);
    ctx.font = `800 19px ${FONT}`;
    const iw = ctx.measureText(label).width + 30;
    const iy = e.boss ? 96 : 150;
    rr(ctx, x - iw / 2, iy, iw, 38, 19);
    ctx.fillStyle = 'rgba(20,8,12,0.92)'; ctx.fill();
    ctx.strokeStyle = label.includes('Attack') ? '#ff5a6e' : '#ffb066'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, label, x, iy + 20, 19, '#ffe9cf', 'center', '800');
    text(ctx, 'INTENT', x, iy - 13, 11.5, '#cbb79e', 'center', '800');
    // name + hp bar
    text(ctx, e.name.toUpperCase(), x, 480, 17, '#ffe9cf', 'center', '800');
    const bw = 190;
    rr(ctx, x - bw / 2, 492, bw, 19, 9); ctx.fillStyle = '#2c0f16'; ctx.fill();
    rr(ctx, x - bw / 2, 492, bw * Math.max(0, e.hp / e.maxHp), 19, 9); ctx.fillStyle = '#c22e3e'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,190,0.5)'; ctx.lineWidth = 1.5;
    rr(ctx, x - bw / 2, 492, bw, 19, 9); ctx.stroke();
    text(ctx, `${e.hp} / ${e.maxHp}${e.block ? `   🛡${e.block}` : ''}`, x, 502, 15, '#fff', 'center', '800');
    const chips = [];
    if (e.burn) chips.push([`🔥 Burn ${e.burn}`, '#ff9a4d']);
    if (e.vuln) chips.push([`Vulnerable ${e.vuln}`, '#ff8a8a']);
    if (e.weak) chips.push([`Weak ${e.weak}`, '#b8a8d8']);
    if (e.str) chips.push([`STR +${e.str}`, '#ffb066']);
    statusChips(ctx, chips, x - bw / 2, iy + 46);
    hit(x - 105, 190, 210, 330, 'enemy', { idx: i });
  });

  // turn banner
  text(ctx, `TURN ${c.turn}`, 640, 84, 20, '#cbb79e', 'center', '800');
  if (ui.selected !== null) {
    text(ctx, 'Choose a target — Esc to cancel', 640, 112, 19, '#ffd94d', 'center', '800');
  }

  // energy orb
  const ex = 86; const ey = 648;
  const eg = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 56);
  eg.addColorStop(0, '#fff3c8'); eg.addColorStop(0.5, '#ffb02e'); eg.addColorStop(1, '#b3541e');
  ctx.beginPath(); ctx.arc(ex, ey, 50, 0, 7);
  ctx.fillStyle = eg; ctx.fill();
  ctx.strokeStyle = '#5d2a0e'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey - 6, 30, '#fff8ea', 'center', '900');
  text(ctx, 'ENERGY', ex, ey + 24, 12.5, '#fff3da', 'center', '800');

  // piles
  const pile = (x, label, count, color, action) => {
    rr(ctx, x, 596, 64, 88, 9);
    ctx.fillStyle = '#241420'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, '🂠', x + 32, 630, 34, color, 'center', '400');
    text(ctx, String(count), x + 32, 660, 19, '#ffe9cf', 'center', '900');
    text(ctx, label, x + 32, 588, 13, '#cbb79e', 'center', '800');
    hit(x, 596, 64, 88, action);
  };
  pile(158, 'DRAW PILE', c.drawPile.length, '#57b6e8', 'drawView');
  pile(1058, 'DISCARD', c.discard.length, '#9aa3ad', 'discardView');

  // potions
  run.potions.forEach((id, i) => {
    const x = 1128 + i * 68;
    rr(ctx, x, 596, 60, 60, 12);
    ctx.fillStyle = id ? '#2c1a24' : 'rgba(20,12,16,0.6)'; ctx.fill();
    ctx.strokeStyle = ui.potionSelected === i ? '#ffd94d' : '#c98a4b'; ctx.lineWidth = ui.potionSelected === i ? 4 : 2; ctx.stroke();
    text(ctx, id ? POTIONS[id].icon : '·', x + 30, 627, 30, '#ffe9cf', 'center', '400');
    if (id) hit(x, 596, 60, 60, 'potion', { idx: i });
  });
  text(ctx, 'POTIONS', 1190, 588, 13, '#cbb79e', 'center', '800');

  // hand (fanned)
  const hand = c.hand;
  const cw = 140;
  const spread = Math.min(134, 700 / Math.max(1, hand.length));
  const totalW = spread * (hand.length - 1) + cw;
  const startX = 640 - totalW / 2;
  const order = hand.map((_, i) => i).sort((a, b) =>
    ((ui.hoverCard === a || ui.selected === a) ? 1 : 0) - ((ui.hoverCard === b || ui.selected === b) ? 1 : 0));
  for (const i of order) { const card = hand[i];
    const lifted = ui.hoverCard === i || ui.selected === i;
    const x = startX + i * spread;
    const y = lifted ? 466 : 520 + Math.abs(i - (hand.length - 1) / 2) * 6;
    const angle = (i - (hand.length - 1) / 2) * 0.045;
    drawCard(ctx, card, x, y, lifted ? 154 : cw, {
      angle: lifted ? 0 : angle, selected: ui.selected === i,
      dim: !canPlay(run, card),
    });
    hit(x, y, cw, 210, 'card', { idx: i });
    text(ctx, String(i + 1), x + cw - 13, y + 14, 14, 'rgba(255,233,207,0.75)', 'center', '800');
  }

  button(ctx, 1096, 452, 158, 56, 'END TURN ⏎', 'endTurn', { hot: ui.hoverAction === 'endTurn', size: 20 });
  text(ctx, 'E', 1175, 438, 13, '#cbb79e', 'center', '800');

  drawTopBar(ctx, run, ui);
  drawFx(ctx, run, ui);
}

export function drawFx(ctx, run, ui) {
  for (const f of ui.floaters) {
    const a = 1 - f.t / 1.15;
    ctx.globalAlpha = Math.max(0, a);
    text(ctx, f.text, f.x, f.y - f.t * 62, f.big ? 34 : 26, f.color, 'center', '900');
    ctx.globalAlpha = 1;
  }
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x + p.vx * p.t, p.y + p.vy * p.t + 130 * p.t * p.t, p.r, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ---------- map ----------
export function mapNodePos(node) {
  return { x: 150 + node.x * 980, y: 640 - node.row * 58 };
}

export function drawMap(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  text(ctx, 'THE RELIQUARY STAIR', 640, 86, 34, '#ffe9cf', 'center', '900');
  text(ctx, 'Choose your next room — every path ends at the Heart', 640, 118, 18, '#cbb79e', 'center', '600');
  const open = reachable(run);
  const isOpen = (n) => open.some((o) => o.row === n.row && o.col === n.col);
  const isAt = (n) => run.at && run.at.row === n.row && run.at.col === n.col;
  const wasVisited = (n) => run.visited.includes(`${n.row}:${n.col}`);
  // paths
  for (const row of run.map) for (const node of row) {
    const p = mapNodePos(node);
    for (const c of node.next) {
      const q = mapNodePos(run.map[node.row + 1][c]);
      const live = (isAt(node) || (!run.at && node.row === 0)) && isOpen(run.map[node.row + 1][c])
        || wasVisited(node) && wasVisited(run.map[node.row + 1][c]);
      ctx.strokeStyle = live ? 'rgba(255,190,90,0.95)' : 'rgba(220,190,160,0.28)';
      ctx.lineWidth = live ? 4 : 2.5;
      ctx.setLineDash(live ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 22);
      ctx.quadraticCurveTo((p.x + q.x) / 2, (p.y + q.y) / 2, q.x, q.y + 22);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const row of run.map) for (const node of row) {
    const p = mapNodePos(node);
    const openN = isOpen(node);
    const r = node.type === 'boss' ? 40 : node.type === 'elite' ? 31 : 27;
    if (openN) {
      const pulse = 1 + 0.10 * Math.sin(t * 4);
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.45 * pulse, 0, 7);
      ctx.fillStyle = 'rgba(255,170,70,0.20)'; ctx.fill();
    }
    const g = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, r * 1.3);
    const base = node.type === 'boss' ? '#c22e3e' : node.type === 'elite' ? '#8a2a3a'
      : node.type === 'rest' ? '#b3541e' : node.type === 'shop' ? '#8a6d1e'
      : node.type === 'event' ? '#5b3a8a' : '#4a2432';
    g.addColorStop(0, wasVisited(node) && !isAt(node) ? '#3a2c30' : base);
    g.addColorStop(1, '#1d1018');
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = isAt(node) ? '#8ef0a0' : openN ? '#ffd94d' : 'rgba(230,205,175,0.55)';
    ctx.lineWidth = isAt(node) || openN ? 4 : 2.5; ctx.stroke();
    text(ctx, NODE_ICON[node.type], p.x, p.y + 1, r * 0.95, '#ffe9cf', 'center', '400');
    if (openN || node.type === 'boss' || node.type === 'elite') {
      const ly = node.type === 'boss' ? p.y + r + 15 : p.y - r - 13;
      text(ctx, NODE_LABEL[node.type], p.x, ly, 13.5, openN ? '#ffd94d' : '#cbb79e', 'center', '800');
    }
    if (isAt(node)) text(ctx, '◀ YOU', p.x + r + 36, p.y, 15, '#8ef0a0', 'center', '900');
    if (openN) hit(p.x - r - 6, p.y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', { node });
  }
  // legend
  const legend = [['⚔', 'Battle'], ['☠', 'Elite = relic'], ['🔥', 'Rest / upgrade'], ['🪙', 'Shop'], ['?', 'Event'], ['♥', 'Boss']];
  legend.forEach(([icon, label], i) => {
    text(ctx, `${icon} ${label}`, 108 + i * 190, 700, 16, '#e8d8c0', 'left', '700');
  });
  drawTopBar(ctx, run, ui);
}

// ---------- title / help ----------
export function drawTitle(ctx, run, ui, t) {
  drawBackdrop(ctx, t, 'title');
  drawWarden(ctx, 205, 572, 1.38, t);
  // boss heart looming right
  drawEnemy(ctx, { art: 'heartboss', hue: 345, flash: 0, lunge: 0 }, 1075, 572, 1.28, t);
  text(ctx, 'CINDER', 640, 128, 92, '#ffb066', 'center', '900');
  text(ctx, 'RELIQUARY', 640, 214, 92, '#ffe9cf', 'center', '900');
  text(ctx, 'A ROGUELIKE DECKBUILDER', 640, 272, 24, '#ffd94d', 'center', '800');
  wrap(ctx, 'Climb 9 floors of a burning tower. Build your deck card by card, read every enemy intent, spend your energy wisely — and tear out the Reliquary Heart.',
    640, 312, 560, 19, '#e8d8c0', 26);
  button(ctx, 490, 408, 300, 64, '▶  BEGIN THE CLIMB', 'start', { hot: true, size: 23 });
  button(ctx, 490, 488, 300, 52, 'HOW TO PLAY', 'help', { size: 19 });
  text(ctx, `Seed ${run ? run.seed : ''}  ·  Mouse + keyboard  ·  Enter to start`, 640, 578, 16, '#cbb79e', 'center', '600');
  const feats = ['🂠 24 cards to draft', '⚔ Enemy intents shown', '🗺 Branching room map', '✦ Relics & potions', '♥ Boss: the Heart'];
  feats.forEach((f, i) => text(ctx, f, 640 + (i - 2) * 248, 648, 17, '#e8d8c0', 'center', '700'));
  if (ui.help) drawHelp(ctx);
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(8,3,6,0.78)'; ctx.fillRect(0, 0, W, H);
  rr(ctx, 290, 92, 700, 536, 18);
  ctx.fillStyle = '#211219'; ctx.fill();
  ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 140, 34, '#ffe9cf', 'center', '900');
  const lines = [
    ['🗺  Map', 'Click a glowing room to climb. Battles draft cards, elites drop relics, rests heal or upgrade, shops sell power. Floor 9 is the Heart.'],
    ['🂠  Cards', 'Each turn: 3 Energy, draw 5. Click a card (or press 1–9), then click its target. Attacks, Block, Burn, Vulnerable, Weak, Strength, Powers…'],
    ['⚔  Intents', 'The bubble above each enemy is exactly what it will do after you end your turn. Block the big hits, kill before the buffs stack.'],
    ['🔥  Burn', 'Burned enemies take damage equal to their Burn at the end of your turn, then it fades by 1. Vulnerable = +50% damage taken. Weak = −25% dealt.'],
    ['✦  Relics & potions', 'Relics bend the rules for the whole run. Potions are free actions — click one, then a target if it needs one.'],
    ['⌨  Keys', 'E / Enter end turn · D view deck · M map · P pause · Esc cancel · H help · R new run'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 196 + i * 66;
    text(ctx, head, 340, y, 20, '#ffb066', 'left', '800');
    wrap(ctx, body, 640, y + 24, 620, 16.5, '#e8d8c0', 21);
  });
  button(ctx, 540, 566, 200, 48, 'CLOSE', 'closeHelp', { size: 18 });
}

// ---------- reward / rest / shop / event ----------
export function drawReward(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  const r = run.reward;
  text(ctx, r.kind === 'elite' ? 'ELITE SLAIN!' : 'VICTORY!', 640, 110, 52, '#ffd94d', 'center', '900');
  const bits = [`🪙 +${r.gold} gold`];
  if (r.relic) bits.push(`${RELICS[r.relic].icon} Relic: ${RELICS[r.relic].name} — ${RELICS[r.relic].text}`);
  if (r.potion) bits.push(`${POTIONS[r.potion].icon} Potion: ${POTIONS[r.potion].name}`);
  bits.forEach((b, i) => text(ctx, b, 640, 158 + i * 30, 20, '#ffe9cf', 'center', '700'));
  text(ctx, 'Choose a card for your deck:', 640, 158 + bits.length * 30 + 26, 22, '#e8d8c0', 'center', '800');
  r.cards.forEach((card, i) => {
    const x = 640 + (i - 1) * 230 - 92;
    const y = 300;
    const hot = ui.hoverCard === i;
    drawCard(ctx, card, x, hot ? y - 16 : y, 184, { selected: hot });
    hit(x, y - 16, 184, 278, 'rewardCard', { idx: i });
  });
  button(ctx, 540, 616, 200, 52, 'SKIP CARD', 'rewardSkip', { size: 18 });
  drawTopBar(ctx, run, ui);
}

export function drawRest(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  text(ctx, '🔥  A QUIET HEARTH', 640, 130, 44, '#ffb066', 'center', '900');
  wrap(ctx, 'For once, nothing here wants to kill you. The coals are warm and your deck is spread out to dry.',
    640, 182, 640, 19, '#e8d8c0', 26);
  drawWarden(ctx, 640, 470, 1.15, t);
  button(ctx, 300, 520, 300, 62, `REST — heal ${Math.round(run.maxHp * 0.3)} HP`, 'restHeal', { size: 20 });
  button(ctx, 680, 520, 300, 62, 'SMITH — upgrade a card', 'restSmith', { size: 20 });
  text(ctx, `♥ ${run.hp} / ${run.maxHp}`, 640, 622, 20, '#ffe9cf', 'center', '800');
  drawTopBar(ctx, run, ui);
}

export function drawShop(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  const s = run.shop;
  text(ctx, '🪙  THE ASH MERCHANT', 640, 96, 42, '#ffd94d', 'center', '900');
  text(ctx, `"Everything must burn, warden. Prices are final."   Your gold: 🪙 ${run.gold}`, 640, 140, 19, '#e8d8c0', 'center', '600');
  s.cards.forEach((item, i) => {
    const x = 210 + i * 250;
    if (item.sold) { text(ctx, 'SOLD', x + 80, 330, 30, '#9a8d7d', 'center', '900'); return; }
    drawCard(ctx, item.card, x, 190, 160, { dim: run.gold < item.price });
    button(ctx, x + 10, 436, 140, 44, `🪙 ${item.price}`, 'buyCard', { idx: i, disabled: run.gold < item.price, data: { idx: i }, size: 19 });
  });
  // relic + potion + remove column
  let y = 190;
  if (s.relic) {
    rr(ctx, 980, y, 240, 96, 14); ctx.fillStyle = 'rgba(20,10,14,0.9)'; ctx.fill();
    ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, `${RELICS[s.relic.id].icon} ${RELICS[s.relic.id].name}`, 1100, y + 26, 20, '#ffd9a0', 'center', '800');
    wrap(ctx, RELICS[s.relic.id].text, 1100, y + 54, 216, 15.5, '#e8d8c0', 19);
    if (!s.relic.sold) button(ctx, 1030, y + 104, 140, 42, `🪙 ${s.relic.price}`, 'buyRelic', { disabled: run.gold < s.relic.price, size: 18 });
    else text(ctx, 'SOLD', 1100, y + 124, 20, '#9a8d7d', 'center', '900');
    y += 168;
  }
  rr(ctx, 980, y, 240, 96, 14); ctx.fillStyle = 'rgba(20,10,14,0.9)'; ctx.fill();
  ctx.strokeStyle = '#c98a4b'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, `${POTIONS[s.potion.id].icon} ${POTIONS[s.potion.id].name}`, 1100, y + 26, 20, '#ffd9a0', 'center', '800');
  wrap(ctx, POTIONS[s.potion.id].text, 1100, y + 54, 216, 15.5, '#e8d8c0', 19);
  if (!s.potion.sold) button(ctx, 1030, y + 104, 140, 42, `🪙 ${s.potion.price}`, 'buyPotion', { disabled: run.gold < s.potion.price, size: 18 });
  else text(ctx, 'SOLD', 1100, y + 124, 20, '#9a8d7d', 'center', '900');
  button(ctx, 210, 540, 330, 56, s.removed ? 'CARD REMOVED ✓' : `REMOVE A CARD — 🪙 ${s.removePrice}`, 'shopRemove',
    { disabled: s.removed || run.gold < s.removePrice, size: 19 });
  button(ctx, 760, 540, 300, 56, 'LEAVE SHOP →', 'leaveShop', { hot: true, size: 20 });
  drawTopBar(ctx, run, ui);
}

export function drawEvent(ctx, run, ui, t) {
  drawBackdrop(ctx, t);
  const ev = run.event;
  rr(ctx, 340, 110, 600, 470, 18);
  ctx.fillStyle = 'rgba(24,12,18,0.94)'; ctx.fill();
  ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, '?', 640, 168, 54, '#c9a8e8', 'center', '900');
  text(ctx, ev.title, 640, 224, 34, '#ffe9cf', 'center', '900');
  wrap(ctx, ev.body, 640, 268, 520, 19, '#e8d8c0', 26);
  ev.choices.forEach((choice, i) => {
    button(ctx, 420, 356 + i * 72, 440, 56, choice.label, 'eventChoice', { data: { idx: i }, size: 17.5 });
  });
  drawTopBar(ctx, run, ui);
}

// ---------- deck overlay / end screens ----------
export function drawDeckOverlay(ctx, run, ui, title, cards, pickAction) {
  ctx.fillStyle = 'rgba(8,3,6,0.82)'; ctx.fillRect(0, 0, W, H);
  text(ctx, title, 640, 66, 34, '#ffe9cf', 'center', '900');
  text(ctx, `${cards.length} cards${pickAction ? ' — click one' : ''} · Esc to close`, 640, 102, 17, '#cbb79e', 'center', '600');
  const per = 8;
  const cw = 132;
  cards.slice(0, 32).forEach((card, i) => {
    const col = i % per; const row = Math.floor(i / per);
    const x = 640 + (col - (per - 1) / 2) * 146 - cw / 2;
    const y = 128 + row * 196;
    const hot = ui.hoverCard === i;
    drawCard(ctx, card, x, hot && pickAction ? y - 8 : y, cw, { selected: hot && !!pickAction });
    if (pickAction) hit(x, y, cw, 188, pickAction, { idx: i, uid: card.uid });
  });
  if (!pickAction) button(ctx, 565, 648, 150, 46, 'CLOSE', 'closeOverlay', { size: 17 });
}

export function drawEnd(ctx, run, ui, t, won) {
  drawBackdrop(ctx, t, 'title');
  if (won) drawWarden(ctx, 640, 470, 1.5, t);
  text(ctx, won ? 'THE HEART IS YOURS' : 'THE RELIQUARY KEEPS YOU', 640, 116, 54, won ? '#ffd94d' : '#ff8a8a', 'center', '900');
  wrap(ctx, won
    ? 'The cage ribs snap. The ember heart beats once in your hands — then settles, warm and quiet, as yours.'
    : `You fell on floor ${run.floor} of 9. The tower adds your name to its ash, and waits for the next warden.`,
  640, 168, 680, 20, '#e8d8c0', 28);
  const stats = [
    ['Final score', run.score], ['Floors climbed', `${run.floor} / 9`],
    ['Enemies slain', run.kills], ['Cards in deck', run.deck.length],
    ['Cards played', run.cardsPlayed], ['Turns taken', run.turns],
    ['Relics held', run.relics.length], ['Gold', run.gold],
    ['Rank', run.score >= 1400 ? 'S — Heartbreaker' : run.score >= 1000 ? 'A — Ember Lord'
      : run.score >= 650 ? 'B — Ash Walker' : run.score >= 350 ? 'C — Spark' : 'D — Cinder'],
  ];
  stats.forEach(([k, v], i) => {
    const x = 640 + (i % 3 - 1) * 300;
    const y = 268 + Math.floor(i / 3) * 74;
    rr(ctx, x - 132, y - 30, 264, 60, 12);
    ctx.fillStyle = 'rgba(20,10,14,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,176,102,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, k.toUpperCase(), x, y - 12, 13, '#cbb79e', 'center', '800');
    text(ctx, String(v), x, y + 14, 25, '#ffe9cf', 'center', '900');
  });
  button(ctx, 490, 566, 300, 60, '↻  NEW RUN (R)', 'restart', { hot: true, size: 21 });
  drawTopBar(ctx, run, ui);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,3,6,0.72)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'PAUSED', 640, 300, 56, '#ffe9cf', 'center', '900');
  text(ctx, 'P or Esc to resume · R for a new run', 640, 356, 20, '#cbb79e', 'center', '600');
}
