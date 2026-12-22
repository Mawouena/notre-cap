/* Stockage local chiffré (AES-GCM, clé dérivée du code secret) + modèle d'enregistrements.
   Un enregistrement : { id, type, owner, year, vis, created, updated, base, deleted, dirty, data }
   owner : 'Espoire' | 'Mawéna' | 'commun'   vis : 'prive' | 'commun' */
import { CONFIG } from './config.js';

const te = new TextEncoder(), td = new TextDecoder();
export const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
export const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const randSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

export async function deriveKey(code, saltB64) {
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encJSON(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj)));
  return b64(iv) + '.' + b64(ct);
}
export async function decJSON(key, s) {
  const [iv, ct] = s.split('.');
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))));
}

const VAULT = u => 'nc.vault.' + u, PROFILE = 'nc.profile';
const freshState = () => ({ v: 1, records: {}, settings: { annee: CONFIG.annee, devise: CONFIG.devise, limites: { ...CONFIG.limites }, endpoint: '', notif: false }, meta: { lastSrv: 0, lastSync: 0, lastActivity: Date.now(), created: Date.now() } });

export const Store = {
  user: null, key: null, salt: null, code: null, st: null, _t: null, _subs: new Set(),
  get year() { return this.st.settings.annee; },
  get partner() { return CONFIG.utilisateurs.find(u => u !== this.user); },
  get settings() { return this.st.settings; },
  get meta() { return this.st.meta; },

  lastUser() { return localStorage.getItem(PROFILE); },
  hasVault(u) { return !!localStorage.getItem(VAULT(u)); },
  on(fn) { this._subs.add(fn); return () => this._subs.delete(fn); },
  emit() { this._subs.forEach(f => f()); },

  async create(user, code, salt = randSalt()) {
    this.user = user; this.salt = salt; this.code = code; this.key = await deriveKey(code, salt); this.st = freshState();
    await this.flush(); localStorage.setItem(PROFILE, user);
  },
  async unlock(user, code) {
    const raw = JSON.parse(localStorage.getItem(VAULT(user)));
    const key = await deriveKey(code, raw.salt);
    try { this.st = await decJSON(key, raw.d); } catch { throw new Error('Code incorrect'); }
    this.user = user; this.salt = raw.salt; this.code = code; this.key = key; localStorage.setItem(PROFILE, user);
  },
  async rekey(newSalt) { this.salt = newSalt; this.key = await deriveKey(this.code, newSalt); await this.flush(); },
  lock() { this.flushNow(); this.user = this.key = this.st = this.code = null; },
  resetDevice(user) { localStorage.removeItem(VAULT(user)); },

  async flush() { const d = await encJSON(this.key, this.st); localStorage.setItem(VAULT(this.user), JSON.stringify({ salt: this.salt, d })); },
  save() { clearTimeout(this._t); this._t = setTimeout(() => this.flush().catch(console.error), 400); this.st.meta.lastActivity = Date.now(); this.emit(); },
  flushNow() { clearTimeout(this._t); return this.key ? this.flush() : Promise.resolve(); },

  /* --- enregistrements --- */
  uid: () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)),
  keyId: (type, key, owner, year) => `${type}.${year || 0}.${owner}.${key}`,
  get(id) { const r = this.st.records[id]; return r && !r.deleted ? r : null; },
  all(type, f) { return Object.values(this.st.records).filter(r => !r.deleted && (!type || r.type === type) && (!f || f(r))); },
  put({ id, type, owner, year, vis, data }) {
    const old = id && this.st.records[id], now = Date.now();
    if (owner === 'commun') vis = 'commun';
    const rec = { id: id || this.uid(), type, owner, year: year ?? 0, vis: vis || 'prive', created: old ? old.created : now, updated: now, base: old ? old.base || 0 : 0, deleted: 0, dirty: 1, data };
    this.st.records[rec.id] = rec; this.save(); return rec;
  },
  upsertKey(type, key, owner, year, vis, data) { return this.put({ id: this.keyId(type, key, owner, year), type, owner, year, vis, data }); },
  setVis(id, vis) { const r = this.st.records[id]; if (r && r.owner !== 'commun') { r.vis = vis; r.updated = Date.now(); r.dirty = 1; this.save(); } },
  remove(id) { const r = this.st.records[id]; if (r) { r.deleted = 1; r.updated = Date.now(); r.dirty = 1; this.save(); } },
  pending() { return Object.values(this.st.records).filter(r => r.dirty).length; },

  /* --- sauvegarde / restauration --- */
  exportJSON() { return JSON.stringify({ app: 'NOTRE CAP', version: CONFIG.version, exporte: new Date().toISOString(), utilisateur: this.user, settings: this.st.settings, records: Object.values(this.st.records).map(({ dirty, ...r }) => r) }, null, 1); },
  importJSON(txt) {
    const j = JSON.parse(txt); if (j.app !== 'NOTRE CAP' || !Array.isArray(j.records)) throw new Error('Fichier non reconnu');
    let n = 0;
    j.records.forEach(r => {
      if (r.owner !== this.user && r.owner !== 'commun' && r.vis !== 'commun') return;   // jamais les données privées d'un autre
      const loc = this.st.records[r.id];
      if (!loc || (r.updated || 0) > loc.updated) { this.st.records[r.id] = { ...r, dirty: 1 }; n++; }
    });
    this.save(); return n;
  }
};
