// CINDERLINE engine: pure run/combat logic, no DOM. The UI renders this
// state; the headless test drives it with a bot. Everything is seeded, so a
// seed + the same choices always replay the same run.
import { CARDS, CARD_BY_ID, STARTER_DECK, REWARD_POOL, ENEMIES, ENEMY_BY_ID,
  RELICS, RELIC_BY_ID, EVENTS, ACTS, POTIONS } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = arr => arr[Math.floor(next() * arr.length)];
  next.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  next.chance = p => next() < p;
  return next;
}
export const seedFromString = str => {
  let h = 2166136261; for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

const inst = (id, up = false) => ({ uid: Math.random().toString(36).slice(2, 9) + id, id, up });
export const cardDef = c => {
  const d = CARD_BY_ID[c.id];
  if (!c.up || !d.up) return d;
  return { ...d, ...d.up, fx: d.up.fx ?? d.fx, name: d.name + '+' };
};
export const hasRelic = (run, id) => run.relics.includes(id);

// ---------- run & map ----------
export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rngState: null, act: 1, hp: 80, maxHp: 80, gold: 99,
    deck: STARTER_DECK.map(id => inst(id)), relics: [], potions: [POTIONS[0].id],
    map: null, node: null, visited: [], kills: 0, elites: 0, turns: 0,
    over: false, won: false, phoenixUsed: false, log: [],
  };
  run.map = genMap(rng, 1);
  run._rng = rng;
  return run;
}

export function genMap(rng, act) {
  // 9 rows of branching stops, then the boss. Each node links forward.
  const rows = 9, cols = 4, nodes = [];
  const kinds = ['battle', 'battle', 'battle', 'event', 'elite', 'shop', 'rest', 'treasure'];
  for (let r = 0; r < rows; r++) {
    const row = [];
    const n = r === 0 ? 2 : rng.int(2, cols);
    const usedCols = rng.shuffle([0, 1, 2, 3]).slice(0, n).sort();
    for (const col of usedCols) {
      let kind = rng.pick(kinds);
      if (r === 0) kind = 'battle';
      if (r === rows - 1) kind = 'rest';
      if (r < 2 && kind === 'elite') kind = 'battle';
      if (kind === 'treasure' && rng.chance(0.5)) kind = 'event';
      row.push({ id: `a${act}r${r}c${col}`, row: r, col, kind, next: [], eventId: null });
    }
    nodes.push(row);
  }
  for (let r = 0; r < rows - 1; r++) for (const node of nodes[r]) {
    const targets = nodes[r + 1].filter(m => Math.abs(m.col - node.col) <= 1);
    const pool = targets.length ? targets : nodes[r + 1];
    node.next = [...new Set([rng.pick(pool).id, ...pool.filter(() => rng.chance(0.45)).map(m => m.id)])];
  }
  for (let r = 1; r < rows; r++) for (const node of nodes[r])
    if (!nodes[r - 1].some(m => m.next.includes(node.id)))
      rng.pick(nodes[r - 1]).next.push(node.id);
  // Guarantee the stops a run needs: at least one elite, shop, event, treasure.
  const flat0 = nodes.flat();
  for (const need of ['elite', 'shop', 'event', 'treasure']) {
    if (!flat0.some(n => n.kind === need)) {
      const candidates = flat0.filter(n => n.row >= 2 && n.row < rows - 1 && n.kind === 'battle');
      if (candidates.length) rng.pick(candidates).kind = need;
    }
  }
  const boss = { id: `a${act}boss`, row: rows, col: 1.5, kind: 'boss', next: [], eventId: null };
  for (const node of nodes[rows - 1]) node.next = [boss.id];
  nodes.push([boss]);
  for (const row of nodes) for (const node of row)
    if (node.kind === 'event') node.eventId = rng.pick(EVENTS).id;
  return nodes;
}
export const mapNode = (run, id) => run.map.flat().find(n => n.id === id);
export function reachableNodes(run) {
  if (!run.node) return run.map[0];
  return mapNode(run, run.node).next.map(id => mapNode(run, id));
}

