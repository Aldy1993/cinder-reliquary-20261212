// CINDER RELIQUARY — pure game engine. No DOM, no canvas: map generation,
// combat, cards, intents, rewards, shop, rest and events. The renderer and
// the node test-suite both drive this same state machine.
import { makeRng } from './rng.js';
import { CARDS, REWARD_POOL, STARTER_DECK, RELICS, POTIONS, ENEMIES, ENCOUNTERS, EVENTS } from './cards.js';

export const MAX_HP = 75;
export const MAP_ROWS = 9; // 8 floors of rooms + the boss at the top

let uid = 1;
const cardInst = (id, upgraded = false) => ({ uid: uid++, id, upgraded });
export const cardDef = (c) => CARDS[c.id];
export const cardOps = (c) => (c.upgraded ? CARDS[c.id].upOps : CARDS[c.id].ops);
export const cardText = (c) => (c.upgraded ? CARDS[c.id].upText : CARDS[c.id].text);
export const cardName = (c) => CARDS[c.id].name + (c.upgraded ? '+' : '');
export const needsTarget = (c) => {
  const d = CARDS[c.id];
  return d.type === 'attack' && !d.aoe || !!cardOps(c).targeted;
};

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rng, screen: 'map', floor: 0, gold: 60, hp: MAX_HP, maxHp: MAX_HP,
    deck: STARTER_DECK.map((id) => cardInst(id)),
    relics: [], potions: ['iron_tonic', null],
    map: genMap(rng), at: null, visited: [], kills: 0, cardsPlayed: 0,
    turns: 0, score: 0, featherUsed: false, log: [], fx: [],
    combat: null, reward: null, shop: null, event: null, over: null,
  };
  run.log.push('You enter the Cinder Reliquary. Climb. Burn. Take the Heart.');
  return run;
}

function genMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r += 1) {
    if (r === MAP_ROWS - 1) { rows.push([{ row: r, col: 0, type: 'boss', x: 0.5, next: [] }]); continue; }
    const n = r === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < n; c += 1) {
      let type = 'battle';
      if (r > 0) {
        const roll = rng.next();
        if (r === MAP_ROWS - 2) type = rng.chance(0.6) ? 'rest' : 'shop';
        else if (r >= 3 && roll < 0.16) type = 'elite';
        else if (roll < 0.30) type = 'event';
        else if (roll < 0.42) type = 'rest';
        else if (roll < 0.52) type = 'shop';
      }
      row.push({ row: r, col: c, type, x: (c + 0.5) / n + rng.next() * 0.04 - 0.02, next: [] });
    }
    rows.push(row);
  }
  for (let r = 0; r < MAP_ROWS - 1; r += 1) {
    for (const node of rows[r]) {
      const targets = rows[r + 1]
        .map((t) => ({ t, d: Math.abs(t.x - node.x) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(targets[0].t.col);
      if (targets[1] && rng.chance(0.55)) node.next.push(targets[1].t.col);
    }
    // every node above must be reachable from somewhere below
    for (const t of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(t.col))) {
        const from = rows[r].slice().sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
        from.next.push(t.col);
      }
    }
  }
  return rows;
}

export const reachable = (run) => {
  if (!run.at) return run.map[0];
  const cur = run.map[run.at.row][run.at.col];
  return cur.next.map((c) => run.map[cur.row + 1][c]);
};

export function enterNode(run, node) {
  run.at = { row: node.row, col: node.col };
  run.floor = node.row + 1;
  run.visited.push(`${node.row}:${node.col}`);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const tier = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite'
      : node.row < 3 ? 'early' : node.row < 6 ? 'mid' : 'late';
    startCombat(run, run.rng.pick(ENCOUNTERS[tier]), node.type);
  } else if (node.type === 'rest') run.screen = 'rest';
  else if (node.type === 'shop') { run.shop = genShop(run); run.screen = 'shop'; }
  else if (node.type === 'event') { run.event = run.rng.pick(EVENTS); run.screen = 'event'; }
  return run;
}

