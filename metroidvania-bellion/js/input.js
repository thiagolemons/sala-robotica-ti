/* Metroidvania Bellion — entrada: teclado, mouse, touch, teclas configuráveis, volumes salvos */
(function () {
  const BM = window.BM;
  const I = (BM.input = {});
  const DEFAULT_KEYS = {
    left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['KeyW', 'ArrowUp'],
    down: ['KeyS', 'ArrowDown'], dash: ['ShiftLeft', 'ShiftRight'], attack: ['KeyJ', ''],
    map: ['KeyM', ''], pause: ['Escape', 'KeyP'], heal: ['KeyQ', '']
  };
  I.ACTIONS = [
    ['left', 'Andar para a esquerda'], ['right', 'Andar para a direita'], ['jump', 'Pular'], ['down', 'Abaixar / Meditar'],
    ['dash', 'Dash astral'], ['attack', 'Atacar (mouse esquerdo sempre ataca)'], ['heal', 'Usar pote de cura'], ['map', 'Mapa'], ['pause', 'Pausar / Menu']
  ];
  I.DEFAULT_KEYS = DEFAULT_KEYS;
  const clone = o => JSON.parse(JSON.stringify(o));
  I.keys = clone(DEFAULT_KEYS);
  I.vol = { master: 0.8, music: 0.6, sfx: 0.8 };
  I.held = {}; I.pressed = {};          // held[acao], pressed[acao] (borda de subida; consumida pelo jogo)
  I.active = false;                     // só captura quando a aba Jogar está visível
  I.capturing = null;                   // { action, slot, cb }
  const touchHeld = {}; const codesHeld = new Set();
  let mouseAttack = false;

  const KEY = 'bellion.settings.v1';
  I.load = function () {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s) {
        if (s.keys) for (const a in DEFAULT_KEYS) if (Array.isArray(s.keys[a])) I.keys[a] = [s.keys[a][0] || '', s.keys[a][1] || ''];
        if (s.vol) Object.assign(I.vol, s.vol);
      }
    } catch (e) { }
    if (BM.audio) BM.audio.setVolumes(I.vol);
  };
  I.save = function () { try { localStorage.setItem(KEY, JSON.stringify({ keys: I.keys, vol: I.vol })); } catch (e) { } if (BM.audio) BM.audio.setVolumes(I.vol); };
  I.reset = function () { I.keys = clone(DEFAULT_KEYS); I.save(); };
  I.keyName = function (code) {
    if (!code) return '—';
    const m = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', ShiftLeft: 'Shift esq.', ShiftRight: 'Shift dir.', Space: 'Espaço', Escape: 'Esc', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', Enter: 'Enter', Tab: 'Tab', Backspace: '⌫' };
    if (m[code]) return m[code];
    return code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
  };

  function actionsFor(code) { const r = []; for (const a in I.keys) if (I.keys[a].indexOf(code) >= 0) r.push(a); return r; }
  function typing(t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
  const GAMEKEYS = () => { const s = new Set(['Space']); for (const a in I.keys) I.keys[a].forEach(k => k && s.add(k)); return s; };

  window.addEventListener('keydown', e => {
    if (I.capturing) {
      e.preventDefault(); e.stopPropagation();
      const c = I.capturing; I.capturing = null;
      if (e.code !== 'Escape') { // Esc cancela
        // tira a mesma tecla de outra ação para evitar conflito
        for (const a in I.keys) for (let s = 0; s < 2; s++) if (I.keys[a][s] === e.code && !(a === c.action && s === c.slot)) I.keys[a][s] = '';
        I.keys[c.action][c.slot] = e.code; I.save();
      }
      if (c.cb) c.cb(e.code !== 'Escape');
      return;
    }
    if (!I.active || typing(e.target)) return;
    const acts = actionsFor(e.code);
    if (acts.length) {
      if (GAMEKEYS().has(e.code)) e.preventDefault();
      codesHeld.add(e.code);
      acts.forEach(a => { if (!I.held[a]) I.pressed[a] = true; I.held[a] = true; });
    }
  }, true);
  window.addEventListener('keyup', e => {
    if (I.capturing) return;
    codesHeld.delete(e.code);
    const acts = actionsFor(e.code);
    acts.forEach(a => { I.held[a] = I.keys[a].some(k => k && codesHeld.has(k)); });
  }, true);
  window.addEventListener('blur', () => { codesHeld.clear(); I.held = {}; for (const k in touchHeld) touchHeld[k] = false; mouseAttack = false; });
  I.clearAll = function () { codesHeld.clear(); I.held = {}; I.pressed = {}; for (const k in touchHeld) touchHeld[k] = false; mouseAttack = false; };

  I.isDown = a => !!(I.held[a] || touchHeld[a] || (a === 'attack' && mouseAttack));
  I.wasPressed = function (a) { const v = I.pressed[a]; I.pressed[a] = false; return !!v; };
  I.touchSet = function (a, down) { if (down && !touchHeld[a]) I.pressed[a] = true; touchHeld[a] = down; };

  /* mouse: botão esquerdo no canvas ataca */
  I.bindCanvas = function (el) {
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('mousedown', e => { if (e.button === 0 && I.active) { mouseAttack = true; I.pressed.attack = true; e.preventDefault(); } });
    window.addEventListener('mouseup', e => { if (e.button === 0) mouseAttack = false; });
  };
  /* touch: botões na tela com data-act */
  I.bindTouch = function (root) {
    const map = new Map();
    root.querySelectorAll('[data-act]').forEach(b => {
      const a = b.dataset.act;
      const down = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } map.set(e.pointerId, a); b.classList.add('on'); I.touchSet(a, true); if (BM.audio) BM.audio.init(); };
      const up = e => { e.preventDefault(); if (map.get(e.pointerId) === a) { map.delete(e.pointerId); I.touchSet(a, false); } b.classList.remove('on'); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', e => e.preventDefault());
    });
  };
})();
