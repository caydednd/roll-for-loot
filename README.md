# Beutemeister

Ernten und Plündern für Foundry VTT (dnd5e), auf Deutsch.

Der SL klickt am Kadaver auf das Messer, sucht aus, was zu holen ist, und
schickt einem Spieler eine Wurfanforderung. Der Spieler würfelt, und was
dabei herauskommt, hängt daran, **wie gut** der Wurf war — nicht nur daran,
ob er den SG geschafft hat.

Gebaut und getestet gegen **Foundry 13.350** mit **dnd5e 5.1.10**.

---

## Der Ablauf am Tisch

1. **Token anklicken, Messer drücken.** Der Dialog zeigt, was die Kreatur
   hergibt: Teil, Fertigkeit, SG, Menge und Wert.
2. **Fertigkeit und SG anpassen**, wenn es die Lage verlangt. Die
   Voreinstellung ist nur ein Vorschlag — wer dem Goblin den Beutel vom
   Gürtel schneiden lässt, stellt auf Fingerfertigkeit um.
3. **Anforderung senden.** Im Chat steht eine Karte. Drücken kann den Knopf
   nur der angeforderte Spieler (und der SL); alle anderen sehen zu.
4. **Der Spieler würfelt.** Die Ergebniskarte sagt, was er hat, und ein Knopf
   legt es in sein Inventar.

Wer am Tisch würfelt statt im Programm: Der SL hat auf jeder Karte den Knopf
**Ergebnis eintragen** und schreibt die Zahl von Hand hinein.

## Die Staffelung

Nicht geschafft oder nicht — sondern fünf Stufen, nach dem Abstand zum SG:

| Abstand zum SG | Stufe | Was passiert |
|---|---|---|
| +10 und mehr | Meisterhaft | ein Stück mehr, Zustand *makellos* (Wert ×1,5) |
| +5 bis +9 | Gelungen | ein Stück mehr, Zustand *sauber* (Wert ×1,2) |
| 0 bis +4 | Erfolg | Grundmenge zum Grundwert |
| −1 bis −9 | Fehlschlag | nichts — **aber das Stück bleibt liegen**, der Nächste darf ran |
| −10 und weniger | Verdorben | nichts, und das Stück ist hin |

Eine natürliche 20 hebt eine Stufe, eine natürliche 1 senkt eine. Keine von
beiden dreht das Ergebnis um: Eine 20, die den SG um fünfzehn verfehlt,
bleibt ein Fehlschlag — sie verdirbt das Stück nur nicht.

Ein von Hand eingetragenes Ergebnis gilt nie als Patzer. Dort gibt es keine
Augenzahl, und ein getipptes „14" soll nicht zufällig wie eine 1 wirken.

## Woher die Tabellen kommen

Zwei Quellen, in dieser Reihenfolge:

1. **`src/bestiary.js`** — eigene Einträge für einzelne Kreaturen. Der Aboleth
   hat ein Hirn, das Rostmonster Antennen, das Einhorn ein Horn.
2. **`src/types.js`** — eine Tabelle je Kreaturenart (Bestie, Drache, Riese,
   Untoter, …) als Rückfall. Damit ist **jede** Kreatur abgedeckt, auch
   selbstgebaute, für die niemand je einen Eintrag schreibt.

Ein eigener Eintrag kommt standardmäßig zu dem der Art **dazu**: Der Troll
behält die Knochen und die Haut seiner Art und bekommt das regenerierende
Gewebe obendrauf. Mit `ersetzt: true` gilt nur die eigene Liste — richtig für
alles, was mit seiner Art wenig gemein hat, etwa den Beholder.

Namen werden großzügig gesucht: Groß- und Kleinschreibung und Umlaute sind
egal, und ein Zusatz stört nicht — „Troll-Häuptling" findet den Troll.

### Eine Kreatur ergänzen

In `src/bestiary.js`:

```js
manticore: {
  teile: [
    { id: 'stachel', name: 'Schwanzstacheln', skill: 'sur', dc: 14,
      amount: '1w6', value: 25, use: 'Bolzen, Wurfgeschosse' },
  ],
},
mantikor: { alias: 'manticore' },
```

Dann `npm run build` und Foundry neu laden. Mehr ist nicht nötig — die Werte
skaliert der Beutemeister selbst.

### Skalierung

`dc` und `value` in den Tabellen sind Grundwerte für HG 1–4.

- Der **SG** steigt kaum: höchstens drei Punkte über die ganze Bandbreite.
  Ein Drachenherz ist nicht schwerer herauszutrennen, weil der Drache alt ist.
- Der **Wert** steigt kräftig (`valueFactor` in `src/harvest.js`), aber
  bewusst flacher, als das Bauchgefühl nahelegt: Mengenformel und Zustand
  multiplizieren oben drauf, und drei Faktoren übereinander laufen schnell aus
  dem Ruder.
- **Größe** gibt einen Zuschlag auf gewürfelte Mengen, nicht auf feste. Ein
  Riese hat nicht sechs Herzen, bloß weil er groß ist.

Wem die Beute zu üppig oder zu mager ist, dreht an `valueFactor` — das ist
die einzige Stelle, an der der Wert entsteht.

## Einstellungen

- **Jedes Stück nur einmal** (Vorgabe: an) — was geerntet oder verdorben ist,
  wird am Kadaver vermerkt und nicht noch einmal angeboten. Ein Fehlschlag
  zählt nicht.
- **Wurfanforderung flüstern** (Vorgabe: aus) — die Karte geht nur an den
  angeforderten Spieler und den SL.

## Einbauen

Aus dem Repo:

```powershell
npm run build
```

Dann den Ordner `module/` nach `Data/modules/beutemeister/` kopieren. Zum
Entwickeln ist eine Verknüpfung bequemer, weil jedes `npm run build` sofort
wirkt:

```powershell
New-Item -ItemType Junction -Path "$env:LOCALAPPDATA\FoundryVTT\Data\modules\beutemeister" -Target "<Repo>\module"
```

Foundry liest Module beim Start ein. Wer die Verknüpfung bei laufendem Server
anlegt, muss einmal zum Setup zurück, damit sie auftaucht.

## Aufbau

```
src/         die Logik, ohne Foundry — hier laufen die Tests
  skills.js    Fertigkeiten (dnd5e-Schlüssel, deutsche Namen)
  dice.js      Mengenformeln, "1w4" wie "1d4"
  types.js     Tabelle je Kreaturenart
  bestiary.js  eigene Einträge für einzelne Kreaturen
  harvest.js   führt beides zusammen, skaliert nach HG und Größe
  outcome.js   Wurf -> Stufe -> Beute
  loot.js      Beute -> dnd5e-Gegenstand
tools/
  module/      alles, was nur Foundry angeht (Dialog, Chat-Karten, CSS)
  build-module.js  baut module/ aus src/ und tools/module/
module/      erzeugt — nicht von Hand bearbeiten
```

Dieselbe Bauweise wie beim Mob-Konverter: Der Code in `src/` kennt Foundry
nicht und ist darum ohne laufenden Server testbar. Was Foundry braucht,
steht in `tools/module/` und kommt beim Bauen davor.

```powershell
npm test
```

## Entwickler-Einstieg

In der Konsole:

```js
Beutemeister.open(game.actors.getName('Troll'));   // Dialog öffnen
Beutemeister.profile({ name: 'Aboleth', type: 'aberration', cr: 10 });
```

## Lizenz

MIT.