// ---------------- combat ----------------
function spawnEnemy(run, id) {
  const d = ENEMIES[id];
  const hp = run.rng.int(d.hp[0], d.hp[1]);
  const e = { id, name: d.name, art: d.art, hue: d.hue, hp, maxHp: hp, block: 0,
    str: 0, vuln: 0, weak: 0, burn: 0, moveIdx: run.rng.int(0, d.moves.length - 1),
    intent: null, elite: !!d.elite, boss: !!d.boss, dead: false, flash: 0, lunge: 0 };
  rollIntent(run, e);
  return e;
}

function rollIntent(run, e) {
  const moves = ENEMIES[e.id].moves;
  e.intent = moves[e.moveIdx % moves.length];
  e.moveIdx += 1;
  if (run.rng.chance(0.25)) e.intent = run.rng.pick(moves);
}

export function intentLabel(e) {
  const m = e.intent;
  if (!m) return '';
  const dmg = Math.max(0, Math.floor((m.dmg + e.str) * (e.weak > 0 ? 0.75 : 1)));
  if (m.kind === 'attack') return `⚔ Attack ${dmg}${m.hits ? `×${m.hits}` : ''}`;
  if (m.kind === 'attackDebuff') return `⚔ Attack ${dmg} + ${m.vuln ? 'Vulnerable' : 'Weak'}`;
  if (m.kind === 'block') return `🛡 Block ${m.block}`;
  if (m.kind === 'buff') return `▲ Strength +${m.str}`;
  return `▼ ${m.weak ? `Weak ${m.weak}` : `Vulnerable ${m.vuln}`}`;
}

export function startCombat(run, enemyIds, kind = 'battle') {
  const c = {
    kind, turn: 0, energy: 3, maxEnergy: 3, block: 0,
    str: 0, dex: 0, thorns: 0, regen: 0, blockPerTurn: 0, energyPerTurn: 0,
    drawPerTurn: 0, burnPerTurn: 0, weak: 0, vuln: 0,
    drawPile: run.rng.shuffle(run.deck), hand: [], discard: [], exhaust: [],
    enemies: enemyIds.map((id) => spawnEnemy(run, id)), over: false,
  };
  if (run.relics.includes('ember_charm')) c.str += 1;
  if (run.relics.includes('ash_locket')) c.block += 8;
  if (run.relics.includes('thorn_circlet')) c.thorns += 2;
  run.combat = c;
  run.screen = 'combat';
  startPlayerTurn(run, true);
  run.log.push(`${c.enemies.map((e) => e.name).join(' and ')} ${c.enemies.length > 1 ? 'bar' : 'bars'} the way.`);
  return c;
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function startPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  run.turns += 1;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy + c.energyPerTurn;
  if (run.relics.includes('bellows') && c.turn % 3 === 0) c.energy += 1;
  if (c.regen) heal(run, c.regen);
  if (c.blockPerTurn) c.block += c.blockPerTurn;
  if (c.burnPerTurn) for (const e of alive(c)) e.burn += c.burnPerTurn;
  let draw = 5 + c.drawPerTurn;
  if (first && run.relics.includes('coal_pouch')) draw += 1;
  drawCards(run, draw);
}

export const alive = (c) => c.enemies.filter((e) => !e.dead);

function fx(run, kind, text, target) { run.fx.push({ kind, text, target, t: 0 }); }

function heal(run, n) {
  const before = run.hp;
  run.hp = Math.min(run.maxHp, run.hp + n);
  if (run.hp > before) fx(run, 'heal', `+${run.hp - before}`, 'player');
}

function damageEnemy(run, e, raw) {
  if (e.dead) return false;
  let dmg = Math.max(0, Math.floor(raw * (e.vuln > 0 ? 1.5 : 1)));
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  dmg -= blocked;
  e.hp -= dmg;
  e.flash = 1;
  fx(run, dmg > 0 ? 'dmg' : 'blocked', dmg > 0 ? `-${dmg}` : 'Blocked', e);
  if (e.hp <= 0) {
    e.dead = true; e.hp = 0; run.kills += 1; run.score += e.boss ? 500 : e.elite ? 150 : 40;
    fx(run, 'kill', 'SLAIN', e);
    run.log.push(`${e.name} crumbles to ash.`);
    return true;
  }
  return false;
}

