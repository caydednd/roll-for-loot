/*
 * Roll for Loot for Foundry VTT.
 *
 * Gebaut von tools/build-module.js - diese Datei nicht bearbeiten.
 * Die Tabellen kommen aus src/, die Oberfläche aus tools/module/main.js.
 */

var __defs = {};
var __cache = {};
function require(name) {
  var key = name.replace(/^\.\//, '').replace(/\.js$/, '');
  if (__cache[key]) return __cache[key].exports;
  if (!__defs[key]) throw new Error('Unbekanntes Modul: ' + name);
  var m = { exports: {} };
  __cache[key] = m;
  __defs[key](m, m.exports, require);
  return m.exports;
}

__defs["skills"] = function (module, exports, require) {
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

};

__defs["dice"] = function (module, exports, require) {
'use strict';

/*
 * Ein kleiner Würfel, nur für Mengenformeln wie "1w4+1".
 *
 * In Foundry würfelt Foundrys eigene Roll-Klasse; die hier ist für die Tests
 * und für die Kommandozeile da. Der Zufall kommt von außen herein, damit ein
 * Test ein festes Ergebnis bekommen kann, ohne dass irgendwo ein Schalter
 * "jetzt nicht wirklich würfeln" steht.
 *
 * Deutsch und Englisch: "1w4" und "1d4" sind dasselbe. Wer deutsche
 * Statblöcke einfügt, schreibt auch deutsche Formeln.
 */

/** Zerlegt "2w6+1" in Würfel, Seiten und festen Zuschlag. */
function parse(formula) {
  const text = String(formula).trim().toLowerCase().replace(/\s+/g, '');
  const m = /^(\d*)[wd](\d+)([+-]\d+)?$/.exec(text);
  if (m) {
    return {
      count: m[1] === '' ? 1 : Number(m[1]),
      sides: Number(m[2]),
      bonus: m[3] ? Number(m[3]) : 0,
    };
  }
  if (/^\d+$/.test(text)) return { count: 0, sides: 0, bonus: Number(text) };
  return null;
}

/**
 * Würfelt eine Formel aus.
 *
 * Eine Menge unter 1 gibt es nicht: "1w4-2" darf nicht dazu führen, dass ein
 * geglückter Wurf null Beutestücke bringt - das fühlt sich am Tisch wie ein
 * Fehlschlag an, obwohl die Probe gelungen ist.
 */
function roll(formula, rng = Math.random) {
  const p = parse(formula);
  if (!p) return { total: 1, parts: [], formula: String(formula) };

  const parts = [];
  for (let i = 0; i < p.count; i++) {
    parts.push(1 + Math.floor(rng() * p.sides));
  }
  const sum = parts.reduce((a, b) => a + b, 0) + p.bonus;
  return { total: Math.max(1, sum), parts, formula: String(formula) };
}

/** Der höchstmögliche Wurf - für "so viel ist höchstens drin"-Anzeigen. */
function max(formula) {
  const p = parse(formula);
  if (!p) return 1;
  return Math.max(1, p.count * p.sides + p.bonus);
}

module.exports = { parse, roll, max };

};

__defs["types"] = function (module, exports, require) {
'use strict';

/*
 * Was sich aus einer Kreatur holen lässt, nach Kreaturenart.
 *
 * Das ist der Rückfall für alles, wofür niemand einen eigenen Eintrag
 * geschrieben hat - und das ist am Tisch der Normalfall, weil jede zweite
 * Kreatur Homebrew ist. Lieber eine brauchbare Drachenschuppe für jeden
 * Drachen als eine leere Liste für den selbstgebauten.
 *
 * Die Schlüssel sind die Arten, die dnd5e in system.details.type.value
 * schreibt. "swarm" steht nicht dabei: ein Schwarm ist in dnd5e eine
 * Kreaturenart mit gesetztem swarm-Feld, und was man aus ihm herausholt,
 * steht bei seiner Art.
 *
 * sg und wert sind Grundwerte für HG 1-4. Was ein HG 20 daraus macht,
 * rechnet harvest.js aus - hier stünde sonst dieselbe Tabelle vierzehnmal
 * in vier Stärken.
 */

/*
 * Felder eines Eintrags:
 *   id     - eindeutig innerhalb der Art, wandert in die Chat-Karte
 *   name   - was in der Liste steht
 *   skill  - die naheliegende Fertigkeit; der SL darf sie überschreiben
 *   dc     - Grund-SG vor der HG-Anpassung
 *   amount - Mengenformel, siehe dice.js
 *   value  - Grundwert in GM je Stück
 *   use    - wofür es taugt, für die Beschreibung im Chat
 */

const TYPES = {
  aberration: [
    { id: 'hirn', name: 'Fremdartiges Hirngewebe', skill: 'arc', dc: 16, amount: '1', value: 60, use: 'Zauberkomponente' },
    { id: 'schleim', name: 'Schleimdrüse', skill: 'nat', dc: 14, amount: '1w3', value: 25, use: 'Alchemie' },
    { id: 'auge', name: 'Auge', skill: 'med', dc: 17, amount: '1w2', value: 80, use: 'Zauberkomponente, Erkenntnismagie' },
    { id: 'haut', name: 'Glitschige Haut', skill: 'sur', dc: 12, amount: '1w4', value: 10, use: 'Lederwerk, wasserdicht' },
  ],
  beast: [
    { id: 'fell', name: 'Fell oder Balg', skill: 'sur', dc: 10, amount: '1w3', value: 5, use: 'Lederwerk, Handel' },
    { id: 'fleisch', name: 'Fleisch', skill: 'sur', dc: 8, amount: '1w6', value: 1, use: 'Verpflegung' },
    { id: 'zaehne', name: 'Zähne und Klauen', skill: 'sur', dc: 12, amount: '1w4', value: 4, use: 'Schmuck, Werkzeugspitzen' },
    { id: 'sehnen', name: 'Sehnen', skill: 'med', dc: 13, amount: '1w3', value: 6, use: 'Bogensehnen, Nähen' },
  ],
  celestial: [
    { id: 'feder', name: 'Lichtdurchwirkte Feder', skill: 'rel', dc: 15, amount: '1w4', value: 90, use: 'Weihe, Bannmagie' },
    { id: 'blut', name: 'Goldenes Blut', skill: 'rel', dc: 17, amount: '1w2', value: 150, use: 'Heiltrank, Weihwasser' },
    { id: 'herz', name: 'Herz', skill: 'med', dc: 19, amount: '1', value: 400, use: 'Wiederbelebung, mächtige Weihe' },
  ],
  construct: [
    { id: 'kern', name: 'Antriebskern', skill: 'arc', dc: 16, amount: '1', value: 120, use: 'Konstruktbau, Zauberfokus' },
    { id: 'platten', name: 'Panzerplatten', skill: 'ath', dc: 12, amount: '1w4', value: 15, use: 'Schmiedewerk' },
    { id: 'raeder', name: 'Zahnräder und Gestänge', skill: 'inv', dc: 13, amount: '1w6', value: 8, use: 'Mechanik, Fallen' },
    { id: 'runen', name: 'Eingeritzte Runen', skill: 'arc', dc: 18, amount: '1w2', value: 70, use: 'Schriftrolle abschreiben' },
  ],
  dragon: [
    { id: 'schuppen', name: 'Schuppen', skill: 'sur', dc: 15, amount: '2w4', value: 50, use: 'Rüstung, Schild' },
    { id: 'zahn', name: 'Zahn', skill: 'ath', dc: 14, amount: '1w4', value: 40, use: 'Waffenspitze, Schmuck' },
    { id: 'blut', name: 'Blut', skill: 'arc', dc: 16, amount: '1w3', value: 100, use: 'Trankbrauen, Tinte' },
    { id: 'odemdruese', name: 'Odemdrüse', skill: 'med', dc: 19, amount: '1', value: 350, use: 'Bombe, Elementartrank' },
    { id: 'herz', name: 'Herz', skill: 'med', dc: 20, amount: '1', value: 500, use: 'Legendäre Zutat' },
  ],
  elemental: [
    { id: 'essenz', name: 'Elementaressenz', skill: 'arc', dc: 15, amount: '1w4', value: 60, use: 'Zauberkomponente, Verzauberung' },
    { id: 'kern', name: 'Elementarkern', skill: 'arc', dc: 18, amount: '1', value: 200, use: 'Elementarwaffe, Beschwörung' },
    { id: 'bruchstueck', name: 'Bruchstück der Gestalt', skill: 'nat', dc: 12, amount: '1w6', value: 12, use: 'Handwerk, je nach Element' },
  ],
  fey: [
    { id: 'staub', name: 'Feenstaub', skill: 'arc', dc: 14, amount: '1w4', value: 55, use: 'Illusion, Verzauberung' },
    { id: 'haar', name: 'Haar', skill: 'slt', dc: 16, amount: '1w2', value: 70, use: 'Pakt, Bindezauber' },
    { id: 'herz', name: 'Herz', skill: 'med', dc: 18, amount: '1', value: 250, use: 'Verzauberung, Fluchbruch' },
    { id: 'fluegel', name: 'Flügel', skill: 'sur', dc: 13, amount: '1w2', value: 30, use: 'Federleichte Umhänge' },
  ],
  fiend: [
    { id: 'horn', name: 'Horn', skill: 'rel', dc: 14, amount: '1w2', value: 60, use: 'Beschwörung, Waffenknauf' },
    { id: 'ichor', name: 'Ichor', skill: 'arc', dc: 16, amount: '1w3', value: 80, use: 'Fluchtinte, Gift' },
    { id: 'haut', name: 'Höllenhaut', skill: 'sur', dc: 15, amount: '1w4', value: 45, use: 'Feuerfestes Lederwerk' },
    { id: 'seelensplitter', name: 'Seelensplitter', skill: 'rel', dc: 19, amount: '1', value: 300, use: 'Pakt, Seelenfalle' },
  ],
  giant: [
    { id: 'knochen', name: 'Große Knochen', skill: 'ath', dc: 12, amount: '1w6', value: 10, use: 'Keulen, Baumaterial' },
    { id: 'sehnen', name: 'Dicke Sehnen', skill: 'med', dc: 14, amount: '1w4', value: 18, use: 'Belagerungsgerät, Bogensehnen' },
    { id: 'blut', name: 'Blut', skill: 'nat', dc: 15, amount: '1w3', value: 40, use: 'Trank der Riesenstärke' },
    { id: 'haut', name: 'Haut', skill: 'sur', dc: 13, amount: '1w3', value: 25, use: 'Zelte, schwere Rüstung' },
  ],
  humanoid: [
    { id: 'habe', name: 'Mitgeführte Habe', skill: 'slt', dc: 12, amount: '1w4', value: 8, use: 'Münzen, Kleinkram, Schmuck' },
    { id: 'ausruestung', name: 'Brauchbare Ausrüstung', skill: 'inv', dc: 10, amount: '1w3', value: 15, use: 'Waffen, Rüstung, Werkzeug' },
    { id: 'papiere', name: 'Briefe und Papiere', skill: 'inv', dc: 13, amount: '1w2', value: 5, use: 'Hinweise, Siegel, Schuldscheine' },
    { id: 'zaehne', name: 'Zähne und Haar', skill: 'med', dc: 15, amount: '1w3', value: 12, use: 'Nekromantie, Gestaltwandel' },
  ],
  monstrosity: [
    { id: 'panzer', name: 'Panzer oder Schuppen', skill: 'sur', dc: 13, amount: '1w4', value: 20, use: 'Rüstung, Schild' },
    { id: 'gift', name: 'Giftdrüse', skill: 'nat', dc: 16, amount: '1w2', value: 65, use: 'Gift, Alchemie' },
    { id: 'klauen', name: 'Klauen und Stacheln', skill: 'sur', dc: 12, amount: '1w4', value: 15, use: 'Waffenspitzen, Bolzen' },
    { id: 'auge', name: 'Auge', skill: 'med', dc: 17, amount: '1w2', value: 70, use: 'Zauberkomponente' },
  ],
  ooze: [
    { id: 'saeure', name: 'Ätzender Schleim', skill: 'nat', dc: 14, amount: '1w4', value: 30, use: 'Säure, Ätzmittel' },
    { id: 'kern', name: 'Kernzelle', skill: 'arc', dc: 17, amount: '1', value: 110, use: 'Schleim züchten, Alchemie' },
    { id: 'unverdaut', name: 'Unverdautes', skill: 'inv', dc: 11, amount: '1w6', value: 10, use: 'Was der Schleim gefressen hat' },
  ],
  plant: [
    { id: 'rinde', name: 'Rinde oder Fasern', skill: 'nat', dc: 10, amount: '1w6', value: 4, use: 'Seil, Korbwerk, Papier' },
    { id: 'sporen', name: 'Sporen', skill: 'nat', dc: 14, amount: '1w3', value: 35, use: 'Gift, Schlafmittel' },
    { id: 'saft', name: 'Saft', skill: 'nat', dc: 12, amount: '1w4', value: 20, use: 'Heilsalbe, Klebstoff' },
    { id: 'kern', name: 'Herzholz', skill: 'arc', dc: 16, amount: '1', value: 90, use: 'Zauberstab, Zauberfokus' },
  ],
  undead: [
    { id: 'knochen', name: 'Knochen', skill: 'rel', dc: 11, amount: '1w6', value: 6, use: 'Nekromantie, Würfel und Zierrat' },
    { id: 'grabstaub', name: 'Grabstaub', skill: 'rel', dc: 14, amount: '1w3', value: 30, use: 'Nekromantie, Untote bannen' },
    { id: 'kern', name: 'Rest der Bindung', skill: 'arc', dc: 18, amount: '1', value: 180, use: 'Seelenmagie, Phylakterium' },
    { id: 'leichentuch', name: 'Leichentuch und Beigaben', skill: 'inv', dc: 12, amount: '1w3', value: 20, use: 'Grabbeigaben, Hinweise' },
  ],
};

/*
 * Wofür gar keine Art bekannt ist. Kommt bei Fremdimporten vor, bei denen
 * im Statblock nur "Kreatur" steht - dann soll der Dialog trotzdem etwas
 * anzubieten haben.
 */
const UNKNOWN = [
  { id: 'teile', name: 'Brauchbare Teile', skill: 'sur', dc: 13, amount: '1w4', value: 10, use: 'Was sich eben verwerten lässt' },
  { id: 'habe', name: 'Mitgeführte Habe', skill: 'slt', dc: 12, amount: '1w3', value: 8, use: 'Münzen und Kleinkram' },
];

/** Die Einträge einer Art, oder die Notnagel-Liste. */
function forType(type) {
  const key = String(type || '').toLowerCase().trim();
  return TYPES[key] || UNKNOWN;
}

module.exports = { TYPES, UNKNOWN, forType };

};

__defs["bestiary"] = function (module, exports, require) {
'use strict';

/*
 * Eigene Einträge für einzelne Kreaturen.
 *
 * Die Arten-Tabelle deckt alles ab, aber sie weiß nichts davon, dass ein
 * Rostmonster Antennen hat, mit denen man Metall aufspürt. Solche Sachen
 * stehen hier - und nur solche. Wer nichts Besonderes beizutragen hat,
 * braucht keinen Eintrag: der Rückfall auf die Art ist kein Notbehelf,
 * sondern der Normalfall.
 *
 * Die Schlüssel sind Namen, deutsch und englisch nebeneinander, weil in einer
 * Welt beides auf dem Tisch liegt. Groß- und Kleinschreibung und Umlaute sind
 * egal: "Eulenbär", "eulenbaer" und "EULENBÄR" finden denselben Eintrag.
 *
 * ersetzt: true  - nur diese Liste gilt, die Art wird übergangen
 * ersetzt: false - die Einträge kommen zu denen der Art dazu (Voreinstellung)
 */

const BESTIARY = {
  aboleth: {
    ersetzt: true,
    teile: [
      { id: 'schleimdruese', name: 'Schleimdrüse', skill: 'nat', dc: 16, amount: '1w3', value: 90, use: 'Trank des Wasseratmens' },
      { id: 'tentakel', name: 'Tentakel', skill: 'sur', dc: 14, amount: '1w4', value: 40, use: 'Peitsche, Lederwerk' },
      { id: 'hirn', name: 'Hirn', skill: 'arc', dc: 19, amount: '1', value: 400, use: 'Gedankenmagie, Erkenntnismagie' },
      { id: 'auge', name: 'Augenpaar', skill: 'med', dc: 17, amount: '1w2', value: 120, use: 'Zauberkomponente' },
    ],
  },

  beholder: {
    ersetzt: true,
    teile: [
      { id: 'zentralauge', name: 'Zentralauge', skill: 'arc', dc: 20, amount: '1', value: 800, use: 'Antimagiefeld, legendäre Zutat' },
      { id: 'stielauge', name: 'Stielauge', skill: 'arc', dc: 17, amount: '1w6', value: 150, use: 'Zauberstab, je nach Strahl' },
      { id: 'chitin', name: 'Chitinpanzer', skill: 'sur', dc: 15, amount: '1w4', value: 60, use: 'Schild, Rüstung' },
    ],
  },

  'eulenbär': {
    teile: [
      { id: 'schnabel', name: 'Schnabel', skill: 'sur', dc: 14, amount: '1', value: 35, use: 'Helmzier, Werkzeug' },
      { id: 'federfell', name: 'Federfell', skill: 'sur', dc: 12, amount: '1w3', value: 30, use: 'Umhang, Winterkleidung' },
    ],
  },
  owlbear: { alias: 'eulenbär' },

  troll: {
    teile: [
      { id: 'regenerat', name: 'Regenerierendes Gewebe', skill: 'med', dc: 17, amount: '1w3', value: 140, use: 'Heiltrank, Wundnaht' },
      { id: 'blut', name: 'Trollblut', skill: 'nat', dc: 15, amount: '1w4', value: 70, use: 'Alchemie, Salbe' },
    ],
  },

  basilisk: {
    teile: [
      { id: 'auge', name: 'Auge', skill: 'arc', dc: 18, amount: '1w2', value: 200, use: 'Versteinerung, Fluchmagie' },
      { id: 'magensaft', name: 'Magensaft', skill: 'nat', dc: 16, amount: '1w2', value: 160, use: 'Versteinerung aufheben' },
    ],
  },

  rostmonster: {
    teile: [
      { id: 'antenne', name: 'Antennen', skill: 'arc', dc: 15, amount: '1w2', value: 120, use: 'Metall aufspüren' },
      { id: 'rostschicht', name: 'Rostschicht', skill: 'nat', dc: 12, amount: '1w4', value: 25, use: 'Ätzmittel, Rostpulver' },
    ],
  },
  'rust monster': { alias: 'rostmonster' },

  mimik: {
    teile: [
      { id: 'klebstoff', name: 'Klebdrüse', skill: 'nat', dc: 15, amount: '1w3', value: 75, use: 'Haftkleber, Fallen' },
      { id: 'pseudopod', name: 'Formbares Gewebe', skill: 'arc', dc: 17, amount: '1w2', value: 110, use: 'Gestaltwandel, Tarnung' },
    ],
  },
  mimic: { alias: 'mimik' },

  einhorn: {
    ersetzt: true,
    teile: [
      { id: 'horn', name: 'Horn', skill: 'rel', dc: 18, amount: '1', value: 600, use: 'Heilung, Gift neutralisieren' },
      { id: 'maehne', name: 'Mähnenhaar', skill: 'slt', dc: 15, amount: '1w4', value: 90, use: 'Bannmagie, Segensfäden' },
      { id: 'blut', name: 'Blut', skill: 'rel', dc: 19, amount: '1w2', value: 250, use: 'Heiltrank - und ein schwerer Frevel' },
    ],
  },
  unicorn: { alias: 'einhorn' },

  riesenspinne: {
    teile: [
      { id: 'seide', name: 'Spinnenseide', skill: 'nat', dc: 12, amount: '1w6', value: 15, use: 'Seil, Stoff, Bogensehne' },
      { id: 'gift', name: 'Giftdrüse', skill: 'nat', dc: 15, amount: '1w2', value: 50, use: 'Gift' },
    ],
  },
  'giant spider': { alias: 'riesenspinne' },
  'riesige spinne': { alias: 'riesenspinne' },

  gallertwuerfel: {
    ersetzt: true,
    teile: [
      { id: 'gallerte', name: 'Klare Gallerte', skill: 'nat', dc: 13, amount: '1w4', value: 35, use: 'Säure, Konservierung' },
      { id: 'unverdaut', name: 'Unverdautes im Würfel', skill: 'inv', dc: 10, amount: '1w6', value: 20, use: 'Alles, was hineingelaufen ist' },
    ],
  },
  // "Gallertwürfel" braucht keinen eigenen Alias: normalize() macht aus
  // beiden Schreibweisen denselben Schlüssel.
  'gelatinous cube': { alias: 'gallertwuerfel' },
};

/*
 * Vergleichsform eines Namens: klein geschrieben, ohne Umlautpunkte und
 * ohne Mehrfach-Leerzeichen. "Eulenbär" und "eulenbaer" sollen beide den
 * Eintrag "eulenbär" finden, sonst muss jeder Name doppelt dastehen.
 */
function normalize(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/*
 * Einmal aufgebauter Index über alle Schreibweisen.
 *
 * Zwei Schlüssel können auf dieselbe Vergleichsform fallen - "Gallertwürfel"
 * und "gallertwuerfel" tun das. Dann gewinnt der echte Eintrag und nicht der
 * Alias: ein Alias, der die Kreatur verdrängt, auf die er zeigt, schickt
 * lookup() im Kreis.
 */
const INDEX = (() => {
  const map = new Map();
  for (const key of Object.keys(BESTIARY)) {
    const n = normalize(key);
    const alt = map.get(n);
    if (alt && BESTIARY[alt] && !BESTIARY[alt].alias) continue;
    map.set(n, key);
  }
  return map;
})();

/**
 * Sucht den Eintrag zu einem Namen.
 *
 * Erst genau, dann als enthaltener Name: "Erwachsener Troll" und
 * "Troll-Häuptling" sollen beim Troll landen. Der längste Treffer gewinnt,
 * damit "Riesenspinne" nicht an einem kürzeren Schlüssel hängen bleibt.
 */
function lookup(name) {
  const n = normalize(name);
  if (!n) return null;

  let key = INDEX.get(n);
  if (!key) {
    const treffer = [...INDEX.keys()]
      .filter((k) => n.includes(k))
      .sort((a, b) => b.length - a.length);
    if (!treffer.length) return null;
    key = INDEX.get(treffer[0]);
  }

  let eintrag = BESTIARY[key];
  const gesehen = new Set();
  while (eintrag && eintrag.alias) {
    if (gesehen.has(eintrag.alias)) return null;
    gesehen.add(eintrag.alias);
    eintrag = BESTIARY[INDEX.get(normalize(eintrag.alias))];
  }
  if (!eintrag) return null;

  return { quelle: key, ersetzt: !!eintrag.ersetzt, teile: eintrag.teile || [] };
}

module.exports = { BESTIARY, normalize, lookup };

};

__defs["harvest"] = function (module, exports, require) {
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

};

__defs["outcome"] = function (module, exports, require) {
'use strict';

/*
 * Vom Würfelergebnis zur Beute.
 *
 * Nicht nur geschafft oder nicht: Wer den SG um zehn übertrifft, soll das
 * merken, und wer ihn weit verfehlt, hat das Stück verdorben statt es nur
 * nicht gefunden zu haben. Das ist der Teil, der eine Probe am Tisch
 * interessant macht - sonst könnte man ebenso gut eine Münze werfen.
 *
 * Die Stufen hängen am Abstand zum SG, nicht am Wurf selbst. Ein 18er ist
 * gegen SG 10 etwas anderes als gegen SG 20.
 */

const { roll } = require('./dice');

/*
 * Felder einer Stufe:
 *   ab        - ab diesem Abstand zum SG (Wurf minus SG)
 *   id, label - für Karte und Auswertung
 *   amount    - Zuschlag auf die gewürfelte Menge
 *   factor    - Faktor auf den Wert je Stück (Zustand der Ware)
 *   quality   - wie die Ware aussieht, steht mit im Namen
 *   retry     - darf es jemand anderes noch einmal versuchen?
 */
const TIERS = [
  {
    ab: 10, id: 'meisterhaft', label: 'Meisterhaft',
    amount: 1, factor: 1.5, quality: 'makellos', retry: false,
    text: 'Sauber getrennt, nichts verschnitten. Ein Händler wird nicht feilschen.',
  },
  {
    ab: 5, id: 'gut', label: 'Gelungen',
    amount: 1, factor: 1.2, quality: 'sauber', retry: false,
    text: 'Ordentliche Arbeit. Die Stücke sind heil geblieben.',
  },
  {
    ab: 0, id: 'erfolg', label: 'Erfolg',
    amount: 0, factor: 1, quality: 'brauchbar', retry: false,
    text: 'Es hat gereicht. Nicht schön, aber brauchbar.',
  },
  {
    ab: -9, id: 'fehlschlag', label: 'Fehlschlag',
    amount: 0, factor: 0, quality: null, retry: true,
    text: 'Nichts zu holen - aber das Stück ist noch da. Jemand anderes darf es versuchen.',
  },
  {
    ab: -Infinity, id: 'verdorben', label: 'Verdorben',
    amount: 0, factor: 0, quality: null, retry: false,
    text: 'Daneben geschnitten. Was hier zu holen war, ist hin.',
  },
];

/** Die Stufe zu einem Abstand. */
function tierFor(margin) {
  return TIERS.find((t) => margin >= t.ab) || TIERS[TIERS.length - 1];
}

/** Eine Stufe besser - für die natürliche 20. */
function better(tier) {
  const i = TIERS.findIndex((t) => t.id === tier.id);
  return i > 0 ? TIERS[i - 1] : tier;
}

/** Eine Stufe schlechter - für die natürliche 1. */
function worse(tier) {
  const i = TIERS.findIndex((t) => t.id === tier.id);
  return i >= 0 && i < TIERS.length - 1 ? TIERS[i + 1] : tier;
}

/**
 * Wertet einen Wurf gegen ein Beutestück aus.
 *
 * `total` ist das Gesamtergebnis der Probe, `die` die Augenzahl des w20 -
 * die braucht es getrennt, weil 1 und 20 eine Stufe verschieben, und aus dem
 * Gesamtergebnis allein lässt sich die Augenzahl nicht zurückrechnen.
 *
 * Wo keine Augenzahl mitkommt (der SL trägt ein Ergebnis von Hand ein),
 * zählt nur der Abstand. Das ist richtig so: ein von Hand gesetztes Ergebnis
 * soll nicht zufällig als Patzer gelten.
 */
function resolve({ total, die = null, dc, part, rng = Math.random }) {
  const margin = Number(total) - Number(dc);
  let tier = tierFor(margin);

  /*
   * Die 20 hebt eine Stufe, die 1 senkt eine - aber keine der beiden dreht
   * das Ergebnis um. Eine 20, die den SG um fünfzehn verfehlt, bleibt ein
   * Fehlschlag; sie verdirbt das Stück nur nicht.
   */
  let kritisch = null;
  if (die === 20 && margin >= 0) { tier = better(tier); kritisch = 'hoch'; }
  else if (die === 20 && margin < 0) { tier = TIERS.find((t) => t.id === 'fehlschlag'); kritisch = 'hoch'; }
  else if (die === 1 && margin < 0) { tier = worse(tier); kritisch = 'tief'; }

  const geschafft = tier.factor > 0;

  if (!geschafft) {
    return {
      tier: tier.id,
      label: tier.label,
      text: tier.text,
      kritisch,
      margin,
      geschafft: false,
      retry: tier.retry,
      amount: 0,
      perItem: 0,
      value: 0,
      name: part.name,
    };
  }

  const gewuerfelt = roll(part.amount, rng);
  const amount = Math.max(1, gewuerfelt.total + tier.amount);
  const perItem = Math.max(1, Math.round(part.value * tier.factor));

  return {
    tier: tier.id,
    label: tier.label,
    text: tier.text,
    kritisch,
    margin,
    geschafft: true,
    retry: false,
    amount,
    rolled: gewuerfelt,
    quality: tier.quality,
    perItem,
    value: perItem * amount,
    name: part.name,
    use: part.use,
  };
}

module.exports = { TIERS, tierFor, better, worse, resolve };

};

__defs["loot"] = function (module, exports, require) {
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

};

__defs["index"] = function (module, exports, require) {
'use strict';

/*
 * Was Roll for Loot nach außen anbietet.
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

};

/*
 * Roll for Loot in Foundry.
 *
 * Der Ablauf, und zwar genau dieser, weil alles andere am Tisch nicht
 * funktioniert hat:
 *
 *   1. Der SL klickt am Token auf das Messer und sieht, was die Kreatur
 *      hergibt - mit Fertigkeit und SG, beides überschreibbar.
 *   2. Er schickt eine Wurfanforderung an einen Spieler. Im Chat steht eine
 *      Karte mit einem Knopf, den nur dieser Spieler (und der SL) drücken kann.
 *   3. Der Spieler würfelt. Was dabei herauskommt, hängt am Abstand zum SG:
 *      knapp geschafft bringt etwas anderes als zehn darüber.
 *   4. Auf der Ergebniskarte liegt die Beute mit einem Knopf "Ins Inventar".
 *
 * Gemessen an Foundry 13.350 mit dnd5e 5.1.10.
 *
 * Eine Sache bestimmt den Aufbau: Spieler sehen NPCs meistens gar nicht.
 * Ihr Client kennt den Kadaver nicht, aus dem geerntet wird. Deshalb trägt
 * die Chat-Karte alles bei sich, was zum Auswerten nötig ist, und greift
 * beim Klick auf nichts zu, was dem Spieler verschlossen ist. Was am NPC
 * vermerkt werden muss, erledigt der SL über den Socket.
 */

const MODULE_ID = 'roll-for-loot';
const { ApplicationV2 } = foundry.applications.api;

const esc = foundry.utils.escapeHTML
  || ((s) => String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c])));

