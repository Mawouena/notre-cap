/* Tableau de bord, projet de vie (charte), années et exports. */
import { Store } from './storage.js';
import { SCHEMAS, DOMAINES, DOM_LABEL, VALEURS, MOIS } from './data.js';
import { esc, $, $$, money, pct, today, fmtDate, bar, toast, printView, download, modal, closeModal } from './ui.js';
import { myRecs, visible, progOf, tabs } from './crud.js';
import { guidedView } from './guided.js';
import { isLate, calcBudget, execRate, habitRate, prochaineRevue, calEvents } from './planning.js';

const view = who => r => who === 'tous' || (who === 'commun' ? r.owner === 'commun' : r.owner === Store.user);

export function dashboardView(el, { parcours }) {
  let who = 'tous';
  const draw = () => {
    const f = view(who), goals = myRecs('objectif').filter(f).filter(r => r.data.statut !== 'Brouillon' && r.data.statut !== 'Abandonné');
    const done = goals.filter(r => r.data.statut === 'Terminé'), late = goals.filter(r => isLate(r.data)), cur = goals.filter(r => !['Terminé'].includes(r.data.statut));
    const t0 = today(), t30 = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), prox = calEvents().filter(e => e.date >= t0 && e.date <= t30).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
    const habs = myRecs('habitude', false).filter(f), hr = habs.length ? habs.reduce((s, h) => s + habitRate(h), 0) / habs.length : null;
    const q = Math.floor(new Date().getMonth() / 3) + 1, ex = execRate(q), dev = Store.settings.devise, bud = calcBudget(-1), fin = goals.filter(r => r.data.domaine === 'fin');
    const byDom = DOMAINES.map(d => [d.l, goals.filter(r => r.data.domaine === d.v && r.data.priorite === 'Haute').length, goals.filter(r => r.data.domaine === d.v).length]).filter(x => x[2]);
    const mx = Math.max(1, ...byDom.map(x => x[2]));
    el.innerHTML = `<header class="page-h"><h1>Tableau de bord ${Store.year}</h1><div class="row"><select id="dw"><option value="tous">Vue d’ensemble</option><option value="${Store.user}">Vue individuelle (moi)</option><option value="commun">Vue commune</option></select></div></header>
      <p class="muted">Chaque indicateur est calculé séparément : on n’additionne pas des choses de nature différente.</p>
      <div class="stats"><div class="stat"><b>${cur.length}</b><span>objectifs en cours</span></div><div class="stat good"><b>${done.length}</b><span>terminés</span></div><div class="stat ${late.length ? 'neg' : ''}"><b>${late.length}</b><span>en retard</span></div><div class="stat"><b>${hr == null ? '–' : pct(hr)}</b><span>régularité des habitudes (4 sem.)</span></div></div>
      <div class="grid2">
      <div class="card"><h3>Progression de notre parcours</h3><p><b>${pct(parcours())}</b> des étapes de réflexion et de planification renseignées</p>${bar(parcours(), 'Parcours')}</div>
      <div class="card"><h3>Avancement du trimestre ${q}</h3><p>Exécution des actions : <b>${ex.prevu ? pct(ex.taux) : '–'}</b> (${ex.fait}/${ex.prevu})</p>${bar(ex.taux, 'Exécution')}</div>
      <div class="card"><h3>Progression financière</h3><p>Solde annuel prévu : <b>${money(bud.solde, dev)}</b> · taux d’épargne ${pct(bud.taux)}</p>${fin.map(r => `<p>${esc(r.data.nom)}${bar(progOf(r.data), r.data.nom)}</p>`).join('') || '<p class="muted">Aucun objectif financier.</p>'}</div>
      <div class="card"><h3>Prochaines échéances (30 jours)</h3>${prox.length ? `<ul>${prox.map(e => `<li><b>${fmtDate(e.date)}</b> ${esc(e.t)}</li>`).join('')}</ul>` : '<p class="muted">Rien dans les 30 prochains jours.</p>'}</div>
      <div class="card"><h3>Priorités par domaine</h3>${byDom.length ? byDom.map(([l, h, n]) => `<div class="hb"><span>${esc(l)}</span><div class="bar"><i style="width:${n / mx * 100}%"></i></div><small>${n} dont ${h} haute(s)</small></div>`).join('') : '<p class="muted">Aucun objectif actif.</p>'}</div>
      <div class="card"><h3>Prochain bilan à effectuer</h3><p><b>${esc(prochaineRevue())}</b></p><a class="btn alt sm" href="#/revues">Faire une revue</a></div></div>`;
    $('#dw', el).value = who; $('#dw', el).onchange = e => { who = e.target.value; draw(); };
  };
  draw();
}