function damagePlayer(run, raw, source) {
  const c = run.combat;
  let dmg = Math.max(0, Math.floor(raw * (c.vuln > 0 ? 1.5 : 1)));
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  dmg -= blocked;
  run.hp -= dmg;
  fx(run, dmg > 0 ? 'hurt' : 'blocked', dmg > 0 ? `-${dmg}` : 'Blocked', 'player');
  if (c.thorns > 0 && source && !source.dead) damageEnemy(run, source, c.thorns);
  if (run.hp <= 0) {
    if (run.relics.includes('phoenix_feather') && !run.featherUsed) {
      run.featherUsed = true; run.hp = 15;
      run.log.push('The Phoenix Feather burns — you rise at 15 HP!');
      fx(run, 'heal', 'REBORN', 'player');
    } else {
      run.hp = 0;
      run.over = 'dead';
      run.screen = 'gameover';
      run.log.push('The reliquary keeps your ashes.');
    }
  }
}

export function canPlay(run, card) {
  const c = run.combat;
  return c && !c.over && !cardOps(card).unplayable && CARDS[card.id].cost <= c.energy;
}

export function playCard(run, handIdx, targetIdx = null) {
  const c = run.combat;
  const card = c.hand[handIdx];
  if (!card || !canPlay(run, card)) return false;
  const ops = cardOps(card);
  const targets = ops.aoe ? alive(c)
    : needsTarget(card) ? [c.enemies[targetIdx]].filter((e) => e && !e.dead)
    : [];
  if (needsTarget(card) && !targets.length) return false;
  c.energy -= CARDS[card.id].cost;
  c.hand.splice(handIdx, 1);
  run.cardsPlayed += 1;
  let killed = false;
  if (ops.dmg) {
    for (const e of targets) {
      for (let h = 0; h < (ops.hits || 1); h += 1) {
        if (damageEnemy(run, e, ops.dmg + c.str)) killed = true;
      }
    }
  }
  for (const e of targets) {
    if (ops.burn) { e.burn += ops.burn; fx(run, 'burn', `Burn ${e.burn}`, e); }
    if (ops.vuln) e.vuln += ops.vuln;
    if (ops.weak) e.weak += ops.weak;
  }
  if (ops.block) c.block += ops.block + c.dex;
  if (ops.energy) c.energy += ops.energy;
  if (ops.draw) drawCards(run, ops.draw);
  if (ops.heal) heal(run, ops.heal);
  if (ops.str) c.str += ops.str;
  if (ops.dex) c.dex += ops.dex;
  if (ops.thorns) c.thorns += ops.thorns;
  if (ops.regen) c.regen += ops.regen;
  if (ops.blockPerTurn) c.blockPerTurn += ops.blockPerTurn;
  if (ops.energyPerTurn) c.energyPerTurn += ops.energyPerTurn;
  if (ops.drawPerTurn) c.drawPerTurn += ops.drawPerTurn;
  if (ops.burnPerTurn) c.burnPerTurn += ops.burnPerTurn;
  if (killed && ops.onKill) {
    if (ops.onKill.energy) c.energy += ops.onKill.energy;
    if (ops.onKill.draw) drawCards(run, ops.onKill.draw);
  }
  if (ops.exhaust || CARDS[card.id].type === 'power') c.exhaust.push(card);
  else c.discard.push(card);
  fx(run, 'play', cardName(card), 'player');
  checkCombatEnd(run);
  return true;
}