/** "1/2" statt "0.5", so wie es in den Büchern steht. */
function crLabel(cr) {
  if (cr === null || cr === undefined) return '?';
  if (cr === 0.125) return '1/8';
  if (cr === 0.25) return '1/4';
  if (cr === 0.5) return '1/2';
  return String(cr);
}

/* --- Kreatur lesen ------------------------------------------------------ */

/*
 * dnd5e schreibt die Kreaturenart als Objekt, und bei Homebrew steht die Art
 * manchmal nur im Freitextfeld "custom". Beides wird gelesen, sonst fällt
 * jede selbstgebaute Kreatur auf die Notnagel-Liste zurück.
 */
function creatureFrom(actor) {
  const d = actor.system?.details || {};
  const art = d.type?.value === 'custom'
    ? String(d.type?.custom || '').toLowerCase()
    : String(d.type?.value || '').toLowerCase();

  return {
    name: actor.name,
    type: art,
    cr: d.cr ?? null,
    size: actor.system?.traits?.size || 'med',
    uuid: actor.uuid,
  };
}

/** Was an dieser Kreatur schon abgearbeitet ist. */
function geerntet(actor) {
  return actor.getFlag(MODULE_ID, 'geerntet') || {};
}

/* --- Socket: was nur der SL schreiben darf ------------------------------ */

