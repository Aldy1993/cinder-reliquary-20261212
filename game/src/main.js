// CINDER RELIQUARY — entry point: input, screen flow, effects, shot staging.
// All rules live in engine.js; all drawing lives in render.js.
import {
  newRun, enterNode, playCard, endTurn, usePotion, claimReward, shopBuy,
  shopRemove, restHeal, restUpgrade, resolveEvent, needsTarget, canPlay,
  startCombat, rollCardChoices, rollRelic,
} from './engine.js';
import { CARDS, RELICS, POTIONS } from './cards.js';
import {
  W, H, hits, drawTitle, drawMap, drawCombat, drawReward, drawRest, drawShop,
  drawEvent, drawDeckOverlay, drawEnd, drawPause, drawHelp,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 100000000);

let run = newRun(seed);
let screen = 'title'; // title | run screens mirror run.screen
const ui = {
  hoverCard: null, hoverEnemy: null, hoverAction: null, selected: null,
  potionSelected: null, help: false, paused: false, muted: false,
  overlay: null, toast: null, floaters: [], particles: [], hurtFlash: 0,
};

function toast(msg) { ui.toast = { msg, t: 3.2 }; }

function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 190;
    ui.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      r: 2 + Math.random() * 3.5, color, t: 0, life: 0.55 + Math.random() * 0.4 });
  }
}

const ENEMY_X = (i, n) => (n === 1 ? [880] : n === 2 ? [720, 1010] : [610, 880, 1120])[i];

function drainFx() {
  for (const f of run.fx.splice(0)) {
    let x = 215; let y = 300;
    if (f.target && f.target !== 'player' && run.combat) {
      const i = run.combat.enemies.indexOf(f.target);
      x = ENEMY_X(Math.max(0, i), run.combat.enemies.length);
      y = 300;
    }
    const colors = { dmg: '#ffd94d', hurt: '#ff6b7a', heal: '#8ef0a0', blocked: '#a8d8f0',
      burn: '#ff9a4d', kill: '#ffe9b0', buff: '#ffb066', debuff: '#c9a8e8', play: '#e8d8c0' };
    if (f.kind === 'play') { sfx.card(); continue; }
    ui.floaters.push({ text: f.text, x: x + (Math.random() * 36 - 18), y,
      color: colors[f.kind] || '#fff', t: 0, big: f.kind === 'kill' });
    if (f.kind === 'dmg' || f.kind === 'kill') { burst(x, 360, '#ffb066', f.kind === 'kill' ? 34 : 15); sfx.hit(); }
    if (f.kind === 'hurt') { ui.hurtFlash = 1; burst(215, 360, '#ff6b7a', 12); sfx.hurt(); }
    if (f.kind === 'blocked') sfx.block();
    if (f.kind === 'heal') sfx.heal();
  }
}

function afterAction() {
  drainFx();
  ui.selected = null;
  ui.potionSelected = null;
  if (run.screen === 'victory') sfx.win();
  if (run.screen === 'gameover') sfx.lose();
  if (run.screen === 'reward') sfx.gold();
}

function startRun() {
  run = newRun(seed + Math.floor(Math.random() * 0) + (ui.runs = (ui.runs || 0) + 1) - 1);
  screen = 'run';
  ui.overlay = null; ui.paused = false; ui.help = false;
  toast('Choose a room to begin the climb.');
  sfx.unlock();
}