export function usePotion(run, slot, targetIdx = null) {
  const id = run.potions[slot];
  if (!id || !run.combat) return false;
  const c = run.combat;
  if (id === 'fire_flask') {
    const e = c.enemies[targetIdx];
    if (!e || e.dead) return false;
    damageEnemy(run, e, 20);
  } else if (id === 'iron_tonic') c.block += 12;
  else if (id === 'swift_draught') { c.energy += 2; drawCards(run, 2); }
  else if (id === 'mending_salve') heal(run, 12);
  run.potions[slot] = null;
  fx(run, 'play', POTIONS[id].name, 'player');
  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.over) return;
  c.discard.push(...c.hand);
  c.hand = [];
  // burn ticks before enemies act
  for (const e of alive(c)) {
    if (e.burn > 0) { damageEnemy(run, e, e.burn); e.burn -= 1; }
  }
  if (checkCombatEnd(run)) return;
  for (const e of alive(c)) {
    const m = e.intent;
    e.lunge = 1;
    if (m.kind === 'attack' || m.kind === 'attackDebuff') {
      const per = Math.max(0, Math.floor((m.dmg + e.str) * (e.weak > 0 ? 0.75 : 1)));
      for (let h = 0; h < (m.hits || 1); h += 1) {
        damagePlayer(run, per, e);
        if (run.over) return;
      }
      if (m.vuln) c.vuln += m.vuln;
      if (m.weak) c.weak += m.weak;
    } else if (m.kind === 'block') e.block += m.block;
    else if (m.kind === 'buff') { e.str += m.str; fx(run, 'buff', `STR +${m.str}`, e); }
    else if (m.kind === 'debuff') {
      if (m.weak) c.weak += m.weak;
      if (m.vuln) c.vuln += m.vuln;
      fx(run, 'debuff', m.weak ? 'Weak!' : 'Vulnerable!', 'player');
    }
    if (e.vuln > 0) e.vuln -= 1;
    if (e.weak > 0) e.weak -= 1;
    if (!e.dead) rollIntent(run, e);
  }
  if (checkCombatEnd(run)) return;
  if (c.vuln > 0) c.vuln -= 1;
  if (c.weak > 0) c.weak -= 1;
  startPlayerTurn(run);
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return true;
  if (alive(c).length) return false;
  c.over = true;
  const base = c.kind === 'boss' ? 0 : c.kind === 'elite' ? run.rng.int(45, 65) : run.rng.int(18, 32);
  const gold = Math.round(base * (run.relics.includes('gilded_tongs') ? 1.25 : 1));
  run.gold += gold;
  if (run.relics.includes('sun_sigil')) heal(run, 6);
  const potion = run.rng.chance(0.35) ? run.rng.pick(Object.keys(POTIONS)) : null;
  run.reward = {
    gold, kind: c.kind, potion,
    cards: rollCardChoices(run, c.kind === 'elite' ? 0.45 : 0.18),
    relic: c.kind === 'elite' ? rollRelic(run) : null,
  };
  run.score += 25 + run.floor * 10;
  run.screen = c.kind === 'boss' ? 'victory' : 'reward';
  if (c.kind === 'boss') { run.over = 'won'; run.score += run.hp * 5 + run.gold; }
  return true;
}

export function rollCardChoices(run, rareBoost = 0.18) {
  const out = [];
  let guard = 0;
  while (out.length < 3 && guard++ < 60) {
    const roll = run.rng.next();
    const rarity = roll < rareBoost * 0.4 ? 'rare' : roll < rareBoost + 0.32 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !out.includes(id));
    if (pool.length) out.push(run.rng.pick(pool));
  }
  return out.map((id) => cardInst(id));
}

export function rollRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return pool.length ? run.rng.pick(pool) : null;
}

export function claimReward(run, choice) {
  const r = run.reward;
  if (!r) return;
  if (choice && choice.card) run.deck.push(choice.card);
  if (r.relic) { run.relics.push(r.relic); run.log.push(`Relic claimed: ${RELICS[r.relic].name}.`); }
  if (r.potion) {
    const slot = run.potions.indexOf(null);
    if (slot >= 0) run.potions[slot] = r.potion;
  }
  run.reward = null;
  run.screen = 'map';
}

