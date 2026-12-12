// CINDERLINE UI: renders engine state, handles mouse + keyboard, stages the
// screenshot scenes (?shot=combat|map|title|boss). DOM cards stay legible at
// a glance; the furnace, intents and heat gauge are always on screen.
import * as E from './engine.js';
import { ensureAudio, setHeatDrone, toggleMute, sfx } from './audio.js';

const $ = sel => document.querySelector(sel);
const screen = $('#screen'), topbar = $('#topbar'), overlay = $('#overlay');
const params = new URLSearchParams(location.search);
let run = null, view = 'title', selectedFoe = 0, focusedCard = -1;
let rewardState = null, shopState = null, eventState = null, pendingNode = null;

const FOE_ART = { imp: '👺', brute: '🧌', rat: '🐀', ghost: '👻', moth: '🦋', hound: '🐺',
  spider: '🕷️', knight: '♞', jack: '🃏', priest: '🕯️', serpent: '🐍', bat: '🦇', titan: '🌋' };
const NODE_ART = { battle: '⚔️', elite: '💀', event: '❓', shop: '🛒', rest: '🔥', treasure: '🎁', boss: '👑' };
const RELIC_ART = { key: '🗝️', glove: '🧤', coil: '🌀', heart: '❤️', lung: '🫁', valve: '🔩',
  purse: '👛', boot: '🥾', lens: '🔍', belt: '🥋', bell: '🔔', gem: '💎', badge: '🏅',
  blanket: '🧣', coal: '🪨', thermos: '🍵', map: '🗺️', feather: '🪶' };
const CARD_ART = { atk: '🗡️', skill: '🛡️', power: '♨️', status: '🌫️' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- ember background ----------
(() => {
  const cv = $('#embers'), g = cv.getContext('2d');
  let W, H, parts = [];
  const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  resize(); addEventListener('resize', resize);
  for (let i = 0; i < 90; i++) parts.push({ x: Math.random(), y: Math.random(),
    r: 1 + Math.random() * 2.6, v: 0.0004 + Math.random() * 0.0012, sway: Math.random() * 6.28 });
  (function tick(t) {
    g.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.y -= p.v; p.sway += 0.01;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const heat = run?.combat && !run.combat.over ? run.combat.heat : 3;
      g.globalAlpha = 0.25 + heat * 0.05;
      g.fillStyle = heat > 6 ? '#ff6a3d' : '#ffb347';
      g.beginPath();
      g.arc((p.x + Math.sin(p.sway) * 0.008) * W, p.y * H, p.r, 0, 6.29);
      g.fill();
    }
    requestAnimationFrame(tick);
  })(0);
})();