// ---------- combat ----------
export function startCombat(run, kind) {
  const rng = run._rng;
  let foes;
  if (kind === 'boss') foes = [spawnFoe(rng, ACTS[run.act - 1].boss, run)];
  else if (kind === 'elite') foes = [spawnFoe(rng, rng.pick(ENEMIES.filter(e => e.act === 0)).id, run)];
  else {
    const pool = ENEMIES.filter(e => e.act === run.act);
    const count = rng.chance(run.act === 1 ? 0.3 : 0.42) ? rng.int(2, run.act === 1 ? 2 : 3) : 1;
    foes = Array.from({ length: count }, () => spawnFoe(rng, rng.pick(pool).id, run));
  }
  const c = {
    kind, foes, turn: 0, energy: 3, maxEnergy: run.act > 1 ? 4 : 3, // furnace rebuilt after Act I
    heat: hasRelic(run, 'brasskey') ? 2 : 0,
    block: hasRelic(run, 'ashenboots') ? 8 : 0,
    str: hasRelic(run, 'stokerbadge') ? 1 : 0, dex: 0, thorns: 0, plating: 0,
    burn: 0, weak: 0, vuln: 0, frail: 0,
    powers: { burnAll: 0, ventTurn: 0, stokeTurn: 0, strTurn: 0, pressurePlus: 0 },
    drawPile: rng.shuffle(run.deck.map(x => ({ ...x }))),
    hand: [], discard: [], exhaustPile: [], retainBlock: false,
    energyNext: 0, over: false, won: false, fx: [],
  };
  if (hasRelic(run, 'ironlung')) c.firstDrawBonus = 1;
  if (hasRelic(run, 'sparevalve')) c.energyNext = 1;
  run.combat = c;
  beginPlayerTurn(run, true);
  return c;
}
function spawnFoe(rng, id, run) {
  const d = ENEMY_BY_ID[id];
  const scale = d.act === 9 ? 1 : d.act === 0 ? [0, 0.68, 0.8, 0.95][run.act]
    : run.act === 1 ? 0.85 : run.act === 2 ? 0.88 : 0.95;
  const hp = Math.round(rng.int(d.hp[0], d.hp[1]) * scale) + (d.act === run.act ? (run.act - 1) * 4 : 0);
  return { id, name: d.name, kind: d.kind, hue: d.hue, flavor: d.flavor,
    hp, maxHp: hp, block: 0, str: 0, burn: 0, weak: 0, vuln: 0, frail: 0,
    moves: d.moves, moveIdx: rng.int(0, d.moves.length - 1), intent: null, charged: false };
}
export function pressureBonus(run, c) {
  const per = (c.powers.pressurePlus || hasRelic(run, 'glassheart')) ? 2 : 3;
  return Math.floor(c.heat / per);
}
function rollIntent(run, foe) {
  const move = foe.moves[foe.moveIdx % foe.moves.length];
  foe.moveIdx++;
  foe.intent = { kind: move[0], n: move[1], hits: move[2] ?? 1 };
  if (move[0] === 'atk') foe.intent.n = Math.max(1, Math.round((move[1] + foe.str) * (foe.weak ? 0.75 : 1)));
  return foe.intent;
}
export function drawCards(run, n) {
  const c = run.combat, rng = run._rng;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) break;
      c.drawPile = rng.shuffle(c.discard); c.discard = [];
      c.fx.push({ t: 'shuffle' });
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}
function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++; run.turns++;
  if (!c.retainBlock) c.block = 0; c.retainBlock = false;
  c.energy = c.maxEnergy + c.energyNext; c.energyNext = 0;
  if (c.plating) c.block += c.plating;
  if (c.powers.burnAll) for (const f of aliveFoes(c)) f.burn += c.powers.burnAll;
  if (c.powers.stokeTurn) c.heat = Math.min(12, c.heat + c.powers.stokeTurn);
  if (c.powers.strTurn && !first) c.str += c.powers.strTurn;
  if (c.burn > 0) { hurtPlayer(run, hasRelic(run, 'wetblanket') ? Math.ceil(c.burn / 2) : c.burn, true); c.burn--; }
  drawCards(run, 5 + (first && c.firstDrawBonus ? c.firstDrawBonus : 0));
  for (const f of aliveFoes(c)) rollIntent(run, f);
  if (run.hp <= 0) endCombat(run, false);
}
export const aliveFoes = c => c.foes.filter(f => f.hp > 0);

