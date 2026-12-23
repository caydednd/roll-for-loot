'use strict';

/*
 * Baut die ZIP-Datei für ein Release.
 *
 * Foundry erwartet im Archiv die Modulordner auf oberster Ebene, nicht einen
 * Ordner "roll-for-loot" darum herum - mit Ordner darum findet der Installer
 * die module.json nicht.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MODULE = path.join(ROOT, 'module');
const ZIEL = path.join(ROOT, 'roll-for-loot.zip');

function main() {
  if (!fs.existsSync(path.join(MODULE, 'module.json'))) {
    console.error('  module/ fehlt - erst "npm run build" laufen lassen.');
    process.exit(1);
  }

  fs.rmSync(ZIEL, { force: true });

  /*
   * Compress-Archive statt einer Bibliothek: Windows bringt es mit, und ein
   * Release zu bauen soll keine Abhängigkeit kosten.
   */
  execFileSync('powershell', [
    '-NoProfile', '-Command',
    `Compress-Archive -Path '${path.join(MODULE, '*')}' -DestinationPath '${ZIEL}' -Force`,
  ], { stdio: 'inherit' });

  const kb = (fs.statSync(ZIEL).size / 1024).toFixed(1);
  console.log(`  roll-for-loot.zip geschrieben (${kb} KB)`);
}

main();
