/* Metroidvania Bellion — armazenamento: banco do artefato (db) com reserva em localStorage */
(function () {
  const BM = window.BM;
  const S = (BM.store = { mode: 'local', ready: false });
  const COLS = ['questions', 'debriefs', 'work'];
  const cache = { questions: [], debriefs: [], work: [] };
  const subs = { questions: [], debriefs: [], work: [] };
  let db = null; const chain = {};

  const lsKey = c => 'bellion.local.' + c;
  const lsLoad = c => { try { return JSON.parse(localStorage.getItem(lsKey(c)) || '[]'); } catch (e) { return []; } };
  const lsSave = c => { try { localStorage.setItem(lsKey(c), JSON.stringify(cache[c])); } catch (e) { } };
  const emit = c => subs[c].forEach(f => { try { f(cache[c]); } catch (e) { console.error(e); } });
  S.on = (c, f) => { subs[c].push(f); f(cache[c]); };
  S.list = c => cache[c];
  S.get = (c, id) => cache[c].find(x => x.id === id);
  S.newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  // fila por documento: uma escrita por vez
  function queue(key, fn) { const prev = chain[key] || Promise.resolve(); const n = prev.catch(() => { }).then(fn); chain[key] = n; return n; }

  S.put = function (c, obj) {
    const i = cache[c].findIndex(x => x.id === obj.id);
    if (i >= 0) cache[c][i] = Object.assign({}, cache[c][i], obj); else cache[c].push(obj);
    emit(c);
    if (db) return queue(c + '/' + obj.id, () => db.collection(c).doc(obj.id).set(cache[c].find(x => x.id === obj.id)));
    lsSave(c); return Promise.resolve();
  };
  S.patch = function (c, id, patch) {
    const i = cache[c].findIndex(x => x.id === id); if (i < 0) return Promise.reject(new Error('não existe'));
    cache[c][i] = Object.assign({}, cache[c][i], patch); emit(c);
    if (db) return queue(c + '/' + id, () => db.collection(c).doc(id).set(cache[c].find(x => x.id === id)));
    lsSave(c); return Promise.resolve();
  };

  S.init = async function () {
    try {
      if (window.claude && window.claude.use) {
        db = await Promise.race([window.claude.use('db'), new Promise(r => setTimeout(() => r(null), 6000))]);
      }
    } catch (e) { db = null; }
    if (db) {
      S.mode = 'db';
      let pending = COLS.length;
      COLS.forEach(c => {
        db.collection(c).onSnapshot(snap => {
          // não sobrescreve escritas locais ainda em fila para o mesmo doc
          cache[c] = snap.docs.map(d => Object.assign({ id: d.id }, d.data()));
          cache[c].sort((a, b) => (a.order || a.createdAt || 0) - (b.order || b.createdAt || 0));
          if (pending > 0) { pending--; if (pending === 0) { S.ready = true; } }
          emit(c);
        }, err => { console.error('db', err); });
      });
    } else {
      S.mode = 'local';
      COLS.forEach(c => { cache[c] = lsLoad(c); });
      if (!cache.questions.length) {
        try { const r = await fetch('data/seed.json'); const seed = await r.json(); cache.questions = seed.questions || []; lsSave('questions'); } catch (e) { }
      }
      S.ready = true; COLS.forEach(emit);
    }
  };
})();