export function hurtPlayer(run, amount, pierce = false) {
  const c = run.combat;
  let dmg = Math.max(0, Math.round(amount * (c.vuln ? 1.5 : 1)));
  if (!pierce) { const absorbed = Math.min(c.block, dmg); c.block -= absorbed; dmg -= absorbed; }
  run.hp -= dmg;
  c.fx.push({ t: 'hurt', n: dmg });
  if (run.hp <= 0 && hasRelic(run, 'phoenixfeather') && !run.phoenixUsed) {
    run.phoenixUsed = true; run.hp = 1; c.fx.push({ t: 'phoenix' });
  }
  return dmg;
}
function hurtFoe(run, foe, amount) {
  const c = run.combat;
  let dmg = Math.max(0, Math.round(amount * (foe.vuln ? 1.5 : 1)));
  const absorbed = Math.min(foe.block, dmg); foe.block -= absorbed; dmg -= absorbed;
  foe.hp -= dmg;
  c.fx.push({ t: 'hit', foe: foe.id + foe.maxHp, n: dmg });
  if (foe.hp <= 0) { run.kills++; c.fx.push({ t: 'kill', name: foe.name }); }
  return dmg;
}

export function playCard(run, handIdx, targetIdx = 0) {
  const c = run.combat, card = c.hand[handIdx];
  if (!card || c.over) return { ok: false, why: 'no card' };
  const def = cardDef(card);
  if (def.cost > c.energy) return { ok: false, why: 'energy' };
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  applyFx(run, def.fx, targetIdx, def);
  if (def.heat) c.heat = Math.min(12, c.heat + def.heat);
  if (def.type === 'power') { /* powers leave the deck for this combat */ }
  else if (def.fx.exhaust) c.exhaustPile.push(card);
  else c.discard.push(card);
  c.fx.push({ t: 'play', name: def.name });
  checkCombatEnd(run);
  return { ok: true };
}

export function applyFx(run, fx, targetIdx = 0, def = null) {
  const c = run.combat;
  const foes = aliveFoes(c);
  const target = foes[Math.min(targetIdx, foes.length - 1)];
  const targets = fx.aoe ? foes : (target ? [target] : []);
  let vented = 0;
  if (fx.vent) {
    const extra = hasRelic(run, 'coppercoil') && def ? 1 : 0;
    vented = Math.min(c.heat, fx.vent + extra);
    c.heat -= vented;
  }
  if (fx.stoke) c.heat = Math.min(12, c.heat + fx.stoke);
  if (fx.healPerHeat) run.hp = Math.min(run.maxHp, run.hp + fx.healPerHeat * c.heat);
  const pressure = def && def.type === 'atk' ? pressureBonus(run, c) : 0;
  for (const foe of targets) {
    if (fx.dmg) for (let h = 0; h < (fx.hits ?? 1); h++)
      hurtFoe(run, foe, fx.dmg + c.str + pressure);
    if (fx.dmgPerHeat) hurtFoe(run, foe, fx.dmgPerHeat * c.heat + c.str);
    if (fx.dmgPerCard) hurtFoe(run, foe, fx.dmgPerCard * (c.hand.length + 1) + c.str);
    if (fx.ventDmg && vented) hurtFoe(run, foe, fx.ventDmg * vented + c.str);
    if (fx.burn) foe.burn += fx.burn;
    if (fx.doubleBurn) foe.burn *= 2;
    if (fx.vuln) foe.vuln += fx.vuln;
    if (fx.weak && !fx.aoe) foe.weak += fx.weak;
    if (fx.frail && !fx.aoe) foe.frail += fx.frail;
  }
  if (fx.weak && fx.aoe === undefined && def?.id === 'ashveil')
    for (const foe of foes) { foe.weak += fx.weak; foe.frail += fx.frail ?? 0; }
  if (fx.block) c.block += Math.max(0, fx.block + c.dex) * (c.frail ? 0.75 : 1) | 0;
  if (def?.id === 'boilerburst') c.block += vented;
  if (fx.blockPerHeat) c.block += fx.blockPerHeat * c.heat;
  if (fx.draw) drawCards(run, fx.draw);
  if (fx.energy) c.energy += fx.energy;
  if (fx.energyNext) c.energyNext += fx.energyNext;
  if (fx.str) c.str += fx.str;
  if (fx.dex) c.dex += fx.dex;
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.selfDmg) hurtPlayer(run, fx.selfDmg, true);
  if (fx.purgeBurn) { run.hp = Math.min(run.maxHp, run.hp + fx.purgeBurn * c.burn); c.burn = 0; }
  if (fx.retainBlock) c.retainBlock = true;
  if (fx.thorns) c.thorns += fx.thorns;
  if (fx.plating) c.plating += fx.plating;
  for (const k of ['burnAll', 'ventTurn', 'stokeTurn', 'strTurn', 'pressurePlus'])
    if (fx[k]) c.powers[k] += fx[k];
  return vented;
}

