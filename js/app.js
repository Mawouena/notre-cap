/* NOTRE CAP : démarrage, verrouillage, navigation et pages d'accueil / parcours / paramètres. */
import { CONFIG } from './config.js';
import { Store } from './storage.js';
import { Sync } from './sync.js';
import { MODULES, CITATIONS } from './data.js';
import { esc, $, $$, toast, bar, pct, fmtDate, today, download } from './ui.js';
import { guidedView, progressGuided, roueView, progressRoue } from './guided.js';
import { myRecs } from './crud.js';
import * as P from './planning.js';
import { mandalaView, progressMandala } from './mandala.js';
import { dashboardView, charteView, anneesView, exportCSV, planningPDF } from './dashboard.js';

/* ---------- progression du parcours ---------- */
const has = (t, perYear = true) => myRecs(t, perYear).length > 0 ? 1 : 0;
const PROG = {
  bilan: () => progressGuided('bilan'), valeurs: () => progressGuided('valeurs'), vision: () => progressGuided('vision'), mission: () => progressGuided('mission'), roue: progressRoue,
  objectifs_lt: () => has('objectif_lt', false), objectifs: () => has('objectif'), mandala: progressMandala, woop: () => has('woop'), budget: () => has('budget'), cycles: () => has('cycle'), calendrier: () => has('evenement'), habitudes: () => has('habitude', false)
};
const steps = () => MODULES.filter(m => m.parcours);
const parcours = () => { const s = steps(); return s.reduce((a, m) => a + (PROG[m.id] ? PROG[m.id]() : 0), 0) / s.length; };
const nextStep = () => steps().find(m => (PROG[m.id]?.() || 0) < 1) || steps()[0];

const VIEWS = {
  accueil: home, parcours: parcoursView, bilan: guidedView('bilan'), valeurs: guidedView('valeurs'), vision: guidedView('vision'), mission: guidedView('mission'), dialogues: guidedView('dialogues'), roue: roueView,
  objectifs_lt: P.objectifsLtView, objectifs: P.objectifsView, mandala: mandalaView, woop: P.woopView, budget: P.budgetView, cycles: P.cyclesView, calendrier: P.calendrierView, habitudes: P.habitudesView, revues: P.revuesView,
  dashboard: el => dashboardView(el, { parcours }), charte: charteView, imprevus: P.imprevusView, memoire: P.memoireView, annees: anneesView, params: paramsView
};

/* ---------- accueil ---------- */
function home(el) {
  const n = nextStep(), started = parcours() > 0, last = Store.meta.lastActivity;
  const q = CITATIONS[new Date().getDate() % CITATIONS.length];
  el.innerHTML = `<section class="hero"><p class="eyebrow">Planification ${Store.year}</p><h1>Espoire &amp; Mawéna</h1><p class="lead">Bienvenue, ${esc(Store.user)}. Ici, vous construisez ensemble votre foyer : d’abord ce qui compte, ensuite ce que vous faites.</p>
    <div class="ring" style="--p:${Math.round(parcours() * 100)}"><b>${pct(parcours())}</b><span>du parcours</span></div><p class="muted">Dernière activité : ${new Date(last).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</p>
    <div class="row wrap"><a class="btn" href="#/${n.id}">${started ? 'Reprendre notre parcours' : 'Commencer notre planification'}</a>${started ? `<a class="btn alt" href="#/parcours">Voir toutes les étapes</a>` : ''}</div></section>
    <blockquote class="quote">« ${esc(q)} »</blockquote>
    <div class="card"><h2>Notre charte d’utilisation</h2><ul class="charter"><li>Nous nous écoutons.</li><li>Nous respectons les aspirations individuelles.</li><li>Nous prenons nos décisions ensemble.</li><li>Nous acceptons de réviser nos plans.</li><li>Nous privilégions la constance à la perfection.</li></ul></div>
    <div class="card"><h2>Comment ça marche</h2><p>Chacun répond <b>d’abord seul·e</b>, dans son espace privé. Vous choisissez ensuite ce que vous partagez, puis vous décidez ensemble dans l’espace commun. Tout est enregistré automatiquement et fonctionne sans connexion : la synchronisation se fait dès que le réseau revient.</p>${installHint()}</div>`;
  $('#inst', el) && ($('#inst', el).onclick = installApp);
}
function installHint() { return deferred ? '<p><button class="btn alt" id="inst">Installer l’application sur cet appareil</button></p>' : ''; }
let deferred = null; window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; });
async function installApp() { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; }

