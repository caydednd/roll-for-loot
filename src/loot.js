'use strict';

/*
 * Aus einem Ergebnis wird ein Gegenstand, den dnd5e versteht.
 *
 * Gemessen an dnd5e 5.1: ein Beutegegenstand ist type "loot" mit
 * system.type.value als Unterart (material, treasure, gem ...). Gewicht und
 * Preis liegen in Unterobjekten, nicht flach - eine flache Zahl nimmt das
 * System klaglos an und zeigt sie dann nirgends.
 */

const { skillName } = require('./skills');

/*
 * Die Unterart entscheidet nur, wie das Blatt sortiert - aber falsch
 * einsortiert sucht man es ewig. Grob nach dem, wofür das Stück taugt.
 */
function lootType(part) {
  const use = String(part.use || '').toLowerCase();
  if (/münze|munze|schmuck|wertsachen|siegel/.test(use)) return 'treasure';
  if (/edelstein|gem/.test(use)) return 'gem';
  if (/waffe|rüstung|rustung|schild|werkzeug|ausrüstung|ausrustung/.test(use)) return 'gear';
  if (/verpflegung|nahrung/.test(use)) return 'junk';
  return 'material';
}

/*
 * Ein makelloses Stück soll im Rucksack als makelloses zu erkennen sein,
 * sonst liegen nach drei Sitzungen vier gleichnamige Zeilen da und niemand
 * weiß mehr, welche die gute war.
 */
function itemName(outcome, creatureName) {
  const teil = outcome.name;
  const von = creatureName ? ` (${creatureName})` : '';
  const zustand = outcome.quality && outcome.quality !== 'brauchbar'
    ? `${outcome.quality.charAt(0).toUpperCase()}${outcome.quality.slice(1)}: `
    : '';
  return `${zustand}${teil}${von}`;
}

/*
 * Ein Bild je Unterart. Alle Pfade sind gegen Foundry 13 geprüft - ein
 * Symbol, das es nicht gibt, zeigt der Rucksack als leeres Kästchen, und
 * das fällt erst auf, wenn der Spieler hineinsieht.
 */
const BILDER = {
  treasure: 'icons/commodities/currency/coins-assorted-mix-copper-silver-gold.webp',
  gem: 'icons/commodities/gems/gem-faceted-radiant-red.webp',
  gear: 'icons/commodities/leather/leather-scrap-tan.webp',
  junk: 'icons/commodities/materials/bowl-powder-grey.webp',
  material: 'icons/commodities/biological/organ-heart-red.webp',
};

function description(outcome, creature, check) {
  const zeilen = [];
  zeilen.push(`<p><em>Geerntet von ${creature.name || 'einer Kreatur'}.</em></p>`);
  if (outcome.use) zeilen.push(`<p><strong>Verwendung:</strong> ${outcome.use}</p>`);
  if (check) {
    zeilen.push(`<p><strong>Probe:</strong> ${skillName(check.skill)} `
      + `${check.total} gegen SG ${check.dc} - ${outcome.label}.</p>`);
  }
  zeilen.push(`<p>${outcome.text}</p>`);
  return zeilen.join('\n');
}

/**
 * Baut die Gegenstandsdaten zu einem geglückten Ergebnis.
 *
 * Gibt null zurück, wenn nichts zu holen war - dann soll auch kein leerer
 * Gegenstand im Rucksack landen.
 */
function toItem(outcome, creature = {}, check = null) {
  if (!outcome || !outcome.geschafft) return null;

  const unterart = lootType(outcome);

  return {
    name: itemName(outcome, creature.name),
    type: 'loot',
    img: BILDER[unterart] || BILDER.material,
    system: {
      description: { value: description(outcome, creature, check) },
      quantity: outcome.amount,
      weight: { value: 0.5, units: 'lb' },
      price: { value: outcome.perItem, denomination: 'gp' },
      rarity: '',
      type: { value: unterart },
      identified: true,
    },
  };
}

module.exports = { toItem, lootType, itemName, description };
