/* Petits utilitaires d'interface partagés */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const norm = o => typeof o === 'string' ? { v: o, l: o } : o;

export function toast(msg, kind = '') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast show ' + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => t.className = 'toast', 3800);
}
export function modal(title, html, { onMount, wide } = {}) {
  const d = document.getElementById('dlg');
  d.innerHTML = `<div class="dlg-in ${wide ? 'wide' : ''}"><header><h3>${esc(title)}</h3><button type="button" class="x" data-close aria-label="Fermer">×</button></header><div class="dlg-body">${html}</div></div>`;
  d.showModal(); $('[data-close]', d).onclick = () => d.close();
  onMount && onMount(d); return d;
}
export const closeModal = () => document.getElementById('dlg').close();
export const money = (n, dev = 'MAD') => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(Math.round(n || 0)) + '\u00a0' + dev;
export const pct = n => (isFinite(n) ? Math.round(n * 100) : 0) + '\u00a0%';
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtDate = d => d ? new Date(d + (d.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export function bar(v, label = '') {
  const p = Math.max(0, Math.min(1, v || 0));
  return `<div class="bar" role="img" aria-label="${esc(label)} ${Math.round(p * 100)} %"><i style="width:${p * 100}%"></i></div>`;
}

/* ---- Champs de formulaire génériques ---- */
export function fieldHTML(f, val) {
  const id = 'f_' + f.k, opts = (typeof f.opts === 'function' ? f.opts() : f.opts || []).map(norm);
  const lab = `<label for="${id}">${esc(f.l)}${f.req ? ' <b class="req">*</b>' : ''}</label>`;
  const aide = (f.aide ? `<p class="aide">${esc(f.aide)}</p>` : '') + (f.ex ? `<p class="ex">Exemple : ${esc(f.ex)}</p>` : '');
  const si = f.si ? ` data-si-k="${f.si.k}" data-si-v="${esc([].concat(f.si.v).join('|'))}"` : '';
  let ctl = '';
  switch (f.t) {
    case 'area': ctl = `<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 4}" maxlength="3000">${esc(val)}</textarea>`; break;
    case 'number': ctl = `<input id="${id}" data-k="${f.k}" type="number" step="any" inputmode="decimal" value="${esc(val)}">`; break;
    case 'date': ctl = `<input id="${id}" data-k="${f.k}" type="date" value="${esc(val)}">`; break;
    case 'check': return `<div class="fld check"${si}><label><input type="checkbox" data-k="${f.k}" ${val ? 'checked' : ''}> ${esc(f.l)}</label>${aide}</div>`;
    case 'scale': { const v = val || 5; ctl = `<div class="scale"><input id="${id}" data-k="${f.k}" type="range" min="1" max="10" value="${v}" oninput="this.nextElementSibling.value=this.value"><output>${v}</output></div>`; break; }
    case 'select': ctl = `<select id="${id}" data-k="${f.k}"><option value="">Choisir</option>${opts.map(o => `<option value="${esc(o.v)}" ${String(val) === String(o.v) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`; break;
    case 'refs': { const sel = val || []; ctl = `<div class="chips" data-k="${f.k}" data-multi>${opts.length ? opts.map(o => `<label class="chip"><input type="checkbox" value="${esc(o.v)}" ${sel.includes(o.v) ? 'checked' : ''}><span>${esc(o.l)}</span></label>`).join('') : '<p class="aide">Rien à relier pour le moment.</p>'}</div>`; break; }
    default: ctl = `<input id="${id}" data-k="${f.k}" type="text" maxlength="300" value="${esc(val)}">`;
  }
  return `<div class="fld"${si}>${lab}${aide}${ctl}</div>`;
}
export function readFields(fields, root) {
  const out = {};
  fields.forEach(f => {
    const el = root.querySelector(`[data-k="${f.k}"]`); if (!el) return;
    if (f.t === 'check') out[f.k] = el.checked;
    else if (f.t === 'refs') out[f.k] = [...el.querySelectorAll('input:checked')].map(i => i.value);
    else if (f.t === 'scale' || f.t === 'number') out[f.k] = el.value === '' ? '' : Number(el.value);
    else out[f.k] = el.value.trim();
  });
  return out;
}
export function bindConditions(root) {
  const upd = () => $$('[data-si-k]', root).forEach(w => {
    const src = root.querySelector(`[data-k="${w.dataset.siK}"]`);
    w.hidden = !(src && w.dataset.siV.split('|').includes(src.value));
  });
  root.addEventListener('input', upd); root.addEventListener('change', upd); upd();
}

/* ---- Roue de la vie (radar SVG) ---- */
export function radar(labels, series, size = 340) {
  const n = labels.length, c = size / 2, R = size / 2 - 52;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * v / 10; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
  const rings = [2, 4, 6, 8, 10].map(v => `<polygon points="${labels.map((_, i) => pt(i, v).join(',')).join(' ')}" fill="none" stroke="#d9d3c4" stroke-width="1"/>`).join('');
  const axes = labels.map((_, i) => `<line x1="${c}" y1="${c}" x2="${pt(i, 10)[0]}" y2="${pt(i, 10)[1]}" stroke="#d9d3c4"/>`).join('');
  const txt = labels.map((l, i) => { const [x, y] = pt(i, 11.7); return `<text x="${x}" y="${y}" font-size="10" text-anchor="middle" fill="#173B57">${esc(l.length > 16 ? l.slice(0, 15) + '…' : l)}</text>`; }).join('');
  const polys = series.map(s => `<polygon points="${s.vals.map((v, i) => pt(i, v || 0).join(',')).join(' ')}" fill="${s.color}" fill-opacity="${s.dash ? 0 : .22}" stroke="${s.color}" stroke-width="2" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`).join('');
  return `<svg viewBox="0 0 ${size} ${size}" class="radar" role="img" aria-label="Roue de la vie">${rings}${axes}${polys}${txt}</svg>`;
}

/* Impression / export PDF : affiche le contenu dans #print-root puis ouvre la boîte d'impression du navigateur */
export function printView(html) {
  const r = document.getElementById('print-root'); r.innerHTML = html; document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); r.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done); setTimeout(() => window.print(), 150);
}
export function download(name, text, mime = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