/*
 * Genau ein SL führt es aus. Sind zwei in der Welt, würden sonst beide
 * dasselbe Flag setzen und dieselbe Nachricht ändern - das gibt
 * Fehlermeldungen in der Konsole und doppelte Einträge im Protokoll.
 */
function istZustaendig() {
  const gms = game.users.filter((u) => u.isGM && u.active)
    .sort((a, b) => a.id.localeCompare(b.id));
  return gms.length > 0 && gms[0].id === game.user.id;
}

async function erledigtMarkieren({ messageId, actorUuid, teilId, zustand }) {
  const msg = game.messages.get(messageId);
  if (msg) await msg.setFlag(MODULE_ID, 'erledigt', true);

  if (!game.settings.get(MODULE_ID, 'einmalig')) return;
  if (!actorUuid || !teilId) return;

  try {
    const actor = await fromUuid(actorUuid);
    if (!actor) return;
    const bisher = actor.getFlag(MODULE_ID, 'geerntet') || {};
    await actor.setFlag(MODULE_ID, 'geerntet', { ...bisher, [teilId]: zustand });
  } catch (err) {
    console.warn(`${MODULE_ID} | Kadaver nicht erreichbar`, err);
  }
}

/** Vom Spieler aus: der SL soll es vermerken. */
function meldeErledigt(daten) {
  if (game.user.isGM) {
    if (istZustaendig()) erledigtMarkieren(daten);
    return;
  }
  game.socket.emit(`module.${MODULE_ID}`, { aktion: 'erledigt', daten });
}