/* ---------------- Notre projet de vie ---------------- */
export function charteView(el) {
  const get = (type, key, owner, year = 0) => Store.get(Store.keyId(type, key, owner, year))?.data || {};
  const me = Store.user, other = Store.partner;
  const sig = u => Store.get(Store.keyId('parametre', 'signature', u, Store.year));
  const build = () => {
    const val = get('valeurs', 'valeurs', 'commun'), mis = get('mission', 'mission', 'commun'), vis = get('vision', 'vision', 'commun'), ch = get('parametre', 'charte', 'commun'), fi = get('parametre', 'finances', 'commun'), dial = get('dialogue', 'dialogues', 'commun');
    const sec = (t, h) => h ? `<section><h2>${esc(t)}</h2>${h}</section>` : '';
    const p = t => t ? `<p>${esc(t).replace(/\n/g, '<br>')}</p>` : '';
    const ol = a => a.length ? `<ul>${a.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
    const goals = myRecs('objectif').filter(r => r.owner === 'commun' && r.data.statut !== 'Brouillon' && r.data.statut !== 'Abandonné');
    const indiv = myRecs('objectif').filter(r => r.owner !== 'commun' && r.vis === 'commun' && r.data.statut !== 'Brouillon');
    const habs = myRecs('habitude', false).filter(r => r.owner === 'commun'), rout = myRecs('routine', false).filter(r => r.owner === 'commun');
    return `<div class="charte"><h1>NOTRE PROJET DE VIE</h1><p class="sub">${'Espoire &amp; Mawéna'} · ${Store.year}</p>
      ${sec('Notre identité', p(`Nous sommes Espoire et Mawéna, un couple qui construit ensemble son foyer. Notre cap pour ${Store.year} est décrit dans ce document.`))}
      ${sec('Nos valeurs', ol((val.communes?.sel || []).map(v => `<b>${esc(v)}</b> ${esc(val.communes.sens?.[v] || '')}`)))}
      ${sec('Notre mission', p(mis.declaration))}${sec('Notre vision', p(vis.s))}${sec('Nos principes', p(val.nonneg) + p(val.regles))}
      ${sec('Nos objectifs communs', ol(goals.map(r => `<b>${esc(r.data.nom)}</b> · ${esc(DOM_LABEL[r.data.domaine] || '')}${r.data.fin ? ' · avant le ' + fmtDate(r.data.fin) : ''}${r.data.indicateur ? ' · ' + esc(r.data.indicateur) + ' : ' + esc(r.data.vcible) : ''}`)))}
      ${sec('Nos engagements individuels (partagés)', ol(indiv.map(r => `<b>${esc(r.owner)}</b> : ${esc(r.data.nom)}`)) + p(ch.engagements))}
      ${sec('Nos priorités financières', p(fi.regles) + ol(myRecs('objectif').filter(r => r.owner === 'commun' && r.data.domaine === 'fin').map(r => esc(r.data.nom))))}
      ${sec('Nos habitudes', ol(habs.map(h => `${esc(h.data.nom)} (${h.data.objectifHebdo}×/semaine)`)))}
      ${sec('Notre organisation', p(ch.organisation) + ol(rout.map(r => `${esc(r.data.nom)} : ${esc(r.data.frequence)} ${esc(r.data.precision || '')}`)))}
      ${sec('Nos règles de communication', p(ch.communication))}
      ${sec('Notre système de revue', '<ul><li>Revue hebdomadaire : 15 à 30 minutes.</li><li>Revue mensuelle : 45 minutes.</li><li>Retraite trimestrielle de bilan.</li><li>Retraite annuelle pour préparer l’année suivante.</li></ul>')}
      <section class="sign"><h2>Signatures</h2><div class="sg">${['Espoire', 'Mawéna'].map(u => { const s = sig(u); return `<div><b>${esc(u)}</b><br>${s ? `<em>Signé le ${fmtDate(s.data.date)}</em>` : '<span class="muted">En attente</span>'}</div>`; }).join('')}</div></section></div>`;
  };
  const draw = () => {
    const mine = sig(me);
    el.innerHTML = `<header class="page-h"><h1>Notre projet de vie</h1><p class="lead">Ce document se construit à partir de tout ce que vous avez renseigné. Complétez les derniers éléments, relisez-le ensemble, puis signez symboliquement.</p></header><div id="t"></div>`;
    tabs($('#t', el), [{ l: 'Document', r: d => {
      d.innerHTML = `<div class="row wrap"><button class="btn" id="cpdf">Exporter en PDF</button><button class="btn alt" id="csign" ${mine ? 'disabled' : ''}>${mine ? 'Tu as signé' : 'Signer symboliquement'}</button></div><div class="card paper">${build()}</div>`;
      $('#cpdf', d).onclick = () => printView(build()); $('#csign', d).onclick = () => { if (confirm('Signer symboliquement « Notre projet de vie » ? Vous pourrez le réviser plus tard.')) { Store.upsertKey('parametre', 'signature', me, Store.year, 'commun', { date: today() }); draw(); } };
    } }, { l: 'À compléter', r: d => guidedView('charte', { embed: 1 })(d) }]);
  };
  draw();
}

/* ---------------- Années et archives ---------------- */
function statsAnnee(y) {
  const g = Store.all('objectif', r => visible(r) && r.year === y), a = Store.all('action', r => visible(r) && r.year === y), b = Store.all('budget', r => visible(r) && r.year === y);
  const rev = b.filter(r => r.data.nature === 'Revenu').reduce((s, r) => s + (Number(r.data.montant) || 0) * (r.data.mois === 'Tous les mois' ? 12 : 1), 0);
  const dep = b.filter(r => r.data.nature !== 'Revenu').reduce((s, r) => s + (Number(r.data.montant) || 0) * (r.data.mois === 'Tous les mois' ? 12 : 1), 0);
  return { g: g.length, t: g.filter(r => r.data.statut === 'Terminé').length, af: a.filter(r => r.data.fait).length, ap: a.length, rev, dep };
}
export function anneesView(el) {
  const years = () => [...new Set([Store.year, ...Store.all(null, r => r.year > 0).map(r => r.year)])].sort();
  const draw = () => {
    const ys = years(), st = y => Store.get(Store.keyId('annee', 'statut', 'commun', y))?.data.statut || 'active', dev = Store.settings.devise;
    el.innerHTML = `<header class="page-h"><h1>Années et archives</h1><p class="lead">Rien n’est jamais écrasé : chaque année garde ses objectifs, ses bilans et ses chiffres. En fin d’année, archivez, reportez ce qui doit l’être (après validation) et ouvrez la suivante.</p></header>
      <div class="card"><h2>Comparer les années</h2><div class="tablewrap"><table><thead><tr><th>Année</th><th>État</th><th>Objectifs</th><th>Terminés</th><th>Actions faites</th><th>Revenus prévus</th><th>Dépenses prévues</th></tr></thead><tbody>${ys.map(y => { const s = statsAnnee(y); return `<tr><td><b>${y}</b>${y === Store.year ? ' (en cours)' : ''}</td><td>${esc(st(y))}</td><td>${s.g}</td><td>${s.t}</td><td>${s.ap ? s.af + '/' + s.ap : '–'}</td><td>${money(s.rev, dev)}</td><td>${money(s.dep, dev)}</td></tr>`; }).join('')}</tbody></table></div></div>
      <div class="grid2"><div class="card"><h3>Archiver ${Store.year}</h3><p class="muted">L’année reste consultable. Faites d’abord votre revue annuelle.</p><button class="btn alt" id="arch" ${st(Store.year) === 'archivée' ? 'disabled' : ''}>${st(Store.year) === 'archivée' ? 'Année archivée' : 'Archiver cette année'}</button></div>
      <div class="card"><h3>Créer une nouvelle année</h3><p class="muted">Les valeurs, les domaines, la mission et la vision restent. Vous choisissez les objectifs à reporter, ils arrivent en brouillon.</p><button class="btn" id="newy">Préparer ${Store.year + 1}</button></div></div>
      <div class="card"><h3>Changer d’année affichée</h3><div class="row">${ys.map(y => `<button class="btn ${y === Store.year ? '' : 'alt'} sm" data-y="${y}">${y}</button>`).join('')}</div></div>`;
    $$('[data-y]', el).forEach(b => b.onclick = () => { Store.settings.annee = +b.dataset.y; Store.save(); document.getElementById('year').textContent = Store.year; draw(); });
    $('#arch', el).onclick = () => { if (confirm(`Archiver ${Store.year} ? Vos données restent intactes.`)) { Store.upsertKey('annee', 'statut', 'commun', Store.year, 'commun', { statut: 'archivée', date: today() }); draw(); } };
    $('#newy', el).onclick = () => {
      const open = myRecs('objectif').filter(r => !['Terminé', 'Abandonné'].includes(r.data.statut) && r.data.statut !== 'Brouillon');
      modal(`Préparer ${Store.year + 1}`, `<form id="nf"><p>Quels objectifs non terminés voulez-vous reporter ? Ils seront copiés en brouillon, à réviser.</p>${open.map(r => `<label class="chip"><input type="checkbox" value="${r.id}" checked><span>${esc(r.data.nom)}</span></label>`).join('') || '<p class="muted">Aucun objectif à reporter.</p>'}<p class="muted">Pensez aussi à réviser votre vision à long terme.</p><div class="row end"><button class="btn">Créer ${Store.year + 1}</button></div></form>`, { onMount: d => $('#nf', d).onsubmit = e => {
        e.preventDefault(); const ny = Store.year + 1;
        $$('input:checked', d).forEach(i => { const r = Store.get(i.value); Store.put({ type: 'objectif', owner: r.owner, year: ny, vis: r.vis, data: { ...r.data, statut: 'Brouillon', vactuel: '', reporteDe: Store.year } }); });
        Store.upsertKey('annee', 'statut', 'commun', ny, 'commun', { statut: 'active', date: today() }); Store.settings.annee = ny; Store.save(); document.getElementById('year').textContent = ny; closeModal(); toast(`Année ${ny} créée`); draw();
      } });
    };
  };
  draw();
}

/* ---------------- Exports ---------------- */
export function exportCSV() {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`; const rows = [['Nom', 'Domaine', 'Portée', 'Responsable', 'Début', 'Échéance', 'Priorité', 'Statut', 'Indicateur', 'Initiale', 'Cible', 'Actuelle', 'Progression', 'Budget']];
  myRecs('objectif').forEach(r => { const d = r.data; rows.push([d.nom, DOM_LABEL[d.domaine], r.owner === 'commun' ? 'Commun' : 'Individuel (' + r.owner + ')', d.resp, d.debut, d.fin, d.priorite, d.statut, d.indicateur, d.vinit, d.vcible, d.vactuel, Math.round(progOf(d) * 100) + '%', d.budget]); });
  download(`objectifs-${Store.year}.csv`, '\ufeff' + rows.map(r => r.map(q).join(';')).join('\n'), 'text/csv');
}
export function planningPDF() {
  const g = myRecs('objectif'), dev = Store.settings.devise;
  printView(`<h1>Planification ${Store.year}</h1><h2>Objectifs</h2><table><thead><tr><th>Objectif</th><th>Domaine</th><th>Portée</th><th>Échéance</th><th>Statut</th><th>Progression</th></tr></thead><tbody>${g.map(r => `<tr><td>${esc(r.data.nom)}</td><td>${esc(DOM_LABEL[r.data.domaine] || '')}</td><td>${esc(r.owner === 'commun' ? 'Commun' : r.owner)}</td><td>${fmtDate(r.data.fin)}</td><td>${esc(r.data.statut)}</td><td>${Math.round(progOf(r.data) * 100)} %</td></tr>`).join('')}</tbody></table>
  <h2>Cycles de 12 semaines</h2>${[1, 2, 3, 4].map(c => { const e = execRate(c); return `<p><b>Cycle ${c}</b> : ${e.fait}/${e.prevu} actions faites</p>`; }).join('')}<h2>Budget annuel prévu</h2><p>${(b => `Revenus ${money(b.rev, dev)}, dépenses ${money(b.dep, dev)}, épargne ${money(b.ep, dev)}, solde ${money(b.solde, dev)}`)(calcBudget(-1))}</p>`);
}
