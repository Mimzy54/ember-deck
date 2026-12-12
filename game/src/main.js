// Ember Deck UI: renders engine state, forwards clicks and keys,
// plays synthesized sound, and stages deterministic screenshots.

import {
  createRun, enterNode, availableNodes, playCard, endTurn, chooseReward,
  restHeal, restUpgrade, claimTreasure, livingEnemies, intentText, score, FLOORS, checkCombatEnd,
} from './engine.js';
import { cardDef, cardText, RELIC_BY_ID, ENEMIES } from './data.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let run = null;
let selectedUid = null;
let showDeck = false;
let upgradeMode = false;

const NODE_ICON = { battle: '⚔️', elite: '💀', rest: '🏕️', treasure: '🎁', event: '⛩️', boss: '👑' };
const NODE_NAME = { battle: 'Battle', elite: 'Elite', rest: 'Rest site', treasure: 'Treasure', event: 'Shrine', boss: 'The Ashen King' };

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function bestScore() {
  try { return Number(localStorage.getItem('ember-deck-best') || 0); } catch { return 0; }
}

function saveBest() {
  try {
    if (score(run) > bestScore()) localStorage.setItem('ember-deck-best', String(score(run)));
  } catch { /* private mode */ }
}

function header() {
  const relics = run.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  return `<header class="top">
    <div class="logo">🔥 Ember Deck</div>
    <div class="stat">❤️ <b>${run.hp}</b>/${run.maxHp}</div>
    <div class="hpbar"><div style="width:${Math.max(0, (run.hp / run.maxHp) * 100)}%"></div></div>
    <div class="stat">🪙 <b>${run.gold}</b></div>
    <div class="stat">🗺️ Floor <b>${Math.max(1, run.floor + 1)}</b>/${FLOORS}</div>
    <div class="stat">🃏 Deck <b>${run.deck.length}</b></div>
    <div class="relics">${relics}</div>
    <div class="spacer"></div>
    <button id="deck-btn">View deck (D)</button>
    <button id="mute-btn">${isMuted() ? '🔇' : '🔊'}</button>
    <button id="new-btn">New run</button>
  </header>`;
}

function cardHtml(instance, opts = {}) {
  const def = cardDef(instance);
  const name = def.name + (instance.up ? '+' : '');
  return `<button class="card ${def.type} ${opts.selected ? 'selected' : ''}"
      data-card="${instance.uid}" ${opts.disabled ? 'disabled' : ''}>
    <span class="cost">${def.cost}</span>
    <div class="icon">${def.icon}</div>
    <div class="cname">${esc(name)}</div>
    <div class="ctype">${def.type}</div>
    <div class="ctext">${esc(cardText(def))}</div>
    <div class="rarity">${def.rarity}</div>
  </button>`;
}

function renderTitle() {
  const seed = params.get('seed') || '';
  app.innerHTML = `<div class="title-screen">
    <div class="flame">🔥</div>
    <h1>Ember Deck</h1>
    <p>Carry your lantern through the Ashen Deep. Build a deck of embers,
    choose your path across a branching map of battles, elites, rest sites
    and treasure — and face the Ashen King on floor ${FLOORS}.</p>
    <button class="primary" id="start-btn" style="font-size:22px;padding:14px 38px">▶ Begin the climb</button>
    <div class="seed-row">
      <label>Seed <input type="text" id="seed-input" value="${esc(seed)}" placeholder="any word — same seed, same run"></label>
      <span>Best score: <b>${bestScore()}</b></span>
    </div>
    <p style="font-size:15px">Mouse or touch to play cards · keys 1–9 play a card · E ends the turn · D views your deck</p>
  </div>`;
  document.getElementById('start-btn').onclick = () => {
    const value = document.getElementById('seed-input').value.trim()
      || `run-${Math.floor(Math.random() * 1e9)}`;
    startRun(value);
  };
}

function startRun(seed) {
  run = createRun(seed);
  selectedUid = null;
  upgradeMode = false;
  sfx.click();
  render();
}

