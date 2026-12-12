// CINDERLINE headless self-test: data integrity, map guarantees, combat
// rules (heat/pressure/overpressure), and full bot-played runs to victory
// or death. Run: node test/engine.test.mjs
import * as E from '../game/src/engine.js';

let assertions = 0, failures = 0;
const ok = (cond, msg) => { assertions++; if (!cond) { failures++; console.error('FAIL:', msg); } };
const eq = (a, b, msg) => ok(a === b, `${msg} (${a} !== ${b})`);

// ---- data integrity ----
ok(E.CARDS.length >= 60, `at least 60 cards (${E.CARDS.length})`);
ok(E.ENEMIES.length >= 20, `at least 20 enemies (${E.ENEMIES.length})`);
eq(new Set(E.CARDS.map(c => c.id)).size, E.CARDS.length, 'card ids unique');
eq(new Set(E.ENEMIES.map(e => e.id)).size, E.ENEMIES.length, 'enemy ids unique');
for (const c of E.CARDS) {
  ok(c.name && c.text && c.cost >= 0 && c.cost <= 3, `card ${c.id} sane`);
  ok(c.up && c.up.text, `card ${c.id} has an upgrade`);
}
for (const e of E.ENEMIES) {
  ok(e.hp[0] > 0 && e.hp[1] >= e.hp[0] && e.moves.length >= 2, `enemy ${e.id} sane`);
}
eq(E.ACTS.length, 3, 'three acts');
ok(E.RELICS.length >= 15 && E.EVENTS.length >= 10, 'relics and events present');
for (const ev of E.EVENTS) ok(ev.choices.length >= 2, `event ${ev.id} has choices`);

// ---- map guarantees across seeds and acts ----
for (let seed = 1; seed <= 40; seed++) {
  const run = E.newRun(seed * 7919);
  for (let act = 1; act <= 3; act++) {
    run.act = act; run.map = E.genMap(run._rng, act); run.node = null;
    const flat = run.map.flat();
    eq(run.map[run.map.length - 1][0].kind, 'boss', 'map ends in boss');
    ok(flat.some(n => n.kind === 'elite'), 'map has an elite');
    ok(flat.some(n => n.kind === 'shop'), 'map has a shop');
    ok(flat.some(n => n.kind === 'rest'), 'map has a rest');
    ok(flat.some(n => n.kind === 'event'), 'map has an event');
    // every node reachable from some start, boss reachable from every node
    const reach = new Set(run.map[0].map(n => n.id));
    for (const row of run.map) for (const n of row)
      if (reach.has(n.id)) for (const nx of n.next) reach.add(nx);
    eq(reach.size, flat.length, `all nodes reachable seed=${seed} act=${act}`);
    for (const n of flat.slice(0, -1)) ok(n.next.length >= 1, 'node has a way forward');
  }
}

// ---- combat rules: heat, pressure, overpressure, vent ----
{
  const run = E.newRun(4242);
  E.startCombat(run, 'battle');
  const c = run.combat;
  ok(c.hand.length === 5 && c.energy === 3, 'opening hand and energy');
  ok(E.aliveFoes(c).every(f => f.intent), 'every foe shows an intent');
  c.heat = 9;
  eq(E.pressureBonus(run, c), 3, 'pressure +3 at heat 9');
  const hpBefore = run.hp;
  c.hand = [{ uid: 't1', id: 'valve', up: false }];
  c.energy = 3;
  ok(E.playCard(run, 0, 0).ok, 'vent card plays');
  eq(c.heat, 5, 'Release Valve vents 4 heat (9 -> 5)');
  ok(c.block >= 3, 'vent card grants block');
  // overpressure: end turn at heat 10 burns for 4, then cools by 2
  c.heat = 10; c.hand = []; c.block = 0;
  for (const f of E.aliveFoes(c)) f.intent = { kind: 'block', n: 5, hits: 1 };
  E.endTurn(run);
  eq(run.hp, hpBefore - 4, 'overpressure at heat 10 burns for 4');
  eq(c.heat, 8, 'furnace cools by 2 after the burn');
  // cannot play what you cannot afford
  c.hand = [{ uid: 't2', id: 'meltdown', up: false }]; c.energy = 2;
  ok(!E.playCard(run, 0, 0).ok, 'unaffordable card refused');
  eq(c.hand.length, 1, 'refused card stays in hand');
}

