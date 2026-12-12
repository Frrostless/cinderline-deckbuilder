// CINDERLINE data: every card, enemy, relic and event in the game.
// The furnace-train runs on heat: attacks gain +1 damage per 3 heat
// (pressure), but ending a turn above 6 heat burns the stoker.

export const CARD_TYPES = { atk: 'Attack', skill: 'Skill', power: 'Power', status: 'Status' };

// fx keys the engine understands:
// dmg, hits, aoe, block, draw, energy, stoke (gain heat), vent (lose heat),
// ventDmg (damage per heat vented), dmgPerHeat, blockPerHeat, burn (stacks on
// foe), vuln, weak, frail, str, dex, heal, selfDmg, exhaust, retainBlock,
// thorns, plating, drawNext, energyNext, healPerHeat, doubleBurn, purgeBurn
// (remove own burn stacks, heal per stack), cardsInHand dmg scaling: dmgPerCard
const C = (id, name, cost, type, rarity, heat, fx, text, up) =>
  ({ id, name, cost, type, rarity, heat, fx, text, up });

export const CARDS = [
  // ---- starter kit (the stoker's own tools) ----
  C('shovel', 'Coal Shovel', 1, 'atk', 'starter', 1, { dmg: 6 }, 'Deal 6. Stoke 1.',
    { fx: { dmg: 9 }, text: 'Deal 9. Stoke 1.' }),
  C('plate', 'Boiler Plate', 1, 'skill', 'starter', 0, { block: 5 }, 'Gain 5 Block.',
    { fx: { block: 8 }, text: 'Gain 8 Block.' }),
  C('stoke', 'Stoke the Fire', 0, 'skill', 'starter', 3, { draw: 1 }, 'Stoke 3. Draw 1.',
    { fx: { draw: 2 }, text: 'Stoke 3. Draw 2.' }),
  // ---- common attacks ----
  C('poker', 'Red-Hot Poker', 1, 'atk', 'common', 1, { dmg: 7 }, 'Deal 7. Stoke 1.',
    { fx: { dmg: 10 }, text: 'Deal 10. Stoke 1.' }),
  C('cinder', 'Cinder Toss', 0, 'atk', 'common', 1, { dmg: 4 }, 'Deal 4. Stoke 1.',
    { fx: { dmg: 6 }, text: 'Deal 6. Stoke 1.' }),
  C('wrench', 'Thrown Wrench', 1, 'atk', 'common', 0, { dmg: 8 }, 'Deal 8.',
    { fx: { dmg: 11 }, text: 'Deal 11.' }),
  C('double', 'Double Shift', 1, 'atk', 'common', 1, { dmg: 4, hits: 2 }, 'Deal 4 twice. Stoke 1.',
    { fx: { dmg: 5, hits: 2 }, text: 'Deal 5 twice. Stoke 1.' }),
  C('ashkick', 'Ash Kick', 1, 'atk', 'common', 0, { dmg: 5, weak: 1 }, 'Deal 5. Apply 1 Weak.',
    { fx: { dmg: 7, weak: 2 }, text: 'Deal 7. Apply 2 Weak.' }),
  C('slag', 'Slag Hammer', 2, 'atk', 'common', 2, { dmg: 13 }, 'Deal 13. Stoke 2.',
    { fx: { dmg: 17 }, text: 'Deal 17. Stoke 2.' }),
  C('spark', 'Spark Shower', 1, 'atk', 'common', 1, { dmg: 4, aoe: 1 }, 'Deal 4 to ALL foes. Stoke 1.',
    { fx: { dmg: 6, aoe: 1 }, text: 'Deal 6 to ALL foes. Stoke 1.' }),
  C('brand', 'Branding Iron', 1, 'atk', 'common', 1, { dmg: 5, burn: 2 }, 'Deal 5. Apply 2 Burn. Stoke 1.',
    { fx: { dmg: 7, burn: 3 }, text: 'Deal 7. Apply 3 Burn. Stoke 1.' }),
  C('shunt', 'Shunt Aside', 1, 'atk', 'common', 0, { dmg: 6, block: 4 }, 'Deal 6. Gain 4 Block.',
    { fx: { dmg: 8, block: 6 }, text: 'Deal 8. Gain 6 Block.' }),
  C('ventblast', 'Vent Blast', 1, 'atk', 'common', 0, { vent: 3, ventDmg: 3 }, 'Vent 3 heat. Deal 3 per heat vented.',
    { fx: { vent: 4, ventDmg: 3 }, text: 'Vent 4 heat. Deal 3 per heat vented.' }),
  // ---- common skills ----
  C('rivet', 'Riveted Coat', 1, 'skill', 'common', 0, { block: 7 }, 'Gain 7 Block.',
    { fx: { block: 10 }, text: 'Gain 10 Block.' }),
  C('valve', 'Release Valve', 0, 'skill', 'common', 0, { vent: 4, block: 3 }, 'Vent 4 heat. Gain 3 Block.',
    { fx: { vent: 6, block: 5 }, text: 'Vent 6 heat. Gain 5 Block.' }),
  C('draft', 'Open the Draft', 1, 'skill', 'common', 2, { draw: 2 }, 'Stoke 2. Draw 2.',
    { fx: { draw: 3 }, text: 'Stoke 2. Draw 3.' }),
  C('bucket', 'Water Bucket', 1, 'skill', 'common', 0, { vent: 3, heal: 3 }, 'Vent 3 heat. Heal 3.',
    { fx: { vent: 4, heal: 5 }, text: 'Vent 4 heat. Heal 5.' }),
  C('brace', 'Brace for Impact', 2, 'skill', 'common', 0, { block: 13 }, 'Gain 13 Block.',
    { fx: { block: 17 }, text: 'Gain 17 Block.' }),
  C('soot', 'Soot in the Eyes', 1, 'skill', 'common', 0, { weak: 2, draw: 1 }, 'Apply 2 Weak. Draw 1.',
    { fx: { weak: 3, draw: 1 }, text: 'Apply 3 Weak. Draw 1.' }),
  C('grease', 'Grease the Rails', 0, 'skill', 'common', 0, { energy: 1, exhaust: 1 }, 'Gain 1 Energy. Exhaust.',
    { fx: { energy: 1, draw: 1, exhaust: 1 }, text: 'Gain 1 Energy. Draw 1. Exhaust.' }),
  C('bellows', 'Bellows', 1, 'skill', 'common', 4, { block: 4 }, 'Stoke 4. Gain 4 Block.',
    { fx: { block: 7 }, text: 'Stoke 4. Gain 7 Block.' }),
  C('timetable', 'Timetable', 1, 'skill', 'common', 0, { draw: 2, vent: 1 }, 'Draw 2. Vent 1 heat.',
    { cost: 0, fx: { draw: 2, vent: 1 }, text: 'Draw 2. Vent 1 heat.' }),
  // ---- uncommon attacks ----
  C('furnacejaw', 'Furnace Jaw', 2, 'atk', 'uncommon', 2, { dmg: 9, burn: 3 }, 'Deal 9. Apply 3 Burn. Stoke 2.',
    { fx: { dmg: 12, burn: 4 }, text: 'Deal 12. Apply 4 Burn. Stoke 2.' }),
  C('pressure', 'Pressure Spike', 1, 'atk', 'uncommon', 0, { dmgPerHeat: 2 }, 'Deal 2 per heat you hold.',
    { fx: { dmgPerHeat: 3 }, text: 'Deal 3 per heat you hold.' }),
  C('flue', 'Flue Fire', 2, 'atk', 'uncommon', 2, { dmg: 8, aoe: 1, burn: 2 }, 'Deal 8 and 2 Burn to ALL foes. Stoke 2.',
    { fx: { dmg: 11, aoe: 1, burn: 2 }, text: 'Deal 11 and 2 Burn to ALL foes. Stoke 2.' }),
  C('derail', 'Derail', 2, 'atk', 'uncommon', 1, { dmg: 12, vuln: 2 }, 'Deal 12. Apply 2 Vulnerable. Stoke 1.',
    { fx: { dmg: 15, vuln: 3 }, text: 'Deal 15. Apply 3 Vulnerable. Stoke 1.' }),
  C('rivetgun', 'Rivet Gun', 2, 'atk', 'uncommon', 1, { dmg: 5, hits: 3 }, 'Deal 5 three times. Stoke 1.',
    { fx: { dmg: 6, hits: 3 }, text: 'Deal 6 three times. Stoke 1.' }),
  C('backdraft', 'Backdraft', 1, 'atk', 'uncommon', 0, { vent: 99, ventDmg: 2, aoe: 1 }, 'Vent ALL heat. Deal 2 per heat to ALL foes.',
    { fx: { vent: 99, ventDmg: 3, aoe: 1 }, text: 'Vent ALL heat. Deal 3 per heat to ALL foes.' }),
  C('coalheart', 'Coal Heart', 1, 'atk', 'uncommon', 3, { dmg: 10, selfDmg: 2 }, 'Deal 10. Stoke 3. Take 2 damage.',
    { fx: { dmg: 14, selfDmg: 2 }, text: 'Deal 14. Stoke 3. Take 2 damage.' }),
  C('signal', 'Signal Flare', 1, 'atk', 'uncommon', 1, { dmg: 6, vuln: 1, draw: 1 }, 'Deal 6. Apply 1 Vulnerable. Draw 1. Stoke 1.',
    { fx: { dmg: 8, vuln: 2, draw: 1 }, text: 'Deal 8. Apply 2 Vulnerable. Draw 1. Stoke 1.' }),
  C('anvil', 'Anvil Drop', 3, 'atk', 'uncommon', 0, { dmg: 24 }, 'Deal 24.',
    { fx: { dmg: 30 }, text: 'Deal 30.' }),
  C('kindling', 'Kindling Cut', 0, 'atk', 'uncommon', 2, { dmg: 3, draw: 1 }, 'Deal 3. Stoke 2. Draw 1.',
    { fx: { dmg: 5, draw: 1 }, text: 'Deal 5. Stoke 2. Draw 1.' }),
  // ---- uncommon skills ----
  C('heatshield', 'Heat Shield', 1, 'skill', 'uncommon', 0, { blockPerHeat: 2 }, 'Gain 2 Block per heat you hold.',
    { fx: { blockPerHeat: 3 }, text: 'Gain 3 Block per heat you hold.' }),
  C('insulate', 'Insulated Gloves', 1, 'skill', 'uncommon', 0, { block: 6, dex: 1 }, 'Gain 6 Block. Gain 1 Dexterity.',
    { fx: { block: 9, dex: 1 }, text: 'Gain 9 Block. Gain 1 Dexterity.' }),
  C('overclock', 'Overclock', 0, 'skill', 'uncommon', 2, { energy: 2, exhaust: 1 }, 'Stoke 2. Gain 2 Energy. Exhaust.',
    { fx: { energy: 2, draw: 1, exhaust: 1 }, text: 'Stoke 2. Gain 2 Energy. Draw 1. Exhaust.' }),
  C('secondwind', 'Second Wind', 1, 'skill', 'uncommon', 0, { healPerHeat: 1, vent: 99 }, 'Heal 1 per heat, then vent ALL heat. Exhaust.',
    { fx: { healPerHeat: 2, vent: 99 }, text: 'Heal 2 per heat, then vent ALL heat. Exhaust.' }),
  C('ashveil', 'Ash Veil', 1, 'skill', 'uncommon', 0, { block: 5, weak: 1, frail: 1 }, 'Gain 5 Block. Apply 1 Weak and 1 Frail to ALL foes.',
    { fx: { block: 8, weak: 2, frail: 1 }, text: 'Gain 8 Block. Apply 2 Weak and 1 Frail to ALL foes.' }),
  C('stokerarms', "Stoker's Arms", 1, 'skill', 'uncommon', 1, { str: 2 }, 'Stoke 1. Gain 2 Strength.',
    { fx: { str: 3 }, text: 'Stoke 1. Gain 3 Strength.' }),
  C('quench', 'Quench', 1, 'skill', 'uncommon', 0, { purgeBurn: 2, block: 6 }, 'Remove your Burn, heal 2 per stack. Gain 6 Block.',
    { fx: { purgeBurn: 3, block: 9 }, text: 'Remove your Burn, heal 3 per stack. Gain 9 Block.' }),
  C('nightshift', 'Night Shift', 2, 'skill', 'uncommon', 1, { draw: 3, energyNext: 1 }, 'Stoke 1. Draw 3. Next turn gain 1 Energy.',
    { fx: { draw: 4, energyNext: 1 }, text: 'Stoke 1. Draw 4. Next turn gain 1 Energy.' }),
  C('firebreak', 'Firebreak', 2, 'skill', 'uncommon', 0, { block: 10, retainBlock: 1 }, 'Gain 10 Block. Block is not lost next turn.',
    { fx: { block: 14, retainBlock: 1 }, text: 'Gain 14 Block. Block is not lost next turn.' }),
  C('safetyvalve', 'Safety Valve', 0, 'skill', 'uncommon', 0, { vent: 2, draw: 1 }, 'Vent 2 heat. Draw 1.',
    { fx: { vent: 3, draw: 1 }, text: 'Vent 3 heat. Draw 1.' }),
  // ---- powers ----
  C('slowburn', 'Slow Burn', 1, 'power', 'uncommon', 0, { burnAll: 1 }, 'At the start of your turn, apply 1 Burn to ALL foes.',
    { fx: { burnAll: 2 }, text: 'At the start of your turn, apply 2 Burn to ALL foes.' }),
  C('ironhide', 'Iron Hide', 1, 'power', 'uncommon', 0, { plating: 3 }, 'Gain 3 Plating (Block each turn).',
    { fx: { plating: 5 }, text: 'Gain 5 Plating (Block each turn).' }),
  C('embercoat', 'Ember Coat', 1, 'power', 'uncommon', 1, { thorns: 3 }, 'Stoke 1. Gain 3 Thorns.',
    { fx: { thorns: 5 }, text: 'Stoke 1. Gain 5 Thorns.' }),
  C('draftfan', 'Draft Fan', 2, 'power', 'uncommon', 0, { ventTurn: 2 }, 'Vent 2 extra heat at end of turn.',
    { cost: 1, fx: { ventTurn: 2 }, text: 'Vent 2 extra heat at end of turn.' }),
  C('pressuregauge', 'Pressure Gauge', 1, 'power', 'rare', 0, { pressurePlus: 1 }, 'Pressure: +1 damage per 2 heat instead of 3.',
    { cost: 0, fx: { pressurePlus: 1 }, text: 'Pressure: +1 damage per 2 heat instead of 3.' }),
  C('eternalflame', 'Eternal Flame', 2, 'power', 'rare', 0, { stokeTurn: 2, strTurn: 1 }, 'Each turn: Stoke 2 and gain 1 Strength.',
    { fx: { stokeTurn: 3, strTurn: 1 }, text: 'Each turn: Stoke 3 and gain 1 Strength.' }),
  C('ashenarmor', 'Ashen Armor', 2, 'power', 'rare', 0, { plating: 4, thorns: 2 }, 'Gain 4 Plating and 2 Thorns.',
    { fx: { plating: 6, thorns: 3 }, text: 'Gain 6 Plating and 3 Thorns.' }),
  // ---- rare attacks & skills ----
  C('meltdown', 'MELTDOWN', 3, 'atk', 'rare', 6, { dmg: 20, aoe: 1, burn: 4 }, 'Deal 20 and 4 Burn to ALL foes. Stoke 6.',
    { fx: { dmg: 26, aoe: 1, burn: 5 }, text: 'Deal 26 and 5 Burn to ALL foes. Stoke 6.' }),
  C('whistle', 'The Long Whistle', 2, 'atk', 'rare', 0, { dmg: 7, hits: 4 }, 'Deal 7 four times.',
    { fx: { dmg: 9, hits: 4 }, text: 'Deal 9 four times.' }),
  C('inferno', 'Inferno Heart', 2, 'atk', 'rare', 0, { doubleBurn: 1, dmg: 6 }, 'Deal 6. Double the foe\u2019s Burn.',
    { fx: { doubleBurn: 1, dmg: 10 }, text: 'Deal 10. Double the foe\u2019s Burn.' }),
  C('lasttrain', 'Last Train Out', 3, 'atk', 'rare', 0, { dmgPerCard: 4 }, 'Deal 4 per card in your hand.',
    { fx: { dmgPerCard: 6 }, text: 'Deal 6 per card in your hand.' }),
  C('phoenix', 'Phoenix Down', 2, 'skill', 'rare', 0, { heal: 12, vent: 99, exhaust: 1 }, 'Heal 12. Vent ALL heat. Exhaust.',
    { fx: { heal: 16, vent: 99, exhaust: 1 }, text: 'Heal 16. Vent ALL heat. Exhaust.' }),
  C('fullsteam', 'Full Steam Ahead', 1, 'skill', 'rare', 3, { draw: 3, energy: 1 }, 'Stoke 3. Draw 3. Gain 1 Energy.',
    { fx: { draw: 4, energy: 1 }, text: 'Stoke 3. Draw 4. Gain 1 Energy.' }),
  C('conductor', "Conductor's Baton", 1, 'skill', 'rare', 0, { str: 2, dex: 2 }, 'Gain 2 Strength and 2 Dexterity.',
    { fx: { str: 3, dex: 3 }, text: 'Gain 3 Strength and 3 Dexterity.' }),
  C('glassfurnace', 'Glass Furnace', 2, 'skill', 'rare', 5, { block: 16, draw: 2 }, 'Stoke 5. Gain 16 Block. Draw 2.',
    { fx: { block: 22, draw: 2 }, text: 'Stoke 5. Gain 22 Block. Draw 2.' }),
  C('boilerburst', 'Boiler Burst', 2, 'atk', 'uncommon', 0, { vent: 99, dmg: 8 }, 'Deal 8. Vent ALL heat; gain 1 Block per heat vented.',
    { fx: { vent: 99, dmg: 12 }, text: 'Deal 12. Vent ALL heat; gain 1 Block per heat vented.' }),
  C('emberdance', 'Ember Dance', 1, 'skill', 'uncommon', 1, { draw: 1, block: 5 }, 'Stoke 1. Draw 1. Gain 5 Block.',
    { fx: { draw: 2, block: 5 }, text: 'Stoke 1. Draw 2. Gain 5 Block.' }),
  C('slagwall', 'Slag Wall', 2, 'skill', 'rare', 0, { block: 12, thorns: 4 }, 'Gain 12 Block and 4 Thorns.',
    { fx: { block: 16, thorns: 6 }, text: 'Gain 16 Block and 6 Thorns.' }),
  // ---- status cards foes shuffle into your deck ----
  C('sootlung', 'Soot Lung', 1, 'status', 'status', 0, { selfDmg: 1 }, 'Take 1 damage. (A curse of the line.)',
    { fx: { selfDmg: 1 }, text: 'Take 1 damage.' }),
  C('tanglewire', 'Tanglewire', 1, 'status', 'status', 0, { exhaust: 1 }, 'Exhaust. It does nothing but snag.',
    { fx: { exhaust: 1 }, text: 'Exhaust.' }),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const STARTER_DECK = ['shovel', 'shovel', 'shovel', 'shovel', 'shovel',
  'plate', 'plate', 'plate', 'plate', 'stoke'];
export const REWARD_POOL = CARDS.filter(c => ['common', 'uncommon', 'rare'].includes(c.rarity));

// Enemy intent kinds: atk (n x hits), block, buff (+str), debuff (weak/vuln/frail
// on player), curse (status card into discard), burn (burn stacks on player),
// heal, summon (adds a minion), charge (telegraph: next intent is huge)
const E = (id, name, act, hp, kind, hue, moves, flavor) =>
  ({ id, name, act, hp, kind, hue, moves, flavor });

export const ENEMIES = [
  // Act I — The Ashen Yard
  E('sifter', 'Soot Sifter', 1, [28, 34], 'imp', 28, [['atk', 6], ['atk', 4, 2], ['block', 7]], 'It pans the ash for teeth.'),
  E('husk', 'Yard Husk', 1, [36, 44], 'brute', 40, [['atk', 9], ['buff', 2], ['atk', 7]], 'A coat with nobody in it, still clocking in.'),
  E('sparkrat', 'Spark Rat', 1, [22, 27], 'rat', 45, [['atk', 3, 3], ['atk', 7], ['debuff', 'weak', 1]], 'Nests in the warm walls of the tender.'),
  E('signalman', 'The Signalman', 1, [32, 38], 'ghost', 200, [['debuff', 'vuln', 1], ['atk', 8], ['block', 9]], 'He waves a lamp no train answers.'),
  E('coalgoon', 'Coal Goon', 1, [40, 48], 'brute', 15, [['atk', 11], ['atk', 6], ['buff', 2]], 'Union rules: he hits first, grieves later.'),
  E('ashmoth', 'Ash Moth', 1, [24, 30], 'moth', 260, [['curse', 'sootlung'], ['atk', 6], ['atk', 5, 2]], 'Drawn to your furnace like a confession.'),
  E('rivethound', 'Rivet Hound', 1, [30, 36], 'hound', 20, [['atk', 5, 2], ['atk', 10]], 'Its bark is a dropped toolbox.'),
  E('boilerimp', 'Boiler Imp', 1, [26, 32], 'imp', 5, [['burn', 2], ['atk', 6], ['block', 6]], 'Lives in the flue. Pays no rent.'),
  // Act II — The Glass Flats
  E('glasswidow', 'Glass Widow', 2, [52, 62], 'spider', 190, [['atk', 8, 2], ['debuff', 'frail', 1], ['atk', 14]], 'She married the heat. It left her sharp.'),
  E('dunewraith', 'Dune Wraith', 2, [48, 58], 'ghost', 45, [['atk', 12], ['curse', 'tanglewire'], ['atk', 7, 2]], 'Sand that remembers being a person.'),
  E('kilnknight', 'Kiln Knight', 2, [70, 82], 'knight', 25, [['block', 14], ['atk', 13], ['buff', 2]], 'Fired at cone ten. Unbreakable, mostly.'),
  E('mirrorjack', 'Mirror Jack', 2, [44, 54], 'jack', 210, [['atk', 9], ['atk', 9], ['heal', 10]], 'Every face he wears is yours, worse.'),
  E('saltpriest', 'Salt Priest', 2, [56, 66], 'priest', 170, [['burn', 3], ['atk', 10], ['debuff', 'weak', 2]], 'Preaches that the sea will come back. It won\u2019t.'),
  E('slagserpent', 'Slag Serpent', 2, [60, 72], 'serpent', 12, [['atk', 6, 3], ['buff', 2], ['atk', 15]], 'It sheds its skin in ingots.'),
  E('cinderbat', 'Cinder Bat', 2, [38, 46], 'bat', 350, [['atk', 5, 3], ['atk', 11]], 'Roosts in chimneys that still breathe.'),
  E('foreman', 'The Foreman', 2, [76, 88], 'brute', 35, [['buff', 3], ['atk', 14], ['atk', 8, 2]], 'Quota is quota, even at the end of the line.'),
  // Act III — The Terminus That Isn\u2019t
  E('voidconductor', 'Void Conductor', 3, [88, 102], 'priest', 275, [['debuff', 'vuln', 2], ['atk', 16], ['curse', 'sootlung']], 'He punches tickets for a train that never left.'),
  E('furnacehound', 'Furnace Hound', 3, [72, 84], 'hound', 8, [['atk', 9, 3], ['burn', 3], ['atk', 18]], 'Bred from the first fire ever lit on the line.'),
  E('ashsaint', 'Ash Saint', 3, [96, 110], 'ghost', 50, [['heal', 14], ['atk', 15], ['block', 16]], 'Canonised by nobody. Worshipped by the wind.'),
  E('ironwidow', 'Iron Widow', 3, [84, 96], 'spider', 230, [['atk', 11, 2], ['debuff', 'frail', 2], ['atk', 20]], 'Her web is cable. Her patience is geology.'),
  E('lastengineer', 'The Last Engineer', 3, [104, 120], 'knight', 200, [['buff', 3], ['atk', 18], ['block', 18], ['atk', 10, 2]], 'He built the line to outrun something. It caught up.'),
  E('embertitan', 'Ember Titan', 3, [130, 150], 'titan', 18, [['charge'], ['atk', 30], ['atk', 14], ['buff', 2]], 'A mountain that learned to smoulder.'),
  // Elites & bosses (act 0 = elite pool, act 9 = boss)
  E('tollkeeper', 'The Tollkeeper', 0, [92, 104], 'knight', 160, [['atk', 12], ['debuff', 'weak', 2], ['atk', 8, 2], ['buff', 2]], 'Every crossing costs. He keeps the ledger.'),
  E('widowmaker', 'Widowmaker Engine', 0, [110, 126], 'titan', 0, [['charge'], ['atk', 26], ['atk', 12, 2]], 'Decommissioned three times. It declined.'),
  E('choirofash', 'Choir of Ash', 0, [86, 98], 'ghost', 280, [['curse', 'sootlung'], ['atk', 10, 2], ['burn', 3]], 'They sing the timetable backwards.'),
  E('boss-yard', 'MOTHER OF FURNACES', 9, [118, 118], 'titan', 15, [['atk', 11, 2], ['buff', 2], ['charge'], ['atk', 27], ['burn', 3]], 'She stoked the first boiler and never stopped.'),
  E('boss-flats', 'THE GLASS LEVIATHAN', 9, [162, 162], 'serpent', 195, [['atk', 15], ['debuff', 'frail', 2], ['atk', 8, 3], ['charge'], ['atk', 33]], 'It swims the flats where the sea used to be.'),
  E('boss-terminus', 'THE STATION AT THE END OF HEAT', 9, [218, 218], 'priest', 265, [['debuff', 'vuln', 2], ['atk', 16, 2], ['buff', 3], ['charge'], ['atk', 39], ['burn', 4]], 'All lines end here. So does the cold.'),
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

const R = (id, name, text, icon) => ({ id, name, text, icon });
export const RELICS = [
  R('brasskey', 'Brass Conductor Key', 'Start each combat with 2 heat.', 'key'),
  R('thickgloves', 'Thick Gloves', 'Overpressure burns you for 2 less.', 'glove'),
  R('coppercoil', 'Copper Coil', 'Vent cards vent 1 extra heat.', 'coil'),
  R('tenderheart', 'Tender Heart', 'Heal 6 after every combat.', 'heart'),
  R('ironlung', 'Iron Lung', 'Draw 1 extra card on turn 1.', 'lung'),
  R('sparevalve', 'Spare Valve', 'Gain 1 Energy on turn 1.', 'valve'),
  R('coalpurse', 'Coal Purse', 'Gain 25% more gold.', 'purse'),
  R('ashenboots', 'Ashen Boots', 'Start each combat with 8 Block.', 'boot'),
  R('emberlens', 'Ember Lens', 'Burn ticks for +1 damage.', 'lens'),
  R('rivetbelt', 'Rivet Belt', '+12 Max HP. Heal 12.', 'belt'),
  R('signalbell', 'Signal Bell', 'Elites drop an extra relic choice.', 'bell'),
  R('glassheart', 'Glass Heart', 'Pressure needs only 2 heat per +1 (stacks).', 'gem'),
  R('stokerbadge', "Stoker's Badge", 'Start each combat with 1 Strength.', 'badge'),
  R('wetblanket', 'Wet Blanket', 'Your Burn stacks deal half damage to you.', 'blanket'),
  R('luckycoal', 'Lucky Coal', 'Card rewards offer 4 choices.', 'coal'),
  R('thermos', 'Bottomless Thermos', 'Rest sites also upgrade a card.', 'thermos'),
  R('ashmap', 'Ash Map', 'Event nodes are marked with their name.', 'map'),
  R('phoenixfeather', 'Phoenix Feather', 'Once per run, survive death at 1 HP.', 'feather'),
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Event choices: fx keys gold, heal, dmg, maxHp, card (random reward), relic,
// upgrade (random), remove (random non-starter), heat curse etc. handled in engine.
export const EVENTS = [
  { id: 'shrine', name: 'Shrine of the First Fire', text: 'A brazier older than the line still burns here, tended by no one.', choices: [
    { label: 'Offer 30 gold', fx: { gold: -30, relic: 1 }, result: 'The flame bows. Something brass glints in the ash.' },
    { label: 'Warm your hands', fx: { heal: 10 }, result: 'For a moment, the cold forgets your name.' },
    { label: 'Walk on', fx: {}, result: 'The brazier watches you go.' }] },
  { id: 'ghosttrain', name: 'The Ghost Train', text: 'A train with no engine sighs past on the next track, windows lit, nobody aboard.', choices: [
    { label: 'Leap aboard', fx: { dmg: 8, card: 1 }, result: 'You land hard among luggage from a century ago. One bag holds a useful trick.' },
    { label: 'Wave it through', fx: { gold: 40 }, result: 'A coin arcs from a dark window. Exact fare.' }] },
  { id: 'coalseam', name: 'Exposed Coal Seam', text: 'The cutting wall glitters black. Rich, and loosely held.', choices: [
    { label: 'Dig deep', fx: { gold: 70, dmg: 6 }, result: 'The seam gives, then gives way. You keep both.' },
    { label: 'Take a little', fx: { gold: 30 }, result: 'A tidy haul, no cave-in. Discipline.' }] },
  { id: 'widow', name: 'The Widow at Mile 9', text: 'She waits with two cups of tea, as she has for forty years.', choices: [
    { label: 'Drink with her', fx: { heal: 14 }, result: 'The tea is perfect. She does not ask about the train.' },
    { label: 'Ask about the line', fx: { upgrade: 1 }, result: 'She tells you where the rails sing thin. You adjust your tools.' }] },
  { id: 'derailed', name: 'Derailed Mail Car', text: 'Letters spill across the ash, addressed to towns that no longer answer.', choices: [
    { label: 'Read the last letter', fx: { card: 1 }, result: 'It teaches you something its writer never sent.' },
    { label: 'Salvage the strongbox', fx: { gold: 55 }, result: 'Stamps, seals, and somebody\u2019s savings.' }] },
  { id: 'furnacegod', name: 'A Small Furnace God', text: 'It lives in a lineside hut and demands tribute in the old way: heat.', choices: [
    { label: 'Feed it your warmth', fx: { maxHp: 8 }, result: 'It grows an inch. So, somehow, do you.' },
    { label: 'Refuse politely', fx: { dmg: 5, gold: 45 }, result: 'It sulks, and kicks a strongbox at you.' }] },
  { id: 'mirror', name: 'Mirror Siding', text: 'A siding where the rails run through standing glass. Your reflection stokes a different fire.', choices: [
    { label: 'Trade decks with yourself', fx: { remove: 1, card: 1 }, result: 'You leave lighter, and stranger.' },
    { label: 'Look away', fx: { heal: 6 }, result: 'Some timetables are not yours.' }] },
  { id: 'toll', name: 'Unmanned Toll Booth', text: 'The barrier is down. The booth is empty. The sign says PAY WHAT IT COSTS.', choices: [
    { label: 'Pay 25 gold', fx: { gold: -25, heal: 8 }, result: 'The barrier lifts. Somewhere, a bell approves.' },
    { label: 'Ram it', fx: { dmg: 7, gold: 35 }, result: 'Splinters and loose change.' }] },
  { id: 'choir', name: 'Choir Practice', text: 'Ash-grey figures rehearse a hymn in a cutting. The harmony is almost right.', choices: [
    { label: 'Sing the missing note', fx: { relic: 1 }, result: 'The chord resolves. They press a keepsake into your hand.' },
    { label: 'Listen from the dark', fx: { upgrade: 1 }, result: 'You leave humming a better way to swing a shovel.' }] },
  { id: 'well', name: 'The Listening Well', text: 'Drop a coin, hear tomorrow. The well has never lied; it has also never helped.', choices: [
    { label: 'Drop 20 gold', fx: { gold: -20, card: 1 }, result: 'Tomorrow sounds like a card you needed.' },
    { label: 'Shout into it', fx: { dmg: 4, gold: 50 }, result: 'Something shouts back, and throws up a purse.' }] },
  { id: 'engineer', name: "Engineer's Ghost", text: 'He inspects your furnace with professional disgust, then professional pity.', choices: [
    { label: 'Accept his tune-up', fx: { upgrade: 1, heal: 5 }, result: '\u201CThere. Now she\u2019ll sing instead of scream.\u201D' },
    { label: 'Ask for his tools', fx: { relic: 1, dmg: 6 }, result: 'He hands them over. They are heavier than they look, and hot.' }] },
  { id: 'laststop', name: 'A Station With Your Name', text: 'The signboard bears your name in fresh paint. The platform is empty. The clock has no hands.', choices: [
    { label: 'Wait for the train', fx: { maxHp: 6, dmg: 6 }, result: 'It does not come. Waiting changes you anyway.' },
    { label: 'Paint over the name', fx: { gold: 60 }, result: 'Under the paint: a cache, and relief.' }] },
];

export const ACTS = [
  { name: 'Act I — The Ashen Yard', boss: 'boss-yard', hue: 24,
    intro: 'The yard where every train is born and none are buried.' },
  { name: 'Act II — The Glass Flats', boss: 'boss-flats', hue: 195,
    intro: 'A sea, fired into glass. Things swim under it still.' },
  { name: 'Act III — The Terminus That Isn\u2019t', boss: 'boss-terminus', hue: 265,
    intro: 'The end of the line is a rumour the cold tells.' },
];

export const POTIONS = [
  { id: 'emberflask', name: 'Ember Flask', text: 'Stoke 6 heat.', fx: { stoke: 6 } },
  { id: 'coolant', name: 'Coolant Draught', text: 'Vent all heat. Heal 6.', fx: { vent: 99, heal: 6 } },
  { id: 'blastpowder', name: 'Blast Powder', text: 'Deal 14 to ALL foes.', fx: { dmg: 14, aoe: 1 } },
  { id: 'ironbrew', name: 'Iron Brew', text: 'Gain 14 Block.', fx: { block: 14 } },
  { id: 'secondstoker', name: 'Second Stoker', text: 'Gain 2 Energy. Draw 2.', fx: { energy: 2, draw: 2 } },
];
