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
