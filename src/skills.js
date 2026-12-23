'use strict';

/*
 * Die Fertigkeiten, mit denen man an einer Kreatur arbeitet.
 *
 * Die Schlüssel sind die von dnd5e ("nat", "slt", ...), nicht eigene: eine
 * Wurfanforderung geht am Ende als actor.rollSkill(key) raus, und ein eigener
 * Schlüssel müsste dafür erst wieder übersetzt werden.
 *
 * Nicht jede Fertigkeit hier erntet etwas. Fingerfertigkeit und Heimlichkeit
 * stehen mit in der Liste, weil der SL am Tisch auch mal einen Beutel vom
 * Gürtel schneiden lässt statt eine Drüse herauszutrennen - dieselbe
 * Wurfanforderung, anderer Zweck.
 */

/** Fertigkeitsschlüssel von dnd5e auf deutschen Namen und Attribut. */
const SKILLS = {
  acr: { name: 'Akrobatik', ability: 'dex' },
  ani: { name: 'Mit Tieren umgehen', ability: 'wis' },
  arc: { name: 'Arkane Kunde', ability: 'int' },
  ath: { name: 'Athletik', ability: 'str' },
  dec: { name: 'Täuschen', ability: 'cha' },
  his: { name: 'Geschichte', ability: 'int' },
  ins: { name: 'Motiv erkennen', ability: 'wis' },
  itm: { name: 'Einschüchtern', ability: 'cha' },
  inv: { name: 'Nachforschen', ability: 'int' },
  med: { name: 'Heilkunde', ability: 'wis' },
  nat: { name: 'Naturkunde', ability: 'int' },
  prc: { name: 'Wahrnehmung', ability: 'wis' },
  prf: { name: 'Auftreten', ability: 'cha' },
  per: { name: 'Überzeugen', ability: 'cha' },
  rel: { name: 'Religion', ability: 'int' },
  slt: { name: 'Fingerfertigkeit', ability: 'dex' },
  ste: { name: 'Heimlichkeit', ability: 'dex' },
  sur: { name: 'Überlebenskunst', ability: 'wis' },
};

/*
 * Die Fertigkeiten, die der Dialog zuerst anbietet. Alle übrigen stehen
 * darunter - verbieten will man dem SL nichts, aber die Liste soll mit dem
 * Naheliegenden anfangen.
 */
const COMMON = ['sur', 'nat', 'med', 'arc', 'rel', 'slt', 'ath', 'inv'];

/** Deutscher Name, oder der Schlüssel selbst, falls ihn niemand kennt. */
function skillName(key) {
  return (SKILLS[key] && SKILLS[key].name) || key;
}

/** Prüft einen Schlüssel, bevor er in eine Wurfanforderung wandert. */
function isSkill(key) {
  return Object.prototype.hasOwnProperty.call(SKILLS, key);
}

/** Erst die naheliegenden, dann der Rest - jeweils alphabetisch im Namen. */
function skillList() {
  const rest = Object.keys(SKILLS)
    .filter((k) => !COMMON.includes(k))
    .sort((a, b) => SKILLS[a].name.localeCompare(SKILLS[b].name, 'de'));
  return COMMON.concat(rest).map((key) => ({ key, name: SKILLS[key].name }));
}

module.exports = { SKILLS, COMMON, skillName, isSkill, skillList };