// ---- bot plays whole runs: map choices, combat, rewards, shops, events ----
function botRun(seed) {
  const run = E.newRun(seed);
  let guard = 0;
  while (!run.over && guard++ < 4000) {
    const reach = E.reachableNodes(run);
    if (!reach.length) break;
    const node = reach.sort((a, b) =>
      ({ rest: run.hp < 35 ? 0 : 4, treasure: 1, elite: run.hp > 45 ? 2 : 6,
         shop: run.gold > 120 ? 2 : 5, event: 3, battle: 3, boss: 0 }[a.kind] -
       { rest: run.hp < 35 ? 0 : 4, treasure: 1, elite: run.hp > 45 ? 2 : 6,
         shop: run.gold > 120 ? 2 : 5, event: 3, battle: 3, boss: 0 }[b.kind]))[0];
    run.node = node.id; run.visited.push(node.id);
    if (['battle', 'elite', 'boss'].includes(node.kind)) {
      E.startCombat(run, node.kind);
      let turns = 0;
      while (!run.combat.over && turns++ < 60) {
        const c = run.combat;
        let played = true, plays = 0;
        while (played && plays++ < 12 && !c.over) {
          played = false;
          // vent when overheating, block when a big hit is coming, else attack
          const incoming = E.aliveFoes(c).reduce((s, f) =>
            s + (f.intent?.kind === 'atk' ? f.intent.n * f.intent.hits : 0), 0);
          if (run.hp < 30 && run.potions.length) E.usePotion(run, 0, 0);
          const order = c.hand.map((card, i) => ({ card, i, d: E.cardDef(card) }))
            .filter(x => x.d.cost <= c.energy && x.d.type !== 'status')
            .sort((a, b) => {
              const score = x => (c.heat > 6 && x.d.fx.vent ? 100 : 0) +
                (incoming > c.block ? (x.d.fx.block ?? 0) * 1.6 : (x.d.fx.block ?? 0) * 0.4) +
                (x.d.type === 'power' ? 34 : 0) + (x.d.fx.dmg ?? 0) * 1.3 * (x.d.fx.hits ?? 1) +
                (x.d.fx.burn ?? 0) * 3 + (x.d.fx.draw ?? 0) * 5 + (x.d.fx.str ?? 0) * 9 +
                (x.d.fx.energy ?? 0) * 8 - Math.max(0, c.heat + x.d.heat - 7) * 6 -
                (x.d.fx.selfDmg ?? 0) * 2;
              return score(b) - score(a);
            });
          if (order.length) {
            const target = E.aliveFoes(c).reduce((best, f, i, arr) =>
              f.hp < arr[best].hp ? i : best, 0);
            if (E.playCard(run, order[0].i, target).ok) played = true;
          }
        }
        if (!c.over) E.endTurn(run);
      }
      ok(turns < 60, `combat resolves (seed ${seed})`);
      if (!run.combat.won) break;
      run.gold += E.combatGold(run, node.kind);
      const reward = E.rollCardRewards(run, node.kind)
        .sort((a, b) => (E.cardDef(b).fx.dmg ?? 0) - (E.cardDef(a).fx.dmg ?? 0));
      if (reward.length && run.deck.length < 32) run.deck.push(reward[0]);
      if (run._rng.chance(0.35) && run.potions.length < 3)
        run.potions.push(run._rng.pick(E.POTIONS).id);
      if (node.kind === 'elite' || node.kind === 'boss') {
        const r = E.rollRelicChoices(run, 1)[0];
        if (r) E.gainRelic(run, r);
      }
      if (node.kind === 'boss') { if (E.advanceAct(run) === 'victory') break; }
    } else if (node.kind === 'rest') {
      const up = run.deck.find(c => !c.up && E.CARD_BY_ID[c.id].up);
      if (run.hp < run.maxHp * 0.55 || !up) run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
      else up.up = true;
    } else if (node.kind === 'shop') {
      const s = E.shopStock(run);
      const bestCard = [...s.cards].sort((a, b) =>
        (E.cardDef(b.card).fx.dmg ?? 0) - (E.cardDef(a.card).fx.dmg ?? 0))[0];
      if (bestCard && run.gold >= bestCard.price) { run.gold -= bestCard.price; run.deck.push(bestCard.card); }
      const relic = s.relics[0];
      if (relic && run.gold >= relic.price) { run.gold -= relic.price; E.gainRelic(run, relic.id); }
      const junk = run.deck.findIndex(c => c.id === 'plate');
      if (junk >= 0 && run.gold >= s.removePrice + 30) { run.gold -= s.removePrice; run.deck.splice(junk, 1); }
    } else if (node.kind === 'treasure') {
      const r = E.rollRelicChoices(run, 1)[0]; if (r) E.gainRelic(run, r);
      run.gold += 50;
    } else if (node.kind === 'event') {
      const ev = E.EVENTS.find(e => e.id === node.eventId) ?? E.EVENTS[0];
      let idx = ev.choices.findIndex(ch => !(ch.fx.gold < 0 && run.gold < -ch.fx.gold) &&
        (run.hp < 40 ? (ch.fx.heal || ch.fx.maxHp) : (ch.fx.relic || ch.fx.card || ch.fx.upgrade)));
      if (idx < 0) idx = ev.choices.findIndex(ch => !(ch.fx.gold < 0 && run.gold < -ch.fx.gold));
      E.applyEventChoice(run, ev, Math.max(0, idx));
    }
    ok(run.hp <= run.maxHp, 'hp never above max');
    ok(run.gold >= 0, 'gold never negative');
  }
  ok(guard < 4000, `run terminates (seed ${seed})`);
  return run;
}
let wins = 0, deaths = 0, actsReached = 0;
for (let seed = 1; seed <= 60; seed++) {
  const run = botRun(seed * 104729);
  if (run.won) wins++; else deaths++;
  actsReached += run.act;
  ok(run.over, `run ${seed} ended (won=${run.won} act=${run.act} hp=${run.hp})`);
  ok(E.scoreRun(run) > 0, 'score positive');
}
console.log(`bot runs: ${wins} victories / ${deaths} deaths, avg act ${(actsReached / 60).toFixed(2)}`);
ok(wins >= 1, 'bot can win the game at least sometimes');
ok(deaths >= 1, 'the game can kill the bot (real stakes)');

// determinism: same seed, same map and opening combat
{
  const a = E.newRun(777), b = E.newRun(777);
  eq(JSON.stringify(a.map), JSON.stringify(b.map), 'same seed same map');
  E.startCombat(a, 'battle'); E.startCombat(b, 'battle');
  eq(a.combat.foes.map(f => f.id + f.hp).join(), b.combat.foes.map(f => f.id + f.hp).join(),
    'same seed same foes');
}

console.log(`\n${assertions} assertions, ${failures} failures`);
process.exit(failures ? 1 : 0);
