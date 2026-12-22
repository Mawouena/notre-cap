/* Synchronisation avec Google Sheets via Google Apps Script.
   - Les données privées sont chiffrées sur l'appareil avant l'envoi : même le propriétaire de la feuille ne peut pas les lire.
   - Les modifications locales non synchronisées ne sont jamais supprimées : en cas de conflit, la version perdante
     est conservée dans l'onglet Historique. */
import { CONFIG } from './config.js';
import { Store, encJSON, decJSON } from './storage.js';

export const Sync = {
  status: 'local', detail: '', _busy: false, _subs: new Set(), _t: null,
  on(f) { this._subs.add(f); }, emit() { this._subs.forEach(f => f()); },
  endpoint() { return (Store.st && Store.settings.endpoint) || CONFIG.endpoint || ''; },
  set(status, detail = '') { this.status = status; this.detail = detail; this.emit(); },

  async call(payload) {
    const r = await fetch(this.endpoint(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ user: Store.user, code: Store.code, ...payload }) });
    if (!r.ok) throw new Error('Réponse HTTP ' + r.status);
    return r.json();
  },
  /* Vérifie le code côté serveur et adopte le sel de chiffrement du serveur */
  async login() {
    const res = await this.call({ action: 'login', salt: Store.salt });
    if (!res.ok) throw new Error(res.erreur || 'Connexion refusée');
    if (res.salt && res.salt !== Store.salt) await Store.rekey(res.salt);
    return res;
  },
  schedule() { clearTimeout(this._t); if (this.endpoint()) this._t = setTimeout(() => this.run(), 5000); },
  async run() {
    if (!Store.st) return;
    if (!this.endpoint()) { this.set('local'); return; }
    if (!navigator.onLine) { this.set('offline'); return; }
    if (this._busy) return; this._busy = true; this.set('sync');
    try {
      for (let tour = 0; tour < 6; tour++) {
        const dirty = Store.all().concat(Object.values(Store.st.records).filter(r => r.deleted && r.dirty)).filter(r => r.dirty).slice(0, 60);
        const sent = {};
        const records = [];
        for (const r of dirty) {
          sent[r.id] = r.updated;
          const data = r.deleted ? {} : r.vis === 'prive' ? { enc: await encJSON(Store.key, r.data) } : r.data;
          records.push({ id: r.id, type: r.type, owner: r.owner, year: r.year, vis: r.vis, created: r.created, updated: r.updated, base: r.base || 0, deleted: r.deleted ? 1 : 0, data });
        }
        const res = await this.call({ action: 'sync', salt: Store.salt, since: Store.meta.lastSrv, records });
        if (!res.ok) throw new Error(res.erreur || 'Erreur serveur');
        if (res.salt && res.salt !== Store.salt) await Store.rekey(res.salt);
        (res.accepted || []).forEach(a => { const r = Store.st.records[a.id]; if (r) { r.base = a.updated; if (r.updated === sent[a.id]) r.dirty = 0; } });
        for (const s of (res.conflicts || []).concat(res.records || [])) await this.apply(s);
        Store.meta.lastSrv = res.now || Store.meta.lastSrv; Store.meta.lastSync = Date.now();
        if (!(res.conflicts || []).length && dirty.length < 60) break;   // sinon : nouveau tour pour renvoyer la version locale la plus récente
      }
      Store.save(); this.set('ok');
    } catch (e) { console.warn(e); this.set('error', e.message); }
    finally { this._busy = false; }
  },
  async apply(s) {
    let data = s.data;
    if (data && data.enc) { try { data = await decJSON(Store.key, data.enc); } catch { return; } }  // chiffré par un autre : ignoré
    const loc = Store.st.records[s.id];
    const remote = { id: s.id, type: s.type, owner: s.owner, year: s.year, vis: s.vis, created: s.created, updated: s.updated, base: s.updated, deleted: s.deleted ? 1 : 0, dirty: 0, data };
    if (!loc) { Store.st.records[s.id] = remote; return; }
    if (loc.dirty && loc.updated !== s.updated) {
      if (loc.updated >= s.updated) { archive(remote, 'Version de l’autre appareil remplacée par une modification locale plus récente'); loc.base = s.updated; return; }   // la version locale, plus récente, repartira au prochain tour
      archive(loc, 'Version locale remplacée par une modification plus récente de l’autre appareil');
    } else if (loc.updated > s.updated && !loc.dirty) return;
    Store.st.records[s.id] = remote;
  }
};
function archive(rec, motif) {
  const id = Store.keyId('historique', rec.id + '.' + rec.updated, rec.owner === 'commun' ? Store.user : rec.owner, 0);
  Store.st.records[id] = { id, type: 'historique', owner: rec.owner === 'commun' ? Store.user : rec.owner, year: 0, vis: 'prive', created: Date.now(), updated: Date.now(), base: 0, deleted: 0, dirty: 1, data: { motif, type: rec.type, idOrigine: rec.id, version: rec.data } };
}
Store.on(() => { if (Store.pending()) Sync.schedule(); });
window.addEventListener('online', () => Sync.run());
window.addEventListener('offline', () => Sync.set('offline'));
