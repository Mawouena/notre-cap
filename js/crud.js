/* Moteur générique de listes (création, modification, suppression) avec espaces privé / partagé / commun. */
import { Store } from './storage.js';
import { esc, $, $$, fieldHTML, readFields, bindConditions, modal, closeModal, toast, bar } from './ui.js';

export const visible = r => r.owner === Store.user || r.owner === 'commun' || r.vis === 'commun';
export const ofYear = r => !r.year || r.year === Store.year;
export const myRecs = (type, perYear = true) => Store.all(type, r => visible(r) && (!perYear || ofYear(r)));
export const refOpts = (type, label = d => d.nom || d.titre || d.texte, perYear = true) => () => myRecs(type, perYear).map(r => ({ v: r.id, l: label(r.data) || r.id }));
export const canEdit = r => r.owner === Store.user || r.owner === 'commun';
export const ownerLabel = r => r.owner === 'commun' ? 'Commun' : r.owner === Store.user ? (r.vis === 'commun' ? 'Moi, partagé' : 'Moi, privé') : `Partagé par ${r.owner}`;
export const progOf = d => {
  if (d.statut === 'Terminé') return 1;
  const a = Number(d.vinit), b = Number(d.vcible), c = Number(d.vactuel);
  if (d.vcible === '' || d.vcible == null || isNaN(b) || b === a || d.vactuel === '' || d.vactuel == null) return 0;
  return Math.max(0, Math.min(1, (c - a) / (b - a)));
};

export function crud(def, el, { onChange, filter } = {}) {
  const me = Store.user, other = Store.partner;
  let f = 'tous';
  const recs = () => Store.all(def.type, r => visible(r) && (def.perYear === false || ofYear(r)) && (!filter || filter(r)))
    .filter(r => f === 'tous' || (f === 'moi' && r.owner === me) || (f === 'commun' && r.owner === 'commun') || (f === 'autre' && r.owner === other))
    .sort(def.tri || ((a, b) => b.updated - a.updated));
  const draw = () => {
    const rs = recs();
    el.innerHTML = `<div class="row between wrap"><h2>${esc(def.titre)}</h2><div class="row"><select id="cf" aria-label="Filtrer"><option value="tous">Tout voir</option><option value="moi">Les miens</option><option value="commun">Communs</option><option value="autre">Partagés par ${esc(other)}</option></select><button class="btn" id="cnew">+ Ajouter</button></div></div>
      ${def.aide ? `<p class="muted">${esc(def.aide)}</p>` : ''}
      <div class="list">${rs.length ? rs.map(r => { const c = def.carte(r.data, r); return `<article class="item" data-id="${r.id}"><div class="row between"><h3>${esc(c.t)}</h3><span class="badge ${r.owner === 'commun' ? 'com' : r.owner === me ? 'moi' : 'autre'}">${esc(ownerLabel(r))}</span></div>
        ${c.s ? `<p class="muted">${esc(c.s)}</p>` : ''}${c.tags?.length ? `<p class="tags">${c.tags.filter(Boolean).map(t => `<span class="tag ${t.cls || ''}">${esc(t.l || t)}</span>`).join('')}</p>` : ''}${c.p != null ? bar(c.p, c.t) + `<small>${Math.round(c.p * 100)} %</small>` : ''}
        ${canEdit(r) ? `<p class="row"><button class="btn alt sm" data-edit>Modifier</button><button class="btn alt sm danger" data-del>Supprimer</button></p>` : ''}</article>`; }).join('') : `<div class="card empty"><p>${esc(def.vide || 'Rien pour le moment.')}</p></div>`}</div>`;
    $('#cf', el).value = f; $('#cf', el).onchange = e => { f = e.target.value; draw(); };
    $('#cnew', el).onclick = () => form();
    $$('.item', el).forEach(it => {
      const r = Store.get(it.dataset.id);
      const e = $('[data-edit]', it); if (e) e.onclick = () => form(r);
      const d = $('[data-del]', it); if (d) d.onclick = () => { if (confirm('Supprimer cet élément ? (il sera aussi supprimé sur vos autres appareils)')) { Store.remove(r.id); draw(); onChange && onChange(); } };
    });
  };
  const form = (rec) => {
    const qui = def.qui || ['me-prive', 'me-commun', 'commun'];
    const cur = rec ? (rec.owner === 'commun' ? 'commun' : rec.vis === 'commun' ? 'me-commun' : 'me-prive') : (def.quiDefaut || qui[0]);
    const L = { 'me-prive': 'Moi, en privé', 'me-commun': `Moi, partagé avec ${other}`, commun: 'Nous deux (commun)' };
    const d = rec ? rec.data : (def.defauts || {});
    modal(rec ? 'Modifier' : 'Ajouter', `<form id="cform" novalidate>${qui.length > 1 ? `<div class="fld"><label for="qui">Pour qui ?</label><select id="qui">${qui.map(k => `<option value="${k}" ${k === cur ? 'selected' : ''}>${L[k]}</option>`).join('')}</select></div>` : `<input type="hidden" id="qui" value="${qui[0]}">`}
      ${def.champs.map(c => fieldHTML(c, d[c.k])).join('')}${def.extraHTML || ''}<p class="err" id="cerr" role="alert"></p><div class="row end"><button type="button" class="btn alt" data-close2>Annuler</button><button class="btn">Enregistrer</button></div></form>`, {
      wide: true, onMount: dlg => {
        const fm = $('#cform', dlg); bindConditions(fm); $('[data-close2]', dlg).onclick = closeModal; def.onForm && def.onForm(fm);
        fm.onsubmit = e => {
          e.preventDefault(); const data = readFields(def.champs, fm), q = $('#qui', fm).value, err = $('#cerr', fm);
          const miss = def.champs.find(c => c.req && (data[c.k] === '' || data[c.k] == null || (Array.isArray(data[c.k]) && !data[c.k].length)) && !(c.si && fm.querySelector(`[data-k="${c.k}"]`).closest('[data-si-k]').hidden));
          if (miss) { err.textContent = `Merci de renseigner : ${miss.l}`; return; }
          let msg = ''; if (def.valider) { const v = def.valider(data, { rec, qui }); if (v.err) { err.textContent = v.err; return; } if (v.data) Object.assign(data, v.data); msg = v.msg || ''; }
          const owner = q === 'commun' ? 'commun' : me, vis = q === 'me-prive' ? 'prive' : 'commun';
          const saved = Store.put({ id: rec?.id, type: def.type, owner, year: def.perYear === false ? 0 : Store.year, vis, data });
          def.apres && def.apres(saved); closeModal(); draw(); onChange && onChange(); toast(msg || 'Enregistré');
        };
      }
    });
  };
  draw(); return { draw };
}

/* Onglets simples dans une page */
export function tabs(el, items, start = 0) {
  let cur = start;
  const draw = () => {
    el.innerHTML = `<nav class="tabs" role="tablist">${items.map((t, i) => `<button role="tab" class="${i === cur ? 'on' : ''}" data-i="${i}">${esc(t.l)}</button>`).join('')}</nav><section id="tbody"></section>`;
    $$('.tabs button', el).forEach(b => b.onclick = () => { cur = +b.dataset.i; draw(); });
    items[cur].r($('#tbody', el));
  };
  draw();
}