// ---------- top bar ----------
function renderTop() {
  if (!run) { topbar.innerHTML = '<span class="logo">♨ CINDERLINE</span>'; return; }
  const hpPct = Math.max(0, run.hp / run.maxHp * 100);
  topbar.innerHTML = `
    <span class="logo">♨ CINDERLINE</span>
    <span class="stat">${esc(E.ACTS[run.act - 1].name.split('—')[0])}</span>
    <div id="hpbar"><div id="hpfill" style="width:${hpPct}%"></div>
      <div id="hptext">❤️ ${Math.max(0, run.hp)} / ${run.maxHp}</div></div>
    <span class="stat">🪙 <b>${run.gold}</b></span>
    <span class="stat">🃏 deck <b>${run.deck.length}</b></span>
    <span class="stat">🧪 ${run.potions.map((p, i) =>
      `<button class="topbtn" data-potion="${i}" title="${esc(E.POTIONS.find(x => x.id === p).text)}">${esc(E.POTIONS.find(x => x.id === p).name)}</button>`).join(' ') || '—'}</span>
    <div id="relics">${run.relics.map(id => { const r = E.RELIC_BY_ID[id];
      return `<div class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}">${RELIC_ART[r.icon] ?? '✦'}</div>`; }).join('')}</div>
    <button class="topbtn" id="deckbtn">Deck (D)</button>
    <button class="topbtn" id="mutebtn">Sound (M)</button>`;
  $('#deckbtn').onclick = () => showDeck();
  $('#mutebtn').onclick = () => toast(toggleMute() ? 'Sound off' : 'Sound on');
  topbar.querySelectorAll('[data-potion]').forEach(b => b.onclick = () => {
    ensureAudio();
    if (view === 'combat' && E.usePotion(run, +b.dataset.potion, selectedFoe)) { sfx.vent(); afterAction(); }
    else toast('Potions are for combat.');
  });
}
let toastTimer = null;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = 'none', 2200);
}
function floater(text, x, y, cls = '') {
  const d = document.createElement('div');
  d.className = 'floater ' + cls; d.textContent = text;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1100);
}

// ---------- title ----------
function showTitle() {
  view = 'title'; run = null; renderTop();
  const meta = JSON.parse(localStorage.getItem('cinderline-meta') ?? '{"wins":0,"runs":0,"best":0}');
  const saved = localStorage.getItem('cinderline-save');
  screen.innerHTML = `<div class="center-col">
    <h1 class="title">CINDERLINE</h1>
    <div class="tagline">Stoke a furnace-train across three acts of ash and glass.
      <b>Heat is power and poison:</b> every card you play feeds the fire, attacks hit
      harder the hotter you burn — but end a turn above 6 heat and the furnace
      burns <i>you</i>. Vent, or burn.</div>
    <div class="counts">
      <div class="count"><b>${E.CARDS.length}</b>cards</div>
      <div class="count"><b>${E.ENEMIES.length}</b>foes, intents shown</div>
      <div class="count"><b>${E.RELICS.length}</b>relics</div>
      <div class="count"><b>${E.EVENTS.length}</b>events</div>
      <div class="count"><b>3</b>acts, 3 bosses</div>
      <div class="count"><b>1</b>furnace, no brakes</div>
    </div>
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center">
      <button class="bigbtn" id="newrun">🚂 Stoke a new run</button>
      ${saved ? '<button class="ghostbtn" id="continue">Continue saved run</button>' : ''}
      <input class="seed" id="seedin" placeholder="seed (optional)">
      <button class="ghostbtn" id="daily">Daily seed</button>
    </div>
    <div class="howto"><b>How to play:</b> pick a stop on the map, fight with a hand of cards
      (click a card, or keys <b>1–9</b>; click a foe to target, <b>E</b> ends the turn).
      Enemy <b>intents</b> show exactly what hits you next. Attacks gain <b>+1 damage per
      3 heat</b> (pressure). Win cards, relics and gold; rest to heal or upgrade; shops
      sell and remove. Kill the boss of each act — survive the Station at the End of Heat.
      ${meta.runs ? `<br>Runs: ${meta.runs} · Wins: ${meta.wins} · Best score: ${meta.best}` : ''}</div>
  </div>`;
  const start = seed => { ensureAudio(); startRun(seed); };
  $('#newrun').onclick = () => start($('#seedin').value.trim()
    ? E.seedFromString($('#seedin').value.trim()) : (Math.random() * 2 ** 31) | 0);
  $('#daily').onclick = () => start(E.seedFromString(new Date().toISOString().slice(0, 10)));
  const cont = $('#continue');
  if (cont) cont.onclick = () => { ensureAudio(); loadSave(); };
}
function startRun(seed) {
  run = E.newRun(seed);
  const meta = JSON.parse(localStorage.getItem('cinderline-meta') ?? '{"wins":0,"runs":0,"best":0}');
  meta.runs++; localStorage.setItem('cinderline-meta', JSON.stringify(meta));
  showMap();
}

// ---------- map ----------
function showMap() {
  view = 'map'; renderTop(); saveGame();
  const act = E.ACTS[run.act - 1];
  const reach = new Set(E.reachableNodes(run).map(n => n.id));
  const rows = run.map.length;
  const pos = n => ({ x: 12 + n.col * 25.3, y: 94 - n.row * (88 / (rows - 1)) });
  let lines = '';
  for (const row of run.map) for (const n of row) for (const nx of n.next) {
    const a = pos(n), b = pos(E.mapNode(run, nx));
    const live = run.node === n.id || (!run.node && n.row === 0);
    lines += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
      stroke="${live ? '#ff7a2f' : '#4a3826'}" stroke-width="${live ? 3 : 2}" stroke-dasharray="6 5"/>`;
  }
  screen.innerHTML = `<div id="mapwrap">
    <h2>${esc(act.name)}</h2><div class="intro">${esc(act.intro)} Choose your next stop.</div>
    <div id="map"><svg>${lines}</svg>
    ${run.map.flat().map(n => { const p = pos(n);
      const cls = ['node', n.kind, reach.has(n.id) ? 'reachable' : '',
        run.visited.includes(n.id) ? 'visited' : '', run.node === n.id ? 'current' : ''].join(' ');
      const label = n.kind === 'boss' ? esc(E.ENEMY_BY_ID[act.boss].name)
        : n.kind === 'event' && E.hasRelic(run, 'ashmap')
          ? esc(E.EVENTS.find(e => e.id === n.eventId)?.name ?? 'event') : n.kind;
      return `<div class="${cls}" data-node="${n.id}" style="left:${p.x}%;top:${p.y}%"
        title="${esc(label)}">${NODE_ART[n.kind]}<span class="nlabel">${esc(label)}</span></div>`;
    }).join('')}
    </div>
    <div style="color:var(--dim)">⚔️ battle · 💀 elite (relic) · ❓ event · 🛒 shop · 🔥 rest · 🎁 treasure · 👑 boss</div>
  </div>`;
  screen.querySelectorAll('.reachable').forEach(el =>
    el.onclick = () => { ensureAudio(); enterNode(E.mapNode(run, el.dataset.node)); });
}
function enterNode(node) {
  run.node = node.id; run.visited.push(node.id); pendingNode = node;
  if (['battle', 'elite', 'boss'].includes(node.kind)) {
    E.startCombat(run, node.kind); selectedFoe = 0; showCombat();
  } else if (node.kind === 'shop') { shopState = E.shopStock(run); showShop(); }
  else if (node.kind === 'rest') showRest();
  else if (node.kind === 'treasure') showTreasure();
  else if (node.kind === 'event') {
    eventState = E.EVENTS.find(e => e.id === node.eventId) ?? run._rng.pick(E.EVENTS);
    showEvent();
  }
}

