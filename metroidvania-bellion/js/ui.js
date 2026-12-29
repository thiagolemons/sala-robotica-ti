/* Metroidvania Bellion — interface do jogo (DOM): pensamentos, menus, cartas de memória, tela cheia */
(function () {
  const BM = window.BM;
  const U = (BM.ui = {});
  const $ = id => document.getElementById(id);
  let thoughtQ = [], thoughtBusy = false, menuOpen = false, memOpen = false, memDone = null;

  U.thought = function (lines) {
    if (!lines) return;
    (Array.isArray(lines) ? lines : [lines]).forEach(l => thoughtQ.push(l));
    if (!thoughtBusy) nextThought();
  };
  U.thoughtClear = function () { thoughtQ.length = 0; const el = $('thought'); if (el) el.classList.remove('show'); };
  function nextThought() {
    const el = $('thought'); if (!el) return;
    const l = thoughtQ.shift();
    if (!l) { thoughtBusy = false; el.classList.remove('show'); return; }
    thoughtBusy = true; el.textContent = l; el.classList.add('show');
    setTimeout(() => { el.classList.remove('show'); setTimeout(nextThought, 500); }, 3600 + l.length * 22);
  }
  U.banner = function (text) {
    const el = $('banner'); if (!el) return;
    el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  };
  U.toast = function (text) {
    const el = $('toast'); if (!el) return;
    el.textContent = text; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  };
  U.bossBar = function (name) {
    const el = $('bossname'); if (!el) return;
    if (name) { el.textContent = name; el.classList.add('show'); } else el.classList.remove('show');
  };
  U.tuto = function (text) { const el = $('tuto'); if (!el) return; if (text) { el.textContent = text; el.classList.add('show'); } else el.classList.remove('show'); };
  U.death = function (show, text) {
    const el = $('death'); if (!el) return;
    if (show) { $('death-text').textContent = text || ''; el.classList.add('show'); } else el.classList.remove('show');
  };

  /* ---- cartas de memória ---- */
  U.memoryCards = function (list, done) {
    const ov = $('memcards'); if (!ov) { done && done(); return; }
    let i = 0; memOpen = true; memDone = done; BM.game.setPaused(true);
    const show = () => {
      const m = list[i];
      $('mem-count').textContent = 'Memória recuperada ' + (i + 1) + ' de ' + list.length;
      $('mem-title').textContent = m.t;
      const tx = $('mem-text'); tx.textContent = ''; const full = m.x; let k = 0;
      clearInterval(show.iv); show.iv = setInterval(() => { k += 2; tx.textContent = full.slice(0, k); if (k >= full.length) clearInterval(show.iv); }, 22);
      show.full = full; $('mem-next').textContent = i === list.length - 1 ? 'Fechar' : 'Continuar';
      const card = $('mem-card'); card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
      if (BM.audio) BM.audio.sfx('mem');
    };
    U._memNext = function () {
      if (!memOpen) return;
      const tx = $('mem-text');
      if (tx.textContent.length < show.full.length) { clearInterval(show.iv); tx.textContent = show.full; return; }
      i++; if (i >= list.length) { memOpen = false; ov.classList.remove('show'); BM.game.setPaused(false); const d = memDone; memDone = null; d && d(); return; }
      show();
    };
    ov.classList.add('show'); show();
  };

  /* ---- menu de pausa ---- */
  const TABS = ['mapa', 'reliquias', 'opcoes'];
  U.openMenu = function (tab) {
    if (menuOpen) { if (tab === 'map' || tab === 'pause') U.closeMenu(); return; }
    menuOpen = true; BM.game.setPaused(true);
    $('menu').classList.add('show');
    U.tab(tab === 'map' ? 'mapa' : 'reliquias' === tab ? 'reliquias' : tab === 'options' ? 'opcoes' : 'mapa');
  };
  U.closeMenu = function () { if (BM.input.capturing) return; menuOpen = false; $('menu').classList.remove('show'); BM.game.setPaused(false); };
  U.tab = function (n) {
    TABS.forEach(t => { $('mt-' + t).classList.toggle('on', t === n); $('mp-' + t).hidden = t !== n; });
    if (n === 'mapa') drawMap(); if (n === 'reliquias') drawRelics(); if (n === 'opcoes') drawOptions();
  };
  function drawMap() {
    const c = $('map-canvas'); BM.game.drawMap(c);
    clearInterval(drawMap.iv); drawMap.iv = setInterval(() => { if (!menuOpen) clearInterval(drawMap.iv); else BM.game.drawMap(c); }, 350);
    const s = BM.game.getSave(); $('map-info').textContent = 'Salas reveladas: ' + Object.keys(s.visited).length + ' de ' + BM.ROOM_ORDER.length + ' · Contas: ' + s.beads + ' · Essência: ' + s.essence;
  }
  function drawRelics() {
    const box = $('relic-list'); box.innerHTML = ''; const s = BM.game.getSave();
    Object.keys(BM.game.RELICS).forEach(id => {
      const r = BM.game.RELICS[id], own = s.relics[id], on = s.equipped.indexOf(id) >= 0;
      const d = document.createElement('button'); d.className = 'relic' + (on ? ' on' : '') + (own ? '' : ' locked'); d.disabled = !own;
      d.innerHTML = '<b></b><span></span><i></i>';
      d.children[0].textContent = own ? r.n : '??? (ainda não encontrada)'; d.children[1].textContent = own ? r.d : 'Explore a Cidade Morta.'; d.children[2].textContent = own ? (on ? 'Equipada' : 'Equipar') : '';
      d.onclick = () => { BM.game.toggleRelic(id); drawRelics(); };
      box.appendChild(d);
    });
    $('relic-info').textContent = 'Espaços: ' + s.equipped.length + ' de 2 equipados';
  }
  function drawOptions() {
    const I = BM.input;
    [['master', 'Volume geral'], ['music', 'Música'], ['sfx', 'Efeitos']].forEach(([k, label]) => {
      const r = $('vol-' + k); r.value = Math.round(I.vol[k] * 100); $('volv-' + k).textContent = r.value + '%';
      r.oninput = () => { I.vol[k] = r.value / 100; $('volv-' + k).textContent = r.value + '%'; I.save(); };
    });
    const box = $('keys'); box.innerHTML = '';
    I.ACTIONS.forEach(([a, label]) => {
      const row = document.createElement('div'); row.className = 'keyrow';
      const l = document.createElement('span'); l.textContent = label; row.appendChild(l);
      for (let s = 0; s < 2; s++) {
        const b = document.createElement('button'); b.className = 'keybtn'; b.textContent = I.keyName(I.keys[a][s]);
        b.onclick = () => {
          document.querySelectorAll('.keybtn.cap').forEach(x => x.classList.remove('cap'));
          b.classList.add('cap'); b.textContent = 'Aperte uma tecla…';
          I.capturing = { action: a, slot: s, cb: ok => { drawOptions(); const st = $('keys-status'); st.textContent = ok ? 'Tecla salva.' : 'Cancelado.'; } };
        };
        row.appendChild(b);
      }
      box.appendChild(row);
    });
    $('keys-reset').onclick = () => { I.reset(); drawOptions(); $('keys-status').textContent = 'Teclas restauradas ao padrão.'; };
  }

  /* ---- tela cheia ---- */
  U.fullscreen = function () {
    const el = $('stage'); if (!el) return;
    const inFS = document.fullscreenElement || document.webkitFullscreenElement || el.classList.contains('pseudo-fs');
    if (inFS) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      el.classList.remove('pseudo-fs'); document.body.classList.remove('fs-lock'); return;
    }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    const fallback = () => { el.classList.add('pseudo-fs'); document.body.classList.add('fs-lock'); };
    if (req) { try { const r = req.call(el); if (r && r.catch) r.catch(fallback); } catch (e) { fallback(); } } else fallback();
  };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { $('stage').classList.remove('pseudo-fs'); document.body.classList.remove('fs-lock'); } });

  /* ---- cutscene (falas) ---- */
  let cineOpen = false, cineIv = 0, cineFull = '';
  U.cine = function (show) {
    cineOpen = !!show; const c = $('cine'); if (!c) return; c.classList.toggle('show', cineOpen); if ($('cine-box')) $('cine-box').style.visibility = 'hidden';
    if (!show) { clearInterval(cineIv); $('cine-text').textContent = ''; }
  };
  U.cineLine = function (who, text) {
    $('cine-box').style.visibility = 'visible'; const w = $('cine-who'); w.textContent = who; w.className = who === 'Bellion' ? 'bel' : 'mem';
    cineFull = text; const tx = $('cine-text'); tx.textContent = ''; let k = 0; clearInterval(cineIv);
    cineIv = setInterval(() => { k += 1; tx.textContent = text.slice(0, k); if (k >= text.length) clearInterval(cineIv); }, 28);
    if (BM.audio) BM.audio.sfx('menu');
  };
  function cineAdv() {
    if (!cineOpen) return;
    const tx = $('cine-text');
    if (tx.textContent.length < cineFull.length) { clearInterval(cineIv); tx.textContent = cineFull; return; }
    BM.game.cineNext();
  }

  U.init = function () {
    if ($('cine-box')) { $('cine-box').onclick = cineAdv; $('cine-hit').onclick = cineAdv; $('cine-skip').onclick = e => { e.stopPropagation(); BM.game.cineSkip(); }; }
    window.addEventListener('keydown', e => {
      if (!cineOpen) return;
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') { e.preventDefault(); cineAdv(); }
      else if (e.code === 'Escape') { e.preventDefault(); BM.game.cineSkip(); }
    }, true);
    $('btn-fs').onclick = U.fullscreen;
    $('btn-menu').onclick = () => U.openMenu('map');
    $('menu-close').onclick = U.closeMenu;
    TABS.forEach(t => { $('mt-' + t).onclick = () => U.tab(t); });
    $('mem-next').onclick = () => U._memNext && U._memNext();
    $('mem-overlay-hit').onclick = () => U._memNext && U._memNext();
    $('btn-replayintro').onclick = () => { U.closeMenu(); BM.intro.start(true); };
    $('btn-newgame').onclick = () => { $('newgame-box').hidden = false; };
    $('newgame-yes').onclick = () => { $('newgame-box').hidden = true; U.closeMenu(); BM.game.newGame(); };
    $('newgame-no').onclick = () => { $('newgame-box').hidden = true; };
    window.addEventListener('keydown', e => {
      if (memOpen && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) { e.preventDefault(); U._memNext(); return; }
      if (menuOpen && !BM.input.capturing && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); U.closeMenu(); }
    });
    const stage = $('stage');
    const first = () => { BM.audio.init(); BM.audio.music(true, false); };
    stage.addEventListener('pointerdown', first, { once: false });
    window.addEventListener('keydown', () => { if (BM.input.active) BM.audio.init(); }, { once: false });
    // touch controls visíveis em telas touch
    const showTouch = () => stage.classList.add('touch');
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) showTouch();
    window.addEventListener('touchstart', showTouch, { once: true, passive: true });
  };
})();
