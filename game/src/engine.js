// Ember Deck engine: pure run and combat logic, no DOM.
// The UI renders state and forwards clicks; tests drive this headlessly.

import { Rng } from './random.js';
import { CARDS, ENEMIES, RELICS, cardDef, starterDeck } from './data.js';

export const FLOORS = 13;
let uidCounter = 1;

export function makeCard(id, up = false) {
  return { uid: uidCounter++, id, up };
}

export function createRun(seed) {
  const rng = new Rng(seed);
  const run = {
    seed: String(seed),
    rng,
    screen: 'map', // map | combat | reward | rest | treasure | victory | defeat
    hp: 85,
    maxHp: 85,
    gold: 40,
    deck: starterDeck().map((id) => makeCard(id)),
    relics: [],
    floor: -1,
    currentNode: null,
    map: generateMap(rng),
    combat: null,
    reward: null,
    treasure: null,
    stats: { battles: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 },
    featherUsed: false,
    log: [],
  };
  return run;
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    let width;
    if (f === 0) width = 3;
    else if (f === FLOORS - 1) width = 1;
    else if (f === FLOORS - 2) width = 2;
    else width = rng.int(2, 4);
    const nodes = [];
    for (let i = 0; i < width; i++) {
      let type = 'battle';
      if (f === FLOORS - 1) type = 'boss';
      else if (f === FLOORS - 2) type = 'rest';
      else if (f > 0) {
        type = rng.weighted([
          ['battle', 52], ['elite', f >= 3 ? 13 : 0], ['rest', 14],
          ['treasure', 9], ['event', 12],
        ]);
      }
      nodes.push({
        id: `f${f}n${i}`, floor: f, index: i, type,
        x: 0.5 + (i - (width - 1) / 2) * 0.21 + rng.next() * 0.03 - 0.015,
        next: [], done: false,
      });
    }
    floors.push(nodes);
  }
  // Link each node to 1-2 nodes on the next floor, then guarantee every
  // next-floor node has at least one incoming edge.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f];
    const nxt = floors[f + 1];
    for (const node of cur) {
      const nearest = nxt
        .map((n) => ({ n, d: Math.abs(n.x - node.x) }))
        .sort((a, b) => a.d - b.d);
      node.next.push(nearest[0].n.id);
      if (nearest[1] && rng.chance(0.45)) node.next.push(nearest[1].n.id);
    }
    for (const n of nxt) {
      if (!cur.some((c) => c.next.includes(n.id))) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - n.x) - Math.abs(b.x - n.x))[0];
        nearest.next.push(n.id);
      }
    }
    for (const node of cur) node.next = [...new Set(node.next)];
  }
  return floors;
}

export function nodeById(run, id) {
  for (const floor of run.map) for (const n of floor) if (n.id === id) return n;
  return null;
}

export function availableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const cur = nodeById(run, run.currentNode);
  return cur.next.map((id) => nodeById(run, id)).filter(Boolean);
}

export function hasRelic(run, id) {
  return run.relics.includes(id);
}

export function gainRelic(run, id) {
  if (hasRelic(run, id)) return false;
  run.relics.push(id);
  if (id === 'iron-bark') { run.maxHp += 12; run.hp += 12; }
  return true;
}

function randomRelic(run) {
  const pool = RELICS.filter((r) => !hasRelic(run, r.id));
  return pool.length ? run.rng.pick(pool).id : null;
}

export function enterNode(run, nodeId) {
  const node = nodeById(run, nodeId);
  if (!node || !availableNodes(run).some((n) => n.id === nodeId)) return false;
  run.currentNode = nodeId;
  run.floor = node.floor;
  node.done = true;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'treasure') {
    const gold = run.rng.int(35, 70);
    run.treasure = { gold, relic: randomRelic(run), claimed: false };
    run.screen = 'treasure';
  } else if (node.type === 'event') {
    // A shrine in the ash: a small gamble, resolved immediately.
    const roll = run.rng.next();
    if (roll < 0.4) { run.hp = Math.min(run.maxHp, run.hp + 15); run.log.push('The shrine mends you for 15 HP.'); }
    else if (roll < 0.75) { addGold(run, 50); run.log.push('You pry 50 gold from the shrine.'); }
    else { run.hp = Math.max(1, run.hp - 8); const c = run.rng.pick(CARDS.filter((x) => x.rarity === 'uncommon')); run.deck.push(makeCard(c.id)); run.log.push(`The shrine burns you for 8 HP but teaches you ${c.name}.`); }
    run.screen = 'map';
  }
  return true;
}

export function addGold(run, amount) {
  const total = hasRelic(run, 'golden-flame') ? Math.round(amount * 1.4) : amount;
  run.gold += total;
  run.stats.goldEarned += total;
  return total;
}

