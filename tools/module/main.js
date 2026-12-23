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