// ---------- combat ----------
function intentText(it) {
  if (!it) return '';
  switch (it.kind) {
    case 'atk': return `⚔️ ${it.n}${it.hits > 1 ? '×' + it.hits : ''}`;
    case 'block': return `🛡️ ${it.n}`;
    case 'buff': return `💪 +${it.n} Str`;
    case 'debuff': return `☠️ ${it.n} ${it.hits}`;
    case 'curse': return '🌫️ curse';
    case 'burn': return `🔥 burn ${it.n}`;
    case 'heal': return `💚 heal ${it.n}`;
    case 'charge': return '⚠️ CHARGING…';
    default: return it.kind;
  }
}
function statusChips(f) {
  const chips = [];
  if (f.block) chips.push(`<span class="st good">🛡️ ${f.block}</span>`);
  if (f.str) chips.push(`<span class="st good">💪 ${f.str}</span>`);
  if (f.burn) chips.push(`<span class="st bad">🔥 burn ${f.burn}</span>`);
  if (f.vuln) chips.push(`<span class="st bad">🎯 vuln ${f.vuln}</span>`);
  if (f.weak) chips.push(`<span class="st bad">🥀 weak ${f.weak}</span>`);
  if (f.frail) chips.push(`<span class="st bad">🦴 frail ${f.frail}</span>`);
  return chips.join('');
}
function cardHtml(card, opts = {}) {
  const d = E.cardDef(card);
  const playable = opts.playable !== false;
  return `<div class="card ${d.type} ${d.rarity} ${playable ? '' : 'unplayable'} ${opts.focused ? 'focused' : ''}"
      ${opts.idx !== undefined ? `data-hand="${opts.idx}"` : ''} title="${esc(d.text)}">
    <div class="cost">${d.cost}</div>
    ${d.heat ? `<div class="heatpip">♨ +${d.heat} heat</div>` : ''}
    <div class="cname">${esc(d.name)}</div>
    <div class="ctype">${d.type}</div>
    <div class="cart">${CARD_ART[d.type]}</div>
    <div class="ctext">${esc(d.text)}</div>
    <div class="rarity">${d.rarity}</div>
    ${opts.idx !== undefined ? `<div class="ckey">[${opts.idx + 1}]</div>` : ''}
  </div>`;
}
function showCombat(log = '') {
  view = 'combat'; renderTop();
  const c = run.combat;
  setHeatDrone(c.heat);
  const foes = E.aliveFoes(c);
  if (selectedFoe >= foes.length) selectedFoe = Math.max(0, foes.length - 1);
  const pressure = E.pressureBonus(run, c);
  const pips = Array.from({ length: 12 }, (_, i) =>
    `<div class="pip ${i < c.heat ? 'on' : ''} ${i >= 7 ? 'danger' : ''}"></div>`).join('');
  screen.innerHTML = `<div id="combat">
    <div id="arena">
      <div id="stoker"><div class="fig">🧑‍🏭</div>
        <div style="font-size:19px;font-weight:bold">THE STOKER</div>
        <div class="statusrow">${statusChips({ block: c.block, str: c.str, burn: c.burn, vuln: c.vuln, weak: c.weak, frail: c.frail })}
        ${c.dex ? `<span class="st good">🤸 dex ${c.dex}</span>` : ''}
        ${c.thorns ? `<span class="st good">🌵 thorns ${c.thorns}</span>` : ''}
        ${c.plating ? `<span class="st good">🧱 plating ${c.plating}</span>` : ''}</div>
      </div>
      <div id="foes">${foes.map((f, i) => `
        <div class="foe targetable ${i === selectedFoe ? 'selected' : ''}" data-foe="${i}">
          <div class="intent ${f.intent?.kind === 'charge' ? 'charge' : f.intent?.kind === 'atk' ? '' : 'calm'}">${intentText(f.intent)}</div>
          <div class="fig" style="filter:hue-rotate(${f.hue - 20}deg) drop-shadow(0 10px 18px rgba(0,0,0,.7))">${FOE_ART[f.kind] ?? '👹'}</div>
          <div class="fname">${esc(f.name)}</div>
          <div class="foehp"><i style="width:${Math.max(0, f.hp / f.maxHp * 100)}%"></i>
            <span>${Math.max(0, f.hp)} / ${f.maxHp}</span></div>
          <div class="statusrow">${statusChips(f)}</div>
          <div class="flavor">${esc(f.flavor)}</div>
        </div>`).join('')}
      </div>
    </div>
    <div id="combatlog">${esc(log || `Turn ${c.turn} — ${c.kind === 'boss' ? 'the boss of the act' : c.kind} · seed ${run.seed}`)}</div>
    <div id="hud">
      <div id="energy"><div>${c.energy}<small>ENERGY</small></div></div>
      <div id="heatbox">
        <div class="hlabel"><span>♨ FURNACE HEAT</span><b>${c.heat} / 12</b></div>
        <div id="heatgauge">${pips}</div>
        <div id="heatnote">Pressure <b>+${pressure} dmg</b> on attacks ·
          ${c.heat > 6 ? `<b>overpressure: burns you for ${c.heat - 6} at end of turn!</b>`
            : 'end turn above 6 heat and it burns you'}</div>
      </div>
      <div id="piles">
        <div class="pile" id="drawpile">DRAW<b>${c.drawPile.length}</b></div>
        <div class="pile" id="discardpile">DISCARD<b>${c.discard.length}</b></div>
        <button id="endturn">End turn ⏎<br><small style="font-size:13px">E</small></button>
      </div>
    </div>
    <div id="hand">${c.hand.map((card, i) =>
      cardHtml(card, { idx: i, playable: E.cardDef(card).cost <= c.energy, focused: i === focusedCard })).join('')}
    </div>
  </div>`;
  screen.querySelectorAll('[data-foe]').forEach(el =>
    el.onclick = () => { selectedFoe = +el.dataset.foe; showCombat(); });
  screen.querySelectorAll('[data-hand]').forEach(el =>
    el.onclick = () => { ensureAudio(); tryPlay(+el.dataset.hand, el); });
  $('#endturn').onclick = () => { ensureAudio(); doEndTurn(); };
  $('#drawpile').onclick = () => showPile('Draw pile', c.drawPile);
  $('#discardpile').onclick = () => showPile('Discard pile', c.discard);
}
function drainFx() {
  const c = run.combat, notes = [];
  for (const f of c.fx.splice(0)) {
    if (f.t === 'hit' && f.n > 0) { sfx.hit(); notes.push(`💥 ${f.n}`); }
    if (f.t === 'hurt' && f.n > 0) { sfx.hurt(); notes.push(`🩸 you take ${f.n}`); }
    if (f.t === 'kill') { sfx.kill(); notes.push(`☠️ ${f.name} down`); }
    if (f.t === 'overpressure') { sfx.overpressure(); notes.push(`♨ OVERPRESSURE −${f.n} HP`); }
    if (f.t === 'phoenix') notes.push('🪶 The Phoenix Feather flares — you live at 1 HP!');
    if (f.t === 'shuffle') notes.push('🔀 discard reshuffled');
  }
  return notes.join(' · ');
}
function tryPlay(idx, el) {
  const def = E.cardDef(run.combat.hand[idx]);
  if (def.cost > run.combat.energy) { toast('Not enough energy.'); return; }
  const r = E.playCard(run, idx, selectedFoe);
  if (!r.ok) { toast(r.why); return; }
  if (def.heat >= 3) sfx.stoke(); else if (def.fx.vent) sfx.vent(); else sfx.play();
  if (el) { const b = el.getBoundingClientRect(); floater(def.name, b.left + 30, b.top - 10); }
  afterAction();
}
function doEndTurn() {
  E.endTurn(run); sfx.turn(); afterAction();
}
function afterAction() {
  const c = run.combat, log = drainFx();
  if (c.over) return c.won ? showReward() : showGameOver();
  showCombat(log);
}

