// Card, enemy, relic and potion definitions for CINDER RELIQUARY.
// Effects are data ("ops") interpreted by engine.js, so every card is one
// readable row: cost, type, rarity, rules text and what it does.
export const CARDS = {
  // ---- starter deck ----
  ember_strike: { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', art: 'blade',
    text: 'Deal 6 damage.', ops: { dmg: 6 }, upText: 'Deal 9 damage.', upOps: { dmg: 9 } },
  ash_guard: { name: 'Ash Guard', cost: 1, type: 'skill', rarity: 'starter', art: 'shield',
    text: 'Gain 5 Block.', ops: { block: 5 }, upText: 'Gain 8 Block.', upOps: { block: 8 } },
  // ---- common attacks ----
  twin_sparks: { name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', art: 'sparks',
    text: 'Deal 4 damage twice.', ops: { dmg: 4, hits: 2 }, upText: 'Deal 5 damage twice.', upOps: { dmg: 5, hits: 2 } },
  cinder_lash: { name: 'Cinder Lash', cost: 1, type: 'attack', rarity: 'common', art: 'lash',
    text: 'Deal 5 damage. Apply 2 Burn.', ops: { dmg: 5, burn: 2 }, upText: 'Deal 7 damage. Apply 3 Burn.', upOps: { dmg: 7, burn: 3 } },
  heavy_brand: { name: 'Heavy Brand', cost: 2, type: 'attack', rarity: 'common', art: 'brand',
    text: 'Deal 14 damage.', ops: { dmg: 14 }, upText: 'Deal 19 damage.', upOps: { dmg: 19 } },
  sweeping_ash: { name: 'Sweeping Ash', cost: 1, type: 'attack', rarity: 'common', art: 'wave', aoe: true,
    text: 'Deal 5 damage to ALL enemies.', ops: { dmg: 5, aoe: true }, upText: 'Deal 8 damage to ALL enemies.', upOps: { dmg: 8, aoe: true } },
  kindle_blow: { name: 'Kindle Blow', cost: 0, type: 'attack', rarity: 'common', art: 'spark',
    text: 'Deal 3 damage. Draw 1 card.', ops: { dmg: 3, draw: 1 }, upText: 'Deal 5 damage. Draw 1 card.', upOps: { dmg: 5, draw: 1 } },
  exposed_edge: { name: 'Exposed Edge', cost: 1, type: 'attack', rarity: 'common', art: 'edge',
    text: 'Deal 7 damage. Apply 1 Vulnerable.', ops: { dmg: 7, vuln: 1 }, upText: 'Deal 9 damage. Apply 2 Vulnerable.', upOps: { dmg: 9, vuln: 2 } },
  // ---- common skills ----
  soot_veil: { name: 'Soot Veil', cost: 1, type: 'skill', rarity: 'common', art: 'veil',
    text: 'Gain 7 Block. Apply 1 Weak.', ops: { block: 7, weak: 1, targeted: true }, upText: 'Gain 10 Block. Apply 1 Weak.', upOps: { block: 10, weak: 1, targeted: true } },
  deep_breath: { name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'common', art: 'breath',
    text: 'Gain 1 Energy. Draw 1 card. Exhaust.', ops: { energy: 1, draw: 1, exhaust: true }, upText: 'Gain 1 Energy. Draw 2 cards. Exhaust.', upOps: { energy: 1, draw: 2, exhaust: true } },
  stone_skin: { name: 'Stone Skin', cost: 2, type: 'skill', rarity: 'common', art: 'stone',
    text: 'Gain 13 Block.', ops: { block: 13 }, upText: 'Gain 18 Block.', upOps: { block: 18 } },
  fan_the_flames: { name: 'Fan the Flames', cost: 1, type: 'skill', rarity: 'common', art: 'fan', aoe: true,
    text: 'Apply 3 Burn to ALL enemies.', ops: { burn: 3, aoe: true }, upText: 'Apply 5 Burn to ALL enemies.', upOps: { burn: 5, aoe: true } },
  sift_ashes: { name: 'Sift the Ashes', cost: 1, type: 'skill', rarity: 'common', art: 'sift',
    text: 'Draw 2 cards.', ops: { draw: 2 }, upText: 'Draw 3 cards.', upOps: { draw: 3 } },
  // ---- uncommon ----
  immolate: { name: 'Immolate', cost: 2, type: 'attack', rarity: 'uncommon', art: 'immolate', aoe: true,
    text: 'Deal 11 damage to ALL. Apply 2 Burn to ALL.', ops: { dmg: 11, burn: 2, aoe: true }, upText: 'Deal 15 damage to ALL. Apply 3 Burn to ALL.', upOps: { dmg: 15, burn: 3, aoe: true } },
  rending_arc: { name: 'Rending Arc', cost: 2, type: 'attack', rarity: 'uncommon', art: 'arc',
    text: 'Deal 8 damage. If it kills, gain 1 Energy and draw 1.', ops: { dmg: 8, onKill: { energy: 1, draw: 1 } }, upText: 'Deal 12 damage. If it kills, gain 1 Energy and draw 1.', upOps: { dmg: 12, onKill: { energy: 1, draw: 1 } } },
  pyre_guard: { name: 'Pyre Guard', cost: 1, type: 'skill', rarity: 'uncommon', art: 'pyre',
    text: 'Gain 6 Block and 3 Thorns this combat.', ops: { block: 6, thorns: 3 }, upText: 'Gain 9 Block and 4 Thorns this combat.', upOps: { block: 9, thorns: 4 } },
  second_wind: { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', art: 'wind',
    text: 'Heal 6 HP. Draw 1 card. Exhaust.', ops: { heal: 6, draw: 1, exhaust: true }, upText: 'Heal 10 HP. Draw 1 card. Exhaust.', upOps: { heal: 10, draw: 1, exhaust: true } },
  war_chant: { name: 'War Chant', cost: 1, type: 'power', rarity: 'uncommon', art: 'chant',
    text: 'Gain 2 Strength.', ops: { str: 2 }, upText: 'Gain 3 Strength.', upOps: { str: 3 } },
  iron_rhythm: { name: 'Iron Rhythm', cost: 1, type: 'power', rarity: 'uncommon', art: 'rhythm',
    text: 'Gain 1 Dexterity. Block from cards +1.', ops: { dex: 1 }, upText: 'Gain 2 Dexterity. Block from cards +2.', upOps: { dex: 2 } },
  smoldering_heart: { name: 'Smoldering Heart', cost: 2, type: 'power', rarity: 'uncommon', art: 'heart',
    text: 'Each turn, apply 2 Burn to ALL enemies.', ops: { burnPerTurn: 2 }, upText: 'Each turn, apply 3 Burn to ALL enemies.', upOps: { burnPerTurn: 3 } },
  // ---- rare ----
  supernova: { name: 'Supernova', cost: 3, type: 'attack', rarity: 'rare', art: 'nova', aoe: true,
    text: 'Deal 24 damage to ALL enemies. Exhaust.', ops: { dmg: 24, aoe: true, exhaust: true }, upText: 'Deal 32 damage to ALL enemies. Exhaust.', upOps: { dmg: 32, aoe: true, exhaust: true } },
  executioner: { name: 'Executioner', cost: 2, type: 'attack', rarity: 'rare', art: 'exec',
    text: 'Deal 10 damage three times.', ops: { dmg: 10, hits: 3 }, upText: 'Deal 13 damage three times.', upOps: { dmg: 13, hits: 3 } },
  phoenix_form: { name: 'Phoenix Form', cost: 3, type: 'power', rarity: 'rare', art: 'phoenix',
    text: 'Each turn: heal 4 HP, gain 6 Block.', ops: { regen: 4, blockPerTurn: 6 }, upText: 'Each turn: heal 6 HP, gain 9 Block.', upOps: { regen: 6, blockPerTurn: 9 } },
  endless_coal: { name: 'Endless Coal', cost: 2, type: 'power', rarity: 'rare', art: 'coal',
    text: 'Gain 1 Energy each turn.', ops: { energyPerTurn: 1 }, upText: 'Gain 1 Energy and draw 1 each turn.', upOps: { energyPerTurn: 1, drawPerTurn: 1 } },
  // ---- curse (events can add) ----
  cold_ash: { name: 'Cold Ash', cost: 0, type: 'curse', rarity: 'curse', art: 'curse',
    text: 'Unplayable. It only weighs down your hand.', ops: { unplayable: true }, upText: 'Unplayable.', upOps: { unplayable: true } },
};