/* --- Die Würfelprobe ---------------------------------------------------- */

/**
 * Lässt den Charakter die Fertigkeitsprobe werfen.
 *
 * dnd5e hat die Signatur zwischen den Hauptversionen geändert: früher der
 * Schlüssel direkt, seit 4.x ein Objekt. Beides wird versucht, damit das
 * Modul nicht an einem Systemupdate zerbricht.
 *
 * Gibt null zurück, wenn der Spieler den Wurfdialog abbricht - dann ist
 * nichts passiert und es soll auch nichts ausgewertet werden.
 */
async function probeWerfen(actor, skill) {
  let ergebnis;
  try {
    ergebnis = await actor.rollSkill({ skill });
  } catch (err) {
    try {
      ergebnis = await actor.rollSkill(skill);
    } catch (err2) {
      ui.notifications.error('Roll for Loot: Die Probe ließ sich nicht werfen.');
      console.error(`${MODULE_ID} |`, err, err2);
      return null;
    }
  }

  const wurf = Array.isArray(ergebnis) ? ergebnis[0] : ergebnis;
  if (!wurf) return null;

  /*
   * Die Augenzahl getrennt vom Gesamtergebnis: 1 und 20 verschieben eine
   * Stufe, und aus "17" allein lässt sich nicht ablesen, ob eine 20 mit
   * minus drei oder eine 14 mit plus drei dahintersteckt. Bei Vor- oder
   * Nachteil zählt der Würfel, der gewertet wurde.
   */
  const d20 = wurf.dice?.[0];
  const aktiv = d20?.results?.find((r) => r.active) || d20?.results?.[0];

  return { total: wurf.total, die: aktiv?.result ?? null, roll: wurf };
}