function renderMap() {
  const available = new Set(availableNodes(run).map((n) => n.id));
  const W = 1100; const H = 640;
  const pos = (n) => ({ x: n.x * W, y: H - 44 - (n.floor / (FLOORS - 1)) * (H - 92) });
  let lines = '';
  for (const floor of run.map) for (const n of floor) {
    for (const nextId of n.next) {
      const target = run.map.flat().find((m) => m.id === nextId);
      const a = pos(n); const b = pos(target);
      const hot = available.has(nextId) && run.currentNode === n.id;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${hot ? '#ffd166' : '#5a3a4a'}" stroke-width="${hot ? 3 : 2}" stroke-dasharray="5 5"/>`;
    }
  }
  let nodes = '';
  for (const floor of run.map) for (const n of floor) {
    const p = pos(n);
    const cls = ['node', n.done ? 'done' : '', available.has(n.id) ? 'available' : '', run.currentNode === n.id ? 'current' : ''].join(' ');
    nodes += `<button class="${cls}" data-node="${n.id}" ${available.has(n.id) ? '' : 'disabled'}
      style="left:${(p.x / W) * 100}%;top:${(p.y / H) * 100}%"
      title="Floor ${n.floor + 1}: ${NODE_NAME[n.type]}">${NODE_ICON[n.type]}</button>`;
  }
  app.innerHTML = `${header()}
    <h1 class="screen-title">🗺️ The Ashen Deep</h1>
    <div class="subtitle">Choose a glowing room. Seed <b>${esc(run.seed)}</b> — the same seed always grows the same map.</div>
    <div class="map-wrap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
    <div class="legend"><span>⚔️ Battle</span><span>💀 Elite (relic!)</span><span>🏕️ Rest / upgrade</span><span>🎁 Treasure</span><span>⛩️ Shrine</span><span>👑 Boss</span></div>
    ${logHtml()}`;
  app.querySelectorAll('[data-node]').forEach((el) => {
    el.onclick = () => { sfx.click(); enterNode(run, el.dataset.node); render(); };
  });
  bindHeader();
}

function badges(e) {
  const out = [];
  if (e.block) out.push(`<span class="badge">🛡️ ${e.block}</span>`);
  if (e.burn) out.push(`<span class="badge">🔥 ${e.burn}</span>`);
  if (e.weak) out.push(`<span class="badge">🌫️ Weak ${e.weak}</span>`);
  if (e.vuln) out.push(`<span class="badge">🎯 Vuln ${e.vuln}</span>`);
  if (e.strength) out.push(`<span class="badge">💪 ${e.strength}</span>`);
  return out.join('');
}

function logHtml() {
  const last = run.log[run.log.length - 1];
  return last ? `<div class="log">${esc(last)}</div>` : '';
}

function renderCombat() {
  const c = run.combat;
  const selected = c.hand.find((x) => x.uid === selectedUid);
  const needsTarget = selected && cardDef(selected).target === 'enemy' && livingEnemies(run).length > 1;
  const enemies = c.enemies.map((e) => `
    <div class="enemy ${e.defId === 'ashen-king' ? 'boss' : ''} ${e.hp <= 0 ? 'dead' : ''} ${needsTarget && e.hp > 0 ? 'targetable' : ''}" data-enemy="${e.uid}">
      ${e.hp > 0 ? `<div class="intent" title="Intent: what it does next">${intentText(e)}</div>` : '<div class="intent">💀</div>'}
      <div class="figure">${e.icon}</div>
      <div class="name">${esc(e.name)}${e.enraged ? ' 😡' : ''}</div>
      <div class="ehp"><div style="width:${Math.max(0, (e.hp / e.maxHp) * 100)}%"></div><span>${Math.max(0, e.hp)} / ${e.maxHp} HP</span></div>
      <div class="badges">${badges(e)}</div>
    </div>`).join('');
  const playerBadges = [
    c.playerBlock ? `<span class="badge">🛡️ ${c.playerBlock} Block</span>` : '',
    c.strength ? `<span class="badge">💪 ${c.strength} Strength</span>` : '',
    c.playerBurn ? `<span class="badge">🔥 ${c.playerBurn} Burn</span>` : '',
    c.playerWeak ? `<span class="badge">🌫️ Weak ${c.playerWeak}</span>` : '',
    c.playerVuln ? `<span class="badge">🎯 Vuln ${c.playerVuln}</span>` : '',
  ].join('');
  const hand = c.hand.map((inst) => cardHtml(inst, {
    selected: inst.uid === selectedUid,
    disabled: cardDef(inst).cost > c.energy,
  })).join('');
  app.innerHTML = `${header()}
    <div class="arena">
      <div class="hero">
        <div class="figure">🧙</div>
        <div class="name">Lantern Bearer</div>
        <div class="ehp"><div style="width:${(run.hp / run.maxHp) * 100}%"></div><span>${run.hp} / ${run.maxHp} HP</span></div>
        <div class="badges">${playerBadges}</div>
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="hint">${needsTarget ? '🎯 Choose a target…' : `Turn ${c.turn} — play cards, then end your turn. Enemies telegraph their intent above their heads.`}</div>
    <div class="combat-bar">
      <span class="energy">⚡ Energy ${c.energy} / ${c.maxEnergy}</span>
      <span class="pile">🃏 Draw pile ${c.drawPile.length} · Discard ${c.discard.length} · Exhaust ${c.exhaust.length}</span>
      <button class="primary" id="end-turn">End turn (E) ⏭️</button>
    </div>
    <div class="hand">${hand || '<p class="subtitle">No cards in hand.</p>'}</div>
    ${logHtml()}`;
  app.querySelectorAll('[data-card]').forEach((el) => {
    el.onclick = () => onCardClick(Number(el.dataset.card));
  });
  app.querySelectorAll('[data-enemy]').forEach((el) => {
    el.onclick = () => {
      if (selectedUid != null) {
        if (playCard(run, selectedUid, el.dataset.enemy)) { afterPlay(); }
      }
    };
  });
  document.getElementById('end-turn').onclick = () => {
    selectedUid = null;
    endTurn(run);
    sfx.hurt();
    render();
  };
  bindHeader();
  showFloaters();
}

