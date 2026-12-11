// IndexedDB helpers — no dependencies
const DB_NAME = 'noor-db';
const DB_VER = 4;
const STORES = ['kv', 'children', 'assignments', 'review', 'checkins', 'evals', 'confirms', 'marks', 'points', 'mistakes', 'remedies', 'deeds', 'private', 'wird'];

let _db = null;

function open() {
  if (_db) return Promise.resolve(_db);
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const s of STORES) {
        if (!d.objectStoreNames.contains(s)) {
          d.createObjectStore(s, { keyPath: s === 'kv' ? 'k' : 'id' });
        }
      }
    };
    req.onsuccess = () => { _db = req.result; res(_db); };
    req.onerror = () => rej(req.error);
  });
}

function tx(store, mode) {
  return open().then(d => d.transaction(store, mode).objectStore(store));
}

export const db = {
  async get(store, key) {
    const s = await tx(store, 'readonly');
    return new Promise((res, rej) => {
      const r = s.get(key);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async put(store, val) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.put(val);
      r.onsuccess = () => res(val);
      r.onerror = () => rej(r.error);
    });
  },
  async del(store, key) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.delete(key);
      r.onsuccess = () => res(true);
      r.onerror = () => rej(r.error);
    });
  },
  async all(store) {
    const s = await tx(store, 'readonly');
    return new Promise((res, rej) => {
      const r = s.getAll();
      r.onsuccess = () => res(r.result || []);
      r.onerror = () => rej(r.error);
    });
  },
  async clear(store) {
    const s = await tx(store, 'readwrite');
    return new Promise((res, rej) => {
      const r = s.clear();
      r.onsuccess = () => res(true);
      r.onerror = () => rej(r.error);
    });
  },
  async bulkPut(store, rows) {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      rows.forEach(r => s.put(r));
      t.oncomplete = () => res(rows.length);
      t.onerror = () => rej(t.error);
    });
  }
};

export function uid(prefix = 'id') {
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
