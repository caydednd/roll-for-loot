'use strict';

/*
 * Was der Beutemeister nach außen anbietet.
 *
 * Eine Stelle, an der alles zusammenläuft: Das Foundry-Modul, die Tests und
 * eine spätere Kommandozeile greifen hierauf zu und nicht auf die einzelnen
 * Dateien, damit ein Umbau dahinter niemanden trifft.
 */

const skills = require('./skills');
const dice = require('./dice');
const types = require('./types');
const bestiary = require('./bestiary');
const harvest = require('./harvest');
const outcome = require('./outcome');
const loot = require('./loot');

module.exports = {
  // Was gibt die Kreatur her?
  profile: harvest.profile,

  // Was macht ein Wurf daraus?
  resolve: outcome.resolve,
  TIERS: outcome.TIERS,

  // Und wie sieht das als Gegenstand aus?
  toItem: loot.toItem,

  // Nachschlagewerke, für Dialog und Tests
  skills,
  dice,
  types,
  bestiary,
  harvest,
  outcome,
  loot,
};
