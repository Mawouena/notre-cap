/* Mandala Chart 9×9 : un objectif central, huit axes, huit actions par axe. */
import { Store } from './storage.js';
import { esc, $, $$, modal, closeModal, toast, printView, today } from './ui.js';
import { myRecs, canEdit, ownerLabel, refOpts } from './crud.js';
import { fieldHTML, readFields } from './ui.js';

const ETATS = ['À faire', 'En cours', 'Fait'];
const POS = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]];   // 8 cases autour du centre d'un bloc 3×3
const blank = (titre, centre) => ({ titre, centre: centre || '', axes: Array.from({ length: 8 }, (_, i) => ({ n: '', cells: Array.from({ length: 8 }, () => ({ t: '', obj: '', resp: '', ech: '', etat: 'À faire' })) })) });
export function mandalaProgress(m) { const c = m.data.axes.flatMap(a => a.cells).filter(x => x.t); return c.length ? c.filter(x => x.etat === 'Fait').length / c.length : 0; }
export const progressMandala = () => { const l = myRecs('mandala'); return l.some(r => r.data.centre && r.data.axes.some(a => a.n)) ? 1 : 0; };

export function mandalaView(el) {
  const me = Store.user, other = Store.partner; let openId = null, focus = 'vue', zoom = 1;
  const list = () => {
    const ms = myRecs('mandala').sort((a, b) => b.updated - a.updated);
    el.innerHTML = `<header class="page-h"><h1>Mandala Chart 9×9</h1><p class="lead">Écrivez au centre un objectif. Autour, huit axes. Chaque axe devient le centre d’une grille de huit actions concrètes. Ne remplissez que ce qui sert vraiment l’objectif : mieux vaut 20 actions utiles que 64 cases remplies pour le plaisir.</p></header>
      <div class="row between"><h2>Nos mandalas</h2><button class="btn" id="mnew">+ Nouveau mandala</button></div>
      <div class="list">${ms.length ? ms.map(m => `<article class="item"><div class="row between"><h3>${esc(m.data.titre)}</h3><span class="badge ${m.owner === 'commun' ? 'com' : m.owner === me ? 'moi' : 'autre'}">${esc(ownerLabel(m))}</span></div><p class="muted">${esc(m.data.centre || 'Objectif central à définir')}</p><div class="bar"><i style="width:${mandalaProgress(m) * 100}%"></i></div><small>${Math.round(mandalaProgress(m) * 100)} % des actions faites</small><p class="row"><button class="btn sm" data-open="${m.id}">Ouvrir</button>${canEdit(m) ? `<button class="btn alt sm danger" data-del="${m.id}">Supprimer</button>` : ''}</p></article>`).join('') : '<div class="card empty"><p>Pas encore de mandala. Exemple : « Notre foyer solide en 2027 ».</p></div>'}</div>`;
    $('#mnew', el).onclick = () => modal('Nouveau mandala', `<form id="nf"><div class="fld"><label>Titre</label><input data-k="titre" required maxlength="80" placeholder="Notre foyer solide en 2027"></div><div class="fld"><label>Pour qui ?</label><select id="nq"><option value="commun">Nous deux (commun)</option><option value="me-commun">Moi, partagé avec ${esc(other)}</option><option value="me-prive">Moi, en privé</option></select></div><div class="row end"><button class="btn">Créer</button></div></form>`, { onMount: d => $('#nf', d).onsubmit = e => { e.preventDefault(); const q = $('#nq', d).value, t = $('[data-k=titre]', d).value.trim(); if (!t) return; const r = Store.put({ type: 'mandala', owner: q === 'commun' ? 'commun' : me, year: Store.year, vis: q === 'me-prive' ? 'prive' : 'commun', data: blank(t) }); closeModal(); openId = r.id; focus = 'vue'; edit(); } });
    $$('[data-open]', el).forEach(b => b.onclick = () => { openId = b.dataset.open; focus = 'vue'; edit(); });
    $$('[data-del]', el).forEach(b => b.onclick = () => { if (confirm('Supprimer ce mandala ?')) { Store.remove(b.dataset.del); list(); } });
  };
  const edit = () => {
    const rec = Store.get(openId); if (!rec) return list(); const m = rec.data, ro = !canEdit(rec);
    const persist = () => { if (!ro) Store.put({ ...rec, data: m }); };
    const cell = (txt, cls, act) => `<button class="mc ${cls}" ${act}>${esc(txt) || '<span class="ph">+</span>'}</button>`;
    const block = (bi, bj) => {
      const a = POS.findIndex(([i, j]) => i === bi && j === bj);
      return `<div class="blk ${focus === a ? 'on' : ''}" data-b="${a}">${m.axes[a].cells.map((c, k) => (k === 4 ? cell(m.axes[a].n, 'ax', `data-ax="${a}"`) : '') + cell(c.t, 'act ' + (c.etat === 'Fait' ? 'done' : c.etat === 'En cours' ? 'cur' : ''), `data-cell="${a}:${k}"`)).join('')}</div>`;
    };
    // Bloc central : 8 axes autour de l'objectif ; construit explicitement pour garder l'ordre
    const centre = () => { const cs = m.axes.map((x, k) => cell(x.n, 'ax', `data-ax="${k}"`)); cs.splice(4, 0, cell(m.centre, 'core', 'data-core')); return `<div class="blk ctr ${focus === 'vue' ? 'on' : ''}">${cs.join('')}</div>`; };
    const grid = [0, 1, 2].map(bi => [0, 1, 2].map(bj => bi === 1 && bj === 1 ? centre() : block(bi, bj)).join('')).join('');
    el.innerHTML = `<header class="page-h"><div class="row between wrap"><h1>${esc(m.titre)}</h1><button class="btn alt sm" id="mback">← Mes mandalas</button></div><p class="muted">${esc(ownerLabel(rec))}${ro ? ' · lecture seule' : ''}. Touchez une case pour la modifier.</p></header>
      <div class="row wrap"><nav class="axnav" aria-label="Choisir un axe"><button class="${focus === 'vue' ? 'on' : ''}" data-f="vue">Vue d’ensemble</button>${m.axes.map((a, k) => `<button class="${focus === k ? 'on' : ''}" data-f="${k}">${esc(a.n || 'Axe ' + (k + 1))}</button>`).join('')}</nav></div>
      <div class="row"><button class="btn alt sm" id="zm">A−</button><button class="btn alt sm" id="zp">A+</button><button class="btn alt sm" id="mpng">Exporter en image</button><button class="btn alt sm" id="mpdf">Exporter en PDF</button></div>
      <div class="mand" style="--z:${zoom}"><div class="mgrid9">${grid}</div></div>
      ${ro ? '' : `<details class="card"><summary><b>Réorganiser les axes</b></summary><ol class="rank">${m.axes.map((a, k) => `<li class="row"><span>${esc(a.n || 'Axe ' + (k + 1))}</span><span class="push"><button class="btn alt sm" data-up="${k}">↑</button><button class="btn alt sm" data-dn="${k}">↓</button></span></li>`).join('')}</ol></details>`}`;
    $('#mback', el).onclick = list;
    $$('[data-f]', el).forEach(b => b.onclick = () => { focus = b.dataset.f === 'vue' ? 'vue' : +b.dataset.f; edit(); });
    $('#zm', el).onclick = () => { zoom = Math.max(.7, zoom - .15); edit(); }; $('#zp', el).onclick = () => { zoom = Math.min(1.8, zoom + .15); edit(); };
    $$('[data-up],[data-dn]', el).forEach(b => b.onclick = () => { const k = +(b.dataset.up ?? b.dataset.dn), j = b.dataset.up != null ? k - 1 : k + 1; if (j < 0 || j > 7) return; [m.axes[k], m.axes[j]] = [m.axes[j], m.axes[k]]; persist(); edit(); });
    const simple = (label, val, cb) => modal(label, `<form id="sf"><div class="fld"><label>${esc(label)}</label><textarea rows="3" maxlength="200">${esc(val)}</textarea></div><div class="row end"><button class="btn">OK</button></div></form>`, { onMount: d => $('#sf', d).onsubmit = e => { e.preventDefault(); cb($('textarea', d).value.trim()); persist(); closeModal(); edit(); } });
    $$('[data-core]', el).forEach(b => b.onclick = () => ro ? toast('Lecture seule') : simple('Objectif principal (centre)', m.centre, v => m.centre = v));
    $$('[data-ax]', el).forEach(b => b.onclick = () => ro ? toast('Lecture seule') : simple('Axe stratégique', m.axes[+b.dataset.ax].n, v => m.axes[+b.dataset.ax].n = v));
    $$('[data-cell]', el).forEach(b => b.onclick = () => {
      if (ro) return toast('Lecture seule'); const [a, k] = b.dataset.cell.split(':').map(Number), c = m.axes[a].cells[k];
      const F = [{ k: 't', l: 'Action', t: 'area', rows: 2 }, { k: 'obj', l: 'Objectif lié', t: 'select', opts: refOpts('objectif') }, { k: 'resp', l: 'Responsable', t: 'select', opts: ['Espoire', 'Mawéna', 'Les deux'] }, { k: 'ech', l: 'Échéance', t: 'date' }, { k: 'etat', l: 'État d’avancement', t: 'select', opts: ETATS }];
      modal(`${m.axes[a].n || 'Axe ' + (a + 1)}, action ${k + 1}`, `<form id="cf2">${F.map(f => fieldHTML(f, c[f.k])).join('')}<div class="row end"><button type="button" class="btn alt" id="clr">Vider</button><button class="btn">Enregistrer</button></div></form>`, { onMount: d => {
        $('#cf2', d).onsubmit = e => { e.preventDefault(); Object.assign(c, readFields(F, d)); persist(); closeModal(); edit(); };
        $('#clr', d).onclick = () => { Object.assign(c, { t: '', obj: '', resp: '', ech: '', etat: 'À faire' }); persist(); closeModal(); edit(); };
      } });
    });
    $('#mpng', el).onclick = () => png(m); $('#mpdf', el).onclick = () => printView(`<h1>${esc(m.titre)}</h1>${svg(m)}`);
  };
  list();
}