/* --- Chat-Karten -------------------------------------------------------- */

function anforderungHtml(daten, erledigt) {
  const { teil, kreatur, zielName } = daten;
  const skillName = window.RollForLoot.skills.skillName(teil.skill);

  return `<div class="rfl-card rfl-anforderung">
    <header class="rfl-kopf">
      <i class="fa-solid fa-knife-kitchen"></i>
      <div>
        <h3>${esc(teil.name)}</h3>
        <span class="rfl-von">von ${esc(kreatur.name)}</span>
      </div>
    </header>
    <div class="rfl-probe">
      <span class="rfl-skill">${esc(skillName)}</span>
      <span class="rfl-sg">SG ${teil.dc}</span>
    </div>
    ${teil.use ? `<p class="rfl-zweck">${esc(teil.use)}</p>` : ''}
    <p class="rfl-ziel">Angefordert von <strong>${esc(zielName)}</strong></p>
    ${erledigt
    ? '<p class="rfl-fertig"><i class="fa-solid fa-check"></i> Erledigt.</p>'
    : `<div class="rfl-knoepfe">
          <button type="button" data-rfl="wuerfeln">
            <i class="fa-solid fa-dice-d20"></i> Würfeln
          </button>
          <button type="button" data-rfl="eintragen" class="rfl-gm">
            <i class="fa-solid fa-pen"></i> Ergebnis eintragen
          </button>
        </div>`}
  </div>`;
}