function parcoursView(el) {
  el.innerHTML = `<header class="page-h"><h1>Notre parcours</h1><p class="lead">Douze étapes, à votre rythme. Vous pouvez vous arrêter et reprendre : rien n’est perdu, et vous pouvez revenir sur une étape à tout moment.</p></header>
    <div class="card"><b>${pct(parcours())}</b> du parcours renseigné ${bar(parcours(), 'Parcours')}</div>
    <ol class="steps">${steps().map(m => { const p = PROG[m.id]?.() || 0; return `<li class="${p >= 1 ? 'done' : p > 0 ? 'part' : ''}"><a href="#/${m.id}"><span>${esc(m.t)}</span><small>${p >= 1 ? 'Renseigné' : p > 0 ? Math.round(p * 100) + ' %' : 'À commencer'}</small></a></li>`; }).join('')}</ol>
    <p class="muted">Étapes complémentaires : dialogue à deux, revues, tableau de bord, projet de vie, imprévus et mémoire (dans le menu).</p>`;
}

/* ---------- paramètres ---------- */
function paramsView(el) {
  const s = Store.settings, dev = s.devise;
  const sy = () => Sync.status === 'ok' ? 'Synchronisé' : Sync.status === 'sync' ? 'Synchronisation…' : Sync.status === 'offline' ? 'Hors ligne' : Sync.status === 'error' ? 'Erreur : ' + Sync.detail : 'Mode local (aucun serveur configuré)';
  el.innerHTML = `<header class="page-h"><h1>Paramètres et sauvegarde</h1></header><div class="grid2">
   <div class="card"><h2>Planification</h2><div class="fld"><label>Devise</label><input id="dev" value="${esc(dev)}" maxlength="6"></div>
     <div class="grid2"><div class="fld"><label>Objectifs majeurs communs (repère)</label><input id="lc" type="number" min="1" max="12" value="${s.limites.commun}"></div><div class="fld"><label>Objectifs majeurs individuels (repère)</label><input id="li" type="number" min="1" max="12" value="${s.limites.individuel}"></div></div><button class="btn" id="svp">Enregistrer</button></div>
   <div class="card"><h2>Synchronisation Google Sheets</h2><p id="sst"><b>${esc(sy())}</b></p><p class="muted">${Store.pending()} modification(s) en attente. Dernière synchronisation : ${Store.meta.lastSync ? new Date(Store.meta.lastSync).toLocaleString('fr-FR') : 'jamais'}.</p>
     <div class="fld"><label>Adresse du script Google (se termine par /exec)</label><input id="ep" value="${esc(s.endpoint || CONFIG.endpoint)}" placeholder="https://script.google.com/macros/s/…/exec"></div>
     <div class="row wrap"><button class="btn alt" id="spt">Enregistrer et tester</button><button class="btn" id="sgo">Synchroniser maintenant</button></div></div>
   <div class="card"><h2>Sauvegarde et exports</h2><p class="muted">Votre sauvegarde JSON contient vos données : gardez-la en lieu sûr.</p><div class="row wrap"><button class="btn alt" id="xj">Exporter tout (JSON)</button><label class="btn alt">Importer un JSON<input type="file" id="ij" accept="application/json" hidden></label><button class="btn alt" id="xc">Objectifs (CSV)</button><button class="btn alt" id="xp">Planification (PDF)</button></div></div>
   <div class="card"><h2>Rappels</h2><p class="muted">Rappels affichés quand l’application est ouverte (échéances proches, revue de la semaine). Les navigateurs n’autorisent pas tous les rappels en arrière-plan.</p><label class="switch"><input type="checkbox" id="nt" ${s.notif ? 'checked' : ''}> Activer les rappels</label>${installHint()}</div>
   <div class="card"><h2>Sécurité de cet appareil</h2><p class="muted">Vos données sont chiffrées sur cet appareil et protégées par votre code.</p><div class="row wrap"><button class="btn alt" id="lk">Verrouiller</button><button class="btn alt danger" id="rs">Effacer cet appareil</button></div></div></div>`;
  $('#svp', el).onclick = () => { s.devise = $('#dev', el).value.trim() || 'MAD'; s.limites = { commun: +$('#lc', el).value || 5, individuel: +$('#li', el).value || 5 }; Store.save(); toast('Paramètres enregistrés'); };
  $('#spt', el).onclick = async () => { s.endpoint = $('#ep', el).value.trim(); Store.save(); if (!s.endpoint) return toast('Adresse effacée : mode local'); try { await Sync.login(); toast('Connexion réussie', 'ok'); Sync.run(); } catch (e) { toast('Connexion impossible : ' + e.message, 'err'); } };
  $('#sgo', el).onclick = async () => { await Sync.run(); paramsView(el); };
  $('#xj', el).onclick = () => download(`notre-cap-sauvegarde-${today()}.json`, Store.exportJSON(), 'application/json');
  $('#ij', el).onchange = async e => { try { const n = Store.importJSON(await e.target.files[0].text()); toast(`${n} élément(s) importé(s)`, 'ok'); } catch (x) { toast('Import impossible : ' + x.message, 'err'); } };
  $('#xc', el).onclick = exportCSV; $('#xp', el).onclick = planningPDF;
  $('#nt', el).onchange = async e => { if (e.target.checked && 'Notification' in window) { const r = await Notification.requestPermission(); s.notif = r === 'granted'; if (!s.notif) { e.target.checked = false; toast('Autorisation refusée par le navigateur'); } } else s.notif = false; Store.save(); };
  $('#lk', el).onclick = lockApp; $('#rs', el).onclick = () => { if (confirm('Effacer toutes les données de cet appareil ? Ce qui est synchronisé reste sur Google Sheets.')) { Store.resetDevice(Store.user); location.reload(); } };
  $('#inst', el) && ($('#inst', el).onclick = installApp);
}