function pickEnemies(run, kind) {
  const floor = run.floor;
  const tier = (t) => ENEMIES.filter((e) => e.tier === t);
  if (kind === 'boss') return [ENEMIES.find((e) => e.tier === 'boss')];
  if (kind === 'elite') {
    const elite = run.rng.pick(tier('elite'));
    return run.rng.chance(0.4) ? [elite, run.rng.pick(tier(1))] : [elite];
  }
  const pool = floor < 4 ? tier(1) : [...tier(1), ...tier(2)];
  const count = floor < 5 ? run.rng.int(1, 2) : run.rng.int(2, 3);
  const out = [];
  for (let i = 0; i < count; i++) out.push(run.rng.pick(pool));
  return out;
}

export function startCombat(run, kind) {
  const enemies = pickEnemies(run, kind).map((def, i) => {
    const scale = kind === 'boss' ? 1 : 1 + run.floor * 0.038;
    const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * scale);
    return {
      uid: `e${i}`, defId: def.id, name: def.name, icon: def.icon,
      hp, maxHp: hp, block: 0, burn: 0, weak: 0, vuln: 0, strength: 0,
      moves: def.moves, moveIndex: run.rng.int(0, def.moves.length - 1),
      enraged: false,
    };
  });
  run.combat = {
    kind,
    turn: 1,
    energy: 3,
    maxEnergy: 3,
    drawPile: run.rng.shuffle(run.deck.map((c) => ({ ...c }))),
    hand: [],
    discard: [],
    exhaust: [],
    enemies,
    playerBlock: hasRelic(run, 'lantern') ? 6 : 0,
    playerBurn: 0, playerWeak: 0, playerVuln: 0,
    strength: hasRelic(run, 'war-drum') ? 1 : 0,
    firstAttackDone: false,
    events: [],
  };
  if (hasRelic(run, 'deep-pockets')) run.combat.energy += 1;
  drawCards(run, 5 + (hasRelic(run, 'swift-boots') ? 1 : 0));
  run.screen = 'combat';
  run.log.push(kind === 'boss' ? 'The Ashen King rises.' : `Battle on floor ${run.floor + 1}.`);
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function intentOf(enemy) {
  return enemy.moves[enemy.moveIndex % enemy.moves.length];
}

export function intentText(enemy) {
  const m = intentOf(enemy);
  const dmg = m.dmg ? Math.max(0, Math.floor((m.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1))) : 0;
  switch (m.kind) {
    case 'attack': return `⚔️ ${dmg}${m.hits > 1 ? `×${m.hits}` : ''}`;
    case 'block': return `🛡️ ${m.amount}`;
    case 'buff': return `💪 +${m.strength}`;
    case 'debuff': return '🌫️ Hex';
    case 'burn': return `🔥 ${m.amount}`;
    default: return '?';
  }
}

function damageEnemy(run, enemy, raw) {
  const c = run.combat;
  let amount = raw + c.strength;
  if (c.playerWeak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.vuln > 0) amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  c.events.push({ type: 'hit', uid: enemy.uid, amount: dealt, blocked });
  if (enemy.defId === 'ashen-king' && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.strength += 3;
    c.events.push({ type: 'enrage', uid: enemy.uid });
    run.log.push('The Ashen King enrages! +3 Strength.');
  }
  return dealt;
}

function damagePlayer(run, raw, source) {
  const c = run.combat;
  let amount = raw;
  if (source && source.weak > 0) amount = Math.floor(amount * 0.75);
  if (c.playerVuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(c.playerBlock, amount);
  c.playerBlock -= blocked;
  const dealt = amount - blocked;
  run.hp -= dealt;
  c.events.push({ type: 'playerHit', amount: dealt, blocked });
  return dealt;
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => e.hp > 0);
}

export function canPlay(run, instance) {
  if (!run.combat || run.screen !== 'combat') return false;
  return cardDef(instance).cost <= run.combat.energy;
}

export function playCard(run, uid, targetUid = null) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return false;
  const idx = c.hand.findIndex((x) => x.uid === uid);
  if (idx < 0) return false;
  const instance = c.hand[idx];
  const def = cardDef(instance);
  if (def.cost > c.energy) return false;
  const living = livingEnemies(run);
  let target = null;
  if (def.target === 'enemy') {
    target = living.find((e) => e.uid === targetUid) || (living.length === 1 ? living[0] : null);
    if (!target) return false;
  }
  c.energy -= def.cost;
  c.hand.splice(idx, 1);
  run.stats.cardsPlayed++;
  c.events.push({ type: 'play', name: def.name, icon: def.icon });

  if (def.type === 'attack' && !c.firstAttackDone) {
    c.firstAttackDone = true;
    if (hasRelic(run, 'spark-charm')) {
      const t = target || living[0];
      if (t) t.burn += 2;
    }
  }
  const targets = def.target === 'all' ? living : target ? [target] : [];
  if (def.dmg) {
    for (const t of targets) for (let h = 0; h < (def.hits || 1); h++) if (t.hp > 0) damageEnemy(run, t, def.dmg);
  }
  if (def.burn) for (const t of targets) if (t.hp > 0) t.burn += def.burn;
  if (def.burnAll) for (const t of living) t.burn += def.burnAll;
  if (def.weak && target) target.weak += def.weak;
  if (def.vuln && target) target.vuln += def.vuln;
  if (def.block) c.playerBlock += def.block;
  if (def.strength) c.strength += def.strength;
  if (def.energy) c.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.selfDmg) run.hp -= def.selfDmg;
  if (def.draw) drawCards(run, def.draw);

  if (def.exhaust || def.type === 'power') c.exhaust.push(instance);
  else c.discard.push(instance);

  checkCombatEnd(run);
  return true;
}