function ergebnisHtml(daten) {
  const { ergebnis, teil, kreatur, check, eingesackt } = daten;
  const skillName = window.RollForLoot.skills.skillName(check.skill);
  const abstand = ergebnis.margin >= 0 ? `+${ergebnis.margin}` : String(ergebnis.margin);

  let beute = '';
  if (ergebnis.geschafft) {
    beute = `<div class="rfl-beute">
      <span class="rfl-menge">${ergebnis.amount}&times;</span>
      <span class="rfl-was">${esc(ergebnis.name)}</span>
      ${ergebnis.quality ? `<span class="rfl-zustand">${esc(ergebnis.quality)}</span>` : ''}
      <span class="rfl-wert">${ergebnis.value} GM</span>
    </div>`;
  }

  const knopf = ergebnis.geschafft && !eingesackt
    ? `<div class="rfl-knoepfe">
        <button type="button" data-rfl="einsacken">
          <i class="fa-solid fa-sack"></i> Ins Inventar
        </button>
      </div>`
    : eingesackt
      ? '<p class="rfl-fertig"><i class="fa-solid fa-check"></i> Eingesackt.</p>'
      : '';

  return `<div class="rfl-card rfl-ergebnis rfl-${ergebnis.tier}">
    <header class="rfl-kopf">
      <div>
        <h3>${esc(ergebnis.label)}</h3>
        <span class="rfl-von">${esc(teil.name)} von ${esc(kreatur.name)}</span>
      </div>
    </header>
    <div class="rfl-probe">
      <span class="rfl-skill">${esc(skillName)} ${check.total}</span>
      <span class="rfl-sg">gegen SG ${check.dc}</span>
      <span class="rfl-abstand">${abstand}</span>
    </div>
    ${ergebnis.kritisch === 'hoch' ? '<p class="rfl-krit">Natürliche 20.</p>' : ''}
    ${ergebnis.kritisch === 'tief' ? '<p class="rfl-krit">Natürliche 1.</p>' : ''}
    ${beute}
    <p class="rfl-text">${esc(ergebnis.text)}</p>
    ${knopf}
  </div>`;
}

/* --- Der Dialog --------------------------------------------------------- */