// ---------- reward / treasure / shop / rest / event ----------
function panelScreen(html) {
  renderTop();
  screen.innerHTML = `<div class="center-col"><div class="panel">${html}</div></div>`;
}
function showReward() {
  view = 'reward';
  const kind = run.combat.kind;
  const gold = E.combatGold(run, kind);
  run.gold += gold; sfx.gold();
  const potion = run._rng.chance(0.35) && run.potions.length < 3
    ? run._rng.pick(E.POTIONS) : null;
  if (potion) run.potions.push(potion.id);
  const relicChoices = kind === 'elite' || kind === 'boss'
    ? E.rollRelicChoices(run, E.hasRelic(run, 'signalbell') && kind === 'elite' ? 4 : 3) : [];
  rewardState = { cards: E.rollCardRewards(run, kind), relicChoices, pickedCard: false, pickedRelic: !relicChoices.length };
  const render = () => {
    panelScreen(`<h2>${kind === 'boss' ? '👑 Boss felled!' : kind === 'elite' ? '💀 Elite felled!' : '⚔️ Victory'}</h2>
      <p>The furnace settles. You salvage <b style="color:var(--gold)">🪙 ${gold} gold</b>
      ${potion ? `and a <b>${esc(potion.name)}</b> potion` : ''}.</p>
      ${relicChoices.length && !rewardState.pickedRelic ? `<p style="margin-top:12px">Choose a relic:</p>
        <div class="choices">${relicChoices.map(id => { const r = E.RELIC_BY_ID[id];
          return `<button class="choice" data-relic="${id}">${RELIC_ART[r.icon]} <b>${esc(r.name)}</b><br>${esc(r.text)}</button>`; }).join('')}</div>` : ''}
      ${!rewardState.pickedCard ? `<p style="margin-top:14px">Add a card to your deck (or skip):</p>
        <div class="choices">${rewardState.cards.map((c, i) =>
          `<div data-reward="${i}" style="cursor:pointer">${cardHtml(c)}</div>`).join('')}</div>` : ''}
      <div class="choices">
        ${!rewardState.pickedCard ? '<button class="ghostbtn" id="skipcard">Skip card</button>' : ''}
        <button class="bigbtn" id="onward" ${rewardState.pickedRelic ? '' : 'disabled style="opacity:.45"'}>Back to the line →</button>
      </div>`);
    screen.querySelectorAll('[data-relic]').forEach(el => el.onclick = () => {
      E.gainRelic(run, el.dataset.relic); rewardState.pickedRelic = true; sfx.gold(); render(); });
    screen.querySelectorAll('[data-reward]').forEach(el => el.onclick = () => {
      run.deck.push(rewardState.cards[+el.dataset.reward]);
      rewardState.pickedCard = true; sfx.play(); render(); });
    const skip = $('#skipcard');
    if (skip) skip.onclick = () => { rewardState.pickedCard = true; render(); };
    $('#onward').onclick = () => {
      if (!rewardState.pickedRelic) return toast('Choose a relic first.');
      if (kind === 'boss') {
        const r = E.advanceAct(run);
        if (r === 'victory') return showVictory();
        toast(E.ACTS[run.act - 1].name);
      }
      showMap();
    };
  };
  render();
}
function showTreasure() {
  view = 'treasure';
  const gold = run._rng.int(35, 65), choices = E.rollRelicChoices(run, 3);
  run.gold += gold; sfx.gold();
  panelScreen(`<h2>🎁 Lineside Cache</h2>
    <p>A sealed strongbox from the old company. Inside: <b style="color:var(--gold)">🪙 ${gold} gold</b> and one keepsake worth keeping.</p>
    <div class="choices">${choices.map(id => { const r = E.RELIC_BY_ID[id];
      return `<button class="choice" data-relic="${id}">${RELIC_ART[r.icon]} <b>${esc(r.name)}</b><br>${esc(r.text)}</button>`; }).join('')}
    <button class="ghostbtn" id="leave">Leave it all</button></div>`);
  screen.querySelectorAll('[data-relic]').forEach(el => el.onclick = () => {
    E.gainRelic(run, el.dataset.relic); showMap(); });
  $('#leave').onclick = () => showMap();
}
function showShop() {
  view = 'shop'; renderTop();
  const s = shopState;
  screen.innerHTML = `<div class="center-col" style="justify-content:flex-start;overflow-y:auto;padding-top:26px">
    <div class="panel" style="max-width:1120px">
    <h2>🛒 The Night Market Car</h2>
    <p>“Heat, cards, keepsakes. No refunds, no questions.” &nbsp;🪙 <b>${run.gold}</b></p>
    <div class="shopgrid" style="margin-top:16px">
      ${s.cards.map((it, i) => `<div class="shopitem ${it.sold ? 'sold' : ''}">${cardHtml(it.card)}
        <button class="ghostbtn" data-buycard="${i}" ${it.sold || run.gold < it.price ? 'disabled' : ''}>
        ${it.sold ? 'sold' : `Buy · 🪙 ${it.price}`}</button></div>`).join('')}
    </div>
    <div class="choices">
      ${s.relics.map((it, i) => { const r = E.RELIC_BY_ID[it.id];
        return `<button class="choice" data-buyrelic="${i}" ${it.sold || run.gold < it.price ? 'disabled' : ''}>
          ${RELIC_ART[r.icon]} <b>${esc(r.name)}</b> — ${esc(r.text)}<br><span class="price">🪙 ${it.price}</span></button>`; }).join('')}
      ${s.potions.map((it, i) => { const p = E.POTIONS.find(x => x.id === it.id);
        return `<button class="choice" data-buypotion="${i}" ${it.sold || run.gold < it.price || run.potions.length >= 3 ? 'disabled' : ''}>
          🧪 <b>${esc(p.name)}</b> — ${esc(p.text)}<br><span class="price">🪙 ${it.price}</span></button>`; }).join('')}
      <button class="choice" id="removecard" ${run.gold < s.removePrice ? 'disabled' : ''}>
        🗑️ <b>Card removal</b> — the smith burns one card from your deck.<br>
        <span class="price">🪙 ${s.removePrice}</span></button>
    </div>
    <div class="choices"><button class="bigbtn" id="leave">Back to the line →</button></div>
    </div></div>`;
  const buy = (price, fn) => { if (run.gold >= price) { run.gold -= price; fn(); sfx.gold(); showShop(); } };
  screen.querySelectorAll('[data-buycard]').forEach(el => el.onclick = () => {
    const it = s.cards[+el.dataset.buycard]; buy(it.price, () => { it.sold = true; run.deck.push(it.card); }); });
  screen.querySelectorAll('[data-buyrelic]').forEach(el => el.onclick = () => {
    const it = s.relics[+el.dataset.buyrelic]; buy(it.price, () => { it.sold = true; E.gainRelic(run, it.id); }); });
  screen.querySelectorAll('[data-buypotion]').forEach(el => el.onclick = () => {
    const it = s.potions[+el.dataset.buypotion]; buy(it.price, () => { it.sold = true; run.potions.push(it.id); }); });
  $('#removecard').onclick = () => pickCard('Burn which card?', c => true, card => {
    if (run.gold < s.removePrice) return;
    run.gold -= s.removePrice;
    run.deck.splice(run.deck.indexOf(card), 1);
    s.removePrice += 25; closeOverlay(); showShop();
  });
  $('#leave').onclick = () => showMap();
}
function showRest() {
  view = 'rest';
  const heal = Math.round(run.maxHp * 0.3);
  panelScreen(`<h2>🔥 Rest Stop</h2>
    <p>The train idles. The fire ticks as it cools. For once, nobody is trying to kill you.</p>
    <div class="choices">
      <button class="choice" id="restheal">😴 <b>Rest</b><br>Heal ${heal} HP.</button>
      <button class="choice" id="restupgrade">🔨 <b>Smith</b><br>Upgrade a card in your deck.</button>
      ${E.hasRelic(run, 'thermos') ? '<button class="choice" id="restboth">🍵 <b>Thermos ritual</b><br>Heal AND upgrade.</button>' : ''}
    </div>`);
  $('#restheal').onclick = () => { run.hp = Math.min(run.maxHp, run.hp + heal); showMap(); };
  $('#restupgrade').onclick = () => pickCard('Upgrade which card?',
    c => !c.up && E.CARD_BY_ID[c.id].up, card => { card.up = true; closeOverlay(); showMap(); });
  const both = $('#restboth');
  if (both) both.onclick = () => { run.hp = Math.min(run.maxHp, run.hp + heal);
    pickCard('Upgrade which card?', c => !c.up && E.CARD_BY_ID[c.id].up,
      card => { card.up = true; closeOverlay(); showMap(); }); };
}
function showEvent() {
  view = 'event';
  const ev = eventState;
  panelScreen(`<h2>❓ ${esc(ev.name)}</h2><p>${esc(ev.text)}</p>
    <div class="choices">${ev.choices.map((ch, i) =>
      `<button class="choice" data-choice="${i}" ${ch.fx.gold < 0 && run.gold < -ch.fx.gold ? 'disabled' : ''}>
        ${esc(ch.label)}</button>`).join('')}</div>`);
  screen.querySelectorAll('[data-choice]').forEach(el => el.onclick = () => {
    const r = E.applyEventChoice(run, ev, +el.dataset.choice);
    if (!r.ok) return toast('You cannot afford that.');
    panelScreen(`<h2>${esc(ev.name)}</h2><p>${esc(r.result)}</p>
      ${r.notes.length ? `<p style="margin-top:8px">${r.notes.map(esc).join(' · ')}</p>` : ''}
      <div class="choices"><button class="bigbtn" id="onward">Back to the line →</button></div>`);
    $('#onward').onclick = () => run.over ? showGameOver() : showMap();
  });
}