export const REWARD_POOL = Object.keys(CARDS).filter((id) => !['starter', 'curse'].includes(CARDS[id].rarity));
export const STARTER_DECK = [
  'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike', 'ember_strike',
  'ash_guard', 'ash_guard', 'ash_guard', 'ash_guard',
  'cinder_lash', 'deep_breath',
];

export const RELICS = {
  ember_charm: { name: 'Ember Charm', icon: '◆', text: 'Start each combat with 1 Strength.' },
  ash_locket: { name: 'Ash Locket', icon: '⬟', text: 'Start each combat with 8 Block.' },
  coal_pouch: { name: 'Coal Pouch', icon: '⬢', text: 'Draw 1 extra card on turn 1.' },
  sun_sigil: { name: 'Sun Sigil', icon: '☀', text: 'Heal 6 HP after each combat.' },
  gilded_tongs: { name: 'Gilded Tongs', icon: '✦', text: 'Gain 25% more gold.' },
  thorn_circlet: { name: 'Thorn Circlet', icon: '♛', text: 'Start each combat with 2 Thorns.' },
  bellows: { name: 'Old Bellows', icon: '≋', text: 'Every 3rd turn, gain 1 Energy.' },
  phoenix_feather: { name: 'Phoenix Feather', icon: '🪶', text: 'Once per run, survive death at 15 HP.' },
};