/* ---- Export : SVG (utilisé pour l'image et le PDF) ---- */
function wrap(s, n) { const out = []; let cur = ''; (s || '').split(/\s+/).forEach(w => { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }); if (cur) out.push(cur); return out.slice(0, 5); }
export function svg(m) {
  const S = 96, cells = [];
  const put = (r, c, txt, fill, color, bold) => { const x = c * S, y = r * S, ls = wrap(txt, 14); cells.push(`<rect x="${x}" y="${y}" width="${S}" height="${S}" fill="${fill}" stroke="#d9d3c4"/>${ls.map((l, i) => `<text x="${x + S / 2}" y="${y + S / 2 + (i - (ls.length - 1) / 2) * 12 + 4}" font-size="11" text-anchor="middle" fill="${color}" ${bold ? 'font-weight="700"' : ''}>${esc(l)}</text>`).join('')}`); };
  for (let bi = 0; bi < 3; bi++) for (let bj = 0; bj < 3; bj++) {
    if (bi === 1 && bj === 1) { m.axes.forEach((a, k) => put(3 + POS[k][0], 3 + POS[k][1], a.n, '#173B57', '#fff', 1)); put(4, 4, m.centre, '#C5A46D', '#173B57', 1); continue; }
    const a = POS.findIndex(([i, j]) => i === bi && j === bj); put(bi * 3 + 1, bj * 3 + 1, m.axes[a].n, '#173B57', '#fff', 1);
    m.axes[a].cells.forEach((c, k) => put(bi * 3 + POS[k][0], bj * 3 + POS[k][1], c.t, c.etat === 'Fait' ? '#dcebe0' : '#FAFAF7', '#173B57'));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S * 9} ${S * 9}" width="100%" font-family="Georgia,serif">${cells.join('')}</svg>`;
}
function png(m) {
  const s = svg(m).replace('width="100%"', 'width="1728" height="1728"'), img = new Image();
  img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 1728; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1728, 1728); x.drawImage(img, 0, 0); c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mandala-' + (m.titre || 'notre-cap').replace(/\W+/g, '-') + '.png'; a.click(); }, 'image/png'); };
  img.onerror = () => toast('Export image impossible sur ce navigateur : utilisez l’export PDF.'); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}