// ---------- end screens ----------
function endScreen(won) {
  view = 'end'; renderTop();
  localStorage.removeItem('cinderline-save');
  const score = E.scoreRun(run);
  const meta = JSON.parse(localStorage.getItem('cinderline-meta') ?? '{"wins":0,"runs":0,"best":0}');
  if (won) meta.wins++;
  meta.best = Math.max(meta.best, score);
  localStorage.setItem('cinderline-meta', JSON.stringify(meta));
  if (won) sfx.win(); else sfx.lose();
  panelScreen(`<h2 style="font-size:46px">${won ? '🌅 THE LINE ENDS IN DAYLIGHT' : '🌑 THE FIRE GOES OUT'}</h2>
    <p>${won ? 'You stoked the Cinderline through ash, glass and the terminus that isn\u2019t. The furnace cools. Somewhere ahead, a station with your name on it — and this time, a train.'
      : `The furnace cools at ${esc(E.ACTS[run.act - 1].name)}. The ash keeps what it catches.`}</p>
    <div class="counts" style="margin-top:16px">
      <div class="count"><b>${score}</b>score</div>
      <div class="count"><b>${run.kills}</b>foes felled</div>
      <div class="count"><b>${run.elites}</b>elites</div>
      <div class="count"><b>${run.deck.length}</b>cards in deck</div>
      <div class="count"><b>${run.relics.length}</b>relics</div>
      <div class="count"><b>${run.turns}</b>turns stoked</div>
    </div>
    <div class="choices">
      <button class="bigbtn" id="again">🚂 Stoke another run</button>
      <button class="ghostbtn" id="samedeck">View final deck</button>
    </div>`);
  $('#again').onclick = () => showTitle();
  $('#samedeck').onclick = () => showDeck();
}
const showVictory = () => endScreen(true);
const showGameOver = () => endScreen(false);