function showFloaters() {
  const c = run.combat;
  if (!c) return;
  for (const ev of c.events.splice(0)) {
    if (ev.type === 'hit' || ev.type === 'burn') {
      const el = app.querySelector(`[data-enemy="${ev.uid}"]`);
      if (el) addFloater(el, `-${ev.amount}`, ev.type === 'burn' ? '#ff8c42' : '#ffd166');
    } else if (ev.type === 'playerHit' && ev.amount > 0) {
      const el = app.querySelector('.hero');
      if (el) addFloater(el, `-${ev.amount}`, '#ef476f');
    }
  }
}

function addFloater(parent, text, color) {
  const f = document.createElement('div');
  f.className = 'floater';
  f.textContent = text;
  f.style.color = color;
  parent.style.position = 'relative';
  parent.appendChild(f);
  setTimeout(() => f.remove(), 1050);
}

function onCardClick(uid) {
  const c = run.combat;
  const inst = c.hand.find((x) => x.uid === uid);
  if (!inst) return;
  const def = cardDef(inst);
  if (def.target === 'enemy' && livingEnemies(run).length > 1 && selectedUid !== uid) {
    selectedUid = uid;
    sfx.click();
    render();
    return;
  }
  selectedUid = null;
  if (playCard(run, uid)) afterPlay();
}

function afterPlay() {
  selectedUid = null;
  sfx.play();
  if (run.screen === 'reward' || run.screen === 'victory') sfx.reward();
  render();
}

function renderReward() {
  const r = run.reward;
  const relic = r.relic ? RELIC_BY_ID[r.relic] : null;
  app.innerHTML = `${header()}
    <h1 class="screen-title">🏆 Victory!</h1>
    <div class="subtitle">You gain 🪙 ${r.gold} gold.${relic ? ` Relic found: ${relic.icon} <b>${esc(relic.name)}</b> — ${esc(relic.text)}` : ''}</div>
    <div class="subtitle" style="font-size:20px;color:var(--ink)">Choose a card to add to your deck:</div>
    <div class="choices">${r.choices.map((ch) => cardHtml({ uid: ch.id, id: ch.id, up: false })).join('')}</div>
    <div class="choices"><button id="skip-btn">Skip — keep the deck lean</button></div>`;
  app.querySelectorAll('[data-card]').forEach((el) => {
    el.onclick = () => { sfx.reward(); chooseReward(run, el.dataset.card); render(); };
  });
  document.getElementById('skip-btn').onclick = () => { chooseReward(run, null); render(); };
  bindHeader();
}

