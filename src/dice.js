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
