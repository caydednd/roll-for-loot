'use strict';

const test = require('node:test');
const assert = require('node:assert');

const { resolve, tierFor } = require('../src/outcome');
const { toItem } = require('../src/loot');
const { roll, parse, max } = require('../src/dice');

/** Ein Würfel, der immer die Mitte trifft - macht Mengen vorhersagbar. */
const halb = () => 0.5;

const teil = {
  id: 'schuppen', name: 'Schuppen', skill: 'sur',
  dc: 15, amount: '2w4', value: 50, use: 'Rüstung, Schild',
};

test('die Stufe hängt am Abstand zum SG', () => {
  assert.equal(tierFor(12).id, 'meisterhaft');
  assert.equal(tierFor(10).id, 'meisterhaft');
  assert.equal(tierFor(5).id, 'gut');
  assert.equal(tierFor(0).id, 'erfolg');
  assert.equal(tierFor(-1).id, 'fehlschlag');
  assert.equal(tierFor(-9).id, 'fehlschlag');
  assert.equal(tierFor(-10).id, 'verdorben');
});

test('ein knapper Erfolg bringt die Grundmenge zum Grundwert', () => {
  const r = resolve({ total: 15, die: 11, dc: 15, part: teil, rng: halb });
  assert.equal(r.tier, 'erfolg');
  assert.ok(r.geschafft);
  assert.equal(r.perItem, 50);
  assert.equal(r.value, r.perItem * r.amount);
});

test('wer weit übertrifft, bekommt mehr und besseres', () => {
  const knapp = resolve({ total: 15, die: 11, dc: 15, part: teil, rng: halb });
  const weit = resolve({ total: 25, die: 11, dc: 15, part: teil, rng: halb });
  assert.equal(weit.tier, 'meisterhaft');
  assert.equal(weit.quality, 'makellos');
  assert.ok(weit.amount > knapp.amount);
  assert.ok(weit.perItem > knapp.perItem);
});

test('ein Fehlschlag lässt das Stück für den Nächsten liegen', () => {
  const r = resolve({ total: 12, die: 8, dc: 15, part: teil, rng: halb });
  assert.equal(r.tier, 'fehlschlag');
  assert.equal(r.geschafft, false);
  assert.equal(r.amount, 0);
  assert.equal(r.retry, true);
});

test('wer weit danebenliegt, verdirbt das Stück', () => {
  const r = resolve({ total: 4, die: 2, dc: 15, part: teil, rng: halb });
  assert.equal(r.tier, 'verdorben');
  assert.equal(r.retry, false);
});

test('die 20 hebt eine Stufe, dreht einen Fehlschlag aber nicht um', () => {
  const gut = resolve({ total: 15, die: 20, dc: 15, part: teil, rng: halb });
  assert.equal(gut.tier, 'gut');
  assert.equal(gut.kritisch, 'hoch');

  // 20 auf dem Würfel, trotzdem zehn unter dem SG: kein Erfolg, aber auch
  // nicht verdorben.
  const schlecht = resolve({ total: 5, die: 20, dc: 25, part: teil, rng: halb });
  assert.equal(schlecht.tier, 'fehlschlag');
  assert.equal(schlecht.geschafft, false);
});

test('die 1 senkt eine Stufe, kann einen Erfolg aber nicht nehmen', () => {
  const patzer = resolve({ total: 14, die: 1, dc: 15, part: teil, rng: halb });
  assert.equal(patzer.tier, 'verdorben');

  // Eine 1 mit hohem Bonus, die den SG trotzdem schafft, bleibt ein Erfolg.
  const trotzdem = resolve({ total: 16, die: 1, dc: 15, part: teil, rng: halb });
  assert.equal(trotzdem.geschafft, true);
});

test('ein von Hand gesetztes Ergebnis ohne Augenzahl gilt nie als Patzer', () => {
  const r = resolve({ total: 14, dc: 15, part: teil, rng: halb });
  assert.equal(r.tier, 'fehlschlag');
  assert.equal(r.kritisch, null);
});

test('ein geglückter Wurf bringt nie null Stücke', () => {
  const mager = { ...teil, amount: '1w4-3' };
  for (let i = 0; i < 20; i++) {
    const r = resolve({ total: 15, die: 11, dc: 15, part: mager });
    assert.ok(r.amount >= 1, `Menge ${r.amount}`);
  }
});

test('aus einem Fehlschlag entsteht kein Gegenstand', () => {
  const r = resolve({ total: 2, die: 2, dc: 15, part: teil, rng: halb });
  assert.equal(toItem(r, { name: 'Drache' }), null);
});

test('aus einem Erfolg entsteht ein dnd5e-Beutegegenstand', () => {
  const r = resolve({ total: 25, die: 11, dc: 15, part: teil, rng: halb });
  const item = toItem(r, { name: 'Roter Drache' }, { skill: 'sur', total: 25, dc: 15 });
  assert.equal(item.type, 'loot');
  assert.equal(item.system.quantity, r.amount);
  assert.equal(item.system.price.value, r.perItem);
  assert.equal(item.system.price.denomination, 'gp');
  assert.equal(item.system.type.value, 'gear'); // "Rüstung, Schild"
  assert.match(item.name, /Makellos/);
  assert.match(item.system.description.value, /Roter Drache/);
  assert.match(item.system.description.value, /Überlebenskunst 25 gegen SG 15/);
});

test('Würfelformeln: deutsch wie englisch, feste Zahlen auch', () => {
  assert.deepEqual(parse('2w6+1'), { count: 2, sides: 6, bonus: 1 });
  assert.deepEqual(parse('2d6+1'), { count: 2, sides: 6, bonus: 1 });
  assert.deepEqual(parse('w4'), { count: 1, sides: 4, bonus: 0 });
  assert.deepEqual(parse('3'), { count: 0, sides: 0, bonus: 3 });
  assert.equal(parse('Unsinn'), null);
  assert.equal(max('2w4+1'), 9);
  assert.equal(roll('Unsinn').total, 1);
});
