/* Objectifs, WOOP, budget, cycles de 12 semaines, calendrier, habitudes, revues, imprévus, mémoire. */
import { Store } from './storage.js';
import { DOMAINES, DOM_LABEL, PRIORITES, STATUTS, NATURES, CAT_CAL, MOIS, REVUES } from './data.js';
import { esc, $, $$, money, pct, today, fmtDate, bar, toast } from './ui.js';
import { crud, tabs, visible, ofYear, myRecs, refOpts, progOf, canEdit } from './crud.js';
import { guidedView } from './guided.js';

const RESP = () => [...Store.settings.utilisateurs || ['Espoire', 'Mawéna'], 'Les deux'];
const goalLabel = refOpts('objectif');
const sel = a => a.map(x => ({ v: x, l: x }));

/* ---------------- SMART ---------------- */
export const smart = d => ({
  S: (d.nom || '').length >= 8 && (d.description || '').length >= 20 && !!d.domaine,
  M: !!d.indicateur && d.vcible !== '' && d.vcible != null,
  A: !!d.resp && (d.ressources || '').length >= 5,
  R: (d.pertinence || '').length >= 10 && !!d.priorite,
  T: !!d.debut && !!d.fin && d.fin >= d.debut
});
const SMART_TXT = { S: 'Spécifique : un nom clair, une description d’au moins 20 caractères, un domaine', M: 'Mesurable : un indicateur et une valeur cible', A: 'Atteignable : un responsable et les ressources nécessaires', R: 'Pertinent : pourquoi c’est important, et une priorité', T: 'Temporel : une date de début et une date limite' };

