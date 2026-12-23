'use strict';

/*
 * Packt die Dateien aus src/ in ein Stück Code, das überall läuft.
 *
 * Dasselbe Verfahren wie beim Mob-Konverter, und aus demselben Grund: Die
 * Tests laufen gegen src/, das Modul bekommt genau diesen Code, und niemand
 * pflegt eine zweite Kopie der Tabellen.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/** Abhängigkeiten zuerst: Eine Datei darf nur vorher Genanntes verlangen. */
const MODULES = [
  'skills', 'dice', 'types', 'bestiary', 'harvest', 'outcome', 'loot', 'index',
];

/** Ein winziger CommonJS-Lader, gerade genug für unsere eigenen requires. */
const LOADER = `
var __defs = {};
var __cache = {};
function require(name) {
  var key = name.replace(/^\\.\\//, '').replace(/\\.js$/, '');
  if (__cache[key]) return __cache[key].exports;
  if (!__defs[key]) throw new Error('Unbekanntes Modul: ' + name);
  var m = { exports: {} };
  __cache[key] = m;
  __defs[key](m, m.exports, require);
  return m.exports;
}`.trim();

function bundle() {
  const parts = [LOADER];
  for (const name of MODULES) {
    const code = fs.readFileSync(path.join(ROOT, 'src', `${name}.js`), 'utf8');
    parts.push(
      `__defs[${JSON.stringify(name)}] = function (module, exports, require) {\n${code}\n};`
    );
  }
  return parts.join('\n\n');
}

module.exports = { bundle, MODULES, ROOT };