/* ---------- coquille de l'application ---------- */
function shell() {
  $('#app').hidden = false; $('#lock').hidden = true; $('#year').textContent = Store.year;
  $('#nav').innerHTML = ['', 'Réfléchir', 'Planifier', 'Organiser', 'Piloter'].map(g => `${g ? `<h3>${g}</h3>` : ''}<ul>${MODULES.filter(m => m.g === g).map(m => `<li><a href="#/${m.id}" data-m="${m.id}">${esc(m.t)}</a></li>`).join('')}</ul>`).join('');
  $('#who').textContent = Store.user; paintSync();
}
function route() {
  if (!Store.st) return; const id = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'accueil', v = VIEWS[id] || home;
  $$('[data-m]').forEach(a => a.classList.toggle('on', a.dataset.m === id)); $$('#tabbar a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#/' + id));
  $('#drawer').classList.remove('open'); const main = $('#main'); main.innerHTML = ''; try { v(main); } catch (e) { console.error(e); main.innerHTML = `<div class="card"><h2>Oups</h2><p>Cette page n’a pas pu s’afficher (${esc(e.message)}). Vos données ne sont pas perdues.</p></div>`; }
  const a = main.parentElement; a.scrollTo ? a.scrollTo(0, 0) : window.scrollTo(0, 0); main.focus({ preventScroll: true });
  const arch = Store.get(Store.keyId('annee', 'statut', 'commun', Store.year)); $('#archbar').hidden = !(arch && arch.data.statut === 'archivée');
}
function paintSync() {
  const b = $('#sync'); if (!b) return; const n = Store.pending();
  const map = { ok: ['ok', 'Synchronisé'], sync: ['sync', 'Synchronisation…'], offline: ['off', n ? `Hors ligne · ${n} en attente` : 'Hors ligne'], error: ['err', 'Erreur de synchronisation'], local: ['off', n ? `Local · ${n} non synchronisé` : 'Local'] };
  const [c, t] = map[Sync.status] || map.local; b.className = 'sync ' + c; b.textContent = (Sync.status === 'ok' && n ? `${n} en attente` : t); b.title = Sync.detail || t;
}
Sync.on(paintSync); Store.on(paintSync);
function lockApp() { Store.lock(); location.hash = ''; location.reload(); }