export function usePotion(run, idx, targetIdx = 0) {
  const c = run.combat, id = run.potions[idx];
  if (!id || !c || c.over) return false;
  const p = POTIONS.find(x => x.id === id);
  run.potions.splice(idx, 1);
  applyFx(run, p.fx, targetIdx);
  c.fx.push({ t: 'potion', name: p.name });
  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (c.over) return;
  // Overpressure: the governing rule. Heat above 6 burns the stoker,
  // then the furnace cools by 2 (plus any draft-fan venting).
  if (c.heat > 6) {
    const burn = Math.max(0, c.heat - 6 - (hasRelic(run, 'thickgloves') ? 2 : 0));
    if (burn) { hurtPlayer(run, burn, true); c.fx.push({ t: 'overpressure', n: burn }); }
  }
  c.heat = Math.max(0, c.heat - 2 - c.powers.ventTurn);
  c.discard.push(...c.hand); c.hand = [];
  for (const foe of aliveFoes(c)) {
    if (foe.burn > 0) {
      hurtFoe(run, foe, foe.burn + (hasRelic(run, 'emberlens') ? 1 : 0));
      foe.burn--;
      if (foe.hp <= 0) continue;
    }
    foe.block = 0;
    const it = foe.intent ?? rollIntent(run, foe);
    if (it.kind === 'atk') {
      for (let h = 0; h < it.hits; h++) {
        hurtPlayer(run, it.n);
        if (c.thorns) hurtFoe(run, foe, c.thorns);
        if (run.hp <= 0 || foe.hp <= 0) break;
      }
    } else if (it.kind === 'block') foe.block += Math.round(it.n * (foe.frail ? 0.75 : 1));
    else if (it.kind === 'buff') foe.str += it.n;
    else if (it.kind === 'debuff') c[it.n] = (c[it.n] ?? 0) + it.hits;
    else if (it.kind === 'curse') c.discard.push(inst(it.n));
    else if (it.kind === 'burn') c.burn += it.n;
    else if (it.kind === 'heal') foe.hp = Math.min(foe.maxHp, foe.hp + it.n);
    else if (it.kind === 'charge') foe.charged = true;
    foe.weak = Math.max(0, foe.weak - 1);
    foe.vuln = Math.max(0, foe.vuln - 1);
    foe.frail = Math.max(0, foe.frail - 1);
    if (run.hp <= 0) break;
  }
  c.weak = Math.max(0, c.weak - 1);
  c.vuln = Math.max(0, c.vuln - 1);
  c.frail = Math.max(0, c.frail - 1);
  if (checkCombatEnd(run)) return;
  beginPlayerTurn(run);
}
function checkCombatEnd(run) {
  const c = run.combat;
  if (run.hp <= 0) { endCombat(run, false); return true; }
  if (!aliveFoes(c).length) { endCombat(run, true); return true; }
  return false;
}
function endCombat(run, won) {
  const c = run.combat;
  c.over = true; c.won = won;
  if (!won) { run.over = true; run.won = false; return; }
  if (c.kind === 'elite') run.elites++;
  // The furnace settles between stops: a small breather heal after a win.
  run.hp = Math.min(run.maxHp, run.hp + 6);
  if (hasRelic(run, 'tenderheart')) run.hp = Math.min(run.maxHp, run.hp + 6);
}

