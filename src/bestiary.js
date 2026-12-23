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