function renderRest() {
  const upgradeable = run.deck.filter((c) => !c.up);
  app.innerHTML = `${header()}
    <h1 class="screen-title">🏕️ Rest Site</h1>
    <div class="subtitle">The lantern gutters low. Rest, or hone a card for the climb ahead.</div>
    <div class="choices">
      <button class="primary" id="heal-btn" style="font-size:19px">😴 Rest — heal ${Math.round(run.maxHp * 0.35)} HP</button>
      <button id="upgrade-btn" style="font-size:19px" ${upgradeable.length ? '' : 'disabled'}>🔨 Upgrade a card</button>
    </div>
    ${upgradeMode ? `<div class="subtitle" style="margin-top:20px">Choose a card to upgrade:</div>
      <div class="deck-grid">${upgradeable.map((c) => cardHtml(c)).join('')}</div>` : ''}
    ${logHtml()}`;
  document.getElementById('heal-btn').onclick = () => { sfx.reward(); restHeal(run); upgradeMode = false; render(); };
  const up = document.getElementById('upgrade-btn');
  if (up) up.onclick = () => { upgradeMode = true; render(); };
  if (upgradeMode) {
    app.querySelectorAll('[data-card]').forEach((el) => {
      el.onclick = () => { sfx.reward(); restUpgrade(run, Number(el.dataset.card)); upgradeMode = false; render(); };
    });
  }
  bindHeader();
}

function renderTreasure() {
  const t = run.treasure;
  const relic = t.relic ? RELIC_BY_ID[t.relic] : null;
  app.innerHTML = `${header()}
    <div class="panel">
      <div class="big-icon">🎁</div>
      <h1 class="screen-title">Treasure!</h1>
      <p>Inside the ash-crusted chest: 🪙 <b>${t.gold} gold</b>${relic ? ` and ${relic.icon} <b>${esc(relic.name)}</b> — ${esc(relic.text)}` : ''}.</p>
      <div class="choices"><button class="primary" id="claim-btn" style="font-size:19px">Take it all</button></div>
    </div>`;
  document.getElementById('claim-btn').onclick = () => { sfx.reward(); claimTreasure(run); render(); };
  bindHeader();
}

function renderEnd(victory) {
  saveBest();
  const s = run.stats;
  app.innerHTML = `${header()}
    <div class="panel">
      <div class="big-icon">${victory ? '👑' : '💀'}</div>
      <h1 class="screen-title">${victory ? 'The Ashen King Falls!' : 'The Lantern Goes Out'}</h1>
      <p>${victory
        ? 'Dawn breaks over the Ashen Deep. Your deck of embers becomes legend.'
        : `You fell on floor ${run.floor + 1}. The Deep keeps your cards — this time.`}</p>
      <p style="margin-top:16px">Score <b style="color:var(--gold);font-size:26px">${score(run)}</b> · Best ${bestScore()}<br>
      Battles won ${s.battles} · Elites slain ${s.elites} · Cards played ${s.cardsPlayed}<br>
      Damage dealt ${s.damageDealt} · Gold earned ${s.goldEarned} · Deck ${run.deck.length} cards · Seed ${esc(run.seed)}</p>
      <div class="choices"><button class="primary" id="again-btn" style="font-size:19px">🔥 New run</button></div>
    </div>`;
  document.getElementById('again-btn').onclick = () => { run = null; render(); };
  bindHeader();
  if (victory) sfx.victory(); else sfx.defeat();
}

function bindHeader() {
  const deck = document.getElementById('deck-btn');
  if (deck) deck.onclick = () => { showDeck = true; render(); };
  const mute = document.getElementById('mute-btn');
  if (mute) mute.onclick = () => { setMuted(!isMuted()); render(); };
  const fresh = document.getElementById('new-btn');
  if (fresh) fresh.onclick = () => { run = null; showDeck = false; render(); };
}

function deckModal() {
  const sorted = run.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost || a.id.localeCompare(b.id));
  return `<div class="modal-back" id="modal-back"><div class="modal">
    <h1 class="screen-title">🃏 Your Deck (${run.deck.length})</h1>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c, { disabled: true })).join('')}</div>
    <div class="choices"><button class="primary" id="close-deck">Close (Esc)</button></div>
  </div></div>`;
}

function render() {
  if (!run) { renderTitle(); return; }
  if (run.screen === 'map') renderMap();
  else if (run.screen === 'combat') renderCombat();
  else if (run.screen === 'reward') renderReward();
  else if (run.screen === 'rest') renderRest();
  else if (run.screen === 'treasure') renderTreasure();
  else if (run.screen === 'victory') renderEnd(true);
  else if (run.screen === 'defeat') renderEnd(false);
  if (showDeck) {
    app.insertAdjacentHTML('beforeend', deckModal());
    document.getElementById('close-deck').onclick = () => { showDeck = false; render(); };
    document.getElementById('modal-back').onclick = (e) => {
      if (e.target.id === 'modal-back') { showDeck = false; render(); }
    };
  }
}