// ---------- overlays: deck / piles / pick ----------
function closeOverlay() { overlay.className = ''; overlay.innerHTML = ''; }
function showDeck() {
  overlay.className = 'open';
  overlay.innerHTML = `<h2>🃏 Your deck (${run.deck.length}) — click anywhere to close</h2>
    <div class="grid">${run.deck.map(c => cardHtml(c)).join('')}</div>`;
  overlay.onclick = closeOverlay;
}
function showPile(title, cards) {
  overlay.className = 'open';
  overlay.innerHTML = `<h2>${esc(title)} (${cards.length}) — click anywhere to close</h2>
    <div class="grid">${cards.map(c => cardHtml(c)).join('') || '<p>Empty.</p>'}</div>`;
  overlay.onclick = closeOverlay;
}
function pickCard(title, filter, onPick) {
  overlay.className = 'open';
  const pool = run.deck.filter(filter);
  overlay.innerHTML = `<h2>${esc(title)}</h2>
    <div class="grid">${pool.map((c, i) =>
      `<div data-pick="${i}" style="cursor:pointer">${cardHtml(c)}</div>`).join('') || '<p>No eligible cards.</p>'}</div>
    <div style="text-align:center;margin-top:18px"><button class="ghostbtn" id="cancelpick">Cancel</button></div>`;
  overlay.onclick = null;
  overlay.querySelectorAll('[data-pick]').forEach(el =>
    el.onclick = () => onPick(pool[+el.dataset.pick]));
  $('#cancelpick').onclick = closeOverlay;
}