class ErnteApp extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-dialog`,
    tag: 'div',
    classes: ['roll-for-loot'],
    window: { title: 'Ernten', icon: 'fa-solid fa-knife-kitchen', resizable: true },
    position: { width: 620, height: 680 },
    actions: {
      senden: ErnteApp.onSenden,
      alle: ErnteApp.onAlle,
      keine: ErnteApp.onKeine,
    },
  };

  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    this.kreatur = creatureFrom(actor);
    this.profil = window.RollForLoot.profile(this.kreatur);
    this.erledigt = geerntet(actor);
    this.message = null;
  }

  get title() {
    return `Ernten: ${this.actor.name}`;
  }

  async _renderHTML() {
    return this.bodyHtml();
  }

  _replaceHTML(result, content) {
    content.innerHTML = result;
  }

  /** Die Charaktere, an die sich eine Anforderung richten kann. */
  zielOptionen() {
    const ziele = game.actors.filter((a) => a.type === 'character' && a.hasPlayerOwner);

    /*
     * Wer gerade ausgewählt ist, steht oben. Am Tisch hat der SL meistens
     * den Token dessen angeklickt, der die Leiche durchsucht.
     */
    const bevorzugt = canvas.tokens?.controlled
      ?.map((t) => t.actor)
      .filter((a) => a && a.type === 'character')
      .map((a) => a.id) || [];

    ziele.sort((a, b) => {
      const av = bevorzugt.includes(a.id) ? 0 : 1;
      const bv = bevorzugt.includes(b.id) ? 0 : 1;
      return av - bv || a.name.localeCompare(b.name, 'de');
    });

    if (!ziele.length) return '<option value="">(kein Spielercharakter in der Welt)</option>';
    return ziele.map((a) => `<option value="${a.id}">${esc(a.name)}</option>`).join('');
  }

  skillOptionen(gewaehlt) {
    return window.RollForLoot.skills.skillList()
      .map((s) => `<option value="${s.key}"${s.key === gewaehlt ? ' selected' : ''}>`
        + `${esc(s.name)}</option>`)
      .join('');
  }

  zeileHtml(teil) {
    const zustand = this.erledigt[teil.id];
    const weg = !!zustand && game.settings.get(MODULE_ID, 'einmalig');

    return `<li class="rfl-zeile${weg ? ' rfl-weg' : ''}">
      <label class="rfl-nimm">
        <input type="checkbox" class="rfl-take" data-id="${teil.id}"${weg ? ' disabled' : ''}>
        <span class="rfl-name">${esc(teil.name)}</span>
      </label>
      <div class="rfl-felder">
        <select class="rfl-skill-sel" data-id="${teil.id}"${weg ? ' disabled' : ''}>
          ${this.skillOptionen(teil.skill)}
        </select>
        <label>SG <input type="number" class="rfl-dc" data-id="${teil.id}"
          value="${teil.dc}" min="1" max="40"${weg ? ' disabled' : ''}></label>
        <span class="rfl-info">${esc(teil.amount)} Stk · ${teil.value} GM</span>
      </div>
      ${teil.use ? `<p class="rfl-zweck">${esc(teil.use)}</p>` : ''}
      ${weg ? `<p class="rfl-fertig">Schon abgearbeitet (${esc(zustand)}).</p>` : ''}
    </li>`;
  }

  bodyHtml() {
    const k = this.kreatur;
    const artName = k.type || 'unbekannte Art';
    const quelle = this.profil.quelle
      ? `eigener Eintrag „${esc(this.profil.quelle)}"`
      : `Rückfall auf die Art „${esc(artName)}"`;

    let html = '<div class="rfl-wrap">';

    html += `<p class="rfl-hinweis">${esc(k.name)} · ${esc(artName)} · HG ${crLabel(k.cr)}`
      + ` · ${esc(k.size)} <span class="rfl-quelle">(${quelle})</span></p>`;

    if (!this.profil.teile.length) {
      html += '<p class="rfl-leer">Hier ist nichts zu holen.</p></div>';
      return html;
    }

    if (this.message) {
      html += `<div class="rfl-note ${this.message.level}">${esc(this.message.text)}</div>`;
    }

    html += '<div class="rfl-knoepfe rfl-oben">'
      + '<button type="button" data-action="alle">Alle anhaken</button>'
      + '<button type="button" data-action="keine">Keine</button>'
      + '</div>';

    html += `<ul class="rfl-liste">${this.profil.teile.map((t) => this.zeileHtml(t)).join('')}</ul>`;

    html += '<footer class="rfl-footer">'
      + `<label>An <select class="rfl-ziel">${this.zielOptionen()}</select></label>`
      + '<button type="button" class="rfl-primary" data-action="senden">'
      + '<i class="fa-solid fa-paper-plane"></i> Wurfanforderung senden</button>'
      + '</footer>';

    html += '</div>';
    return html;
  }

  static onAlle() {
    this.element.querySelectorAll('.rfl-take:not([disabled])')
      .forEach((b) => { b.checked = true; });
  }

  static onKeine() {
    this.element.querySelectorAll('.rfl-take').forEach((b) => { b.checked = false; });
  }

  /** Liest die Zeilen aus dem Dialog, samt der Änderungen des SL. */
  auswahl() {
    const gewaehlt = [];
    this.element.querySelectorAll('.rfl-take:checked').forEach((box) => {
      const id = box.dataset.id;
      const teil = this.profil.teile.find((t) => t.id === id);
      if (!teil) return;

      const skillSel = this.element.querySelector(`.rfl-skill-sel[data-id="${id}"]`);
      const dcFeld = this.element.querySelector(`.rfl-dc[data-id="${id}"]`);

      gewaehlt.push({
        ...teil,
        skill: skillSel?.value || teil.skill,
        dc: Number(dcFeld?.value) || teil.dc,
      });
    });
    return gewaehlt;
  }

  static async onSenden() {
    const teile = this.auswahl();
    if (!teile.length) {
      this.message = { level: 'rfl-warn', text: 'Nichts angehakt.' };
      return this.render();
    }

    const zielId = this.element.querySelector('.rfl-ziel')?.value;
    const ziel = zielId ? game.actors.get(zielId) : null;
    if (!ziel) {
      this.message = { level: 'rfl-bad', text: 'Kein Charakter ausgewählt.' };
      return this.render();
    }

    const fluestern = game.settings.get(MODULE_ID, 'fluestern');
    const empfaenger = fluestern
      ? game.users.filter((u) => u.isGM || ziel.testUserPermission(u, 'OWNER')).map((u) => u.id)
      : [];

    const nachrichten = teile.map((teil) => {
      const daten = { teil, kreatur: this.kreatur, zielId: ziel.id, zielName: ziel.name };
      return {
        content: anforderungHtml(daten, false),
        speaker: ChatMessage.getSpeaker({ alias: 'Roll for Loot' }),
        whisper: empfaenger,
        flags: { [MODULE_ID]: { typ: 'anforderung', ...daten } },
      };
    });

    try {
      await ChatMessage.implementation.createDocuments(nachrichten);
      this.message = {
        level: 'rfl-ok',
        text: `${teile.length} Anforderung(en) an ${ziel.name} geschickt.`,
      };
      ErnteApp.onKeine.call(this);
    } catch (err) {
      this.message = { level: 'rfl-bad', text: `Fehlgeschlagen: ${err.message}` };
      console.error(`${MODULE_ID} |`, err);
    }
    return this.render();
  }
}

/* --- Auswerten und einsacken -------------------------------------------- */

/** Baut die Ergebniskarte und stellt sie in den Chat. */
async function ergebnisKarteSchreiben(anforderung, check, ergebnis, sprecherActor) {
  const daten = {
    typ: 'ergebnis',
    ergebnis,
    teil: anforderung.teil,
    kreatur: anforderung.kreatur,
    zielId: anforderung.zielId,
    check,
    eingesackt: false,
  };

  await ChatMessage.implementation.create({
    content: ergebnisHtml(daten),
    speaker: ChatMessage.getSpeaker({ actor: sprecherActor }),
    whisper: anforderung.whisper || [],
    flags: { [MODULE_ID]: daten },
  });
}

/** Der Spieler drückt auf "Würfeln". */
async function aufWuerfeln(message) {
  const daten = message.getFlag(MODULE_ID, 'typ') === 'anforderung'
    ? message.flags[MODULE_ID] : null;
  if (!daten) return;

  const actor = game.actors.get(daten.zielId);
  if (!actor) {
    ui.notifications.warn('Roll for Loot: Der angeforderte Charakter ist hier nicht zu finden.');
    return;
  }
  if (!actor.isOwner && !game.user.isGM) {
    ui.notifications.warn('Roll for Loot: Das ist nicht dein Charakter.');
    return;
  }

  const probe = await probeWerfen(actor, daten.teil.skill);
  if (!probe) return; // abgebrochen

  const ergebnis = window.RollForLoot.resolve({
    total: probe.total,
    die: probe.die,
    dc: daten.teil.dc,
    part: daten.teil,
  });

  const check = { skill: daten.teil.skill, total: probe.total, dc: daten.teil.dc };
  await ergebnisKarteSchreiben(daten, check, ergebnis, actor);

  /*
   * Fehlschlag heißt: Das Stück liegt noch da, jemand anderes darf ran. Nur
   * was erledigt oder verdorben ist, wird am Kadaver vermerkt.
   */
  meldeErledigt({
    messageId: message.id,
    actorUuid: ergebnis.retry ? null : daten.kreatur.uuid,
    teilId: daten.teil.id,
    zustand: ergebnis.geschafft ? 'geerntet' : 'verdorben',
  });
}

/** Der SL trägt ein Ergebnis von Hand ein, weil am Tisch gewürfelt wurde. */
async function aufEintragen(message) {
  const daten = message.flags[MODULE_ID];
  if (!daten) return;

  const { DialogV2 } = foundry.applications.api;
  const eingabe = await DialogV2.prompt({
    window: { title: 'Ergebnis eintragen' },
    content: `<p>${esc(daten.teil.name)} · SG ${daten.teil.dc}</p>
      <label>Gesamtergebnis der Probe
        <input type="number" name="total" autofocus></label>`,
    ok: {
      label: 'Auswerten',
      callback: (ev, button) => Number(button.form.elements.total.value),
    },
  }).catch(() => null);

  if (eingabe === null || Number.isNaN(eingabe)) return;

  const actor = game.actors.get(daten.zielId);
  const ergebnis = window.RollForLoot.resolve({
    total: eingabe,
    die: null, // von Hand gesetzt: keine Augenzahl, also kein Patzer
    dc: daten.teil.dc,
    part: daten.teil,
  });

  const check = { skill: daten.teil.skill, total: eingabe, dc: daten.teil.dc };
  await ergebnisKarteSchreiben(daten, check, ergebnis, actor);

  erledigtMarkieren({
    messageId: message.id,
    actorUuid: ergebnis.retry ? null : daten.kreatur.uuid,
    teilId: daten.teil.id,
    zustand: ergebnis.geschafft ? 'geerntet' : 'verdorben',
  });
}