// ---------------- shop / rest / event ----------------
function genShop(run) {
  const cards = rollCardChoices(run, 0.3).map((card) => ({
    card, price: { common: 45, uncommon: 75, rare: 130 }[CARDS[card.id].rarity] + run.rng.int(-5, 10), sold: false,
  }));
  const relic = rollRelic(run);
  return { cards, relic: relic ? { id: relic, price: 150, sold: false } : null,
    potion: { id: run.rng.pick(Object.keys(POTIONS)), price: 40, sold: false },
    removePrice: 60, removed: false };
}

export function shopBuy(run, what, idx = 0) {
  const s = run.shop;
  if (!s) return false;
  if (what === 'card' && !s.cards[idx].sold && run.gold >= s.cards[idx].price) {
    run.gold -= s.cards[idx].price; s.cards[idx].sold = true;
    run.deck.push(s.cards[idx].card); return true;
  }
  if (what === 'relic' && s.relic && !s.relic.sold && run.gold >= s.relic.price) {
    run.gold -= s.relic.price; s.relic.sold = true; run.relics.push(s.relic.id); return true;
  }
  if (what === 'potion' && !s.potion.sold && run.gold >= s.potion.price) {
    const slot = run.potions.indexOf(null);
    if (slot < 0) return false;
    run.gold -= s.potion.price; s.potion.sold = true; run.potions[slot] = s.potion.id; return true;
  }
  return false;
}

export function shopRemove(run, deckIdx) {
  const s = run.shop;
  if (!s || s.removed || run.gold < s.removePrice || !run.deck[deckIdx]) return false;
  run.gold -= s.removePrice; s.removed = true;
  run.log.push(`Removed ${cardName(run.deck[deckIdx])} from your deck.`);
  run.deck.splice(deckIdx, 1);
  return true;
}

export function restHeal(run) { heal(run, Math.round(run.maxHp * 0.3)); run.screen = 'map'; }
export function restUpgrade(run, deckIdx) {
  const c = run.deck[deckIdx];
  if (!c || c.upgraded) return false;
  c.upgraded = true;
  run.log.push(`Upgraded ${cardName(c)}.`);
  run.screen = 'map';
  return true;
}

export function resolveEvent(run, act) {
  const rng = run.rng;
  let msg = '';
  if (act === 'hpForRelic') {
    run.hp = Math.max(1, run.hp - 8);
    const r = rollRelic(run);
    if (r) { run.relics.push(r); msg = `The shrine takes its memory. You gain ${RELICS[r].name}.`; }
    else { run.gold += 80; msg = 'The shrine has no relic left — it pays 80 gold instead.'; }
  } else if (act === 'heal14') { heal(run, 14); msg = 'Warm ash knits your wounds. +14 HP.'; }
  else if (act === 'heal10') { heal(run, 10); msg = 'You rest by the coals. +10 HP.'; }
  else if (act === 'upgradeRandom') {
    const pool = run.deck.filter((c) => !c.upgraded);
    if (pool.length) { const c = rng.pick(pool); c.upgraded = true; msg = `The forge reforges ${cardName(c)}.`; }
    else msg = 'Every card already gleams.';
  } else if (act === 'goldCurse') {
    run.gold += 60; run.deck.push(cardInst('cold_ash'));
    msg = '+60 gold. Cold Ash settles into your deck.';
  } else if (act === 'gamble') {
    if (run.gold < 30) msg = 'You cannot cover the wager.';
    else if (rng.chance(0.5)) { run.gold += 60; msg = 'The teeth roll kindly: +90 gold (net +60).'; }
    else { run.gold -= 30; msg = 'The teeth roll cruelly: -30 gold.'; }
  } else if (act === 'buyPotion') {
    const slot = run.potions.indexOf(null);
    if (run.gold >= 25 && slot >= 0) {
      run.gold -= 25; run.potions[slot] = rng.pick(Object.keys(POTIONS));
      msg = 'A potion changes hands.';
    } else msg = 'No gold, or no room for a potion.';
  } else msg = 'You walk on.';
  run.log.push(msg);
  run.event = null;
  run.screen = 'map';
  return msg;
}

export function deckSummary(run) {
  const counts = {};
  for (const c of run.deck) counts[cardName(c)] = (counts[cardName(c)] || 0) + 1;
  return counts;
}
