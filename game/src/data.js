// Ember Deck content: cards, enemies and relics.
// Cards are plain data; engine.js interprets the effect fields:
// dmg, hits, block, draw, energy, burn, weak, vuln, strength, heal,
// exhaust (card leaves the fight), selfDmg. `up` overrides fields when
// the card is upgraded at a rest site.

export const CARDS = [
  { id: 'strike', name: 'Ember Strike', cost: 1, type: 'attack', target: 'enemy', rarity: 'starter', icon: '🗡️', dmg: 6, up: { dmg: 9 } },
  { id: 'guard', name: 'Ashen Guard', cost: 1, type: 'skill', target: 'self', rarity: 'starter', icon: '🛡️', block: 5, up: { block: 8 } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', target: 'self', rarity: 'starter', icon: '✨', draw: 1, up: { draw: 2 } },
  { id: 'cleave', name: 'Cinder Cleave', cost: 1, type: 'attack', target: 'all', rarity: 'common', icon: '🌋', dmg: 4, up: { dmg: 6 } },
  { id: 'jab', name: 'Spark Jab', cost: 0, type: 'attack', target: 'enemy', rarity: 'common', icon: '⚡', dmg: 3, up: { dmg: 5 } },
  { id: 'wall', name: 'Stone Wall', cost: 2, type: 'skill', target: 'self', rarity: 'common', icon: '🧱', block: 12, up: { block: 16 } },
  { id: 'ignite', name: 'Ignite', cost: 1, type: 'skill', target: 'enemy', rarity: 'common', icon: '🔥', burn: 3, up: { burn: 5 } },
  { id: 'expose', name: 'Expose', cost: 1, type: 'skill', target: 'enemy', rarity: 'common', icon: '🎯', vuln: 2, up: { vuln: 3 } },
  { id: 'sap', name: 'Sap Strength', cost: 1, type: 'skill', target: 'enemy', rarity: 'common', icon: '🌫️', weak: 2, dmg: 2, up: { weak: 3, dmg: 4 } },
  { id: 'flurry', name: 'Flurry of Sparks', cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '💥', dmg: 3, hits: 2, up: { dmg: 4 } },
  { id: 'meditate', name: 'Meditate', cost: 1, type: 'skill', target: 'self', rarity: 'common', icon: '🧘', draw: 2, up: { draw: 3 } },
  { id: 'second-wind', name: 'Second Wind', cost: 1, type: 'skill', target: 'self', rarity: 'common', icon: '🍃', block: 6, draw: 1, up: { block: 9 } },
  { id: 'heavy-blow', name: 'Heavy Blow', cost: 2, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '🔨', dmg: 14, up: { dmg: 19 } },
  { id: 'fireball', name: 'Fireball', cost: 2, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '☄️', dmg: 10, burn: 2, up: { dmg: 14, burn: 3 } },
  { id: 'firestorm', name: 'Firestorm', cost: 2, type: 'attack', target: 'all', rarity: 'uncommon', icon: '🌪️', dmg: 7, burn: 1, up: { dmg: 10 } },
  { id: 'rally', name: 'Rally', cost: 1, type: 'power', target: 'self', rarity: 'uncommon', icon: '💪', strength: 2, up: { strength: 3 } },
  { id: 'iron-skin', name: 'Iron Skin', cost: 1, type: 'power', target: 'self', rarity: 'uncommon', icon: '⛓️', block: 4, strength: 1, up: { block: 7 } },
  { id: 'surge', name: 'Surge', cost: 0, type: 'skill', target: 'self', rarity: 'uncommon', icon: '🔋', energy: 1, exhaust: true, up: { energy: 2 } },
  { id: 'blood-pact', name: 'Blood Pact', cost: 0, type: 'skill', target: 'self', rarity: 'uncommon', icon: '🩸', selfDmg: 3, draw: 2, up: { draw: 3 } },
  { id: 'shatter', name: 'Shatter', cost: 2, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '💎', dmg: 8, vuln: 2, up: { dmg: 11, vuln: 3 } },
  { id: 'barrier', name: 'Flame Barrier', cost: 2, type: 'skill', target: 'self', rarity: 'uncommon', icon: '🔶', block: 10, burnAll: 2, up: { block: 14 } },
  { id: 'phoenix-strike', name: 'Phoenix Strike', cost: 3, type: 'attack', target: 'enemy', rarity: 'rare', icon: '🦅', dmg: 24, up: { dmg: 32 } },
  { id: 'inferno', name: 'Inferno', cost: 3, type: 'attack', target: 'all', rarity: 'rare', icon: '🌞', dmg: 12, burn: 3, up: { dmg: 16, burn: 4 } },
  { id: 'ascend', name: 'Ascend', cost: 2, type: 'power', target: 'self', rarity: 'rare', icon: '👑', strength: 3, draw: 1, up: { cost: 1 } },
  { id: 'rebirth', name: 'Rebirth', cost: 2, type: 'skill', target: 'self', rarity: 'rare', icon: '🌱', heal: 12, exhaust: true, up: { heal: 18 } },
  { id: 'meteor', name: 'Meteor Call', cost: 3, type: 'attack', target: 'all', rarity: 'rare', icon: '🌠', dmg: 18, up: { dmg: 24 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardDef(instance) {
  const base = CARD_BY_ID[instance.id];
  if (!instance.up) return base;
  return { ...base, ...base.up, upgraded: true };
}

export function cardText(def) {
  const parts = [];
  if (def.dmg) parts.push(`Deal ${def.dmg}${def.hits > 1 ? ` × ${def.hits}` : ''} damage${def.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (def.block) parts.push(`Gain ${def.block} Block.`);
  if (def.burn) parts.push(`Apply ${def.burn} Burn${def.target === 'all' ? ' to ALL' : ''}.`);
  if (def.burnAll) parts.push(`Apply ${def.burnAll} Burn to ALL enemies.`);
  if (def.weak) parts.push(`Apply ${def.weak} Weak.`);
  if (def.vuln) parts.push(`Apply ${def.vuln} Vulnerable.`);
  if (def.strength) parts.push(`Gain ${def.strength} Strength.`);
  if (def.draw) parts.push(`Draw ${def.draw} card${def.draw > 1 ? 's' : ''}.`);
  if (def.energy) parts.push(`Gain ${def.energy} Energy.`);
  if (def.heal) parts.push(`Heal ${def.heal} HP.`);
  if (def.selfDmg) parts.push(`Lose ${def.selfDmg} HP.`);
  if (def.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function starterDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'cleave'];
}

// Enemy moves cycle in order; intent is telegraphed to the player.
// kind: attack (dmg, hits), block, buff (strength), debuff (weak/vuln on player), burn (on player)
export const ENEMIES = [
  { id: 'ash-rat', name: 'Ash Rat', icon: '🐀', hp: [12, 15], tier: 1, moves: [{ kind: 'attack', dmg: 4 }, { kind: 'attack', dmg: 6 }] },
  { id: 'cinder-bat', name: 'Cinder Bat', icon: '🦇', hp: [10, 13], tier: 1, moves: [{ kind: 'attack', dmg: 3, hits: 2 }, { kind: 'attack', dmg: 5 }] },
  { id: 'soot-slime', name: 'Soot Slime', icon: '🫧', hp: [16, 21], tier: 1, moves: [{ kind: 'attack', dmg: 5 }, { kind: 'block', amount: 5 }, { kind: 'attack', dmg: 7 }] },
  { id: 'ember-imp', name: 'Ember Imp', icon: '👺', hp: [13, 16], tier: 1, moves: [{ kind: 'burn', amount: 2 }, { kind: 'attack', dmg: 6 }] },
  { id: 'coal-golem', name: 'Coal Golem', icon: '🗿', hp: [27, 34], tier: 2, moves: [{ kind: 'block', amount: 8 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 7 }] },
  { id: 'ash-witch', name: 'Ash Witch', icon: '🧙‍♀️', hp: [21, 26], tier: 2, moves: [{ kind: 'debuff', weak: 1, vuln: 1 }, { kind: 'attack', dmg: 7 }, { kind: 'burn', amount: 2 }] },
  { id: 'magma-hound', name: 'Magma Hound', icon: '🐺', hp: [22, 27], tier: 2, moves: [{ kind: 'attack', dmg: 4, hits: 2 }, { kind: 'buff', strength: 1 }, { kind: 'attack', dmg: 9 }] },
  { id: 'obsidian-knight', name: 'Obsidian Knight', icon: '♞', hp: [42, 49], tier: 'elite', moves: [{ kind: 'attack', dmg: 11 }, { kind: 'block', amount: 10 }, { kind: 'attack', dmg: 6, hits: 2 }] },
  { id: 'pyre-serpent', name: 'Pyre Serpent', icon: '🐍', hp: [38, 45], tier: 'elite', moves: [{ kind: 'burn', amount: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 12 }] },
  { id: 'ashen-king', name: 'The Ashen King', icon: '👑', hp: [115, 115], tier: 'boss', moves: [{ kind: 'attack', dmg: 13 }, { kind: 'debuff', weak: 1, vuln: 1 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'block', amount: 14 }] },
];

export const RELICS = [
  { id: 'lantern', name: 'Bright Lantern', icon: '🏮', text: 'Start each combat with 6 Block.' },
  { id: 'ember-heart', name: 'Ember Heart', icon: '❤️‍🔥', text: 'Heal 4 HP after each battle.' },
  { id: 'war-drum', name: 'War Drum', icon: '🥁', text: 'Start each combat with 1 Strength.' },
  { id: 'swift-boots', name: 'Swift Boots', icon: '🥾', text: 'Draw 1 extra card on turn 1.' },
  { id: 'golden-flame', name: 'Golden Flame', icon: '🪙', text: 'Gain 40% more gold.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', icon: '🪶', text: 'Once per run, survive death at 10 HP.' },
  { id: 'iron-bark', name: 'Iron Bark', icon: '🌳', text: '+12 max HP when gained.' },
  { id: 'spark-charm', name: 'Spark Charm', icon: '🔮', text: 'Your first attack each combat applies 2 Burn.' },
  { id: 'deep-pockets', name: 'Deep Pockets', icon: '🎒', text: 'Gain 1 Energy on turn 1 of each combat.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