function clickHit(h) {
  sfx.unlock();
  const a = h.action;
  if (a === 'mute') { ui.muted = !ui.muted; setMuted(ui.muted); return; }
  if (a === 'relicInfo') { toast(`${RELICS[h.id].icon} ${RELICS[h.id].name} — ${RELICS[h.id].text}`); return; }
  if (screen === 'title') {
    if (a === 'start') startRun();
    else if (a === 'help') ui.help = true;
    else if (a === 'closeHelp') ui.help = false;
    return;
  }
  if (ui.overlay) {
    if (a === 'closeOverlay') ui.overlay = null;
    else if (a === 'pickUpgrade') {
      const idx = run.deck.findIndex((c) => c.uid === h.uid);
      if (idx >= 0 && restUpgrade(run, idx)) { ui.overlay = null; toast('Card upgraded!'); sfx.gold(); }
      else toast('That card is already upgraded.');
    } else if (a === 'pickRemove') {
      const idx = run.deck.findIndex((c) => c.uid === h.uid);
      if (idx >= 0 && shopRemove(run, idx)) { ui.overlay = null; toast('Card removed from your deck.'); }
    }
    return;
  }
  switch (a) {
    case 'deckView': ui.overlay = { title: 'YOUR DECK', cards: run.deck.slice() }; break;
    case 'drawView': if (run.combat) ui.overlay = { title: 'DRAW PILE', cards: run.combat.drawPile.slice() }; break;
    case 'discardView': if (run.combat) ui.overlay = { title: 'DISCARD PILE', cards: run.combat.discard.slice() }; break;
    case 'node': enterNode(run, h.node); afterAction(); break;
    case 'card': {
      const card = run.combat.hand[h.idx];
      if (!card) break;
      if (!canPlay(run, card)) {
        toast(CARDS[card.id].type === 'curse' ? 'Cold Ash cannot be played.' : 'Not enough Energy!');
        break;
      }
      if (needsTarget(card)) {
        ui.selected = ui.selected === h.idx ? null : h.idx;
        sfx.click();
      } else if (playCard(run, h.idx)) afterAction();
      break;
    }
    case 'enemy': {
      if (ui.potionSelected !== null) {
        if (usePotion(run, ui.potionSelected, h.idx)) afterAction();
      } else if (ui.selected !== null) {
        if (playCard(run, ui.selected, h.idx)) afterAction();
      }
      break;
    }
    case 'potion': {
      const id = run.potions[h.idx];
      if (POTIONS[id].targeted) { ui.potionSelected = h.idx; toast(`${POTIONS[id].name}: choose a target.`); }
      else if (usePotion(run, h.idx)) afterAction();
      break;
    }
    case 'endTurn': endTurn(run); sfx.turn(); afterAction(); break;
    case 'rewardCard': claimReward(run, { card: run.reward.cards[h.idx] }); toast('Card added to your deck.'); afterAction(); break;
    case 'rewardSkip': claimReward(run, {}); afterAction(); break;
    case 'restHeal': restHeal(run); toast('You rest. Wounds knit in the warmth.'); drainFx(); break;
    case 'restSmith': ui.overlay = { title: 'UPGRADE A CARD', cards: run.deck.slice(), pick: 'pickUpgrade' }; break;
    case 'buyCard': if (shopBuy(run, 'card', h.idx)) { toast('Card bought!'); sfx.gold(); } break;
    case 'buyRelic': if (shopBuy(run, 'relic')) { toast('Relic claimed!'); sfx.gold(); } break;
    case 'buyPotion': if (shopBuy(run, 'potion')) { toast('Potion bought!'); sfx.gold(); }
      else toast('No room for a potion.'); break;
    case 'shopRemove': ui.overlay = { title: 'REMOVE A CARD', cards: run.deck.slice(), pick: 'pickRemove' }; break;
    case 'leaveShop': run.screen = 'map'; break;
    case 'eventChoice': toast(resolveEvent(run, run.event.choices[h.idx].act)); drainFx(); break;
    case 'restart': startRun(); break;
    default: break;
  }
}

function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
}

canvas.addEventListener('mousemove', (ev) => {
  const p = canvasPos(ev);
  ui.hoverCard = null; ui.hoverEnemy = null; ui.hoverAction = null;
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const h = hits[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) {
      if (h.action === 'card' || h.action === 'rewardCard' || h.action === 'pickUpgrade' || h.action === 'pickRemove') ui.hoverCard = h.idx;
      if (h.action === 'enemy') ui.hoverEnemy = h.idx;
      ui.hoverAction = h.action;
      break;
    }
  }
});

