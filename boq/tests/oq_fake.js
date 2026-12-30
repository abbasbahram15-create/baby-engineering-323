// For the tests of the waiting list: a storage with a size limit that tells the other tabs, a clock that only moves by hand or by waiting,
// a server that can be slow, down or refuse, and browser locks. Time runs in steps: as soon as nothing else is going on, the clock jumps to the next thing due.
const { oqMake } = require('../oq_core.js'); const { saveErr } = require('../rules_core.js');
let T = 0, num = 0, due = [], running = false; const real = setImmediate;
const after = (ms, f) => { due.push({ at: T + ms, n: num++, f }); if (!running) { running = true; real(step); } };
const idle = async () => { for (let i = 0; i < 3; i++) await new Promise(r => real(r)); };
async function step() { await idle(); if (!due.length) { running = false; return; } due.sort((a, b) => a.at - b.at || a.n - b.n); const x = due.shift(); T = Math.max(T, x.at); x.f(); real(step); }
const tick = ms => new Promise(r => after(ms, r));
class Storage { constructor() { this.m = new Map(); this.max = Infinity; this.tabs = []; } get length() { return this.m.size; } key(i) { if (this.v !== this.m.size + '|' + this.c) { this.k = [...this.m.keys()]; this.v = this.m.size + '|' + this.c; } return i < this.k.length ? this.k[i] : null; }
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } used() { let n = 0; this.m.forEach((v, k) => { n += k.length + v.length; }); return n; }
  setItem(k, v, by) { v = String(v); const o = this.getItem(k); if (this.max < Infinity && this.used() - (o === null ? 0 : k.length + o.length) + k.length + v.length > this.max) throw Object.assign(new Error('exceeded the quota'), { name: 'QuotaExceededError' }); this.m.set(k, v); this.c = (this.c || 0) + 1; this.tell(k, o, v, by); }
  removeItem(k, by) { const o = this.getItem(k); if (o === null) return; this.m.delete(k); this.c = (this.c || 0) + 1; this.tell(k, o, null, by); }
  tell(key, oldValue, newValue, by) { if (oldValue !== newValue) this.tabs.forEach(t => { if (t !== by && t.open) t.hear({ key, oldValue, newValue }); }); }
  view(t) { const S = this; return { get length() { return S.length; }, key: i => S.key(i), getItem: k => S.getItem(k), setItem: (k, v) => { if (t.open) S.setItem(k, v, t); }, removeItem: k => { if (t.open) S.removeItem(k, t); } }; } }
class Clock { constructor(t) { this.t = t; } now() { return this.t + T; } go(ms) { this.t += ms; } }
class Server { constructor() { this.db = {}; this.log = []; this.lat = 0; this.down = false; this.refuse = null; this.on = null; this.n = 0; this.together = 0; }
  apply(o) { this.log.push(o); if (o.op === 'delete') delete this.db[o.path]; else this.db[o.path] = o.op === 'set' ? JSON.parse(JSON.stringify(o.data)) : Object.assign({}, this.db[o.path], JSON.parse(JSON.stringify(o.data))); }
  // a tab that is closed on the way: the request is given up with it (abort). late(o)=true: it arrives all the same, only the answer is lost
  async send(o, t) { if (this.on) this.on(o); this.n++; this.together = Math.max(this.together, this.n); try { const L = typeof this.lat === 'function' ? this.lat(o) : this.lat; if (L) await tick(Math.min(L, 15000)); if (L >= 15000) throw new Error('timeout'); if (!t.open) return new Promise(() => {});
    if (typeof this.down === 'function' ? this.down(o) : this.down) throw new TypeError('Failed to fetch'); const r = this.refuse && this.refuse(o); if (r) throw r; const lost = this.lost && this.lost(o); this.apply(o); if (lost) throw new Error('timeout'); } finally { this.n--; } } }
class Locks { constructor() { this.h = new Map(); } request(name, o, f, t) { const cur = this.h.get(name); if (cur && !o.steal) return Promise.resolve(f(null)); if (cur) cur.lose(Object.assign(new Error('stolen'), { name: 'AbortError' }));
    return new Promise((res, rej) => { const me = { t, lose: rej }; this.h.set(name, me); Promise.resolve(f({ name })).then(v => { if (this.h.get(name) === me) this.h.delete(name); res(v); }, e => { if (this.h.get(name) === me) this.h.delete(name); rej(e); }); }); }
  gone(t) { this.h.forEach((v, k) => { if (v.t === t) this.h.delete(k); }); } }
let N = 0;
function tab(w, x) { const t = { open: true, said: [] }, uid = x && x.who || 'me', say = s => t.said.push(s); t.id = 'tab' + String(++N).padStart(5, '0');
  t.env = Object.assign({ storage: w.st.view(t), tab: t.id, now: () => w.clock.now(), random: Math.random, uid: () => uid, online: () => !w.offline, send: o => w.srv.send(o, t), who: async () => uid, renew: async () => 'gone', account: async () => 'open', saveErr: e => saveErr(e, true), wait: tick,
    locks: w.locks ? { request: (n, o, f) => w.locks.request(n, o, f, t) } : null, changed: () => {}, soon: () => {}, onFull: () => say('full'), onFreed: () => say('freed'), onState: (s, was) => { if (s !== was) say('state ' + s); }, onDone: r => say('done ' + r.sent + '/' + r.bad.length + (r.re.length ? ' re ' + r.re.map(o => o.path) : '')), onElsewhere: o => say('elsewhere ' + o.path) });
  t.q = oqMake(t.env); t.hear = ev => t.q.onStorage(ev); w.st.tabs.push(t); t.close = () => { t.open = false; if (w.locks && w.locks.gone) w.locks.gone(t); }; t.q.load(); return t; }
const keys = (st, p) => { const out = []; for (let i = 0; i < st.length; i++) if (st.key(i).indexOf(p) === 0 && !/^babyQi_/.test(st.key(i))) out.push(st.key(i)); return out.sort(); };
module.exports = { Storage, Clock, Server, Locks, tab, keys, tick };