// ---------- save / load (run state minus the rng closure) ----------
function saveGame() {
  if (!run || run.over) return;
  const { _rng, combat, ...rest } = run;
  localStorage.setItem('cinderline-save', JSON.stringify(rest));
}
function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem('cinderline-save'));
    run = { ...data, _rng: E.makeRng((data.seed ^ (data.turns * 2654435761)) >>> 0) };
    showMap();
  } catch { toast('Save is unreadable.'); showTitle(); }
}

// ---------- keyboard ----------
addEventListener('keydown', e => {
  if (overlay.className === 'open') { if (e.key === 'Escape') closeOverlay(); return; }
  if (e.key === 'm' || e.key === 'M') { ensureAudio(); toast(toggleMute() ? 'Sound off' : 'Sound on'); }
  if ((e.key === 'd' || e.key === 'D') && run) showDeck();
  if (view !== 'combat' || !run?.combat || run.combat.over) return;
  const c = run.combat;
  if (e.key >= '1' && e.key <= '9') {
    const idx = +e.key - 1;
    if (c.hand[idx]) { ensureAudio(); tryPlay(idx); }
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') { ensureAudio(); doEndTurn(); }
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const n = E.aliveFoes(c).length;
    selectedFoe = (selectedFoe + (e.key === 'ArrowRight' ? 1 : n - 1)) % Math.max(1, n);
    showCombat();
  } else if (e.key === 'Tab') {
    e.preventDefault();
    focusedCard = (focusedCard + 1) % Math.max(1, c.hand.length);
    showCombat();
  }
});
addEventListener('pointerdown', ensureAudio, { once: true });