/* ---------- écran de verrouillage ---------- */
function lockScreen() {
  const box = $('#lock'); box.hidden = false; $('#app').hidden = true; const last = Store.lastUser();
  let user = CONFIG.utilisateurs.includes(last) ? last : null;
  const draw = () => {
    const first = user && !Store.hasVault(user);
    box.innerHTML = `<div class="lockcard"><h1>NOTRE CAP</h1><p class="muted">Espoire &amp; Mawéna</p>
      <div class="who">${CONFIG.utilisateurs.map(u => `<button class="${u === user ? 'on' : ''}" data-u="${u}">${esc(u)}</button>`).join('')}</div>
      ${user ? `<form id="lf" autocomplete="off"><div class="fld"><label for="code">${first ? 'Choisis ton code secret (6 caractères minimum)' : 'Ton code secret'}</label><input id="code" type="password" minlength="6" autocomplete="${first ? 'new-password' : 'current-password'}" required></div>
      ${first ? `<div class="fld"><label for="code2">Confirme ton code</label><input id="code2" type="password" autocomplete="new-password" required></div><div class="fld"><label for="ep0">Adresse du script Google (facultatif, modifiable plus tard)</label><input id="ep0" value="${esc(CONFIG.endpoint)}" placeholder="https://script.google.com/macros/s/…/exec"></div><p class="muted small">Sur un nouvel appareil, utilise le même code que celui défini dans Google Sheets : tes données seront récupérées.</p>` : ''}
      <p class="err" id="lerr" role="alert"></p><button class="btn block">${first ? 'Créer mon espace' : 'Ouvrir'}</button></form>
      ${!first ? '<p><button class="link" id="forgot">Code oublié ou nouvel appareil ?</button></p>' : ''}` : '<p class="muted">Qui es-tu ?</p>'}</div>`;
    $$('[data-u]', box).forEach(b => b.onclick = () => { user = b.dataset.u; draw(); });
    const f = $('#lf', box); if (!f) return; $('#code', box).focus();
    const fg = $('#forgot', box); if (fg) fg.onclick = () => { if (confirm('Pour repartir de zéro sur cet appareil, les données locales seront effacées puis récupérées depuis Google Sheets si la synchronisation est configurée. Continuer ?')) { Store.resetDevice(user); draw(); } };
    f.onsubmit = async e => {
      e.preventDefault(); const code = $('#code', box).value, err = $('#lerr', box); err.textContent = ''; $('button.btn', box).disabled = true;
      try {
        if (first) {
          if (code.length < 6) throw new Error('6 caractères minimum');
          if (code !== $('#code2', box).value) throw new Error('Les deux codes ne correspondent pas');
          await Store.create(user, code); const ep = $('#ep0', box).value.trim(); if (ep) { Store.settings.endpoint = ep; Store.save(); try { await Sync.login(); } catch (x) { toast('Serveur non joint : ' + x.message + '. Mode local pour l’instant.', 'err'); } }
        } else await Store.unlock(user, code);
        start();
      } catch (x) { err.textContent = x.message; $('button.btn', box).disabled = false; }
    };
  };
  draw();
}
function start() {
  shell(); route(); Sync.run(); Sync.schedule(); setTimeout(rappels, 1500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') Store.flushNow(); else Sync.run(); });
}
function rappels() {
  if (!Store.settings.notif || !('Notification' in window) || Notification.permission !== 'granted') return;
  const t0 = today(), t1 = new Date(Date.now() + 864e5).toISOString().slice(0, 10), todo = P.calEvents().filter(e => e.date === t0 || e.date === t1);
  const msgs = todo.slice(0, 3).map(e => `${fmtDate(e.date)} : ${e.t}`); if (new Date().getDay() === 0 && P.prochaineRevue().startsWith('Revue hebdo')) msgs.push('C’est dimanche : votre revue hebdomadaire vous attend.');
  navigator.serviceWorker?.ready.then(r => msgs.forEach(m => r.showNotification('NOTRE CAP', { body: m, icon: 'assets/icons/icon-192.png', tag: m })));
}

/* ---------- initialisation ---------- */
window.addEventListener('hashchange', route);
$('#menu').onclick = () => $('#drawer').classList.toggle('open'); $('#lockbtn').onclick = lockApp; $('#yearbtn').onclick = () => location.hash = '#/annees'; $('#sync').onclick = () => Sync.run();
$('#drawer').addEventListener('click', e => { if (e.target.id === 'drawer') $('#drawer').classList.remove('open'); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('service-worker.js').catch(console.warn);
lockScreen();