document.addEventListener('keydown', (e) => {
  if (!run) return;
  if (e.key === 'Escape') { showDeck = false; selectedUid = null; render(); return; }
  if (e.key.toLowerCase() === 'd') { showDeck = !showDeck; render(); return; }
  if (run.screen === 'combat' && !showDeck) {
    if (e.key.toLowerCase() === 'e' || e.key === 'Enter') {
      selectedUid = null; endTurn(run); render(); return;
    }
    const n = Number(e.key);
    if (n >= 1 && n <= 9) {
      const inst = run.combat.hand[n - 1];
      if (inst && cardDef(inst).cost <= run.combat.energy) onCardClick(inst.uid);
    }
  }
  if (run.screen === 'map' && e.key === 'Enter') {
    const first = availableNodes(run)[0];
    if (first) { enterNode(run, first.id); render(); }
  }
});

// Screenshot staging: ?shot=combat|map|reward|boss&seed=N renders a real
// game state deterministically for the entry screenshots.
function stageShot(kind, seed) {
  run = createRun(seed || 'ember-deck');
  if (kind === 'map') {
    // Walk a few floors so the map shows progress and branching.
    for (let i = 0; i < 4 && run.screen === 'map'; i++) {
      const options = availableNodes(run);
      const pick = options.find((n) => n.type === 'battle') || options[0];
      enterNode(run, pick.id);
      if (run.screen === 'combat') {
        run.combat.enemies.forEach((e) => { e.hp = 0; });
        // Resolve through the normal reward path, then take a card.
        checkCombatEnd(run);
        if (run.screen === 'reward') chooseReward(run, run.reward.choices[0].id);
      } else if (run.screen === 'rest') restHeal(run);
      else if (run.screen === 'treasure') claimTreasure(run);
    }
    run.screen = 'map';
  } else if (kind === 'boss') {
    run.floor = FLOORS - 1;
    run.currentNode = run.map[FLOORS - 2][0].id;
    run.deck.push({ uid: 9001, id: 'phoenix-strike', up: true }, { uid: 9002, id: 'inferno', up: false }, { uid: 9003, id: 'rally', up: false });
    run.relics.push('lantern', 'war-drum', 'phoenix-feather');
    enterNode(run, run.map[FLOORS - 1][0].id);
    run.combat.enemies[0].hp = 74;
    run.combat.enemies[0].burn = 4;
    run.combat.playerBlock = 11;
    run.combat.strength = 3;
  } else if (kind === 'reward') {
    run.floor = 5;
    run.currentNode = run.map[5][0].id;
    enterNode(run, availableNodes(run)[0].id);
    if (run.screen !== 'combat') { run.screen = 'map'; enterNode(run, availableNodes(run)[0].id); }
    run.combat.enemies.forEach((e) => { e.hp = 0; });
    checkCombatEnd(run);
  } else { // combat
    run.deck.push(
      { uid: 9101, id: 'fireball', up: false }, { uid: 9102, id: 'flurry', up: true },
      { uid: 9103, id: 'rally', up: false }, { uid: 9104, id: 'firestorm', up: false },
      { uid: 9105, id: 'second-wind', up: false },
    );
    run.floor = 3;
    enterNode(run, availableNodes(run)[0].id);
    if (run.screen !== 'combat') {
      run.screen = 'map';
      const battle = availableNodes(run).find((n) => n.type === 'battle') || availableNodes(run)[0];
      enterNode(run, battle.id);
    }
    if (run.combat) {
      // Stage a mid-run fight: three enemies with intents and statuses.
      const defs = ['ember-imp', 'ash-witch', 'magma-hound']
        .map((id) => ENEMIES.find((e) => e.id === id));
      run.combat.enemies = defs.map((def, i) => ({
        uid: `e${i}`, defId: def.id, name: def.name, icon: def.icon,
        hp: def.hp[1] - i * 3, maxHp: def.hp[1], block: i === 2 ? 6 : 0,
        burn: i === 0 ? 3 : 0, weak: 0, vuln: i === 1 ? 2 : 0, strength: 0,
        moves: def.moves, moveIndex: i % def.moves.length, enraged: false,
      }));
      run.floor = 6;
      run.hp = 63;
      run.gold = 128;
      run.relics.push('lantern', 'ember-heart');
      run.combat.playerBlock = 8;
      run.combat.strength = 1;
      run.log.push('Battle on floor 7 — the witch is exposed, burn her down.');
    }
  }
  render();
}

const shot = params.get('shot');
if (shot) stageShot(shot, params.get('seed') || 'ember-deck');
else render();