// ---------- screenshot staging (?shot=…) ----------
function stageShot(kind) {
  const seed = E.seedFromString(params.get('seed') ?? 'cinderline');
  run = E.newRun(seed);
  if (kind === 'title') return showTitle();
  // Build a mid-run stoker: act II, extra cards, relics, some gold and scars.
  run.act = 2; run.map = E.genMap(run._rng, 2);
  run.hp = 54; run.maxHp = 84; run.gold = 187;
  for (const id of ['furnacejaw', 'ventblast', 'heatshield', 'slowburn', 'pressure', 'backdraft'])
    run.deck.push({ uid: 'shot' + id, id, up: id === 'furnacejaw' });
  for (const id of ['brasskey', 'emberlens', 'tenderheart', 'luckycoal']) E.gainRelic(run, id);
  run.potions = ['blastpowder', 'coolant'];
  run.visited = run.map[0].map(n => n.id).concat(run.map[1][0].id);
  run.node = run.map[2][0].id;
  if (kind === 'map') return showMap();
  if (kind === 'boss') {
    run.act = 3; run.map = E.genMap(run._rng, 3); run.hp = 61;
    E.startCombat(run, 'boss');
    run.combat.heat = 9; run.combat.str = 3; run.combat.block = 11;
    run.combat.foes[0].hp = 164; run.combat.foes[0].burn = 5;
    return showCombat('Turn 7 — the Station at the End of Heat. Vent, or burn.');
  }
  // combat: an elite fight, heat high, a real hand on screen
  E.startCombat(run, 'elite');
  const c = run.combat;
  c.heat = 8; c.str = 2; c.block = 9; c.turn = 4;
  c.foes[0].hp = Math.round(c.foes[0].maxHp * 0.62);
  c.foes[0].burn = 4; c.foes[0].vuln = 2;
  c.hand = ['meltdown', 'ventblast', 'heatshield', 'furnacejaw', 'fullsteam']
    .map(id => ({ uid: 'shot' + id, id, up: id === 'furnacejaw' }));
  c.energy = 3;
  showCombat('Turn 4 — elite fight. Heat 8: pressure +2, but overpressure looms.');
}
if (params.get('shot')) stageShot(params.get('shot'));
else showTitle();