// ---------- rewards, shop, rest, events ----------
export function rollCardRewards(run, kind = 'battle') {
  const rng = run._rng, n = hasRelic(run, 'luckycoal') ? 4 : 3, out = [];
  const rareP = kind === 'boss' ? 0.65 : kind === 'elite' ? 0.35 : 0.14;
  for (let i = 0; i < n; i++) {
    const roll = rng();
    const rarity = roll < rareP ? 'rare' : roll < rareP + 0.35 ? 'uncommon' : 'common';
    const pool = REWARD_POOL.filter(c => c.rarity === rarity);
    out.push(inst(rng.pick(pool).id));
  }
  return out;
}
export function rollRelicChoices(run, n = 3) {
  const pool = RELICS.filter(r => !run.relics.includes(r.id));
  return run._rng.shuffle([...pool]).slice(0, n).map(r => r.id);
}
export function gainRelic(run, id) {
  if (run.relics.includes(id)) return;
  run.relics.push(id);
  if (id === 'rivetbelt') { run.maxHp += 12; run.hp += 12; }
}
export function combatGold(run, kind) {
  const base = kind === 'boss' ? run._rng.int(90, 120) : kind === 'elite'
    ? run._rng.int(55, 80) : run._rng.int(18, 34);
  return Math.round(base * (hasRelic(run, 'coalpurse') ? 1.25 : 1));
}
export function shopStock(run) {
  const rng = run._rng;
  const cards = rollCardRewards(run).concat(rollCardRewards(run)).slice(0, 5)
    .map(card => ({ card, price: cardDef(card).rarity === 'rare' ? rng.int(130, 170)
      : cardDef(card).rarity === 'uncommon' ? rng.int(70, 100) : rng.int(40, 65) }));
  const relics = rollRelicChoices(run, 2).map(id => ({ id, price: rng.int(140, 190) }));
  const potions = [rng.pick(POTIONS), rng.pick(POTIONS)].map(p => ({ id: p.id, price: rng.int(35, 55) }));
  return { cards, relics, potions, removePrice: 75 };
}
export function applyEventChoice(run, event, choiceIdx) {
  const fx = event.choices[choiceIdx].fx, rng = run._rng, notes = [];
  if (fx.gold) { if (run.gold + fx.gold < 0) return { ok: false, why: 'gold' }; run.gold += fx.gold; }
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.dmg) { run.hp -= fx.dmg; if (run.hp <= 0) { run.over = true; run.won = false; } }
  if (fx.maxHp) { run.maxHp += fx.maxHp; run.hp += fx.maxHp; }
  if (fx.card) { const c = rollCardRewards(run)[0]; run.deck.push(c); notes.push('card:' + c.id); }
  if (fx.relic) { const id = rollRelicChoices(run, 1)[0]; if (id) { gainRelic(run, id); notes.push('relic:' + id); } }
  if (fx.upgrade) { const pool = run.deck.filter(c => !c.up && CARD_BY_ID[c.id].up);
    if (pool.length) { const c = rng.pick(pool); c.up = true; notes.push('upgrade:' + c.id); } }
  if (fx.remove) { const pool = run.deck.filter(c => CARD_BY_ID[c.id].rarity !== 'starter');
    if (pool.length) { const c = rng.pick(pool); run.deck.splice(run.deck.indexOf(c), 1); notes.push('remove:' + c.id); } }
  return { ok: true, notes, result: event.choices[choiceIdx].result };
}
export function advanceAct(run) {
  if (run.act >= 3) { run.over = true; run.won = true; return 'victory'; }
  run.act++; run.node = null; run.visited = [];
  run.map = genMap(run._rng, run.act);
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.35));
  return 'next-act';
}
export function scoreRun(run) {
  return run.kills * 10 + run.elites * 60 + (run.act - 1) * 300 +
    run.deck.length * 5 + run.relics.length * 40 + (run.won ? 1000 : 0) +
    Math.max(0, run.hp);
}
export { CARDS, CARD_BY_ID, ENEMIES, ENEMY_BY_ID, RELICS, RELIC_BY_ID, EVENTS, ACTS, POTIONS };