function tickStatuses(run) {
  const c = run.combat;
  for (const e of c.enemies) {
    if (e.hp > 0 && e.burn > 0) {
      e.hp -= e.burn;
      c.events.push({ type: 'burn', uid: e.uid, amount: e.burn });
      e.burn = Math.max(0, e.burn - 1);
    }
    if (e.weak > 0) e.weak--;
    if (e.vuln > 0) e.vuln--;
  }
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || run.screen !== 'combat') return;
  run.stats.turns++;
  c.discard.push(...c.hand);
  c.hand = [];

  // Enemies act on their telegraphed intent.
  for (const e of livingEnemies(run)) {
    const m = intentOf(e);
    e.moveIndex++;
    if (m.kind === 'attack') {
      for (let h = 0; h < (m.hits || 1); h++) damagePlayer(run, m.dmg + e.strength, e);
    } else if (m.kind === 'block') e.block += m.amount;
    else if (m.kind === 'buff') e.strength += m.strength;
    else if (m.kind === 'debuff') { c.playerWeak += m.weak || 0; c.playerVuln += m.vuln || 0; }
    else if (m.kind === 'burn') c.playerBurn += m.amount;
    if (run.hp <= 0) break;
  }

  if (run.hp <= 0) { checkCombatEnd(run); return; }

  // Burn ticks, then the new player turn begins.
  tickStatuses(run);
  if (c.playerBurn > 0) {
    run.hp -= c.playerBurn;
    c.events.push({ type: 'playerBurn', amount: c.playerBurn });
    c.playerBurn = Math.max(0, c.playerBurn - 1);
  }
  if (c.playerWeak > 0) c.playerWeak--;
  if (c.playerVuln > 0) c.playerVuln--;
  if (checkCombatEnd(run)) return;

  c.turn++;
  c.playerBlock = 0;
  c.energy = c.maxEnergy;
  drawCards(run, 5);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c) return false;
  if (run.hp <= 0) {
    if (hasRelic(run, 'phoenix-feather') && !run.featherUsed) {
      run.featherUsed = true;
      run.hp = 10;
      run.log.push('The Phoenix Feather burns — you rise at 10 HP!');
      c.events.push({ type: 'feather' });
      return false;
    }
    run.hp = 0;
    run.screen = 'defeat';
    return true;
  }
  if (livingEnemies(run).length === 0) {
    run.stats.battles++;
    if (c.kind === 'elite') run.stats.elites++;
    if (hasRelic(run, 'ember-heart')) run.hp = Math.min(run.maxHp, run.hp + 4);
    if (c.kind === 'boss') {
      run.screen = 'victory';
      return true;
    }
    const gold = addGold(run, c.kind === 'elite' ? run.rng.int(45, 70) : run.rng.int(18, 35));
    const pool = CARDS.filter((x) => x.rarity !== 'starter');
    const choices = [];
    while (choices.length < 3) {
      const rarity = run.rng.weighted([['common', 58], ['uncommon', 32], ['rare', 10 + run.floor]]);
      const card = run.rng.pick(pool.filter((x) => x.rarity === rarity));
      if (!choices.some((x) => x.id === card.id)) choices.push({ id: card.id });
    }
    run.reward = { gold, choices, relic: c.kind === 'elite' ? randomRelic(run) : null };
    if (run.reward.relic) gainRelic(run, run.reward.relic);
    run.screen = 'reward';
    return true;
  }
  return false;
}

export function chooseReward(run, cardId) {
  if (run.screen !== 'reward') return;
  if (cardId) run.deck.push(makeCard(cardId));
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}

export function restHeal(run) {
  if (run.screen !== 'rest') return;
  run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.35));
  run.screen = 'map';
}

export function restUpgrade(run, uid) {
  if (run.screen !== 'rest') return false;
  const card = run.deck.find((c) => c.uid === uid && !c.up);
  if (!card) return false;
  card.up = true;
  run.screen = 'map';
  return true;
}

export function claimTreasure(run) {
  if (run.screen !== 'treasure' || !run.treasure || run.treasure.claimed) return;
  run.treasure.claimed = true;
  addGold(run, run.treasure.gold);
  if (run.treasure.relic) gainRelic(run, run.treasure.relic);
  run.screen = 'map';
}

export function score(run) {
  return Math.max(0,
    (run.floor + 1) * 100 +
    run.stats.battles * 60 +
    run.stats.elites * 150 +
    run.gold +
    run.hp * 2 +
    (run.screen === 'victory' ? 1000 : 0));
}
