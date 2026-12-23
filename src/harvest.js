'use strict';

/*
 * Was eine bestimmte Kreatur hergibt.
 *
 * Führt den eigenen Eintrag (bestiary.js) und die Arten-Tabelle (types.js)
 * zusammen und passt Schwierigkeit, Menge und Wert an den
 * Herausforderungsgrad an. Ein Wolf und ein Wintersturmriese sind beide
 * Bestien beziehungsweise Riesen, aber niemand bezahlt für Wolfssehnen, was
 * er für die eines Riesen zahlt.
 *
 * Dieser Teil weiß nichts von Foundry. Er bekommt eine schlichte Beschreibung
 * der Kreatur herein - Name, Art, HG, Größe - und gibt eine Liste zurück.
 */

const { forType } = require('./types');
const { lookup } = require('./bestiary');
const { max } = require('./dice');

/*
 * Der SG steigt mit dem HG, aber nur wenig: Ein Drachenherz ist nicht
 * deshalb schwerer herauszutrennen, weil der Drache alt ist - es ist nur
 * mehr wert. Zwei, drei Punkte über die ganze Bandbreite reichen.
 */
function dcBump(cr) {
  if (cr === null || cr === undefined) return 0;
  if (cr < 1) return -2;
  if (cr < 5) return 0;
  if (cr < 11) return 1;
  if (cr < 17) return 2;
  return 3;
}

/*
 * Der Wert dagegen steigt kräftig - aber nicht so kräftig, wie es die erste
 * Fassung tat. Dort brachte eine Drüse vom HG 10 über zweitausend Goldmünzen,
 * also mehr als der halbe Hort, der für diese Stufe vorgesehen ist. Die
 * Kurve ist bewusst flacher als das Bauchgefühl: Mengenformel und Zustand
 * multiplizieren oben drauf, und drei Faktoren übereinander laufen schnell
 * aus dem Ruder.
 *
 * Wem das zu wenig oder zu viel ist, dreht hier - es ist die einzige Stelle,
 * an der der Wert entsteht.
 */
function valueFactor(cr) {
  if (cr === null || cr === undefined) return 1;
  if (cr < 1) return 0.4;
  if (cr < 5) return 1;
  if (cr < 9) return 1.5;
  if (cr < 13) return 2.5;
  if (cr < 17) return 4;
  if (cr < 21) return 6;
  return 9;
}

/*
 * Große Kreaturen geben mehr her - aber nur bei dem, was man in Stücken
 * abträgt. Ein Riese hat nicht sechs Herzen, bloß weil er groß ist, deshalb
 * zählt der Zuschlag nur für Formeln, die ohnehin würfeln.
 */
const SIZE_BONUS = {
  tiny: -1, sm: 0, med: 0, lg: 1, huge: 2, grg: 3,
};

function sizeBonus(size) {
  const b = SIZE_BONUS[String(size || 'med').toLowerCase()];
  return b === undefined ? 0 : b;
}

/** Hängt einen Zuschlag an eine Formel, ohne sie neu zu erfinden. */
function bumpAmount(formula, bonus) {
  if (!bonus) return formula;
  const text = String(formula);
  if (!/[wd]/i.test(text)) return text; // feste Menge bleibt fest
  const m = /^(.*?)([+-]\d+)$/.exec(text);
  if (m) {
    const neu = Number(m[2]) + bonus;
    if (neu === 0) return m[1];
    return `${m[1]}${neu > 0 ? '+' : ''}${neu}`;
  }
  return `${text}${bonus > 0 ? '+' : ''}${bonus}`;
}

/** Kaufmännisch runden, aber nie unter 1 GM für etwas Verwertbares. */
function scaleValue(value, cr) {
  const v = Math.round(Number(value || 0) * valueFactor(cr));
  return Math.max(1, v);
}

/**
 * Die Erntebeschreibung einer Kreatur.
 *
 * `creature` braucht nur name, type, cr und size - genau das, was auch im
 * Statblock steht. Fehlt etwas, wird es übergangen statt zu scheitern: auf
 * halb ausgefüllte Importe trifft man ständig.
 */
function profile(creature = {}) {
  const { name = '', type = '', cr = null, size = 'med' } = creature;

  const eigen = lookup(name);
  const grund = eigen && eigen.ersetzt ? [] : forType(type);
  const roh = (eigen ? eigen.teile : []).concat(grund);

  /*
   * Gleiche id zweimal: der eigene Eintrag steht vorn und gewinnt. So kann
   * ein Monstereintrag die Drüse der Art überschreiben, ohne dass man die
   * ganze Liste mit ersetzt:true abschreiben muss.
   */
  const gesehen = new Set();
  const teile = [];
  for (const t of roh) {
    if (gesehen.has(t.id)) continue;
    gesehen.add(t.id);

    const amount = bumpAmount(t.amount, sizeBonus(size));
    teile.push({
      id: t.id,
      name: t.name,
      skill: t.skill,
      dc: Math.max(5, Number(t.dc) + dcBump(cr)),
      amount,
      maxAmount: max(amount),
      value: scaleValue(t.value, cr),
      use: t.use || '',
    });
  }

  return {
    name,
    type: String(type || '').toLowerCase(),
    cr,
    size,
    quelle: eigen ? eigen.quelle : null,
    teile,
  };
}

module.exports = { profile, dcBump, valueFactor, sizeBonus, bumpAmount, scaleValue };