export const POTIONS = {
  fire_flask: { name: 'Fire Flask', icon: '🧪', text: 'Deal 20 damage to an enemy.', targeted: true },
  iron_tonic: { name: 'Iron Tonic', icon: '🛡', text: 'Gain 12 Block.' },
  swift_draught: { name: 'Swift Draught', icon: '💨', text: 'Gain 2 Energy and draw 2.' },
  mending_salve: { name: 'Mending Salve', icon: '✚', text: 'Heal 12 HP.' },
};

// Enemy moves: {kind:'attack'|'block'|'buff'|'debuff'|'attackDebuff', dmg, hits,
// block, str, weak, vuln, label}. Patterns cycle with seeded variation.
export const ENEMIES = {
  soot_imp: { name: 'Soot Imp', hp: [24, 30], art: 'imp', hue: 18, moves: [
    { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'debuff', weak: 1 } ] },
  ash_hound: { name: 'Ash Hound', hp: [30, 38], art: 'hound', hue: 28, moves: [
    { kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 11 }, { kind: 'buff', str: 2 } ] },
  cinder_acolyte: { name: 'Cinder Acolyte', hp: [32, 40], art: 'acolyte', hue: 350, moves: [
    { kind: 'attackDebuff', dmg: 6, vuln: 1 }, { kind: 'block', block: 10 }, { kind: 'attack', dmg: 10 } ] },
  slag_brute: { name: 'Slag Brute', hp: [50, 60], art: 'brute', hue: 12, moves: [
    { kind: 'attack', dmg: 11 }, { kind: 'buff', str: 3 }, { kind: 'attack', dmg: 9, hits: 2 } ] },
  glass_wraith: { name: 'Glass Wraith', hp: [36, 44], art: 'wraith', hue: 190, moves: [
    { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 14 } ] },
  kiln_golem: { name: 'Kiln Golem', hp: [58, 70], art: 'golem', hue: 36, moves: [
    { kind: 'block', block: 14 }, { kind: 'attack', dmg: 14 }, { kind: 'attackDebuff', dmg: 10, weak: 1 } ] },
  // elites
  pyre_knight: { name: 'Pyre Knight', hp: [84, 96], art: 'knight', hue: 8, elite: true, moves: [
    { kind: 'attack', dmg: 11 }, { kind: 'attack', dmg: 7, hits: 3 }, { kind: 'buff', str: 2 }, { kind: 'block', block: 16 } ] },
  furnace_mother: { name: 'Furnace Mother', hp: [92, 106], art: 'mother', hue: 330, elite: true, moves: [
    { kind: 'attackDebuff', dmg: 11, vuln: 2 }, { kind: 'attack', dmg: 13 }, { kind: 'buff', str: 3 } ] },
  // boss
  reliquary_heart: { name: 'The Reliquary Heart', hp: [162, 162], art: 'heartboss', hue: 345, boss: true, moves: [
    { kind: 'attack', dmg: 12, hits: 2 }, { kind: 'buff', str: 2 }, { kind: 'attackDebuff', dmg: 16, weak: 1 },
    { kind: 'block', block: 24 }, { kind: 'attack', dmg: 22 } ] },
};

export const ENCOUNTERS = {
  early: [['soot_imp'], ['soot_imp', 'soot_imp'], ['ash_hound'], ['cinder_acolyte'], ['soot_imp', 'ash_hound']],
  mid: [['slag_brute'], ['glass_wraith', 'soot_imp'], ['cinder_acolyte', 'ash_hound'], ['kiln_golem'], ['glass_wraith', 'glass_wraith']],
  late: [['kiln_golem', 'cinder_acolyte'], ['slag_brute', 'glass_wraith'], ['slag_brute', 'slag_brute'], ['kiln_golem', 'ash_hound']],
  elite: [['pyre_knight'], ['furnace_mother']],
  boss: [['reliquary_heart']],
};

export const EVENTS = [
  { id: 'shrine', title: 'The Weeping Shrine', body: 'A statue weeps warm ash. Its bowl holds an offering slot, sized exactly for a memory.',
    choices: [
      { label: 'Offer a memory — lose 8 HP, gain a relic', act: 'hpForRelic' },
      { label: 'Pray — heal 14 HP', act: 'heal14' },
      { label: 'Leave it weeping', act: 'leave' } ] },
  { id: 'forge', title: 'Abandoned Forge', body: 'The coals are still hot. Someone left in a hurry — or was taken mid-swing.',
    choices: [
      { label: 'Reforge a card — upgrade a random card', act: 'upgradeRandom' },
      { label: 'Take the strongbox — gain 60 gold, gain Cold Ash', act: 'goldCurse' },
      { label: 'Rest by the coals — heal 10 HP', act: 'heal10' } ] },
  { id: 'gambler', title: 'The Ash Gambler', body: '"One throw, warden. The reliquary loves a wager." His dice are made of teeth.',
    choices: [
      { label: 'Wager 30 gold — 50%: gain 90 gold', act: 'gamble' },
      { label: 'Buy a potion — 25 gold', act: 'buyPotion' },
      { label: 'Refuse the teeth', act: 'leave' } ] },
];