export const OBJ_LT = {
  type: 'objectif_lt', titre: 'Mes ambitions à long terme', perYear: false, quiDefaut: 'commun', vide: 'Pas encore d’ambition. Pensez à 3, 5 et 10 ans.',
  aide: 'Distinguez vos ambitions personnelles de vos ambitions communes. Elles guideront les objectifs de chaque année.',
  champs: [{ k: 'titre', l: 'Intitulé', t: 'text', req: 1 }, { k: 'description', l: 'Description', t: 'area' }, { k: 'domaine', l: 'Domaine concerné', t: 'select', opts: DOMAINES, req: 1 },
    { k: 'horizon', l: 'Horizon', t: 'select', opts: ['3 ans', '5 ans', '10 ans'], req: 1 }, { k: 'priorite', l: 'Priorité', t: 'select', opts: PRIORITES }, { k: 'resp', l: 'Personne responsable', t: 'select', opts: ['Espoire', 'Mawéna', 'Les deux'] },
    { k: 'resultat', l: 'Résultat attendu', t: 'area', rows: 2 }, { k: 'conditions', l: 'Conditions de réussite', t: 'area', rows: 2 }],
  carte: d => ({ t: d.titre, s: d.description, tags: [d.horizon, DOM_LABEL[d.domaine], d.priorite && 'Priorité ' + d.priorite.toLowerCase(), d.resp] })
};
export const OBJ = {
  type: 'objectif', titre: 'Objectifs de l’année', quiDefaut: 'commun', vide: 'Aucun objectif pour cette année. Un brouillon suffit pour commencer.',
  aide: 'Un objectif vague peut être gardé en brouillon. Il ne passe en « à faire » ou « en cours » que lorsqu’il est spécifique, mesurable, atteignable, pertinent et daté.',
  defauts: { statut: 'Brouillon' },
  champs: [{ k: 'nom', l: 'Nom de l’objectif', t: 'text', req: 1 }, { k: 'description', l: 'Description', t: 'area', rows: 3 }, { k: 'domaine', l: 'Domaine', t: 'select', opts: DOMAINES, req: 1 },
    { k: 'resp', l: 'Responsable', t: 'select', opts: ['Espoire', 'Mawéna', 'Les deux'] }, { k: 'debut', l: 'Date de début', t: 'date' }, { k: 'fin', l: 'Date limite', t: 'date' },
    { k: 'priorite', l: 'Priorité', t: 'select', opts: PRIORITES }, { k: 'indicateur', l: 'Indicateur de réussite', t: 'text', ex: 'Épargne commune (MAD)' },
    { k: 'vinit', l: 'Valeur initiale', t: 'number' }, { k: 'vcible', l: 'Valeur cible', t: 'number' }, { k: 'vactuel', l: 'Valeur actuelle', t: 'number' },
    { k: 'budget', l: 'Budget estimatif', t: 'number' }, { k: 'ressources', l: 'Ressources nécessaires', t: 'area', rows: 2 },
    { k: 'pertinence', l: 'Pourquoi est-ce important pour nous ?', t: 'area', rows: 2 }, { k: 'lt', l: 'Ambition à long terme liée', t: 'select', opts: refOpts('objectif_lt', d => d.titre, false) },
    { k: 'statut', l: 'Statut', t: 'select', opts: STATUTS }, { k: 'revision', l: 'Pourquoi cet objectif est-il révisé ? (un imprévu n’est pas un échec)', t: 'area', rows: 2, si: { k: 'statut', v: 'Révisé (imprévu)' } }],
  extraHTML: '<div class="smart" id="smart"></div>',
  onForm: fm => { const upd = () => { const d = {}; $$('[data-k]', fm).forEach(e => d[e.dataset.k] = e.type === 'checkbox' ? e.checked : e.value); const s = smart(d); $('#smart', fm).innerHTML = `<h3>Assistant SMART</h3><ul>${Object.keys(s).map(k => `<li class="${s[k] ? 'ok' : ''}"><b>${k}</b> ${esc(SMART_TXT[k])}</li>`).join('')}</ul>`; }; fm.addEventListener('input', upd); fm.addEventListener('change', upd); upd(); },
  valider: (d, { rec, qui }) => {
    const s = smart(d), ko = Object.keys(s).filter(k => !s[k]); let msg = '';
    if (!d.statut) d.statut = 'Brouillon';
    if (ko.length && d.statut !== 'Brouillon' && d.statut !== 'Abandonné') { d.statut = 'Brouillon'; msg = `Enregistré en brouillon : il manque ${ko.join(', ')} (SMART).`; }
    const lim = Store.settings.limites, scope = qui === 'commun' ? 'commun' : 'individuel';
    const n = Store.all('objectif', r => ofYear(r) && visible(r) && r.id !== rec?.id && r.data.statut !== 'Brouillon' && r.data.statut !== 'Abandonné' && (scope === 'commun' ? r.owner === 'commun' : r.owner === Store.user)).length + (d.statut !== 'Brouillon' ? 1 : 0);
    if (n > lim[scope]) msg += ` Attention : plus de ${lim[scope]} objectifs majeurs ${scope === 'commun' ? 'communs' : 'individuels'}, au risque de vous disperser.`;
    return { msg: msg.trim() };
  },
  carte: (d, r) => ({ t: d.nom, s: d.description, p: progOf(d), tags: [d.statut && { l: d.statut, cls: d.statut === 'Terminé' ? 'good' : d.statut === 'Brouillon' ? 'grey' : '' }, DOM_LABEL[d.domaine], d.priorite && 'Priorité ' + d.priorite.toLowerCase(), d.resp, d.fin && 'Échéance ' + fmtDate(d.fin), isLate(d) && { l: 'En retard', cls: 'warn' }] })
};
export const isLate = d => d.fin && d.fin < today() && !['Terminé', 'Abandonné', 'Brouillon'].includes(d.statut);
const KR = {
  type: 'kr', titre: 'Résultats clés (OKR)', quiDefaut: 'commun', aide: 'Un objectif décrit ce que vous voulez ; les résultats clés montrent comment vous saurez que vous y êtes arrivés (2 à 4 par objectif).', vide: 'Aucun résultat clé.',
  champs: [{ k: 'objectif', l: 'Objectif lié', t: 'select', opts: goalLabel, req: 1 }, { k: 'texte', l: 'Résultat clé', t: 'text', req: 1, ex: 'Établir un budget familial avant fin janvier' }, { k: 'unite', l: 'Unité', t: 'text', ex: 'MAD, %, fois…' },
    { k: 'vinit', l: 'Valeur initiale', t: 'number' }, { k: 'vcible', l: 'Valeur cible', t: 'number' }, { k: 'vactuel', l: 'Valeur actuelle', t: 'number' }],
  carte: d => { const g = Store.get(d.objectif); return { t: d.texte, s: g ? 'Objectif : ' + g.data.nom : '', p: progOf(d), tags: [d.unite] }; }
};
export const objectifsLtView = el => { el.innerHTML = `<header class="page-h"><h1>Objectifs à long terme</h1><p class="lead">Vos ambitions à 3, 5 et 10 ans. Elles donnent un sens à vos objectifs annuels.</p></header><div id="c"></div>`; crud(OBJ_LT, $('#c', el)); };
export const objectifsView = el => {
  const goals = () => myRecs('objectif'); const act = goals().filter(r => !['Brouillon', 'Abandonné'].includes(r.data.statut));
  const lim = Store.settings.limites, nc = act.filter(r => r.owner === 'commun').length, ni = act.filter(r => r.owner === Store.user).length;
  el.innerHTML = `<header class="page-h"><h1>Objectifs ${Store.year}</h1><p class="lead">Définissez peu d’objectifs, mais clairs. Repère indicatif : ${lim.commun} objectifs majeurs communs et ${lim.individuel} individuels (modifiable dans Paramètres).</p></header>
    <div class="stats"><div class="stat"><b>${nc}</b><span>objectifs communs actifs</span></div><div class="stat"><b>${ni}</b><span>mes objectifs actifs</span></div><div class="stat"><b>${goals().filter(r => r.data.statut === 'Brouillon').length}</b><span>brouillons</span></div></div><div id="t"></div>`;
  tabs($('#t', el), [{ l: 'Objectifs', r: d => crud(OBJ, d, { onChange: () => objectifsView(el) }) }, { l: 'Résultats clés (OKR)', r: d => crud(KR, d) }]);
};