/** Die Beute wandert in den Rucksack. */
async function aufEinsacken(message) {
  const daten = message.flags[MODULE_ID];
  if (!daten || !daten.ergebnis?.geschafft || daten.eingesackt) return;

  const actor = game.actors.get(daten.zielId);
  if (!actor) {
    ui.notifications.warn('Roll for Loot: Der Charakter ist hier nicht zu finden.');
    return;
  }
  if (!actor.isOwner && !game.user.isGM) {
    ui.notifications.warn('Roll for Loot: Das ist nicht dein Charakter.');
    return;
  }

  const item = window.RollForLoot.toItem(daten.ergebnis, daten.kreatur, daten.check);
  if (!item) return;

  try {
    await actor.createEmbeddedDocuments('Item', [item]);
    ui.notifications.info(`${item.name} liegt im Rucksack von ${actor.name}.`);
  } catch (err) {
    ui.notifications.error(`Roll for Loot: ${err.message}`);
    console.error(`${MODULE_ID} |`, err);
    return;
  }

  /*
   * Den Knopf verschwinden lassen. Die Ergebniskarte gehört dem, der
   * gewürfelt hat, deshalb darf er sie auch selbst ändern; nur wenn ihm
   * Foundry das verweigert, muss der SL ran.
   */
  const neu = { ...daten, eingesackt: true };
  const patch = {
    content: ergebnisHtml(neu),
    flags: { [MODULE_ID]: neu },
  };
  if (message.isAuthor || game.user.isGM) {
    await message.update(patch);
  } else {
    game.socket.emit(`module.${MODULE_ID}`, { aktion: 'eingesackt', daten: { messageId: message.id, patch } });
  }
}

/* --- Knöpfe verdrahten -------------------------------------------------- */

/*
 * In Foundry 13 bekommt der Hook ein echtes HTMLElement; der alte
 * renderChatMessage mit jQuery ist abgekündigt. Beide werden bedient, damit
 * das Modul auch in einer Welt läuft, die noch auf 12 steht.
 */
function karteVerdrahten(message, element) {
  const daten = message.flags?.[MODULE_ID];
  if (!daten) return;

  const el = element instanceof HTMLElement ? element : element?.[0];
  if (!el) return;

  // Was nur der SL darf, sieht auch nur der SL.
  if (!game.user.isGM) el.querySelectorAll('.rfl-gm').forEach((b) => b.remove());

  /*
   * Der Würfelknopf gehört dem angeforderten Spieler. Alle anderen sollen
   * die Karte sehen - das ist der Reiz daran - aber nicht drücken können.
   */
  if (daten.typ === 'anforderung') {
    const actor = game.actors.get(daten.zielId);
    const meiner = game.user.isGM || (actor && actor.isOwner);
    const knopf = el.querySelector('[data-rfl="wuerfeln"]');
    if (knopf && !meiner) {
      knopf.disabled = true;
      knopf.title = `Wartet auf ${daten.zielName}.`;
    }
    if (message.getFlag(MODULE_ID, 'erledigt')) {
      el.querySelectorAll('.rfl-knoepfe').forEach((b) => b.remove());
    }
  }

  el.querySelectorAll('[data-rfl]').forEach((knopf) => {
    knopf.addEventListener('click', async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      knopf.disabled = true;
      try {
        if (knopf.dataset.rfl === 'wuerfeln') await aufWuerfeln(message);
        else if (knopf.dataset.rfl === 'eintragen') await aufEintragen(message);
        else if (knopf.dataset.rfl === 'einsacken') await aufEinsacken(message);
      } finally {
        knopf.disabled = false;
      }
    });
  });
}

Hooks.on('renderChatMessageHTML', karteVerdrahten);
Hooks.on('renderChatMessage', (message, html) => {
  // Nur bedienen, wenn der neue Hook nicht existiert - sonst doppelt verdrahtet.
  if (foundry.utils.isNewerVersion(game.version, '12.999')) return;
  karteVerdrahten(message, html);
});

/* --- Einstieg am Token -------------------------------------------------- */

function oeffnen(actor) {
  if (!actor) {
    ui.notifications.warn('Roll for Loot: Kein Token ausgewählt.');
    return null;
  }
  const app = new ErnteApp(actor);
  app.render(true);
  return app;
}

Hooks.on('renderTokenHUD', (hud, html, data) => {
  if (!game.user.isGM) return;

  const el = html instanceof HTMLElement ? html : html?.[0];
  const spalte = el?.querySelector('.col.right');
  if (!spalte || spalte.querySelector('.rfl-hud')) return;

  const token = canvas.tokens.get(data._id);
  if (!token?.actor || token.actor.type === 'character') return;

  const knopf = document.createElement('button');
  knopf.type = 'button';
  knopf.className = 'control-icon rfl-hud';
  knopf.dataset.tooltip = 'Ernten';
  knopf.innerHTML = '<i class="fa-solid fa-knife-kitchen"></i>';
  knopf.addEventListener('click', () => {
    hud.clear();
    oeffnen(token.actor);
  });
  spalte.appendChild(knopf);
});

/* --- Start -------------------------------------------------------------- */

Hooks.once('init', () => {
  game.settings.register(MODULE_ID, 'einmalig', {
    name: 'Jedes Stück nur einmal',
    hint: 'Was geerntet oder verdorben ist, wird am Kadaver vermerkt und nicht '
      + 'noch einmal angeboten. Ein Fehlschlag zählt nicht: den darf der Nächste '
      + 'noch einmal versuchen.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: true,
  });

  game.settings.register(MODULE_ID, 'fluestern', {
    name: 'Wurfanforderung flüstern',
    hint: 'Die Karte geht nur an den angeforderten Spieler und den SL, statt '
      + 'für alle sichtbar im Chat zu stehen.',
    scope: 'world',
    config: true,
    type: Boolean,
    default: false,
  });
});

Hooks.once('ready', () => {
  window.RollForLoot = Object.assign(window.RollForLoot || {}, require('index'), {
    open: oeffnen,
    App: ErnteApp,
    creatureFrom,
  });

  game.socket.on(`module.${MODULE_ID}`, async ({ aktion, daten }) => {
    if (!istZustaendig()) return;
    if (aktion === 'erledigt') await erledigtMarkieren(daten);
    else if (aktion === 'eingesackt') {
      const msg = game.messages.get(daten.messageId);
      if (msg) await msg.update(daten.patch);
    }
  });

  console.log('Roll for Loot bereit. Token anklicken, Messer drücken.');
});
