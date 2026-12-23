'use strict';

/*
 * Packt Roll for Loot in ein Foundry-Modul.
 *
 * Der Lader und die Oberfläche landen in einer Datei, weil die Oberfläche
 * require() benutzt. Alles unter module/ ist erzeugt - geändert wird in src/
 * und tools/module/.
 */

const fs = require('fs');
const path = require('path');
const { bundle, MODULES, ROOT } = require('./bundle');

const HERE = path.join(__dirname, 'module');
const TARGET = path.join(ROOT, 'module');

function main() {
  const manifest = fs.readFileSync(path.join(HERE, 'module.json'), 'utf8');
  const style = fs.readFileSync(path.join(HERE, 'style.css'), 'utf8');
  const main = fs.readFileSync(path.join(HERE, 'main.js'), 'utf8');

  const script = [
    '/*',
    ' * Roll for Loot for Foundry VTT.',
    ' *',
    ' * Gebaut von tools/build-module.js - diese Datei nicht bearbeiten.',
    ' * Die Tabellen kommen aus src/, die Oberfläche aus tools/module/main.js.',
    ' */',
    '',
    bundle(),
    '',
    main,
  ].join('\n');

  fs.mkdirSync(path.join(TARGET, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(TARGET, 'styles'), { recursive: true });

  fs.writeFileSync(path.join(TARGET, 'module.json'), manifest, 'utf8');
  fs.writeFileSync(path.join(TARGET, 'styles', 'roll-for-loot.css'), style, 'utf8');
  fs.writeFileSync(path.join(TARGET, 'scripts', 'roll-for-loot.js'), script, 'utf8');

  const kb = (Buffer.byteLength(script, 'utf8') / 1024).toFixed(1);
  console.log(`  module/ geschrieben (${kb} KB Skript, ${MODULES.length} Dateien)`);
}

main();