/* ---------------- WOOP et risques ---------------- */
const WOOP = {
  type: 'woop', titre: 'Analyses WOOP', quiDefaut: 'commun', aide: 'Wish, Outcome, Obstacle, Plan : pour chaque objectif important, prévoyez ce que vous ferez quand l’obstacle apparaîtra.', vide: 'Aucune analyse WOOP.',
  champs: [{ k: 'objectif', l: 'Objectif concerné', t: 'select', opts: goalLabel }, { k: 'wish', l: 'W : que souhaitons-nous accomplir ?', t: 'area', rows: 2, req: 1 }, { k: 'outcome', l: 'O : quel résultat positif attendons-nous ?', t: 'area', rows: 2 },
    { k: 'obstacle', l: 'O : quels obstacles internes ou externes risquent de survenir ?', t: 'area', rows: 2, req: 1 }, { k: 'plan', l: 'P : si l’obstacle arrive, alors nous ferons…', t: 'area', rows: 2, req: 1, ex: 'Si notre semaine est trop chargée, nous gardons au moins un rendez-vous à deux.' }],
  carte: d => ({ t: d.wish, s: `Obstacle : ${d.obstacle}`, tags: [d.plan && 'Plan : ' + d.plan.slice(0, 70)] })
};
const RISQUE = {
  type: 'risque', titre: 'Risques', quiDefaut: 'commun', vide: 'Aucun risque noté.',
  champs: [{ k: 'description', l: 'Description du risque', t: 'area', rows: 2, req: 1 }, { k: 'objectif', l: 'Objectif concerné', t: 'select', opts: goalLabel }, { k: 'proba', l: 'Probabilité (1 à 5)', t: 'select', opts: ['1', '2', '3', '4', '5'], req: 1 }, { k: 'impact', l: 'Impact (1 à 5)', t: 'select', opts: ['1', '2', '3', '4', '5'], req: 1 },
    { k: 'prevention', l: 'Mesure préventive', t: 'area', rows: 2 }, { k: 'secours', l: 'Plan de secours', t: 'area', rows: 2 }],
  tri: (a, b) => b.data.proba * b.data.impact - a.data.proba * a.data.impact,
  carte: d => { const s = d.proba * d.impact; return { t: d.description, s: d.prevention && 'Prévention : ' + d.prevention, tags: [{ l: `Gravité ${s}/25`, cls: s >= 15 ? 'warn' : s >= 8 ? '' : 'good' }, d.secours && 'Plan de secours prévu'] }; }
};
export const woopView = el => { el.innerHTML = `<header class="page-h"><h1>WOOP et gestion des risques</h1></header><div id="t"></div>`; tabs($('#t', el), [{ l: 'WOOP', r: d => crud(WOOP, d) }, { l: 'Risques', r: d => crud(RISQUE, d) }]); };

