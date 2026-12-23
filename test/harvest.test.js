'use strict';

const test = require('node:test');
const assert = require('node:assert');

const { profile } = require('../src/harvest');
const { lookup, normalize } = require('../src/bestiary');
const { forType } = require('../src/types');

test('eine unbekannte Kreatur fällt auf ihre Art zurück', () => {
  const p = profile({ name: 'Irgendein Homebrew-Vieh', type: 'beast', cr: 2 });
  assert.ok(p.teile.length >= 4);
  assert.equal(p.quelle, null);
  assert.ok(p.teile.some((t) => t.id === 'fell'));
});

test('eine Kreatur ohne Art bekommt trotzdem etwas angeboten', () => {
  const p = profile({ name: 'Namenlos', type: '', cr: 1 });
  assert.ok(p.teile.length > 0);
});

test('ein eigener Eintrag mit ersetzt:true übergeht die Art', () => {
  const p = profile({ name: 'Aboleth', type: 'aberration', cr: 10 });
  assert.equal(p.quelle, 'aboleth');
  // "haut" steht bei der Art, nicht beim Aboleth
  assert.ok(!p.teile.some((t) => t.id === 'haut'));
  assert.ok(p.teile.some((t) => t.id === 'hirn'));
});

test('ein eigener Eintrag ohne ersetzt kommt zur Art dazu', () => {
  const p = profile({ name: 'Troll', type: 'giant', cr: 5 });
  assert.ok(p.teile.some((t) => t.id === 'regenerat'), 'eigenes Teil fehlt');
  assert.ok(p.teile.some((t) => t.id === 'knochen'), 'Teil der Art fehlt');
});

test('Alias findet denselben Eintrag', () => {
  const a = lookup('Owlbear');
  const b = lookup('Eulenbär');
  assert.ok(a && b);
  assert.deepEqual(a.teile, b.teile);
});

test('Umlaute und Schreibweisen finden denselben Eintrag', () => {
  for (const name of ['Gallertwürfel', 'Gallertwuerfel', 'GELATINOUS CUBE']) {
    assert.ok(lookup(name), `nicht gefunden: ${name}`);
  }
});

test('ein Namenszusatz findet die Kreatur trotzdem', () => {
  const p = profile({ name: 'Troll-Häuptling', type: 'giant', cr: 6 });
  assert.equal(p.quelle, 'troll');
});

test('der Wert steigt mit dem Herausforderungsgrad', () => {
  const klein = profile({ name: 'Wolf', type: 'beast', cr: 0.25 });
  const gross = profile({ name: 'Urwolf', type: 'beast', cr: 18 });
  const a = klein.teile.find((t) => t.id === 'fell');
  const b = gross.teile.find((t) => t.id === 'fell');
  assert.ok(b.value > a.value * 10, `${a.value} -> ${b.value}`);
});

test('der SG steigt nur wenig mit dem Herausforderungsgrad', () => {
  const a = profile({ name: 'x', type: 'dragon', cr: 1 }).teile.find((t) => t.id === 'schuppen');
  const b = profile({ name: 'x', type: 'dragon', cr: 24 }).teile.find((t) => t.id === 'schuppen');
  assert.equal(b.dc - a.dc, 3);
});

test('große Kreaturen geben mehr Stücke, feste Mengen bleiben fest', () => {
  const gross = profile({ name: 'x', type: 'dragon', cr: 10, size: 'grg' });
  const schuppen = gross.teile.find((t) => t.id === 'schuppen');
  const herz = gross.teile.find((t) => t.id === 'herz');
  assert.match(schuppen.amount, /\+3$/);
  assert.equal(herz.amount, '1', 'ein Herz bleibt ein Herz');
});

test('kein SG fällt unter 5', () => {
  for (const art of Object.keys(require('../src/types').TYPES)) {
    for (const t of profile({ name: 'x', type: art, cr: 0 }).teile) {
      assert.ok(t.dc >= 5, `${art}/${t.id}: SG ${t.dc}`);
    }
  }
});

test('jede Art liefert vollständige Einträge', () => {
  const { TYPES, UNKNOWN } = require('../src/types');
  for (const [art, teile] of Object.entries(TYPES).concat([['unbekannt', UNKNOWN]])) {
    const ids = new Set();
    for (const t of teile) {
      for (const feld of ['id', 'name', 'skill', 'dc', 'amount', 'value']) {
        assert.ok(t[feld] !== undefined && t[feld] !== '', `${art}/${t.id}: ${feld} fehlt`);
      }
      assert.ok(require('../src/skills').isSkill(t.skill), `${art}/${t.id}: Fertigkeit ${t.skill}`);
      assert.ok(!ids.has(t.id), `${art}: id ${t.id} doppelt`);
      ids.add(t.id);
    }
  }
});

test('jeder Bestiariums-Eintrag ist vollständig und nutzt echte Fertigkeiten', () => {
  const { BESTIARY } = require('../src/bestiary');
  const { isSkill } = require('../src/skills');
  for (const [name, eintrag] of Object.entries(BESTIARY)) {
    if (eintrag.alias) {
      assert.ok(lookup(eintrag.alias), `${name}: Alias zeigt ins Leere`);
      continue;
    }
    assert.ok(eintrag.teile && eintrag.teile.length, `${name}: keine Teile`);
    for (const t of eintrag.teile) {
      assert.ok(isSkill(t.skill), `${name}/${t.id}: Fertigkeit ${t.skill}`);
      assert.ok(t.dc > 0 && t.value > 0, `${name}/${t.id}: SG oder Wert fehlt`);
    }
  }
});
