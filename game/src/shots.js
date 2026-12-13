// Deterministic screenshot staging (?shot=cover|map|reward|title&seed=N).
// Every scene is a real engine state reached through the game's own
// functions, dressed to the moment a player would actually see it.
let uid = 90000;
const inst = (id, upgraded = false) => ({ uid: uid++, id, upgraded });

function dressedRun(newRun, seed) {
  const run = newRun(seed || 20261212);
  run.deck.push(
    inst('twin_sparks', true), inst('immolate'), inst('war_chant'),
    inst('soot_veil'), inst('kindle_blow'), inst('fan_the_flames'),
    inst('pyre_guard'), inst('sweeping_ash'),
  );
  run.relics = ['ember_charm', 'ash_locket', 'sun_sigil'];
  run.potions = ['fire_flask', 'swift_draught'];
  run.hp = 52; run.gold = 143; run.score = 486; run.kills = 7;
  return run;
}

export function stageShot(name, seed, api) {
  const { newRun, startCombat, rollCardChoices } = api;
  if (name === 'title') {
    return { run: dressedRun(newRun, seed), screen: 'title', ui: {} };
  }
  if (name === 'map') {
    const run = dressedRun(newRun, seed);
    // walk a plausible path up the stair
    let col = run.map[0][1].col;
    run.visited.push(`0:${col}`);
    for (let row = 0; row < 3; row += 1) {
      col = run.map[row][col].next[0];
      run.visited.push(`${row + 1}:${col}`);
    }
    run.at = { row: 3, col };
    run.floor = 4;
    run.screen = 'map';
    return { run, screen: 'run', ui: {} };
  }
  if (name === 'reward') {
    const run = dressedRun(newRun, seed);
    run.floor = 6;
    run.screen = 'reward';
    run.reward = {
      gold: 58, kind: 'elite', potion: 'mending_salve', relic: 'thorn_circlet',
      cards: [inst('executioner'), inst('phoenix_form'), inst('immolate', true)],
    };
    void rollCardChoices;
    return { run, screen: 'run', ui: { hoverCard: 0 } };
  }
  // cover: mid-run combat, everything the brief asks for on screen at once
  const run = dressedRun(newRun, seed);
  run.floor = 6;
  run.at = { row: 5, col: 1 };
  startCombat(run, ['kiln_golem', 'cinder_acolyte'], 'battle');
  const c = run.combat;
  c.turn = 3;
  c.energy = 3; c.block = 8; c.str = 1;
  c.hand = [
    inst('immolate'), inst('twin_sparks', true), inst('ash_guard'),
    inst('war_chant'), inst('kindle_blow'),
  ];
  c.drawPile = run.deck.slice(0, 9);
  c.discard = run.deck.slice(9, 14);
  c.exhaust = [inst('deep_breath')];
  c.enemies[0].hp = 47; c.enemies[0].burn = 4; c.enemies[0].vuln = 1;
  c.enemies[0].intent = { kind: 'attack', dmg: 16 };
  c.enemies[1].hp = 29; c.enemies[1].burn = 2;
  c.enemies[1].intent = { kind: 'attackDebuff', dmg: 6, vuln: 1 };
  return { run, screen: 'run', ui: { hoverCard: 0 } };
}
