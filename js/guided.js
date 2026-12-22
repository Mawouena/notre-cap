/* Moteur des modules guidés (réponses individuelles privées + espace commun) et roue de la vie. */
import { Store } from './storage.js';
import { SCHEMAS, VALEURS, DOMAINES, DOM_LABEL, PRIORITES } from './data.js';
import { esc, $, $$, fieldHTML, readFields, toast, radar, bar, bindConditions } from './ui.js';

const yr = S => (S.perYear ? Store.year : 0);
const recFor = (S, modId, owner) => Store.get(Store.keyId(S.store, modId, owner, yr(S)));
const isEmpty = v => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !(v.sel || []).length);
const countable = f => !['gen', 'check'].includes(f.t);

export function progressGuided(modId) {
  const S = SCHEMAS[modId]; let tot = 0, ok = 0;
  [['ind', Store.user], ['com', 'commun']].forEach(([sec, owner]) => {
    if (!S[sec]) return; const r = recFor(S, modId, owner);
    S[sec].champs.filter(countable).forEach(f => { tot++; if (r && !isEmpty(r.data[f.k])) ok++; });
  });
  return tot ? ok / tot : 0;
}

export function guidedView(modId, { embed } = {}) {
  return el => {
    const S = SCHEMAS[modId], me = Store.user, other = Store.partner;
    const tabs = []; if (S.ind) tabs.push(['ind', 'Mon espace privé']); tabs.push(['com', 'Notre espace']); if (S.ind) tabs.push(['autre', `Partagé par ${other}`]);
    let cur = S.ind ? 'ind' : 'com';
    const draw = () => {
      el.innerHTML = `${embed ? '' : `<header class="page-h"><h1>${esc(S.titre)}</h1>${S.intro ? `<p class="lead">${esc(S.intro)}</p>` : ''}</header>`}
        <nav class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" class="${k === cur ? 'on' : ''}" data-tab="${k}">${esc(l)}</button>`).join('')}</nav>
        <section id="gbody"></section>`;
      $$('.tabs button', el).forEach(b => b.onclick = () => { cur = b.dataset.tab; draw(); });
      body();
    };
    const body = () => {
      const box = $('#gbody', el);
      if (cur === 'autre') return autre(box);
      const sec = S[cur], owner = cur === 'ind' ? me : 'commun', rec = recFor(S, modId, owner), data = { ...(rec ? rec.data : {}) };
      const vals = {}; sec.champs.filter(f => f.t === 'valeurs').forEach(f => vals[f.k] = data[f.k] || { sel: [], sens: {}, ex: {} });
      const p = sec.champs.filter(countable); const filled = () => p.filter(f => !isEmpty(f.t === 'valeurs' ? vals[f.k] : data[f.k])).length;
      box.innerHTML = `<div class="card"><div class="row between"><h2>${esc(sec.titre)}</h2><span class="muted" id="gprog"></span></div>
        ${cur === 'ind' ? `<label class="switch"><input type="checkbox" id="share" ${rec && rec.vis === 'commun' ? 'checked' : ''}> Partager ces réponses avec ${esc(other)} <small>(désactivé : seul·e toi peux les lire)</small></label>` : ''}
        <div id="gf">${sec.champs.map(f => f.t === 'valeurs' ? valeursHTML(f, vals[f.k]) : f.t === 'gen' ? `<button type="button" class="btn alt" data-gen="${f.k}">${esc(f.l)}</button>` : fieldHTML(f, data[f.k])).join('')}</div>
        ${cur === 'com' ? summary(sec, data) : ''}
        <p class="saved" id="saved" aria-live="polite">Sauvegarde automatique.</p></div>`;
      const gf = $('#gf', box);
      const upd = () => { const pr = $('#gprog', box); pr.textContent = `${filled()} / ${p.length} réponses`; };
      let t; const save = () => {
        clearTimeout(t); t = setTimeout(() => {
          const d = readFields(sec.champs.filter(f => !['valeurs', 'gen'].includes(f.t)), gf); sec.champs.filter(f => f.t === 'valeurs').forEach(f => d[f.k] = vals[f.k]);
          Object.assign(data, d); const share = $('#share', box);
          Store.upsertKey(S.store, modId, owner, yr(S), share && share.checked ? 'commun' : 'prive', { ...data });
          $('#saved', box).textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); upd();
          const sm = $('#sum', box); if (sm) sm.outerHTML = summary(sec, data);
        }, 450);
      };
      gf.addEventListener('input', save); gf.addEventListener('change', save);
      const sh = $('#share', box); if (sh) sh.onchange = () => { save(); toast(sh.checked ? `Réponses partagées avec ${other}` : 'Réponses de nouveau privées'); };
      $$('[data-gen]', box).forEach(b => b.onclick = () => {
        const f = sec.champs.find(x => x.k === b.dataset.gen), cur2 = readFields(sec.champs.filter(x => x.t !== 'gen' && x.t !== 'valeurs'), gf);
        const txt = f.from.map((k, i) => cur2[k] ? `${f.titre[i]} : ${cur2[k]}` : '').filter(Boolean).join('\n\n');
        if (!txt) return toast('Réponds d’abord à quelques questions : le brouillon s’appuie sur elles.');
        const ta = $(`[data-k="${f.to}"]`, gf); ta.value = txt; ta.dispatchEvent(new Event('input', { bubbles: true })); toast('Brouillon généré : tu peux le modifier.');
      });
      valeursEvents(gf, vals, save, () => { $$('[data-vw]', gf).forEach(w => { const f = sec.champs.find(x => x.k === w.dataset.vw); w.innerHTML = valeursInner(vals[f.k]); }); });
      upd();
    };
    const summary = (sec, d) => { const rows = sec.champs.filter(f => countable(f) && f.t !== 'valeurs' && d[f.k]); return rows.length ? `<div id="sum" class="summary"><h3>Résumé des décisions</h3>${rows.map(f => `<p><b>${esc(f.l)}</b><br>${esc(d[f.k])}</p>`).join('')}</div>` : '<div id="sum"></div>'; };
    const autre = box => {
      const r = recFor(S, modId, other); const mine = recFor(S, modId, me);
      if (!r || r.vis !== 'commun') { box.innerHTML = `<div class="card empty"><p>${esc(other)} n’a encore rien partagé. Chacun garde la main sur ce qu’il montre.</p></div>`; return; }
      let cmp = '';
      if (S.comparer === 'valeurs') {
        const a = (mine?.data.mes?.sel) || [], b = r.data.mes?.sel || [];
        cmp = `<div class="card"><h2>Comparer nos valeurs</h2><p><b>En commun :</b> ${esc(a.filter(x => b.includes(x)).join(', ') || 'aucune pour le moment')}</p><p><b>Seulement les tiennes :</b> ${esc(a.filter(x => !b.includes(x)).join(', ') || '—')}</p><p><b>Seulement celles de ${esc(other)} :</b> ${esc(b.filter(x => !a.includes(x)).join(', ') || '—')}</p><p class="muted">Ce n’est pas un classement : ce sont des points de départ pour discuter.</p></div>`;
      }
      box.innerHTML = cmp + `<div class="card"><h2>${esc(S.ind.titre)} de ${esc(other)}</h2>${S.ind.champs.filter(f => countable(f) && !isEmpty(r.data[f.k])).map(f => f.t === 'valeurs' ? `<p><b>${esc(f.l)}</b></p><ol>${(r.data[f.k].sel || []).map(v => `<li><b>${esc(v)}</b> ${esc(r.data[f.k].sens?.[v] || '')}</li>`).join('')}</ol>` : `<p><b>${esc(f.l)}</b><br>${esc(r.data[f.k])}</p>`).join('') || '<p>Aucune réponse.</p>'}</div>`;
    };
    draw();
  };
}

function valeursInner(v) {
  const sel = v.sel || [];
  return `<div class="chips">${VALEURS.map(x => `<label class="chip"><input type="checkbox" data-val="${esc(x)}" ${sel.includes(x) ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('')}
    <span class="chip add"><input type="text" placeholder="Autre valeur…" data-newval maxlength="30"><button type="button" class="btn alt sm" data-addval>Ajouter</button></span></div>
    ${sel.length ? '<h3>Mon classement</h3>' : ''}<ol class="rank">${sel.map((x, i) => `<li><div class="row"><b>${esc(x)}</b><span class="push"><button type="button" class="btn alt sm" data-mv="${i}:-1" aria-label="Monter">↑</button><button type="button" class="btn alt sm" data-mv="${i}:1" aria-label="Descendre">↓</button></span></div>
      <input type="text" data-sens="${esc(x)}" placeholder="Ce que cette valeur signifie pour nous" value="${esc(v.sens?.[x] || '')}"><input type="text" data-ex="${esc(x)}" placeholder="Un comportement qui la représente" value="${esc(v.ex?.[x] || '')}"></li>`).join('')}</ol>`;
}
const valeursHTML = (f, v) => `<div class="fld"><label>${esc(f.l)}</label><div data-vw="${f.k}">${valeursInner(v)}</div></div>`;
function valeursEvents(gf, vals, save, redraw) {
  const k = el => el.closest('[data-vw]').dataset.vw;
  gf.addEventListener('change', e => {
    if (e.target.dataset.val) { const v = vals[k(e.target)]; const x = e.target.dataset.val; v.sel = e.target.checked ? [...new Set([...(v.sel || []), x])] : (v.sel || []).filter(y => y !== x); redraw(); save(); }
  });
  gf.addEventListener('input', e => { const v = e.target.closest('[data-vw]') && vals[k(e.target)]; if (!v) return; if (e.target.dataset.sens) (v.sens ||= {})[e.target.dataset.sens] = e.target.value; if (e.target.dataset.ex) (v.ex ||= {})[e.target.dataset.ex] = e.target.value; });
  gf.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !b.closest('[data-vw]')) return; const v = vals[k(b)];
    if (b.dataset.mv) { const [i, d] = b.dataset.mv.split(':').map(Number), j = i + d; if (j >= 0 && j < v.sel.length) { [v.sel[i], v.sel[j]] = [v.sel[j], v.sel[i]]; redraw(); save(); } }
    if (b.dataset.addval) { const inp = b.parentElement.querySelector('[data-newval]'), x = inp.value.trim(); if (x) { v.sel = [...new Set([...(v.sel || []), x])]; redraw(); save(); } }
  });
}