canvas.addEventListener('click', (ev) => {
  if (ui.paused) { ui.paused = false; return; }
  const p = canvasPos(ev);
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const h = hits[i];
    if (p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h) { clickHit(h); return; }
  }
  ui.selected = null;
  ui.potionSelected = null;
});

window.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  sfx.unlock();
  if (k === 'm' && screen === 'run' && !ui.overlay && run.screen !== 'combat') return;
  if (k === 'm' && ev.shiftKey) { ui.muted = !ui.muted; setMuted(ui.muted); return; }
  if (screen === 'title') {
    if (k === 'enter' || k === ' ') startRun();
    if (k === 'h') ui.help = !ui.help;
    if (k === 'escape') ui.help = false;
    return;
  }
  if (k === 'escape') {
    if (ui.overlay) ui.overlay = null;
    else if (ui.selected !== null || ui.potionSelected !== null) { ui.selected = null; ui.potionSelected = null; }
    else ui.paused = !ui.paused;
    return;
  }
  if (k === 'p') { ui.paused = !ui.paused; return; }
  if (ui.paused) return;
  if (k === 'r') { startRun(); return; }
  if (k === 'd' && !ui.overlay) { ui.overlay = { title: 'YOUR DECK', cards: run.deck.slice() }; return; }
  if (run.screen === 'combat' && !ui.overlay) {
    if (k === 'e' || k === 'enter') { endTurn(run); sfx.turn(); afterAction(); }
    const n = Number(k);
    if (n >= 1 && n <= 9) clickHit({ action: 'card', idx: n - 1 });
  } else if ((run.screen === 'victory' || run.screen === 'gameover') && k === 'enter') startRun();
});

// fit canvas to window keeping 16:9
function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fit);
fit();

const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, seed, { newRun, startCombat, enterNode, rollCardChoices, rollRelic });
  run = staged.run;
  screen = staged.screen;
  if (staged.toast) toast(staged.toast);
  Object.assign(ui, staged.ui || {});
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (ui.toast) { ui.toast.t -= dt; if (ui.toast.t <= 0) ui.toast = null; }
  ui.floaters = ui.floaters.filter((f) => (f.t += dt) < 1.15);
  ui.particles = ui.particles.filter((p) => (p.t += dt) < p.life);
  ui.hurtFlash = Math.max(0, ui.hurtFlash - dt * 2.4);
  if (run.combat) for (const e of run.combat.enemies) {
    e.flash = Math.max(0, e.flash - dt * 3);
    e.lunge = Math.max(0, e.lunge - dt * 2.2);
  }
  hits.length = 0;
  if (screen === 'title') drawTitle(ctx, run, ui, t);
  else if (run.screen === 'map') drawMap(ctx, run, ui, t);
  else if (run.screen === 'combat') drawCombat(ctx, run, ui, t);
  else if (run.screen === 'reward') drawReward(ctx, run, ui, t);
  else if (run.screen === 'rest') drawRest(ctx, run, ui, t);
  else if (run.screen === 'shop') drawShop(ctx, run, ui, t);
  else if (run.screen === 'event') drawEvent(ctx, run, ui, t);
  else if (run.screen === 'victory') drawEnd(ctx, run, ui, t, true);
  else if (run.screen === 'gameover') drawEnd(ctx, run, ui, t, false);
  else drawMap(ctx, run, ui, t);
  if (ui.overlay) drawDeckOverlay(ctx, run, ui, ui.overlay.title, ui.overlay.cards, ui.overlay.pick || null);
  if (ui.paused) drawPause(ctx);
  if (shot) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for the headless play-test (read-only state + same click path)
window.__game = {
  get run() { return run; },
  get screen() { return screen; },
  ui, clickHit,
};
