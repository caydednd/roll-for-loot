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
