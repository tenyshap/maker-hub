/* Saves everything in this browser, on this computer. Nothing is sent anywhere. */
const Store = (() => {
  const blank = () => ({ version: 1, projects: [], settings: { coach: '', colors: ['#2468e5', '#f7f7f4', '#e8402c', '#ffcb2e'] } });
  let state = blank(), db = null, timer = null, working = true;
  const open = () => new Promise((ok, no) => {
    const r = indexedDB.open('maker-hub', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const run = (mode, fn) => new Promise((ok, no) => { const t = db.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  const clean = s => {
    if (!s || !Array.isArray(s.projects)) throw new Error('not a backup');
    const b = blank(), kinds = Object.keys(MISSIONS);
    b.settings = { ...b.settings, ...(s.settings || {}) };
    b.settings.colors = [0, 1, 2, 3].map(i => /^#[0-9a-f]{6}$/i.test(b.settings.colors?.[i]) ? b.settings.colors[i] : '#2468e5');
    b.settings.coach = coachOk(b.settings.coach) ? b.settings.coach : '';
    b.projects = s.projects.filter(p => p && kinds.includes(p.kind) && p.id).map(p => ({ ...newProject(p.kind), ...p, design: ['tinkercad', 'onshape', 'maker'].includes(p.design) ? p.design : 'tinkercad', id: String(p.id),
      partKind: Parts.KINDS[p.partKind] ? p.partKind : MISSIONS[p.kind].part,
      photos: (p.photos || []).filter(x => /^data:image\/(jpeg|png|webp);base64,/.test(x)) }));
    return b;
  };
  async function load() {
    try { db = await open(); const s = await run('readonly', o => o.get('state')); if (s) state = clean(s); navigator.storage?.persist?.(); } catch (e) { working = false; }
    return state;
  }
  const flush = async () => { clearTimeout(timer); timer = null; if (!db) return; try { await run('readwrite', o => o.put(JSON.parse(JSON.stringify(state)), 'state')); working = true; } catch (e) { working = false; } };
  const save = () => { clearTimeout(timer); timer = setTimeout(flush, 250); };
  addEventListener('pagehide', () => { if (timer) flush(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); });
  return { load, save, flush, get s() { return state; }, get working() { return working; }, blank,
    backup: () => new Blob([JSON.stringify(state)], { type: 'application/json' }),
    async restore(text) { state = clean(JSON.parse(text)); await flush(); }, async erase() { state = blank(); await flush(); } };
})();
const coachOk = u => /^https:\/\/claude\.ai\/[\w\-/.?=&#]+$/.test(u || '');
function newProject(kind) {
  const m = MISSIONS[kind];
  return { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kind, title: m.title, idea: '', twist: '', design: 'tinkercad', code: 'blocks', help: 'steps', step: 0,
    checks: {}, hints: {}, partKind: m.part, params: { ...Parts.KINDS[m.part].start }, colors: [0, 1], level: 'blocks', ownPlan: [], trials: [], worked: '', change: '', photos: [], done: false, made: new Date().toISOString() };
}