/* ---------------- Roue de la vie ---------------- */
export function progressRoue() { const r = Store.get(Store.keyId('evaluation', 'roue', Store.user, Store.year)); return r ? Object.keys(r.data.d || {}).filter(k => r.data.d[k].act).length / DOMAINES.length : 0; }
export function roueView(el) {
  const me = Store.user, other = Store.partner, id = Store.keyId('evaluation', 'roue', me, Store.year), r0 = Store.get(id);
  const d = JSON.parse(JSON.stringify(r0?.data.d || {})); const cid = Store.keyId('evaluation', 'roue', 'commun', Store.year), c0 = Store.get(cid);
  const com = { retenus: [], notes: '', ...(c0?.data || {}) }; const ro = Store.get(Store.keyId('evaluation', 'roue', other, Store.year));
  const otherD = ro && ro.vis === 'commun' ? ro.data.d : null;
  const vals = (src, key) => DOMAINES.map(x => (src?.[x.v]?.[key]) || 0);
  el.innerHTML = `<header class="page-h"><h1>Roue de la vie</h1><p class="lead">Évalue chaque domaine de 1 à 10, seul·e. Une note faible n’est pas automatiquement une priorité : c’est à vous deux de décider ensemble.</p></header>
   <div class="grid2"><div class="card"><div id="rad"></div><p class="legend"><i style="background:#173B57"></i> Ma satisfaction <i style="background:#C5A46D"></i> Mon souhait ${otherD ? `<i style="background:#6B9B79"></i> ${esc(other)} (satisfaction)` : ''}</p>
   <label class="switch"><input type="checkbox" id="rshare" ${r0 && r0.vis === 'commun' ? 'checked' : ''}> Partager ma roue avec ${esc(other)}</label>${otherD ? '' : `<p class="muted">${esc(other)} n’a pas (encore) partagé sa roue.</p>`}</div>
   <div class="card"><h2>Nos domaines à améliorer</h2><p class="muted">Décision commune, après discussion.</p><div class="chips">${DOMAINES.map(x => `<label class="chip"><input type="checkbox" data-ret="${x.v}" ${com.retenus.includes(x.v) ? 'checked' : ''}><span>${esc(x.l)}</span></label>`).join('')}</div>
   <div class="fld"><label>Notes de notre discussion</label><textarea id="cnotes" rows="4">${esc(com.notes)}</textarea></div></div></div>
   <div id="doms">${DOMAINES.map(x => { const v = d[x.v] || {}; return `<details class="card dom" data-d="${x.v}"><summary><b>${esc(x.l)}</b><span class="muted" data-sum>${v.act ? `${v.act} → ${v.des || '?'}` : 'non évalué'}</span></summary>
     <div class="grid2"><div class="fld"><label>Satisfaction actuelle (sur 10)</label><div class="scale"><input type="range" min="1" max="10" value="${v.act || 5}" data-f="act" class="${v.act ? '' : 'unset'}"><output>${v.act || '–'}</output></div></div>
     <div class="fld"><label>Niveau souhaité (sur 10)</label><div class="scale"><input type="range" min="1" max="10" value="${v.des || 8}" data-f="des" class="${v.des ? '' : 'unset'}"><output>${v.des || '–'}</output></div></div></div>
     <div class="fld"><label>Priorité accordée</label><select data-f="prio"><option value="">Choisir</option>${PRIORITES.map(p => `<option ${v.prio === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
     ${[['diff', 'Difficultés rencontrées'], ['ok', 'Ce qui fonctionne'], ['chg', 'Ce qui doit changer']].map(([k, l]) => `<div class="fld"><label>${l}</label><textarea rows="2" data-f="${k}">${esc(v[k] || '')}</textarea></div>`).join('')}</details>`; }).join('')}</div>`;
  const paint = () => { $('#rad', el).innerHTML = radar(DOMAINES.map(x => x.l), [{ vals: vals(d, 'act'), color: '#173B57' }, { vals: vals(d, 'des'), color: '#C5A46D', dash: 1 }, ...(otherD ? [{ vals: vals(otherD, 'act'), color: '#6B9B79' }] : [])]); };
  paint();
  let t; const save = () => { clearTimeout(t); t = setTimeout(() => Store.upsertKey('evaluation', 'roue', me, Store.year, $('#rshare', el).checked ? 'commun' : 'prive', { d }), 450); };
  $('#doms', el).addEventListener('input', e => {
    const f = e.target.dataset.f, dom = e.target.closest('[data-d]')?.dataset.d; if (!f) return; const v = (d[dom] ||= {});
    if (e.target.type === 'range') { v[f] = Number(e.target.value); e.target.nextElementSibling.value = e.target.value; e.target.classList.remove('unset'); } else v[f] = e.target.value;
    $('[data-sum]', e.target.closest('details')).textContent = v.act ? `${v.act} → ${v.des || '?'}` : 'non évalué'; paint(); save();
  });
  $('#rshare', el).onchange = () => { save(); toast('Préférence de partage enregistrée'); };
  const saveCom = () => Store.upsertKey('evaluation', 'roue', 'commun', Store.year, 'commun', { retenus: $$('[data-ret]:checked', el).map(i => i.dataset.ret), notes: $('#cnotes', el).value });
  $$('[data-ret]', el).forEach(i => i.onchange = saveCom); $('#cnotes', el).oninput = () => { clearTimeout(t); t = setTimeout(saveCom, 450); };
}