/* ---------------- Budget ---------------- */
const BUD = {
  type: 'budget', titre: 'Lignes du budget', quiDefaut: 'commun', vide: 'Aucune ligne. Commencez par vos revenus mensuels.', aide: 'Les lignes privées ne sont visibles que par toi tant que tu ne les partages pas.',
  defauts: { mois: 'Tous les mois' },
  champs: [{ k: 'nature', l: 'Nature', t: 'select', opts: NATURES, req: 1 }, { k: 'libelle', l: 'Libellé', t: 'text', req: 1, ex: 'Salaire, loyer, épargne projet…' }, { k: 'montant', l: 'Montant', t: 'number', req: 1 }, { k: 'mois', l: 'Mois concerné', t: 'select', opts: ['Tous les mois', ...MOIS] }],
  carte: d => ({ t: `${d.libelle} : ${money(d.montant, Store.settings.devise)}`, tags: [d.nature, d.mois] })
};
const TRX = {
  type: 'transaction', titre: 'Transactions réalisées', quiDefaut: 'commun', vide: 'Aucune transaction.',
  champs: [{ k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'libelle', l: 'Libellé', t: 'text', req: 1 }, { k: 'montant', l: 'Montant', t: 'number', req: 1 }, { k: 'nature', l: 'Nature', t: 'select', opts: NATURES, req: 1 }],
  tri: (a, b) => (b.data.date || '').localeCompare(a.data.date || ''), defauts: { date: today() },
  carte: d => ({ t: `${d.libelle} : ${money(d.montant, Store.settings.devise)}`, tags: [d.nature, fmtDate(d.date)] })
};
const GRP = { rev: ['Revenu'], dep: ['Dépense fixe', 'Dépense variable', 'Charge familiale', 'Budget de projet'], ep: ['Épargne', 'Investissement', 'Fonds d’urgence'], dette: ['Dette et remboursement'] };
export function calcBudget(m /* 0-11 ou -1 pour l'année */, who = 'tous') {
  const L = myRecs('budget').filter(r => who === 'tous' || r.owner === who); const mois = m < 0 ? [...Array(12).keys()] : [m];
  const amt = (nat) => L.filter(r => nat.includes(r.data.nature)).reduce((s, r) => s + mois.reduce((t, i) => t + (r.data.mois === 'Tous les mois' || r.data.mois === MOIS[i] ? Number(r.data.montant) || 0 : 0), 0), 0);
  const rev = amt(GRP.rev), dep = amt(GRP.dep), ep = amt(GRP.ep), dette = amt(GRP.dette);
  return { rev, dep, ep, dette, solde: rev - dep - ep - dette, taux: rev ? ep / rev : 0 };
}
export function budgetView(el) {
  let m = new Date().getFullYear() === Store.year ? new Date().getMonth() : 0, who = 'tous';
  const dev = Store.settings.devise;
  const draw = () => {
    const c = calcBudget(m, who), fin = myRecs('objectif').filter(r => r.data.domaine === 'fin');
    const real = myRecs('transaction').filter(r => m < 0 || (r.data.date || '').startsWith(`${Store.year}-${String(m + 1).padStart(2, '0')}`));
    const rr = n => real.filter(r => n.includes(r.data.nature)).reduce((s, r) => s + (Number(r.data.montant) || 0), 0);
    $('#bsum', el).innerHTML = `<div class="row wrap"><select id="bm">${[['-1', `Année ${Store.year}`], ...MOIS.map((x, i) => [i, x])].map(([v, l]) => `<option value="${v}" ${+v === m ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select id="bw"><option value="tous">Tout ce que je vois</option><option value="${Store.user}">Mes lignes</option><option value="commun">Communes</option></select></div>
      <div class="stats"><div class="stat"><b>${money(c.rev, dev)}</b><span>revenus prévus</span></div><div class="stat"><b>${money(c.dep, dev)}</b><span>dépenses prévues</span></div><div class="stat"><b>${money(c.ep, dev)}</b><span>épargne et investissement</span></div><div class="stat"><b>${money(c.dette, dev)}</b><span>dettes remboursées</span></div>
      <div class="stat ${c.solde < 0 ? 'neg' : ''}"><b>${money(c.solde, dev)}</b><span>solde</span></div><div class="stat"><b>${pct(c.taux)}</b><span>taux d’épargne</span></div></div>
      <p class="muted">Réalisé sur la période : revenus ${money(rr(GRP.rev), dev)}, dépenses ${money(rr(GRP.dep), dev)}, épargne ${money(rr(GRP.ep), dev)}.</p>
      <div class="card"><h3>Objectifs financiers</h3>${fin.length ? fin.map(r => `<p>${esc(r.data.nom)}${bar(progOf(r.data), r.data.nom)}<small>${pct(progOf(r.data))}</small></p>`).join('') : '<p class="muted">Aucun objectif du domaine Finances. Ajoutez-en dans « Objectifs de l’année ».</p>'}</div>`;
    $('#bm', el).onchange = e => { m = +e.target.value; draw(); }; $('#bw', el).value = who; $('#bw', el).onchange = e => { who = e.target.value; draw(); };
  };
  el.innerHTML = `<header class="page-h"><h1>Budget familial</h1><p class="lead">Revenus, dépenses, épargne et dettes. Les devises se règlent dans Paramètres (actuellement ${esc(dev)}).</p></header><div id="bsum"></div><div id="t"></div>`;
  draw(); tabs($('#t', el), [{ l: 'Lignes du budget', r: d => crud(BUD, d, { onChange: draw }) }, { l: 'Transactions', r: d => crud(TRX, d, { onChange: draw }) }, { l: 'Nos règles', r: d => guidedView('finances', { embed: 1 })(d) }]);
}

/* ---------------- Cycles de 12 semaines ---------------- */
export const cycleStart = c => new Date(Store.year, (c - 1) * 3, 1);
export const weekStartDate = (c, w) => { const d = cycleStart(c); d.setDate(d.getDate() + (w - 1) * 7); return d; };
const CYCLE = {
  type: 'cycle', titre: 'Priorités des cycles', quiDefaut: 'commun', vide: 'Définissez 3 à 5 priorités pour chaque cycle.',
  champs: [{ k: 'cycle', l: 'Cycle', t: 'select', opts: [{ v: '1', l: 'Cycle 1 : janvier à mars' }, { v: '2', l: 'Cycle 2 : avril à juin' }, { v: '3', l: 'Cycle 3 : juillet à septembre' }, { v: '4', l: 'Cycle 4 : octobre à décembre' }], req: 1 },
    { k: 'priorites', l: 'De 3 à 5 priorités (une par ligne)', t: 'area', rows: 5, req: 1 }, { k: 'objectifs', l: 'Objectifs annuels associés', t: 'refs', opts: goalLabel }, { k: 'resultats', l: 'Résultats attendus', t: 'area', rows: 3 }],
  valider: d => { const n = d.priorites.split('\n').filter(x => x.trim()).length; return n < 3 || n > 5 ? { err: `Il faut entre 3 et 5 priorités (une par ligne) : tu en as ${n}.` } : {}; },
  tri: (a, b) => a.data.cycle - b.data.cycle,
  carte: d => ({ t: `Cycle ${d.cycle}`, s: d.priorites.split('\n').filter(x => x.trim()).map(x => '• ' + x.trim()).join('   '), tags: [`${(d.objectifs || []).length} objectif(s) lié(s)`] })
};
const ACTION = {
  type: 'action', titre: 'Actions hebdomadaires', quiDefaut: 'commun', vide: 'Aucune action planifiée.', defauts: {},
  champs: [{ k: 'cycle', l: 'Cycle', t: 'select', opts: ['1', '2', '3', '4'], req: 1 }, { k: 'semaine', l: 'Semaine du cycle (1 à 13)', t: 'select', opts: Array.from({ length: 13 }, (_, i) => String(i + 1)), req: 1 }, { k: 'texte', l: 'Action', t: 'text', req: 1 },
    { k: 'objectif', l: 'Objectif lié', t: 'select', opts: goalLabel }, { k: 'resp', l: 'Responsable', t: 'select', opts: ['Espoire', 'Mawéna', 'Les deux'] }, { k: 'echeance', l: 'Échéance', t: 'date' }, { k: 'fait', l: 'Action réalisée', t: 'check' }],
  tri: (a, b) => a.data.cycle - b.data.cycle || a.data.semaine - b.data.semaine,
  carte: d => ({ t: d.texte, tags: [`Cycle ${d.cycle}, semaine ${d.semaine}`, d.resp, d.fait ? { l: 'Fait', cls: 'good' } : { l: 'À faire', cls: 'grey' }, d.echeance && fmtDate(d.echeance)] })
};
export const execRate = (c) => { const a = myRecs('action').filter(r => (c == null || String(r.data.cycle) === String(c))); return { prevu: a.length, fait: a.filter(r => r.data.fait).length, taux: a.length ? a.filter(r => r.data.fait).length / a.length : 0 }; };
export function cyclesView(el) {
  const rows = [1, 2, 3, 4].map(c => { const e = execRate(c), goals = myRecs('cycle').filter(r => +r.data.cycle === c).flatMap(r => r.data.objectifs || []).map(i => Store.get(i)).filter(Boolean);
    const res = goals.length ? goals.reduce((s, g) => s + progOf(g.data), 0) / goals.length : null;
    return `<div class="card"><h3>Cycle ${c} <small class="muted">du ${fmtDate(cycleStart(c).toISOString().slice(0, 10))}</small></h3><p>Taux d’exécution des actions : <b>${e.prevu ? pct(e.taux) : '–'}</b> (${e.fait} faites sur ${e.prevu} prévues)</p>${bar(e.taux, 'Exécution')}
      <p>Résultats des objectifs associés : <b>${res == null ? '–' : pct(res)}</b></p>${res == null ? '' : bar(res, 'Résultats')}</div>`; }).join('');
  el.innerHTML = `<header class="page-h"><h1>Cycles de 12 semaines</h1><p class="lead">Quatre cycles pour ${Store.year}. Le taux d’exécution (actions faites ÷ actions prévues) mesure votre régularité ; le résultat des objectifs mesure ce que vous obtenez réellement : ce sont deux choses différentes.</p></header><div class="grid2">${rows}</div><div id="t"></div>`;
  tabs($('#t', el), [{ l: 'Priorités par cycle', r: d => crud(CYCLE, d, { onChange: () => cyclesView(el) }) }, { l: 'Actions hebdomadaires', r: d => crud(ACTION, d, { onChange: () => cyclesView(el) }) }]);
}

/* ---------------- Calendrier et routines ---------------- */
const EVT = {
  type: 'evenement', titre: 'Événements', quiDefaut: 'commun', vide: 'Aucun événement.', defauts: { date: today() },
  champs: [{ k: 'titre', l: 'Titre', t: 'text', req: 1 }, { k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'fin', l: 'Date de fin (si plusieurs jours)', t: 'date' }, { k: 'heure', l: 'Heure', t: 'text', ex: '18h30' }, { k: 'categorie', l: 'Catégorie', t: 'select', opts: CAT_CAL, req: 1 }, { k: 'note', l: 'Note', t: 'area', rows: 2 }],
  tri: (a, b) => (a.data.date || '').localeCompare(b.data.date || ''), carte: d => ({ t: d.titre, tags: [fmtDate(d.date), d.heure, d.categorie] })
};
const ROUT = {
  type: 'routine', titre: 'Routines', quiDefaut: 'commun', perYear: false, vide: 'Aucune routine. Prévoyez aussi des plages de repos.',
  champs: [{ k: 'nom', l: 'Routine', t: 'text', req: 1, ex: 'Rendez-vous de couple' }, { k: 'frequence', l: 'Fréquence', t: 'select', opts: ['Quotidienne', 'Hebdomadaire', 'Mensuelle', 'Trimestrielle', 'Annuelle'], req: 1 }, { k: 'precision', l: 'Précision', t: 'text', ex: 'Chaque dimanche à 20h' }, { k: 'categorie', l: 'Catégorie', t: 'select', opts: CAT_CAL }],
  carte: d => ({ t: d.nom, s: d.precision, tags: [d.frequence, d.categorie] })
};
const iso = d => d.toISOString().slice(0, 10), addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export function calEvents() {
  const ev = myRecs('evenement').map(r => ({ date: r.data.date, fin: r.data.fin || r.data.date, t: r.data.titre, c: r.data.categorie, h: r.data.heure }));
  const go = myRecs('objectif').filter(r => r.data.fin && r.data.statut !== 'Brouillon').map(r => ({ date: r.data.fin, fin: r.data.fin, t: 'Échéance : ' + r.data.nom, c: 'Échéance' }));
  return ev.concat(go);
}
export function calendrierView(el) {
  let vue = 'mois', ref = new Date(); if (ref.getFullYear() !== Store.year) ref = new Date(Store.year, 0, 1);
  const range = () => { const y = ref.getFullYear(), m = ref.getMonth();
    if (vue === 'annee') return [new Date(y, 0, 1), new Date(y, 11, 31)]; if (vue === 'trimestre') { const q = Math.floor(m / 3) * 3; return [new Date(y, q, 1), new Date(y, q + 3, 0)]; }
    if (vue === 'mois') return [new Date(y, m, 1), new Date(y, m + 1, 0)]; if (vue === 'semaine') { const d = new Date(ref), w = (d.getDay() + 6) % 7; const s = addD(d, -w); return [s, addD(s, 6)]; } return [new Date(ref), new Date(ref)]; };
  const step = n => { const y = ref.getFullYear(), m = ref.getMonth(); ref = vue === 'annee' ? new Date(y + n, m, 1) : vue === 'trimestre' ? new Date(y, m + 3 * n, 1) : vue === 'mois' ? new Date(y, m + n, 1) : addD(ref, vue === 'semaine' ? 7 * n : n); };
  const draw = () => {
    const [a, b] = range(), A = iso(a), B = iso(b); const list = calEvents().filter(e => e.date <= B && e.fin >= A).sort((x, y) => x.date.localeCompare(y.date));
    let grid = '';
    if (vue === 'mois') { const lead = (a.getDay() + 6) % 7, days = b.getDate(); grid = `<div class="mgrid">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${'<i></i>'.repeat(lead)}${Array.from({ length: days }, (_, i) => { const di = iso(new Date(a.getFullYear(), a.getMonth(), i + 1)); const es = list.filter(e => e.date <= di && e.fin >= di); return `<div class="day ${di === today() ? 'now' : ''}"><span>${i + 1}</span>${es.slice(0, 2).map(e => `<em class="c${CAT_CAL.indexOf(e.c) % 5}">${esc(e.t)}</em>`).join('')}${es.length > 2 ? `<small>+${es.length - 2}</small>` : ''}</div>`; }).join('')}</div>`; }
    const title = vue === 'annee' ? ref.getFullYear() : vue === 'jour' ? fmtDate(A) : vue === 'semaine' ? `${fmtDate(A)} au ${fmtDate(B)}` : vue === 'trimestre' ? `Trimestre du ${fmtDate(A)}` : ref.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    $('#cview', el).innerHTML = `<div class="row between wrap"><div class="row"><button class="btn alt sm" id="cp">◀</button><b>${esc(title)}</b><button class="btn alt sm" id="cn">▶</button></div><select id="cv">${['annee', 'trimestre', 'mois', 'semaine', 'jour'].map(v => `<option value="${v}" ${v === vue ? 'selected' : ''}>${v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></div>${grid}
      <div class="list">${list.length ? list.map(e => `<article class="item"><h3>${esc(e.t)}</h3><p class="muted">${fmtDate(e.date)}${e.fin !== e.date ? ' au ' + fmtDate(e.fin) : ''} ${esc(e.h || '')} · ${esc(e.c || '')}</p></article>`).join('') : '<p class="muted">Rien de prévu sur cette période : profitez-en pour vous reposer.</p>'}</div>`;
    $('#cp', el).onclick = () => { step(-1); draw(); }; $('#cn', el).onclick = () => { step(1); draw(); }; $('#cv', el).onchange = e => { vue = e.target.value; draw(); };
  };
  el.innerHTML = `<header class="page-h"><h1>Calendrier et routines</h1><p class="lead">Les échéances de vos objectifs apparaissent automatiquement. Pensez à réserver des périodes sans engagement.</p></header><div id="t"></div>`;
  tabs($('#t', el), [{ l: 'Calendrier', r: d => { d.innerHTML = '<div id="cview"></div>'; draw(); } }, { l: 'Événements', r: d => crud(EVT, d) }, { l: 'Routines', r: d => crud(ROUT, d) }]);
}

/* ---------------- Habitudes ---------------- */
const HAB = {
  type: 'habitude', titre: 'Mes habitudes', quiDefaut: 'me-commun', vide: 'Aucune habitude. Choisissez-en peu : toute la vie n’a pas à devenir une obligation.',
  defauts: { objectifHebdo: 3 }, aide: 'Quelques habitudes bien choisies valent mieux qu’une liste interminable.',
  champs: [{ k: 'nom', l: 'Habitude', t: 'text', req: 1, ex: 'Temps de prière, lecture, marche…' }, { k: 'domaine', l: 'Domaine', t: 'select', opts: DOMAINES }, { k: 'frequence', l: 'Fréquence', t: 'select', opts: ['Quotidienne', 'Plusieurs fois par semaine', 'Hebdomadaire'] }, { k: 'objectifHebdo', l: 'Objectif par semaine (1 à 7 fois)', t: 'number', req: 1 }],
  valider: d => (d.objectifHebdo < 1 || d.objectifHebdo > 7 ? { err: 'L’objectif hebdomadaire doit être entre 1 et 7.' } : {}),
  carte: d => ({ t: d.nom, tags: [d.frequence, DOM_LABEL[d.domaine], `${d.objectifHebdo}×/semaine`] })
};
const mondayOf = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); x.setHours(12, 0, 0, 0); return x; };
export function habitRate(h, weeks = 4) {
  let tot = 0, n = 0; const mon = mondayOf(new Date()); const cnt = {};
  Store.all('coche', r => r.data.h === h.id && r.data.fait).forEach(r => cnt[r.data.date] = 1);
  for (let w = 0; w < weeks; w++) { const s = addD(mon, -7 * w); let c = 0; for (let i = 0; i < 7; i++) if (cnt[iso(addD(s, i))]) c++; tot += Math.min(1, c / (h.data.objectifHebdo || 1)); n++; }
  return n ? tot / n : 0;
}
export function habitudesView(el) {
  let off = 0;
  const draw = () => {
    if (!$('#hw', el)) return;
    const mon = addD(mondayOf(new Date()), 7 * off), days = Array.from({ length: 7 }, (_, i) => addD(mon, i)), hs = myRecs('habitude', false);
    $('#hw', el).innerHTML = `<div class="row between"><button class="btn alt sm" id="hp">◀</button><b>Semaine du ${fmtDate(iso(mon))}</b><button class="btn alt sm" id="hn">▶</button></div>
      ${hs.length ? hs.map(h => { const e = canEdit(h); const done = days.filter(d => Store.get(Store.keyId('coche', `${h.id}.${iso(d)}`, h.owner, 0))?.data.fait).length; return `<div class="card"><div class="row between"><h3>${esc(h.data.nom)}</h3><span class="badge ${h.owner === 'commun' ? 'com' : 'moi'}">${esc(h.owner === 'commun' ? 'Commun' : h.owner)}</span></div>
        <div class="week">${days.map(d => { const k = Store.keyId('coche', `${h.id}.${iso(d)}`, h.owner, 0), on = Store.get(k)?.data.fait; return `<button class="dot ${on ? 'on' : ''}" ${e ? '' : 'disabled'} data-h="${h.id}" data-d="${iso(d)}" aria-pressed="${!!on}" aria-label="${fmtDate(iso(d))}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'][days.indexOf(d)]}</button>`; }).join('')}</div>
        <p>Cette semaine : ${done} / ${h.data.objectifHebdo} · Régularité sur 4 semaines : <b>${pct(habitRate(h))}</b></p>${bar(habitRate(h), h.data.nom)}</div>`; }).join('') : '<div class="card empty"><p>Ajoutez une habitude dans l’onglet « Habitudes ».</p></div>'}`;
    $('#hp', el).onclick = () => { off--; draw(); }; $('#hn', el).onclick = () => { off++; draw(); };
    $$('[data-h]', el).forEach(b => b.onclick = () => { const h = Store.get(b.dataset.h), k = Store.keyId('coche', `${h.id}.${b.dataset.d}`, h.owner, 0), on = Store.get(k)?.data.fait; Store.put({ id: k, type: 'coche', owner: h.owner, year: 0, vis: h.vis, data: { h: h.id, date: b.dataset.d, fait: !on } }); draw(); });
  };
  el.innerHTML = `<header class="page-h"><h1>Habitudes et engagements</h1></header><div id="t"></div>`;
  tabs($('#t', el), [{ l: 'Suivi de la semaine', r: d => { d.innerHTML = '<div id="hw"></div>'; draw(); } }, { l: 'Habitudes', r: d => crud(HAB, d, { onChange: draw }) }]);
}

/* ---------------- Revues ---------------- */
const RV_CHAMPS = Object.entries(REVUES).flatMap(([t, qs]) => qs.map((l, i) => ({ k: `${t}_${i}`, l, t: 'area', rows: 2, si: { k: 'type', v: t } })));
const REVUE = {
  type: 'revue', titre: 'Nos revues', quiDefaut: 'commun', vide: 'Aucune revue. Une courte revue chaque semaine vaut mieux qu’un grand bilan oublié.', defauts: { date: today() },
  aide: 'Hebdomadaire (15 à 30 min), mensuelle (45 min), trimestrielle (retraite de bilan), annuelle (préparer l’année suivante).',
  champs: [{ k: 'type', l: 'Type de revue', t: 'select', opts: Object.keys(REVUES), req: 1 }, { k: 'date', l: 'Date', t: 'date', req: 1 }, ...RV_CHAMPS],
  tri: (a, b) => (b.data.date || '').localeCompare(a.data.date || ''),
  carte: d => { const qs = REVUES[d.type] || []; return { t: `Revue ${d.type} du ${fmtDate(d.date)}`, s: qs.map((q, i) => d[`${d.type}_${i}`] && `${q} ${d[`${d.type}_${i}`]}`).filter(Boolean).join(' · ').slice(0, 260) }; }
};
export const revuesView = el => { el.innerHTML = `<header class="page-h"><h1>Revues et bilans</h1></header><div id="c"></div>`; crud(REVUE, $('#c', el)); };
export function prochaineRevue() {
  const last = t => Store.all('revue', r => visible(r) && r.data.type === t).map(r => r.data.date).sort().pop(); const t0 = today(); const due = (t, j) => { const l = last(t); return !l || (new Date(t0) - new Date(l)) / 864e5 >= j; };
  return due('hebdomadaire', 7) ? 'Revue hebdomadaire' : due('mensuelle', 31) ? 'Revue mensuelle' : due('trimestrielle', 92) ? 'Revue trimestrielle' : 'Revue annuelle en fin d’année';
}

/* ---------------- Imprévus et mémoire ---------------- */
const IMP = {
  type: 'imprevu', titre: 'Imprévus', quiDefaut: 'commun', vide: 'Aucun imprévu enregistré.', defauts: { date: today(), revise: true },
  aide: 'Changement professionnel, souci financier, déménagement, opportunité… Adapter un objectif n’est pas un échec : c’est du pilotage.',
  champs: [{ k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'description', l: 'Que s’est-il passé ?', t: 'area', rows: 3, req: 1 }, { k: 'impact', l: 'Impact sur nos plans', t: 'area', rows: 2 }, { k: 'objectif', l: 'Objectif touché', t: 'select', opts: goalLabel },
    { k: 'decision', l: 'Notre décision d’adaptation', t: 'area', rows: 2 }, { k: 'revise', l: 'Marquer l’objectif comme « révisé (imprévu) »', t: 'check' }],
  apres: r => { const g = r.data.revise && r.data.objectif && Store.get(r.data.objectif); if (g && canEdit(g)) Store.put({ ...g, data: { ...g.data, statut: 'Révisé (imprévu)', revision: g.data.revision || r.data.description } }); },
  tri: (a, b) => (b.data.date || '').localeCompare(a.data.date || ''), carte: d => ({ t: d.description, s: d.decision && 'Décision : ' + d.decision, tags: [fmtDate(d.date)] })
};
const MEM = {
  type: 'memoire', titre: 'Notre mémoire', perYear: false, quiDefaut: 'commun', vide: 'Gardez ici ce qui compte : dans quelques années, vous aimerez le relire.', defauts: { date: today() },
  champs: [{ k: 'categorie', l: 'Catégorie', t: 'select', opts: ['Décision importante', 'Expérience marquante', 'Moment de gratitude', 'Projet réalisé', 'Leçon apprise'], req: 1 }, { k: 'date', l: 'Date', t: 'date', req: 1 }, { k: 'titre', l: 'Titre', t: 'text', req: 1 }, { k: 'texte', l: 'Ce que nous voulons retenir', t: 'area', rows: 4 }],
  tri: (a, b) => (b.data.date || '').localeCompare(a.data.date || ''), carte: d => ({ t: d.titre, s: d.texte, tags: [d.categorie, fmtDate(d.date)] })
};
export const imprevusView = el => { el.innerHTML = `<header class="page-h"><h1>Imprévus</h1></header><div id="c"></div>`; crud(IMP, $('#c', el)); };
export const memoireView = el => { el.innerHTML = `<header class="page-h"><h1>Mémoire du couple</h1><p class="lead">Vos décisions importantes, expériences marquantes, gratitudes, projets réalisés et leçons apprises.</p></header><div id="c"></div>`; crud(MEM, $('#c', el)); };
