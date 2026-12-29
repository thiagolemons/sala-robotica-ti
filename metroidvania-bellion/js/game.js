/* Metroidvania Bellion — motor do jogo */
(function () {
  const BM = window.BM, T = BM.T, VW = BM.VW, VH = BM.VH, C = BM.col;
  const G = (BM.game = {});
  const U = () => BM.ui || {};
  const SND = n => { if (BM.audio) BM.audio.sfx(n); };

  /* ---------- constantes de física (px/s) ---------- */
  const GRAV = 1250, JUMP = 410, MAXFALL = 640, WALK = 62, RUN = 112, DASH_V = 330, DASH_T = 0.2;
  const PW = 12, PH = 44, PH_CROUCH = 26;
  const ATK_DUR = [0.24, 0.24, 0.26, 0.44], ATK_DMG = [8, 8, 10, 22], ATK_REACH = [26, 28, 30, 58];

  /* ---------- texto: pensamentos do Bellion e memórias ---------- */
  const THOUGHTS = {
    rise: ['…Frio. A pedra está gelada sob meus joelhos. Não sei como vim parar aqui.', 'Minhas mãos… as de carne, e as outras. Eu sei movê-las. Só não sei por quê.'],
    gate: ['A névoa dessa grade parece viva. Se eu me lançar através dela… o Eu Astral deve atravessar.'],
    nave: ['Uma nave inteira desabada. Os sinos já não tocam há muito tempo.'],
    claustro: ['Cera queimada e pedra molhada. Eu já respirei esse cheiro antes.'],
    osso: ['Tantos nomes riscados nas paredes. Nenhum deles é o meu.'],
    antec: ['Há algo atrás dessa porta. Minhas mãos tremem. Elas o conhecem.'],
    leverStuck: ['Uma alavanca de ferro, comida de ferrugem. Está emperrada… mas as minhas mãos são teimosas.'],
    leverFree: ['Cedeu. Em algum lugar, ferro velho está acordando.'],
    ironDoor: ['A porta de ferro cedeu. O que espera atrás dela já sabe o meu nome.'],
    boss: ['Ele tem o meu rosto… esticado, torcido. Isso é uma memória. A primeira.'],
    altar1: ['Ajoelhar aqui acalma tudo. Meu corpo lembra o que a mente esqueceu.'],
    bead: ['Mais uma conta. Cada uma guarda um silêncio meu.'],
    urso: ['Um medalhão com um urso entalhado. Esquentou na minha mão. Quando eu estiver por um fio, ele vai me lembrar da fúria.'],
    sino: ['Um sino rachado, preso a um cordão. Ele não toca, mas eu o ouço mesmo assim.'],
    rosario: ['Cinzas de um rosário. Quem rezou aqui rezou até o fim.'],
    frag1: ['Um sino ao amanhecer. Incenso. E alguém cantando baixo, na minha frente.'],
    frag2: ['Dedos quentes ajeitando meu colar. Não vi o rosto. Só lembro do calor.'],
    tomb: ['Um túmulo aberto… e vazio. Os selos ainda queimam em volta dele.', 'Fui eu quem estava aí dentro?'],
    flasks: ['Potes de cura. Três. Vão me manter de pé.'],
    robe: ['Minha túnica de monge. Rasgada, mas é minha.'],
    mummy: ['Algo se arrasta nas ataduras. E vem na minha direção.'],
    death: ['Ainda não…', 'Voltar. Sempre voltar.', 'A pedra me chama de volta.'],
    win: ['Eu me chamo… Bellion.']
  };
  const MEMORIES = [
    { id: 'nome', t: 'Meu nome', x: 'Bellion.' },
    { id: 'sobrenome', t: 'Meu sobrenome', x: 'Milner. Bellion Milner. Soa como algo que alguém gritou de longe, esperando que eu virasse.' },
    { id: 'monge', t: 'Meu ofício', x: 'Eu era um monge. Rezava de joelhos, respirava devagar e aprendi a deixar uma parte de mim sair do corpo.' },
    { id: 'mosteiro', t: 'O mosteiro', x: 'Pedra branca no alto de uma montanha, o Mosteiro do Sino Pálido. Treinei ali sob sinos que tocavam antes do sol. Não lembro quando parei de ouvi-los.' },
    { id: 'maos', t: 'O Caminho do Eu Astral', x: 'As duas mãos que não são de carne. O Caminho me ensinou a chamá-las — nunca me ensinou o que elas custam.' },
    { id: 'colar', t: 'O colar de contas', x: 'Uma conta para cada silêncio guardado. O colar era longo. Está faltando muita coisa nele.' },
    { id: 'marca', t: 'A marca na testa', x: 'Alguém a desenhou com o polegar, em cinzas, antes de uma despedida. Não lembro quem. Lembro do calor.' },
    { id: 'medalhao', t: 'O Medalhão do Urso', x: '“Quando o medo te cercar, lembre da fúria silenciosa do urso.” Foi um presente. De quem?' },
    { id: 'alguem', t: 'Alguém espera', x: 'Uma voz num corredor de pedra, dizendo meu nome depois de muito tempo. Alguém espera por mim. Preciso lembrar quem. E ainda há memórias lá embaixo.' }
  ];
  BM.MEMORIES = MEMORIES;

  /* ---------- save ---------- */
  const SKEY = 'bellion.save.v1';
  function defSave() { return { v: 1, room: 'r0', altar: { room: 'r0', x: 30 * T + 8, y: 14 * T }, flaskMax: 0, mumSeen: false, doorOpen: false, mummyDead: false, tutoDone: false, robe: false, beads: 0, essence: 0, relics: {}, equipped: [], collected: {}, visited: {}, memories: [], frags: [], bossDown: false, ironDoorOpen: false, flasks: 0, deaths: 0, playMs: 0, hits: 0, seen: {}, started: false }; }
  let save = defSave();
  function loadSave() { try { const s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && s.v === 1) { save = Object.assign(defSave(), s); if (s.bossDown) save.ironDoorOpen = true; if (s.flaskMax === undefined) { save.flaskMax = 3; save.doorOpen = true; save.mummyDead = true; save.tutoDone = true; save.robe = true; if (s.flasks === undefined) save.flasks = 3; } } } catch (e) { } }
  function storeSave() { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { } try { window.dispatchEvent(new CustomEvent('bellion:save')); } catch (e) { } }
  G.getSave = () => save;
  G.resetSave = function () { save = defSave(); storeSave(); };
  const maxHp = () => 60 + save.beads * 10;
  const has = id => save.relics[id] && save.equipped.indexOf(id) >= 0;
  G.maxHp = maxHp; G.has = has;
  G.toggleRelic = function (id) {
    if (!save.relics[id]) return;
    const i = save.equipped.indexOf(id);
    if (i >= 0) save.equipped.splice(i, 1); else { if (save.equipped.length >= 2) save.equipped.shift(); save.equipped.push(id); }
    storeSave(); SND('menu');
  };
  G.RELICS = {
    urso: { n: 'Medalhão do Urso', d: 'Com a vida baixa (30% ou menos), entra em frenesi: +60% de dano e -40% de dano recebido.' },
    sino: { n: 'Sino Rachado', d: 'O dash astral recarrega mais rápido (-35%).' },
    rosario: { n: 'Rosário de Cinzas', d: 'Essência astral coletada rende +50%.' }
  };

  /* ---------- estado ---------- */
  let cv, ctx, root, surfP, surfE, surfB, tintTmp, glowTeal, glowGold, glowRed, vig, mistTex;
  let room, layers = {}, p, enemies = [], items = [], proj = [], parts = [], boss = null, cam = { x: 0, y: 0 };
  let t = 0, shake = 0, hitstop = 0, timeScale = 1, fade = 0, fadeDir = 0, fadeCb = null, lock = false, active = false, paused = false, rafId = 0, lastT = 0, acc = 0;
  let pickAt = 0, mcine = null, zones = [], mumBar = false, glowTox, mt = { t: -1 }, door = { prog: 0, shake: 0, anim: -1, touched: false, last: 0 }, doorNear = false, tutoMax = 0, tutoStartX = 0, tutoTxt = null, deathRespawning = false, candles = [], crows = [], altarNear = null, flash = 0, deathT = 0, bossIntroDone = false;
  let ironCine = null, ironDark = 0, leverHits = 0, leverNear = false;
  const trail = [];

  /* ---------- tiles / colisão ---------- */
  const tileAt = (x, y) => room.at(x, y);
  function solidFor(v, pass) { return v === 1 || v === 4 || v === 5 || (v === 2 && !pass); }
  /* Colisão por eixo com subpassos e resolução pela posição ANTERIOR.
     Bug antigo: qualquer sobreposição com tile sólido e vy>=0 teleportava o corpo
     para o topo do tile sobreposto; se a cabeça estava dentro de um teto/plataforma,
     isso repetia a cada frame e o Bellion "escalava" por dentro da pedra até sair do mapa.
     Agora só pousa quem vinha de cima e só bate a cabeça quem vinha de baixo;
     sobreposição lateral/embutida é desfeita empurrando para baixo (nunca para cima). */
  function bodyTiles(b) {
    return [Math.floor((b.x - b.hw) / T), Math.floor((b.x + b.hw - 0.001) / T),
            Math.floor((b.y - b.h + 0.001) / T), Math.floor((b.y - 0.001) / T)];
  }
  function bodyOverlaps(b, pass) {
    const [x0, x1, y0, y1] = bodyTiles(b);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (solidFor(tileAt(tx, ty), pass)) return true;
    return false;
  }
  function depenetrate(b, pass) {
    if (!bodyOverlaps(b, pass)) return;
    const y0 = b.y;
    for (let d = 1; d <= 72; d++) { b.y = y0 + d; if (!bodyOverlaps(b, pass)) { if (b.vy < 0) b.vy = 0; return; } }
    for (let d = 1; d <= 72; d++) { b.y = y0 - d; if (!bodyOverlaps(b, pass)) { b.vy = Math.max(b.vy, 0); return; } }
    b.y = y0;
  }
  function moveBody(b, dt, pass) {
    if (!isFinite(b.x) || !isFinite(b.y)) { b.x = b.safe ? b.safe.x : room.pw / 2; b.y = b.safe ? b.safe.y : room.ph / 2; b.vx = 0; b.vy = 0; }
    b.vy = Math.max(-JUMP - 40, Math.min(MAXFALL, b.vy));
    const steps = Math.max(1, Math.min(16, Math.ceil(Math.max(Math.abs(b.vx), Math.abs(b.vy)) * dt / 4)));
    const sdt = dt / steps;
    b.hitWall = false; b.grounded = false;
    for (let s = 0; s < steps; s++) {
      /* --- eixo X --- */
      const prevX = b.x;
      b.x += b.vx * sdt;
      if (bodyOverlaps(b, pass)) {
        if (b.vx > 0) { const tx = Math.floor((b.x + b.hw) / T); b.x = tx * T - b.hw - 0.01; }
        else if (b.vx < 0) { const tx = Math.floor((b.x - b.hw) / T); b.x = (tx + 1) * T + b.hw + 0.01; }
        else b.x = prevX;
        if (bodyOverlaps(b, pass)) b.x = prevX; // canto apertado: não entra
        b.hitWall = true; b.vx = 0;
      }
      /* --- eixo Y --- */
      const prevY = b.y, prevBottom = prevY, prevTop = prevY - b.h;
      b.y += b.vy * sdt;
      if (bodyOverlaps(b, pass)) {
        const [x0, x1, y0, y1] = bodyTiles(b);
        let landed = false, bonked = false;
        for (let ty = y0; ty <= y1 && !landed && !bonked; ty++) for (let tx = x0; tx <= x1; tx++) {
          if (!solidFor(tileAt(tx, ty), pass)) continue;
          if (b.vy >= 0 && prevBottom <= ty * T + 0.6) { b.y = ty * T; landed = true; }
          else if (b.vy < 0 && prevTop >= (ty + 1) * T - 0.6) { b.y = (ty + 1) * T + b.h; bonked = true; }
          if (landed || bonked) break;
        }
        if (landed) { b.vy = 0; b.grounded = true; }
        else if (bonked) { b.vy = 0; }
        else { b.y = prevY; if (b.vy < 0) b.vy = 0; depenetrate(b, pass); }
      }
    }
    /* chão logo abaixo (ficar "grudado" andando em piso plano) */
    if (!b.grounded && b.vy >= 0) {
      const ty = Math.floor((b.y + 0.5) / T);
      const [x0, x1] = bodyTiles(b);
      for (let tx = x0; tx <= x1; tx++) if (solidFor(tileAt(tx, ty), pass) && Math.abs(b.y - ty * T) < 0.6) { b.y = ty * T; b.vy = 0; b.grounded = true; break; }
    }
    /* nunca sair do mapa */
    b.x = BM.clamp(b.x, b.hw, room.pw - b.hw);
    if (b.y < b.h) { b.y = b.h; if (b.vy < 0) b.vy = 0; }
    if (b.y > room.ph + 64) { b.y = room.ph + 64; b.vy = 0; }
  }
  function boxHasTile(x0, y0, x1, y1, v) {
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.001) / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.001) / T); tx++) if (tileAt(tx, ty) === v) return true;
    return false;
  }
  const ov = (a0, b0, a1, b1, c0, d0, c1, d1) => a0 < c1 && a1 > c0 && b0 < d1 && b1 > d0;

  /* ---------- partículas ---------- */
  function spark(x, y, n, col, sp, g, life) {
    for (let i = 0; i < n && parts.length < 320; i++) {
      const a = Math.random() * 6.283, s = (0.3 + Math.random()) * (sp || 60);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, life: (life || 0.5) * (0.6 + Math.random() * 0.7), max: life || 0.5, c: col || '#d4fbee', s: Math.random() < 0.3 ? 2 : 1, g: g === undefined ? 120 : g });
    }
  }
  function mistP(x, y, rgb, n) {
    for (let i = 0; i < (n || 1) && parts.length < 320; i++) parts.push({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 6, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 12, life: 0.7 + Math.random() * 0.6, max: 1.2, c: rgb || '#6fc9a6', s: Math.random() < 0.4 ? 3 : 2, g: -4, soft: 1 });
  }

  /* ---------- pensamentos / UI helpers ---------- */
  function think(lines) { if (U().thought) U().thought(lines); }
  function noteOnce(id, key) { if (save.seen[id]) return; save.seen[id] = true; storeSave(); think(THOUGHTS[key || id]); }

  /* ---------- sala ---------- */
  function getLayers(id) {
    if (layers[id]) return layers[id];
    const r = BM.ROOMS[id], seed = BM.ROOM_ORDER.indexOf(id) + 1;
    return (layers[id] = { bg: BM.renderBackground(r, seed), tiles: BM.renderTiles(r), decor: BM.renderDecor(r, seed) });
  }
  function rebuildTiles() { layers[room.id].tiles = BM.renderTiles(room); }
  function spawnEnemy(d) {
    if (d.t === 'mummy') return { t: 'mummy', x: d.x * T, y: d.y * T, vx: 0, vy: 0, hp: 150, max: 150, state: 'chase', st: 0, cd: 1.6, tm: Math.random() * 9, face: -1, flash: 0, hurt: 0, die: 0, hw: 7, h: 36, off: 0, pa: 0, pb: 0, phase: 0, dmg: 14, grounded: false, hitId: -1, dir: -1, slow: 1, windT: 0.6, alpha: 1, combo: 0, last: '' };
    if (d.t === 'spirit') return { t: 'spirit', x: d.x * T, y: d.y * T, hx: d.x * T, hy: d.y * T, vx: 0, vy: 0, hp: 24, max: 24, state: 'float', st: 0, cd: 1 + Math.random(), tm: Math.random() * 9, face: -1, flash: 0, hurt: 0, die: 0, hw: 8, h: 26, off: 13, lx: 0, ly: 0, dmg: 12, hitId: -1 };
    return { t: 'soul', x: d.x * T, y: d.y * T, vx: 0, vy: 0, hp: 40, max: 40, state: 'patrol', st: 0, cd: 1, tm: Math.random() * 9, face: -1, flash: 0, hurt: 0, die: 0, hw: 7, h: 34, off: 0, pa: d.pa * T, pb: d.pb * T, phase: 0, dmg: 16, grounded: false, hitId: -1, dir: 1 };
  }
  function spawnRoomItems() {
    items = [];
    room.items.forEach((it, i) => {
      const key = room.id + ':' + (it.id || ('e' + i));
      if (save.collected[key]) return;
      items.push({ t: it.t, x: it.x * T, y: it.y * T, id: it.id, key, v: it.v || 1, name: it.name, ph: Math.random() * 6 });
    });
  }
  function spawnRoomEnemies() { enemies = (room.ents || []).filter(d => d.t !== 'mummy').map(spawnEnemy); mt = { t: (room.id === 'r0' && save.mummyDead) ? 30 : -1 }; }
  function loadRoom(id, px, py, face) {
    room = BM.ROOMS[id];
    if (id === 'r6') { room.fill(2, 11, 3, 16, 0); if (save.bossDown) { /* aberto */ } }
    if (id === 'r0') room.fill(21, 9, 22, 13, save.doorOpen ? 0 : 1);
    if (id === 'r5' && room.ironDoor) { const d = room.ironDoor; room.fill(d.x0, d.y0, d.x1, d.y1, save.ironDoorOpen ? 0 : 5); leverHits = 0; }
    getLayers(id);
    if (id === 'r6' || id === 'r0' || id === 'r5') rebuildTiles();
    mcine = null; zones = []; cine = null; fog = 0; fogT = 0; whiteout = 0; ironCine = null; ironDark = 0; lock = false; if (U().cine) U().cine(false);
    if (mumBar) { mumBar = false; U().bossBar && U().bossBar(null); }
    door = { prog: 0, shake: 0, anim: -1, touched: false, last: 0 }; tutoMax = 0; tutoStartX = px; tutoTxt = null;
    save.room = id;
    p.x = px; p.y = py; if (face) p.face = face;
    proj = []; parts = []; boss = null; bossIntroDone = false; trail.length = 0;
    spawnRoomEnemies(); spawnRoomItems();
    if (id === 'r6' && !save.bossDown) enemies = [];
    // velas
    candles = []; const rr = BM.rng(BM.ROOM_ORDER.indexOf(id) * 13 + 5);
    for (let tx = 6; tx < room.w - 6; tx += 7 + Math.floor(rr() * 5)) {
      for (let ty = 3; ty < room.h - 1; ty++) if (room.at(tx, ty) === 1 && room.at(tx, ty - 1) === 0 && room.at(tx, ty - 2) === 0 && room.at(tx, ty - 3) === 0) { candles.push({ x: tx * T + 8, y: ty * T, ph: rr() * 6 }); break; }
    }
    crows = []; for (let i = 0; i < 3; i++) crows.push({ x: rr() * room.pw, y: 30 + rr() * 110, v: (8 + rr() * 10) * (rr() < 0.5 ? -1 : 1), ph: rr() * 6 });
    // mapa
    markVisited();
    U().banner && U().banner(room.name);
    if (BM.audio) BM.audio.music(true, false);
    cam.x = BM.clamp(p.x - VW / 2, 0, room.pw - VW); cam.y = BM.clamp(p.y - VH * 0.62, 0, room.ph - VH);
    storeSave();
  }
  function markVisited() {
    const m = room.map, i = BM.clamp(Math.floor(p.x / room.pw * m.w), 0, m.w - 1), j = BM.clamp(Math.floor((p.y - 2) / room.ph * m.h), 0, m.h - 1);
    const k = i + ',' + j, arr = save.visited[room.id] || (save.visited[room.id] = []);
    if (arr.indexOf(k) < 0) { arr.push(k); }
  }
  function goTo(exit) {
    if (lock) return; lock = true;
    startFade(() => {
      const nr = BM.ROOMS[exit.to], e = nr.entries[exit.entry];
      loadRoom(exit.to, e.x, e.y, exit.side === 'R' ? 1 : -1);
      lock = false;
    });
  }
  function startFade(cb) { fade = 0; fadeDir = 1; fadeCb = cb; }

  /* ---------- jogador ---------- */
  function newPlayer() {
    return {
      x: 0, y: 0, vx: 0, vy: 0, hw: PW / 2, h: PH, face: 1, grounded: false, coyote: 0, jbuf: 0, jumping: false, runT: 0, landT: 0, wasGround: false,
      mode: 'idle', modeT: 0, phase: 0, hp: maxHp(), invuln: 0, hurtT: 0, dashing: false, dashT: 0, dashCd: 0, dashDir: 1, airDash: true, atk: null, atkBuf: 0, comboReset: 0, atkCd: 0,
      crouch: false, med: null, safe: { x: 0, y: 0 }, afterglow: 0,
      V: { pose: BM.basePose(), hands: [{ x: 13, y: -47, rot: -14, curl: 0.5 }, { x: -12, y: -51, rot: -28, curl: 0.5 }], hairLag: 0, hairWave: 0, robeTrail: 0, sashSwing: 0, beadSwing: 0, t: 0 }
    };
  }
  const frenzy = () => has('urso') && p.hp > 0 && p.hp <= maxHp() * 0.3;
  function nearAltar() {
    if (!room.altars) return null;
    for (const a of room.altars) if (Math.abs(p.x - (a.x * T + 8)) < 16 && Math.abs(p.y - a.y * T) < 6) return a;
    return null;
  }
  function hurtPlayer(dmg, sx, kb) {
    if (p.mode === 'dead' || p.invuln > 0 || p.dashing || lock) return false;
    let d = dmg * (frenzy() ? 0.6 : 1);
    p.hp -= d; p.invuln = 1.1; p.hurtT = 0.32; p.atk = null; p.med = null; p.drink = null; p.dashing = false;
    const dir = p.x < sx ? -1 : 1;
    p.vx = dir * (110 + (kb || 0)); p.vy = -130; p.grounded = false;
    shake = Math.max(shake, 4); hitstop = 0.05; flash = 0.12;
    spark(p.x, p.y - 22, 8, '#e8d2c0', 90, 200, 0.4);
    SND('hurt');
    if (p.hp <= 0) { p.hp = 0; killPlayer(); }
    return true;
  }
  function killPlayer() {
    p.mode = 'dead'; p.modeT = 0; p.vx = 0; save.deaths++;
    const lost = Math.floor(save.essence * 0.25); save.essence -= lost;
    deathT = 0; SND('die'); storeSave();
    if (BM.audio) BM.audio.music(true, false);
    U().bossBar && U().bossBar(null);
    U().death && U().death(true, THOUGHTS.death[Math.floor(Math.random() * THOUGHTS.death.length)]);
    fadeCb = null; fadeDir = 0; fade = 0; deathRespawning = false;
  }
  function respawn() {
    const a = save.altar;
    p = Object.assign(newPlayer(), { hp: maxHp() });
    p.face = 1;
    loadRoom(a.room, a.x, a.y, 1);
    save.flasks = save.flaskMax; p.mode = 'rise'; p.modeT = 0; p.invuln = 1.5; deathRespawning = false; deathT = 0;
    U().death && U().death(false);
    if (a.room === 'r6') { /* altar fica na antecâmara; nunca em r6 */ }
    boss = null; cine = null; fog = 0; fogT = 0; whiteout = 0; if (U().cine) U().cine(false);
  }
  function healFull() { p.hp = maxHp(); save.flasks = save.flaskMax; spark(p.x, p.y - 20, 18, '#f2c86a', 60, -20, 1); }

  function startAttack(step) {
    p.atk = { step, t: 0, dur: ATK_DUR[step - 1], hit: false, snd: false };
    p.atkBuf = 0; p.comboReset = 0;
    p.vx += p.face * (step === 4 ? 150 : 80) * (p.grounded ? 1 : 0.5);
    p.face = p.face;
  }
  function attackBox() {
    const a = p.atk; if (!a || a.t / a.dur < 0.3 || a.t / a.dur > 0.52) return null;
    const r = ATK_REACH[a.step - 1], f = p.face, x0 = f > 0 ? p.x : p.x - r, x1 = f > 0 ? p.x + r : p.x;
    if (a.step === 4) return { x0: p.x - 6 + (f > 0 ? 0 : -r + 12), x1: p.x + 6 + (f > 0 ? r : 0), y0: p.y - 62, y1: p.y + 4 };
    if (a.step === 3) return { x0, x1, y0: p.y - 62, y1: p.y - 10 };
    return { x0, x1, y0: p.y - 46, y1: p.y - 10 };
  }
  function damageOut(base) { return base * (frenzy() ? 1.6 : 1); }

  function updatePlayer(dt) {
    const I = BM.input;
    const L = I.isDown('left'), R = I.isDown('right'), D = I.isDown('down');
    let atkP = I.wasPressed('attack');
    const jumpP = I.wasPressed('jump'), jumpH = I.isDown('jump'), dashP = I.wasPressed('dash');
    if (room.id === 'r0') {
      door.shake = Math.max(0, door.shake - dt);
      if (door.anim >= 0) { // porta subindo: o Bellion fica parado
        door.anim += dt / 1.5; p.vx = 0; p.vy = Math.min(p.vy + GRAV * dt, MAXFALL); moveBody(p, dt, false); door.shake = 0.3; shake = Math.max(shake, 2.2);
        if (Math.random() < 0.6) spark(21 * T + 16 + (Math.random() - 0.5) * 30, 9 * T + 10 + Math.random() * 60, 1, '#8a919c', 20, 40, 0.8);
        if (door.anim >= 1) {
          door.anim = -1; save.doorOpen = true; 
          storeSave();
        }
        return;
      }
      if (mt.t < 0 && save.doorOpen && !save.mummyDead && p.mode !== 'dead' && !mcine) {
        if (!save.mumSeen) { if (save.flaskMax > 0 && save.robe && p.grounded && performance.now() - pickAt > 4800) { save.mumSeen = true; storeSave(); mt.t = 0; SND('wave'); mcine = { t: 0, phase: 'wait', skip: false }; lock = true; p.vx = 0; if (U().thoughtClear) U().thoughtClear(); if (U().cine) U().cine(true); const cc = document.getElementById('cine'); if (cc) cc.classList.add('mini'); } }
        else if (p.x > 34 * T && p.grounded) { mt.t = 0; SND('wave'); mcine = { t: 0, phase: 'wait', skip: false, again: true }; lock = true; p.vx = 0; if (U().cine) U().cine(true); const cc = document.getElementById('cine'); if (cc) cc.classList.add('mini'); }
      }
      if (mcine) {
        mcine.t += dt; p.vx = 0;
        if (!mcine.l1 && mcine.t > 0.8) { mcine.l1 = true; mcine.l1t = mcine.t; if (U().cineLine) U().cineLine('Bellion', mcine.again ? '…Ela acordou de novo.' : '…O sarcófago. Está tremendo.'); }
        if (mcine.l1 && !mcine.l1x && (mcine.l1t + 3 < mcine.t || mcine.say1skip)) { mcine.l1x = true; const bx = document.getElementById('cine-box'); if (bx) bx.style.visibility = 'hidden'; }
        if (mcine.phase === 'wait' && mcine.l1x && (enemies.some(q => q.t === 'mummy' && q.state === 'cwait') || mcine.t > 14)) { mcine.phase = 'talk'; mcine.lt = mcine.t; p.face = 1; if (U().cineLine) U().cineLine('Bellion', mcine.again ? '…Ela ainda guarda esta cripta.' : '…O que é isso?! A guardiã dos selos…'); }
        if (mcine.skip || mcine.phase === 'next' || (mcine.phase === 'talk' && mcine.t - mcine.lt > 3.2)) { if (BM.audio && !save.mummyDead) BM.audio.music(true, true, true); mcine = null; lock = false; if (U().cine) U().cine(false); const cc = document.getElementById('cine'); if (cc) cc.classList.remove('mini'); }
      }
      if (mt.t >= 0 && mt.t < 30) {
        const t0 = mt.t; mt.t += dt; const TX = 47.5 * T;
        if (mt.t < 1.1 && Math.random() < 0.5) spark(TX + (Math.random() - 0.5) * 70, 14 * T - 20, 1, '#8a919c', 18, 30, 0.7);
        if (t0 < 1.1 && mt.t >= 1.1) { SND('seal'); shake = Math.max(shake, 3); }
        if (t0 < 1.7 && mt.t >= 1.7) { SND('land'); shake = Math.max(shake, 5); spark(TX + 56, 14 * T - 4, 10, '#8a919c', 60, 80, 0.8); }
        if (t0 < 1.5 && mt.t >= 1.5 && !enemies.some(q => q.t === 'mummy')) { const m = spawnEnemy({ t: 'mummy', x: 47.5, y: 14 }); m.state = 'emerge'; m.st = 0; m.ex0 = TX; m.face = -1; enemies.push(m); SND('warn'); }
      }
      doorNear = !save.doorOpen && p.grounded && p.x > 21 * T - 42 && p.x < 21 * T + 2 && p.mode !== 'dead';
      if (!doorNear) door.prog = Math.max(0, door.prog - dt * 0.0); else door.prog = Math.max(0.0001, door.prog - dt * 0.07);
      if (doorNear && atkP) {
        atkP = false; door.prog += 0.085; door.touched = true; door.shake = 0.3; shake = Math.max(shake, 2); SND('land'); spark(21 * T + 12, 9 * T + 40, 4, '#8a919c', 30, 40, 0.5); p.face = 1;
        if (door.prog >= 1) { door.prog = 1; door.anim = 0; room.fill(21, 9, 22, 13, 0); rebuildTiles(); SND('seal'); shake = 6; }
      }
      tutoMax = Math.max(tutoMax, Math.abs(p.x - tutoStartX));
    }

    /* ---------- alavanca emperrada + porta de ferro (r5, antes do chefão) ---------- */
    leverNear = false;
    if (room.id === 'r5' && room.lever && !save.ironDoorOpen && !ironCine && p.mode !== 'dead') {
      const lx = room.lever.x * T, ly = room.lever.y * T;
      leverNear = p.grounded && Math.abs(p.x - lx) < 20 && Math.abs(p.y - ly) < 8;
      if (leverNear) {
        noteOnce('leverStuck');
        if (atkP) {
          atkP = false; leverHits++; p.face = 1; shake = Math.max(shake, 1.5 + leverHits);
          spark(lx, ly - 18, 5, '#c8a24a', 40, 90, 0.4);
          if (leverHits < 3) { SND('leverStuck'); U().toast && U().toast('A alavanca está emperrada… força! (' + leverHits + '/3)'); }
          else startIronCine();
        }
      }
    }
    p.modeT += dt; p.V.t += dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;
    if (p.dashCd > 0) p.dashCd -= dt;
    if (p.atkCd > 0) p.atkCd -= dt;
    if (p.landT > 0) p.landT -= dt;
    if (p.mode === 'dead') { deathT += dt; if (!deathRespawning && (deathT > 2.2 || (deathT > 0.9 && (BM.input.wasPressed('attack') || BM.input.wasPressed('jump'))))) { deathRespawning = true; startFade(respawn); } p.vy = Math.min(p.vy + GRAV * dt, MAXFALL); moveBody(p, dt, false); p.vx *= 0.9; return; }
    if (p.mode === 'rise') { p.modeT = Math.min(p.modeT, 9); if (p.modeT > 1.5) { p.mode = 'idle'; p.modeT = 0; } p.vy += GRAV * dt; moveBody(p, dt, false); return; }
    if (lock) { p.vx = 0; return; }
    const healP = I.wasPressed('heal');
    if (p.drink) {
      const d = p.drink; d.t += dt; p.vx = 0; p.mode = 'meditate'; p.modeT = 0;
      if (Math.random() < 0.6) spark(p.x + (Math.random() - 0.5) * 12, p.y - 6, 1, '#9fe8c8', 12, -40, 0.8);
      if (!d.done && d.t > 0.5) { d.done = true; p.hp = Math.min(maxHp(), p.hp + Math.round(maxHp() * 0.5)); save.flasks = Math.max(0, save.flasks - 1); storeSave(); spark(p.x, p.y - 22, 16, '#9fe8c8', 70, -30, 0.9); SND('altar'); }
      if (d.t > 0.8) p.drink = null;
      return;
    }
    if (healP && p.grounded && save.flasks > 0 && p.hp < maxHp() && !p.atk && !p.dashing && p.hurtT <= 0 && !p.med) { p.drink = { t: 0, done: false }; p.vx = 0; SND('menu'); return; }
    const dir = (R ? 1 : 0) - (L ? 1 : 0);

    /* meditar */
    const altar = nearAltar(); altarNear = altar;
    if (p.med) {
      p.med.t += dt;
      if (!p.med.done && p.med.t > 1.1) {
        p.med.done = true; healFull(); save.altar = { room: room.id, x: altar ? altar.x * T + 8 : p.x, y: altar ? altar.y * T : p.y };
        spawnRoomEnemies(); proj = []; SND('altar'); storeSave(); noteOnce('altar1');
        flash = 0.25;
      }
      if (p.med.t > 0.5 && (dir !== 0 || jumpP || dashP || atkP)) p.med = null;
      p.vx = 0;
      if (p.med) { if (Math.random() < 0.5) spark(p.x + (Math.random() - 0.5) * 16, p.y - 8, 1, '#f2c86a', 10, -30, 1); return; }
    }
    if (D && altar && p.grounded && !p.atk && !p.dashing && p.hurtT <= 0 && Math.abs(p.vx) < 30) { p.med = { t: 0, done: false }; p.vx = 0; p.mode = 'meditate'; p.modeT = 0; return; }

    /* dash */
    const dashCD = has('sino') ? 0.3 : 0.45;
    if (dashP && p.dashCd <= 0 && !p.dashing && p.hurtT <= 0 && (p.grounded || p.airDash)) {
      p.dashing = true; p.dashT = DASH_T; p.dashDir = dir || p.face; p.face = p.dashDir; p.invuln = Math.max(p.invuln, DASH_T + 0.08); p.dashCd = dashCD + DASH_T;
      if (!p.grounded) p.airDash = false; p.atk = null; p.crouch = false; p.h = PH; SND('dash'); p.vy = 0;
    }
    if (p.dashing) {
      p.dashT -= dt; p.vx = p.dashDir * DASH_V; p.vy = 0;
      if (trail.length === 0 || t - trail[trail.length - 1].t > 0.035) trail.push({ x: p.x, y: p.y, f: p.face, t });
      moveBody(p, dt, true);
      if (p.dashT <= 0) {
        const inside = boxHasTile(p.x - p.hw, p.y - p.h, p.x + p.hw, p.y, 2);
        if (inside && p.dashT > -0.35) { /* continua até sair da grade */ } else { p.dashing = false; p.vx = p.dashDir * 70; }
      }
      mistP(p.x - p.dashDir * 6, p.y - 22, '#8fdcc0', 2);
      markVisited(); return;
    }
    while (trail.length && t - trail[0].t > 0.2) trail.shift();

    /* agachar */
    const wantCrouch = D && p.grounded && !p.atk && !altar;
    if (wantCrouch) { if (!p.crouch) { p.crouch = true; p.h = PH_CROUCH; } }
    else if (p.crouch) { if (!boxHasTile(p.x - p.hw, p.y - PH, p.x + p.hw, p.y - PH_CROUCH, 1)) { p.crouch = false; p.h = PH; } }

    /* ataque */
    if (atkP) { p.atkBuf = 0.22; }
    if (p.atkBuf > 0) p.atkBuf -= dt;
    if (p.hurtT <= 0 && !p.crouch) {
      if (!p.atk && p.atkBuf > 0 && p.atkCd <= 0) { startAttack(p.comboReset > 0 && p.lastStep && p.lastStep < 4 ? p.lastStep + 1 : 1); if (dir) p.face = dir; }
      else if (p.atk && p.atkBuf > 0 && p.atk.t / p.atk.dur > 0.45 && p.atk.step < 4) { const n = p.atk.step + 1; startAttack(n); }
    }
    if (p.atk) {
      const a = p.atk; a.t += dt;
      if (!a.snd && a.t / a.dur >= 0.3) { a.snd = true; SND(a.step === 4 ? 'claw' : 'punch' + a.step); }
      const bx = attackBox();
      if (bx) doPlayerHit(bx, a);
      if (a.t >= a.dur) { p.lastStep = a.step; p.comboReset = 0.38; p.atk = null; if (a.step === 4) p.atkCd = 0.28; }
    } else if (p.comboReset > 0) { p.comboReset -= dt; if (p.comboReset <= 0) p.lastStep = 0; }

    /* movimento horizontal */
    let target = 0;
    if (dir !== 0 && !p.crouch && p.hurtT <= 0) {
      if (!p.atk) p.face = dir;
      if (p.grounded) p.runT += dt;
      target = dir * (p.runT > 0.3 ? RUN : WALK);
      if (p.atk) target *= 0.35;
    } else if (dir === 0) p.runT = 0;
    if (p.hurtT > 0) { /* sem controle */ }
    else {
      const acc = p.grounded ? (target === 0 ? 1400 : 1000) : 650;
      const d = target - p.vx; p.vx += Math.sign(d) * Math.min(Math.abs(d), acc * dt);
    }
    if (p.crouch) p.vx *= 0.7;

    /* pulo */
    if (jumpP) p.jbuf = 0.12; else if (p.jbuf > 0) p.jbuf -= dt;
    if (p.grounded) { p.coyote = 0.1; p.airDash = true; } else if (p.coyote > 0) p.coyote -= dt;
    if (p.jbuf > 0 && p.coyote > 0 && p.hurtT <= 0 && !p.crouch && (!p.atk || p.atk.t / p.atk.dur > 0.5)) {
      p.vy = -JUMP; p.jbuf = 0; p.coyote = 0; p.jumping = true; p.grounded = false; p.atk = null; SND('jump');
    }
    if (p.jumping && !jumpH && p.vy < -140) p.vy = -140;
    if (p.vy >= 0) p.jumping = false;
    p.vy = Math.min(p.vy + GRAV * dt, MAXFALL);

    const wasG = p.grounded, vyBefore = p.vy;
    moveBody(p, dt, false);
    if (p.grounded && !wasG && vyBefore > 170) { p.landT = 0.2; SND('land'); spark(p.x, p.y, 5, '#727b87', 40, 60, 0.3); p.modeT = 0; }

    /* espinhos */
    if (boxHasTile(p.x - 5, p.y - 14, p.x + 5, p.y, 3) && p.invuln <= 0 && p.mode !== 'dead') {
      const sx = p.x; hurtPlayer(12, sx + (p.face * -1), 0);
      if (p.hp > 0) { p.x = p.safe.x; p.y = p.safe.y; p.vx = 0; p.vy = 0; p.invuln = 1.2; }
    }
    if (p.grounded && !boxHasTile(p.x - 24, p.y - 20, p.x + 24, p.y + 2, 3)) { p.safe.x = p.x; p.safe.y = p.y; }
    if (p.y > room.ph + 80) { p.x = p.safe.x; p.y = p.safe.y; p.vy = 0; hurtPlayer(10, p.x + 1, 0); }

    /* estado de animação */
    let mode;
    if (p.atk) mode = 'attack'; else if (p.hurtT > 0) mode = 'hurt'; else if (!p.grounded) mode = p.vy < 0 ? 'jump' : 'fall';
    else if (p.landT > 0) mode = 'land'; else if (p.crouch) mode = 'crouch';
    else if (Math.abs(p.vx) > 12) mode = Math.abs(p.vx) > 88 ? 'run' : 'walk'; else mode = 'idle';
    if (mode !== p.mode) { p.mode = mode; if (mode !== 'attack') p.modeT = 0; }
    if (mode === 'walk' || mode === 'run') p.phase += dt * (Math.abs(p.vx) * 0.12 + 2);
    if (p.grounded && (mode === 'run') && Math.floor(p.phase / 3.14159) !== p.stepN) { p.stepN = Math.floor(p.phase / 3.14159); if (Math.random() < 0.5) spark(p.x - p.face * 3, p.y, 1, '#555d69', 18, 30, 0.25); }
    markVisited();

    /* notas narrativas por área */
    for (const n of room.notes) {
      if (p.x >= n.x0 * T && p.x <= n.x1 * T && !save.seen[n.id]) { if (n.id === 'n_start' && save.started) { save.seen[n.id] = true; continue; } if (n.id === 'n_boss') continue; noteOnce(n.id, n.text); }
    }
    /* saídas */
    for (const e of room.exits) {
      if ((e.side === 'L' && p.x < 10) || (e.side === 'R' && p.x > room.pw - 10)) {
        if (p.y >= e.y0 * T && p.y <= (e.y1 + 1) * T + 6) { goTo(e); break; }
      }
    }
    /* gatilho do chefão */
    if (room.id === 'r6' && !boss && !save.bossDown && p.x > 9 * T && p.grounded) startBoss();
  }

  function doPlayerHit(bx, a) {
    let hitAny = false;
    const dmg = damageOut(ATK_DMG[a.step - 1]);
    for (const e of enemies) {
      if (e.die > 0 || e.hitId === a.id || e.state === 'emerge' || e.ghost) continue;
      const ex0 = e.x - e.hw, ex1 = e.x + e.hw, ey0 = e.y - (e.t === 'spirit' ? e.off + 13 : e.h), ey1 = e.y + (e.t === 'spirit' ? 13 : 0);
      if (ov(bx.x0, bx.y0, bx.x1, bx.y1, ex0, ey0, ex1, ey1) && !(e.hitStep === a)) {
        if (e.hitStep === a) continue;
        e.hitStep = a;
        hitEnemy(e, dmg, p.face, a.step === 4 ? 200 : 110);
        hitAny = true;
      }
    }
    if (boss && boss.vuln) {
      if (!boss.hitStep || boss.hitStep !== a) {
        if (ov(bx.x0, bx.y0, bx.x1, bx.y1, boss.x - 22, boss.y - 138, boss.x + 22, boss.y - 6)) {
          boss.hitStep = a; hitBoss(dmg, a.step === 4); hitAny = true;
        }
      }
    }
    if (hitAny && !a.hit) { a.hit = true; save.hits++; }
  }
  function hitEnemy(e, dmg, dir, kb) {
    if (e.t === 'mummy') { const stag = (e.state === 'chase' || e.state === 'recover') && Math.random() < 0.3; e.hp -= dmg; e.flash = 0.1; e.hurt = stag ? 0.28 : 0; e.vx = dir * kb * 0.25; hitstop = 0.05; shake = Math.max(shake, 2.5); spark(e.x, e.y - 18, 9, '#d8c9a0', 110, 120, 0.35); SND('hit'); if (e.hurt > 0) { e.state = 'hurt'; e.st = 0; } if (e.hp <= 0) { e.die = 0.001; e.state = 'die'; e.ghost = false; e.alpha = 1; zones = []; SND('edie'); dropEssence(e.x, e.y - 14, 30); if (BM.audio) BM.audio.music(true, false); save.mummyDead = true; save.tutoDone = true; storeSave(); U().toast && U().toast('Múmia Selada derrotada'); } return; }
    e.hp -= dmg; e.flash = 0.1; e.hurt = e.t !== 'spirit' && e.state === 'strike' ? 0 : 0.28; e.vx = dir * kb * (e.t !== 'spirit' ? 0.7 : 1.1);
    if (e.t === 'spirit') e.vy = -30;
    hitstop = 0.05; shake = Math.max(shake, 2.5);
    spark(e.x, e.y - (e.t === 'spirit' ? 0 : 18), 9, '#d4fbee', 110, 120, 0.35);
    SND('hit');
    if (e.hurt > 0) { e.state = 'hurt'; e.st = 0; }
    if (e.hp <= 0) { e.die = 0.001; e.state = 'die'; SND('edie'); dropEssence(e.x, e.y - 14, e.t !== 'spirit' ? 6 : 4); if (e.t === 'mummy') { save.mummyDead = true; save.tutoDone = true; storeSave(); U().toast && U().toast('Primeiro inimigo derrotado'); } }
  }
  function dropEssence(x, y, n) {
    const mul = has('rosario') ? 1.5 : 1;
    for (let i = 0; i < n; i++) items.push({ t: 'essence', x, y, vx: (Math.random() - 0.5) * 90, vy: -80 - Math.random() * 60, v: Math.round(mul * (1 + (Math.random() < 0.2 ? 1 : 0))), dyn: true, ph: Math.random() * 6 });
  }

  /* ---------- inimigos ---------- */
  function updateEnemies(dt) {
    for (const e of enemies) {
      e.tm += dt; e.st += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.die > 0) { e.die += dt * 1.8; if (e.die >= 1) e.dead = true; continue; }
      if (e.t === 'spirit') spiritAI(e, dt); else if (e.t === 'mummy' && e.state !== 'emerge') mummyAI(e, dt); else soulAI(e, dt);
    }
    enemies = enemies.filter(e => !e.dead);
    { const m = enemies.find(q => q.t === 'mummy' && q.state !== 'emerge' && !(q.die > 0)); if (!!m !== mumBar) { mumBar = !!m; U().bossBar && U().bossBar(m ? 'Múmia Selada' : null); } }
    updateZones(dt);
  }
  function spiritAI(e, dt) {
    const px = p.x, py = p.y - 22, dx = px - e.x, dy = py - e.y, dist = Math.hypot(dx, dy);
    if (e.state !== 'strike' && e.state !== 'wind') e.face = dx >= 0 ? 1 : -1;
    const bobY = Math.sin(e.tm * 2.1) * 6, bobX = Math.cos(e.tm * 1.3) * 8;
    switch (e.state) {
      case 'float': {
        let tx = e.hx + bobX, ty = e.hy + bobY;
        if (dist < 120 && p.mode !== 'dead') { e.state = 'chase'; e.st = 0; break; }
        e.vx += (tx - e.x) * 0.9 * dt; e.vy += (ty - e.y) * 0.9 * dt; e.vx *= 0.95; e.vy *= 0.95;
        break;
      }
      case 'chase': {
        if (dist > 220 || p.mode === 'dead') { e.state = 'float'; e.st = 0; break; }
        const sp = 46, ax = dx / (dist || 1), ay = dy / (dist || 1);
        e.vx += (ax * sp - e.vx) * 2.2 * dt; e.vy += (ay * sp - e.vy) * 2.2 * dt;
        e.cd -= dt;
        if (dist < 66 && e.cd <= 0) { e.state = 'wind'; e.st = 0; e.lx = dx / (dist || 1); e.ly = dy / (dist || 1); SND('warn'); }
        break;
      }
      case 'wind': {
        e.vx = -e.lx * 18 * Math.min(1, e.st * 3); e.vy = -e.ly * 18 * Math.min(1, e.st * 3) ;
        e.wind = Math.min(1, e.st / 0.55);
        if (e.st >= 0.55) { e.state = 'strike'; e.st = 0; e.vx = e.lx * 230; e.vy = e.ly * 230; }
        break;
      }
      case 'strike': {
        if (e.st > 0.26) { e.state = 'recover'; e.st = 0; e.cd = 1.3; }
        // hit
        if (ov(e.x - 9, e.y - 13, e.x + 9, e.y + 13, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(e.dmg, e.x, 40);
        break;
      }
      case 'recover': e.vx *= 0.9; e.vy *= 0.9; e.wind = 0; if (e.st > 0.55) { e.state = 'chase'; e.st = 0; } break;
      case 'hurt': e.vx *= 0.92; e.vy *= 0.92; e.wind = 0; if (e.st > 0.28) { e.state = 'chase'; e.st = 0; e.cd = 0.6; } break;
    }
    // movimento com colisão simples
    const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
    if (!boxSolid(nx - 8, e.y - 13, nx + 8, e.y + 13)) e.x = nx; else e.vx *= -0.3;
    if (!boxSolid(e.x - 8, ny - 13, e.x + 8, ny + 13)) e.y = ny; else e.vy *= -0.3;
  }
  function boxSolid(x0, y0, x1, y1) {
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.001) / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.001) / T); tx++) { const v = tileAt(tx, ty); if (v === 1 || v === 2 || v === 4 || v === 5) return true; }
    return false;
  }
  function soulAI(e, dt) {
    const dx = p.x - e.x, dy = p.y - e.y, adx = Math.abs(dx);
    if (e.state === 'emerge') { // a múmia sai do sarcófago
      const k = e.st / 2.2; e.vx = 0; e.vy = 0; e.face = dx >= 0 ? 1 : -1; e.x = e.ex0 + (dx >= 0 ? -1 : -1) * 18 * BM.clamp((k - 0.55) / 0.45, 0, 1);
      if (k >= 1) { if (mcine) { e.state = 'cwalk'; e.st = 0; } else { e.state = 'chase'; e.st = 0; e.cd = 0.9; } }
      return;
    }
    e.vy = Math.min(e.vy + GRAV * dt, MAXFALL);
    let want = 0;
    switch (e.state) {
      case 'patrol': {
        e.face = e.dir;
        want = e.dir * 18;
        if (e.x < e.pa) e.dir = 1; else if (e.x > e.pb) e.dir = -1; else if (e.hitWall) e.dir *= -1;
        if (adx < 100 && Math.abs(dy) < 40 && p.mode !== 'dead') { e.state = 'chase'; e.st = 0; }
        break;
      }
      case 'chase': {
        e.face = dx >= 0 ? 1 : -1; want = e.face * (e.slow ? 26 : 34);
        if (adx > (e.slow ? 900 : 190) || Math.abs(dy) > 70 || p.mode === 'dead') { e.state = 'patrol'; break; }
        e.cd -= dt;
        if (adx < 40 && Math.abs(dy) < 30 && e.cd <= 0) { e.state = 'wind'; e.st = 0; SND('warn'); }
        break;
      }
      case 'wind': { want = 0; e.wind = Math.min(1, e.st / (e.windT || 0.65)); if (e.st >= (e.windT || 0.65)) { e.state = 'strike'; e.st = 0; e.vx = e.face * 90; SND('claw'); } break; }
      case 'strike': {
        want = e.face * 20;
        const bx0 = e.face > 0 ? e.x : e.x - 36, bx1 = e.face > 0 ? e.x + 36 : e.x;
        if (e.st > 0.04 && e.st < 0.22 && ov(bx0, e.y - 36, bx1, e.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(e.dmg, e.x, 40);
        if (e.st > 0.3) { e.state = 'recover'; e.st = 0; e.cd = 1.2; }
        break;
      }
      case 'recover': { e.wind = 0; want = 0; if (e.st > 0.7) { e.state = 'chase'; e.st = 0; } break; }
      case 'hurt': { e.wind = 0; want = 0; if (e.st > 0.28) { e.state = 'chase'; e.st = 0; e.cd = 0.5; } break; }
    }
    const d = want - e.vx; e.vx += Math.sign(d) * Math.min(Math.abs(d), (e.state === 'hurt' ? 200 : 500) * dt);
    moveBody(e, dt, false);
    if (e.state === 'patrol' || e.state === 'chase') {
      // não cair em buracos
      const fx = e.x + e.face * 10;
      if (e.grounded && !solidFor(tileAt(Math.floor(fx / T), Math.floor((e.y + 4) / T)), false)) { e.vx = 0; if (e.state === 'patrol') e.dir *= -1; }
      if (e.grounded && boxHasTile(e.x - 4, e.y - 6, e.x + 4, e.y + 2, 3)) { e.vx = 0; }
    }
    if (e.grounded && (e.state === 'patrol' || e.state === 'chase') && Math.abs(e.vx) > 4) e.phase += dt * Math.abs(e.vx) * 0.18;
    // contato leve
    if (e.state !== 'wind' && e.state !== 'hurt' && ov(e.x - 6, e.y - 30, e.x + 6, e.y, p.x - 6, p.y - p.h, p.x + 6, p.y) && e.state === 'strike') hurtPlayer(e.dmg, e.x, 40);
  }

  /* ---------- Múmia Selada: mini-chefe da cripta (golpes de ataduras + ataques de névoa) ---------- */
  function mummyPick(e, adx, force) {
    const r = Math.random(); let a;
    if (force) a = force; else if (adx < 52) a = r < 0.5 ? 'melee' : r < 0.78 ? 'vanish' : 'mist';
    else if (adx < 150) a = r < 0.3 ? 'mist' : r < 0.55 ? 'cloud' : r < 0.8 ? 'vanish' : 'melee';
    else a = r < 0.4 ? 'mist' : r < 0.7 ? 'cloud' : 'vanish';
    if (!force && a === e.last && a !== 'melee') a = 'melee';
    e.last = a; e.st = 0; e.fired = 0;
    if (a === 'melee') { e.state = 'wind'; e.windT = e.p2 ? 0.42 : 0.6; e.combo = e.p2 ? 1 : 0; SND('warn'); }
    else if (a === 'mist') { e.state = 'mist_w'; SND('warn'); }
    else if (a === 'cloud') { e.state = 'cloud_w'; SND('warn'); }
    else {
      e.state = 'vanish'; e.ghost = true; SND('vanish');
      let tx = p.x - p.face * 46; if (boxSolid(tx - 7, e.y - 40, tx + 7, e.y - 2) || tx < 3 * T || tx > room.pw - 3 * T) tx = p.x + p.face * 46;
      e.tx = BM.clamp(tx, 3 * T, room.pw - 3 * T); zones.push({ k: 'mark', x: e.tx, y: e.y, life: 0.62, max: 0.62 });
    }
  }
  function mummyAI(e, dt) {
    const dx = p.x - e.x, adx = Math.abs(dx);
    e.p2 = e.hp < e.max * 0.5; if (e.p2 && !e.hardOn) { e.hardOn = true; if (BM.audio) BM.audio.bossHard(true); }
    e.vy = Math.min(e.vy + GRAV * dt, MAXFALL);
    let want = 0; const sp = e.p2 ? 40 : 30;
    if ((e.state === 'cwalk' || e.state === 'cwait') && !mcine) { e.state = 'chase'; e.st = 0; e.cd = 0.8; }
    switch (e.state) {
      case 'cwalk': e.face = dx >= 0 ? 1 : -1; want = e.face * 15; if (adx < 78 || e.st > 6) { e.state = 'cwait'; e.st = 0; } break;
      case 'cwait': e.face = dx >= 0 ? 1 : -1; want = 0; break;
      case 'chase': e.face = dx >= 0 ? 1 : -1; want = e.face * sp; e.cd -= dt; if (e.cd <= 0 && p.mode !== 'dead') mummyPick(e, adx); break;
      case 'wind': e.wind = Math.min(1, e.st / e.windT); if (e.st >= e.windT) { e.state = 'strike'; e.st = 0; e.vx = e.face * 120; SND('claw'); } break;
      case 'strike': {
        want = e.face * 30; const bx0 = e.face > 0 ? e.x : e.x - 48, bx1 = e.face > 0 ? e.x + 48 : e.x;
        if (e.st > 0.04 && e.st < 0.24 && ov(bx0, e.y - 40, bx1, e.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(e.dmg, e.x, 45);
        if (e.st > 0.32) { if (e.combo > 0) { e.combo--; e.state = 'wind'; e.st = 0; e.windT = 0.3; e.face = dx >= 0 ? 1 : -1; } else { e.state = 'recover'; e.st = 0; } }
        break;
      }
      case 'recover': e.wind = 0; if (e.st > 0.55) { e.state = 'chase'; e.st = 0; e.cd = e.p2 ? 1.0 : 1.7; } break;
      case 'hurt': e.wind = 0; if (e.st > 0.3) { e.state = 'chase'; e.st = 0; } break;
      case 'mist_w': e.face = dx >= 0 ? 1 : -1; e.wind = Math.min(1, e.st / 0.9); mistP(e.x + e.face * 8, e.y - 14 - Math.random() * 26, '#a9b7ae', 1); if (e.st >= 0.9) { e.state = 'mist_r'; e.st = 0; e.fired = 0; } break;
      case 'mist_r': {
        const tm = e.p2 ? [0, 0.45, 0.9] : [0, 0.5];
        while (e.fired < tm.length && e.st >= tm[e.fired]) { proj.push({ k: 'fogw', x: e.x + e.face * 14, y: e.y, vx: e.face * (e.p2 ? 175 : 140), vy: 0, life: 3.4, dmg: 12, w: 30, h: 30, ph: 0 }); SND('wave'); e.fired++; }
        mistP(e.x + e.face * 12, e.y - 20 - Math.random() * 10, '#a9b7ae', 2);
        if (e.st > tm[tm.length - 1] + 0.6) { e.state = 'recover'; e.st = 0; }
        break;
      }
      case 'cloud_w': e.wind = Math.min(1, e.st / 0.9); mistP(e.x, e.y - 10 - Math.random() * 30, '#8fa07a', 1);
        if (e.st >= 0.9) {
          const n = e.p2 ? 4 : 3; for (let i = 0; i < n; i++) zones.push({ k: 'tox', x: BM.clamp(p.x + (i - (n - 1) / 2) * 60 + (Math.random() - 0.5) * 16, 3 * T, room.pw - 3 * T), y: e.y, w: 58, tele: 0.9 + i * 0.18, life: 6.2 + i * 0.18, tick: 0 });
          SND('wave'); e.state = 'recover'; e.st = -0.25;
        }
        break;
      case 'vanish': e.alpha = Math.max(0, 1 - e.st / 0.5); mistP(e.x, e.y - 14 - Math.random() * 26, '#a9b7ae', 2);
        if (e.st >= 0.6) { e.x = e.tx; e.vx = 0; e.alpha = 0; e.state = 'appear'; e.st = 0; e.face = p.x >= e.x ? 1 : -1; SND('vanish'); }
        break;
      case 'appear': e.alpha = Math.min(1, e.st / 0.4); mistP(e.x, e.y - 14 - Math.random() * 26, '#a9b7ae', 2);
        if (e.st >= 0.4) { e.ghost = false; e.alpha = 1; e.state = 'wind'; e.st = 0; e.windT = 0.3; e.combo = 0; e.face = p.x >= e.x ? 1 : -1; }
        break;
    }
    const d = want - e.vx; e.vx += Math.sign(d) * Math.min(Math.abs(d), (e.state === 'hurt' ? 200 : 500) * dt);
    moveBody(e, dt, false);
    if (e.grounded && Math.abs(e.vx) > 4 && (e.state === 'chase' || e.state === 'cwalk')) e.phase += dt * Math.abs(e.vx) * 0.18;
    if (e.state === 'chase' && e.grounded && !solidFor(tileAt(Math.floor((e.x + e.face * 10) / T), Math.floor((e.y + 4) / T)), false)) e.vx = 0;
  }
  function updateZones(dt) {
    for (const z of zones) {
      z.life -= dt;
      if (z.k === 'tox') {
        if (z.tele > 0) { z.tele -= dt; continue; }
        z.tick -= dt; if (Math.random() < 0.5) mistP(z.x + (Math.random() - 0.5) * z.w, z.y - 6 - Math.random() * 26, '#8fa07a', 1);
        if (z.tick <= 0 && ov(z.x - z.w / 2, z.y - 40, z.x + z.w / 2, z.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) z.tick = hurtPlayer(8, z.x, 20) ? 0.8 : 0.15;
      }
    }
    zones = zones.filter(z => z.life > 0);
  }
  function drawZones(cx, cy) {
    for (const z of zones) {
      const X = Math.round(z.x - cx), Y = Math.round(z.y - cy);
      if (X < -60 || X > VW + 60) continue;
      if (z.k === 'mark') { const k = 1 - z.life / z.max; ctx.strokeStyle = `rgba(214,70,48,${0.8 - k * 0.5})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X, Y - 1, 22 - k * 12, 5 - k * 2, 0, 0, 6.3); ctx.stroke(); glowAt(glowRed, X, Y - 8, 0.3 * (1 - k), 0.8); continue; }
      if (z.tele > 0) { ctx.strokeStyle = `rgba(150,180,120,${0.35 + 0.3 * Math.sin(t * 14)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X, Y - 1, z.w / 2, 5, 0, 0, 6.3); ctx.stroke(); glowAt(glowTox, X, Y - 6, 0.14, 0.8); continue; }
      const fade = Math.min(1, z.life / 0.8);
      for (let i = 0; i < 6; i++) glowAt(glowTox, X + Math.sin(t * 1.6 + i * 1.7) * z.w * 0.35, Y - 8 - ((t * 14 + i * 9) % 30), 0.42 * fade, 1.05);
      ctx.fillStyle = `rgba(120,150,90,${0.18 * fade})`; ctx.fillRect(X - z.w / 2, Y - 3, z.w, 3);
    }
  }

  /* ---------- chefão: A Primeira Memória ---------- */
  const ARENA = () => ({ l: 6 * T, r: 40 * T });
  function startBoss() {
    boss = {
      x: 30 * T, y: 17 * T, face: -1, hp: 460, max: 460, p2: false, state: 'intro', st: 0, t: 0, alpha: 0, vuln: false, tele: 0, last: '', die: 0, vx: 0,
      lean: 0, arm: undefined, armE: 20, armB: undefined, armBE: 20, curl: undefined, mouth: 0, head: 0, trail: 0, hit: false, flash: 0, shards: [], marker: null, n: 0
    };
    room.fill(2, 11, 3, 16, 4); rebuildTiles(); SND('seal'); shake = 6;
    boss.state = 'cine';
    startCine();
  }
  /* ---------- cutscene de entrada do chefão ---------- */
  const CINE_INTRO = [
    { who: 'Bellion', text: 'Essa névoa… eu já respirei esse ar antes.' },
    { who: 'A Primeira Memória', text: 'Bellion. Você demorou tanto para voltar.' },
    { who: 'Bellion', text: 'Você sabe o meu nome. Quem é você?' },
    { who: 'A Primeira Memória', text: 'Sou a que nasceu antes do primeiro sonho. Tudo o que você esqueceu, eu guardei.' },
    { who: 'Bellion', text: 'Então devolva. Aquilo é meu.' },
    { who: 'A Primeira Memória', text: 'Ninguém devolve uma lembrança. Ela precisa ser conquistada. Mostre-me as suas mãos.' },
    { who: 'Bellion', text: 'Se for preciso lutar por elas, eu luto.' },
    { who: 'A Primeira Memória', text: 'Então lembre-se de mim com dor.' }
  ];
  const CINE_END = [
    { who: 'A Primeira Memória', text: 'Dói… como eu avisei que doeria. Você lutou por ela. Agora ela é sua.' },
    { who: 'Bellion', text: 'Eu não lembrei de tudo. Só do começo.' },
    { who: 'A Primeira Memória', text: 'Eu guardei o que você deixou cair. Nunca foi meu. Esperei tanto tempo que alguém viesse buscar.' },
    { who: 'Bellion', text: 'Se esperava por isso, por que me enfrentou?' },
    { who: 'A Primeira Memória', text: 'Uma lembrança entregue sem luta não pesa. A que se conquista fica. E vai pesar, Bellion.' },
    { who: 'A Primeira Memória', text: 'Há outras como eu, mais fundo. Algumas vão querer você longe. Mas alguém ainda espera por você.' },
    { who: 'Bellion', text: 'Então eu vou continuar. Vou lembrar do resto.' },
    { who: 'A Primeira Memória', text: 'Vá… e leve o meu nome com você.' }
  ];
  let cine = null, fog = 0, fogT = 0, whiteout = 0;
  function startCine() {
    cine = { mode: 'intro', lines: CINE_INTRO, st: 0, i: -1, phase: 'wait', skip: false };
    lock = true; p.vx = 0; fogT = 1;
    if (U().cine) U().cine(true);
    boss.alpha = 0;
  }
  function startEndCine() {
    cine = { mode: 'end', lines: CINE_END, st: 0, i: -1, phase: 'kwait', skip: false };
    lock = true; p.vx = 0; fogT = 0.7; timeScale = 1;
    if (U().cine) U().cine(true);
  }
  G.cineNext = function () { if (cine && cine.phase === 'talk') cine.phase = 'next'; if (mcine && mcine.phase === 'talk') mcine.phase = 'next'; else if (mcine && mcine.l1 && !mcine.l1x) mcine.say1skip = true; };
  G.cineSkip = function () { if (cine) cine.skip = true; if (mcine) mcine.skip = true; if (ironCine) ironCine.t = Math.max(ironCine.t, 4.3); };
  function endCine() {
    const mode = cine.mode;
    cine = null; if (U().cine) U().cine(false);
    if (mode === 'end') { fogT = 0.3; boss.mouth = 0; bossGoto('dying'); boss.kneel = 1; return; }
    lock = false; fogT = 0.18; boss.alpha = 1; boss.state = 'idle'; boss.st = 0;
    if (BM.audio) BM.audio.music(true, true);
    U().bossBar && U().bossBar('A Primeira Memória');
    U().banner && U().banner('A Primeira Memória');
    SND('roar'); shake = 6; noteOnce('n_boss', 'boss');
  }

  /* ---------- cutscene da porta de ferro ---------- */
  function startIronCine() {
    ironCine = { t: 0, prog: 0, snd: false, done: false };
    lock = true; p.vx = 0; p.atk = null;
    SND('leverFree'); shake = Math.max(shake, 3);
    if (U().cine) U().cine(true);
    if (U().thoughtClear) U().thoughtClear();
  }
  function finishIronCine() {
    const d = room.ironDoor;
    if (d) room.fill(d.x0, d.y0, d.x1, d.y1, 0);
    rebuildTiles();
    save.ironDoorOpen = true; storeSave();
    ironCine = null; ironDark = 0; lock = false;
    if (U().cine) U().cine(false);
    think(THOUGHTS.ironDoor);
    U().toast && U().toast('A porta de ferro se abriu');
  }
  function updateIronCine(dt) {
    if (!ironCine) { ironDark = Math.max(0, ironDark - dt * 2); return; }
    const c = ironCine; c.t += dt; p.vx = 0;
    p.vy = Math.min(p.vy + GRAV * dt, MAXFALL); moveBody(p, dt, false);
    if (c.t < 0.8) ironDark = Math.min(1, c.t / 0.8);                       // tela escurece
    else if (c.t < 1.2) ironDark = 1;                                       // preto total, só o som começa
    else if (c.t < 3.8) {                                                   // porta abrindo rangendo
      ironDark = Math.max(0.18, 1 - (c.t - 1.2) / 1.2 * 0.82);
      c.prog = Math.min(1, (c.t - 1.2) / 2.4);
      shake = Math.max(shake, 1.6);
      const d = room.ironDoor;
      if (d && Math.random() < 0.7) spark((d.x0 + Math.random() * 2) * T, (d.y1 + 1) * T - 2, 1, '#8a919c', 24, 50, 0.7);
    } else ironDark = Math.max(0, 0.18 - (c.t - 3.8) * 0.6);
    if (!c.snd && c.t >= 0.9) { c.snd = true; SND('ironDoor'); }
    if (c.t >= 4.3 && !c.done) { c.done = true; finishIronCine(); }
  }
  function updateCine(dt) {
    fog += (fogT - fog) * Math.min(1, dt * 0.9);
    if (whiteout > 0) whiteout = Math.max(0, whiteout - dt * 1.4);
    if (!cine) return;
    const c = cine; c.st += dt;
    if (c.skip && c.phase !== 'talk') { endCine(); return; }
    // Bellion caminha até o chefão (com gravidade e colisão)
    p.vx = 0;
    const walking = c.mode === 'intro' && (c.phase === 'wait' || c.phase === 'appear') && p.x < boss.x - 150 && c.st < 6;
    if (c.mode === 'intro' && c.phase !== 'talk' && c.phase !== 'next' || walking) {
      p.vx = walking ? 58 : 0; if (walking) p.face = 1;
      p.vy += GRAV * dt; moveBody(p, dt, false);
      if (p.grounded) { p.mode = walking ? 'walk' : 'idle'; if (walking) p.phase = (p.phase || 0) + dt * 9; }
    }
    if (c.phase === 'wait') {
      shake = Math.max(shake, 1 + Math.min(3, c.st * 1.5));
      if (c.st > 1.6 && (p.x >= boss.x - 152 || c.st > 6)) { c.phase = 'appear'; c.st = 0; whiteout = 1; shake = 9; SND('roar'); SND('seal'); }
    } else if (c.phase === 'appear') {
      boss.alpha = Math.min(1, c.st / 1.6); boss.face = p.x >= boss.x ? 1 : -1;
      shake = Math.max(shake, c.st < 1 ? 4 : 0);
      if (c.st > 2.2) { c.phase = 'next'; c.i = -1; }
    } else if (c.phase === 'kwait') {
      boss.kneel = Math.min(1, boss.kneel + dt); p.face = p.x < boss.x ? 1 : -1;
      if (c.st > 1.0) { c.phase = 'next'; c.i = -1; }
    } else if (c.phase === 'next') {
      if (c.skip || c.i + 1 >= c.lines.length) { endCine(); return; }
      c.i++; c.phase = 'talk'; c.st = 0;
      const L = c.lines[c.i];
      if (U().cineLine) U().cineLine(L.who, L.text);
      boss.mouth = 0;
      if (L.who !== 'Bellion') SND('warn');
    } else if (c.phase === 'talk') {
      const L = c.lines[c.i];
      if (L.who !== 'Bellion') boss.mouth = (c.mode === 'end' ? 0.12 : 0.25) + 0.15 * Math.sin(c.st * 14); else boss.mouth = 0;
      if (c.mode === 'intro') boss.lean = Math.sin(c.st * 1.2) * 3;
      if (c.skip) { endCine(); }
    }
  }
  function bossGoto(s) { boss.state = s; boss.st = 0; boss.hit = false; boss.n = 0; boss.c = 0; boss.sw = undefined; boss.swT = 0; boss.markers = null; boss.arm = boss.armB = boss.curl = undefined; boss.lean = 0; boss.mouth = 0; boss.head = 0; boss.tele = 0; }
  function bossPick() {
    const b = boss, d = Math.abs(p.x - b.x), o = [];
    if (d < 120) o.push('claw', 'claw', 'scream', 'slash', 'slash', 'slam', 'thrust'); else o.push('charge', 'shards', 'shards', 'thrust', 'slash', 'rain');
    o.push('vanish', 'shards', 'charge', 'claw', 'slash', 'slam', 'thrust');
    if (b.p2 || b.hp < b.max * 0.8) o.push('rain', 'rain');
    const pool = o.filter(x => x !== b.last);
    const c = pool[Math.floor(Math.random() * pool.length)]; b.last = c; return c;
  }
  function hitBoss(dmg, big) {
    const b = boss; b.hp -= dmg; b.flash = 0.1; hitstop = big ? 0.09 : 0.05; shake = Math.max(shake, big ? 5 : 3);
    spark(b.x + (Math.random() - 0.5) * 20, b.y - 70 - Math.random() * 40, 10, '#d4fbee', 110, 100, 0.4); SND('hit');
    if (!b.p2 && b.hp <= b.max * 0.5) { b.p2 = true; proj = []; b.shards = []; bossGoto('p2'); if (BM.audio && BM.audio.bossHard) BM.audio.bossHard(true); SND('roar'); shake = 10; }
    if (b.hp <= 0) { b.hp = 0; proj = []; b.shards = []; bossGoto('kneel'); b.vuln = false; timeScale = 0.4; lock = true; SND('roar'); if (BM.audio) BM.audio.music(false, false); }
  }
  function updateBoss(dt) {
    const b = boss; if (!b) return;
    b.t += dt; b.st += dt; if (b.flash > 0) b.flash -= dt;
    const spd = b.p2 ? 0.78 : 1, ar = ARENA();
    const dx = p.x - b.x, face = dx >= 0 ? 1 : -1;
    b.vuln = !['intro', 'p2', 'dying', 'cine', 'kneel'].includes(b.state) && b.alpha > 0.6;
    b.alpha = b.state === 'charge' && b.n === 1 ? 0.55 : (b.state === 'vanish' || b.state === 'cine' ? b.alpha : 1);
    const bodyHit = () => { if (b.alpha > 0.9 && ov(b.x - 18, b.y - 130, b.x + 18, b.y - 10, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(10, b.x, 30); };
    switch (b.state) {
      case 'intro': b.alpha = Math.min(1, b.st / 1.2); if (b.st > 2.0) { bossGoto('idle'); } shake = Math.max(shake, b.st < 1.4 ? 2 : 0); break;
      case 'cine': b.vx = 0; break;
      case 'idle': {
        b.face = face;
        const d = Math.abs(dx), want = d > 150 ? face : d < 80 ? -face : 0;
        b.vx += (want * 42 - b.vx) * 3 * dt; b.x = BM.clamp(b.x + b.vx * dt, ar.l, ar.r);
        bodyHit();
        if (b.st > (b.p2 ? 0.55 : 1.0)) bossGoto(bossPick());
        break;
      }
      case 'claw': {
        const tl = 0.85 * spd, sl = 0.16, rec = 0.55 * spd;
        if (b.st < tl) { b.face = face; b.tele = b.st / tl; const k = b.st / tl; b.arm = BM.mix(34, -150, Math.min(1, k * 1.4)); b.armE = 14; b.curl = 0.1; b.lean = -6 * k; if (b.n === 0 && b.st < 0.02) SND('warn'); }
        else if (b.st < tl + sl) {
          const k = (b.st - tl) / sl; b.arm = BM.mix(-150, 96, k); b.armE = 6; b.curl = 0.1 + 0.8 * k; b.lean = 10 * k; b.tele = 0.4;
          if (b.st >= tl && b.n === 0) { b.n = 1; SND('claw'); shake = 5; }
          const x0 = b.face > 0 ? b.x - 10 : b.x - 115, x1 = b.face > 0 ? b.x + 115 : b.x + 10;
          if (!b.hit && ov(x0, b.y - 125, x1, b.y - 4, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(22, b.x, 60)) b.hit = true; }
        } else if (b.st < tl + sl + rec) { b.arm = 96; b.armE = 6; b.curl = 0.9; b.lean = 6; b.tele = 0; }
        else { if (b.p2 && b.n === 1) { b.n = 2; b.st = tl - 0.3; b.hit = false; b.face = face; } else bossGoto('idle'); }
        break;
      }
      case 'charge': {
        const tl = 0.8 * spd;
        if (b.n === 0) {
          b.face = face; b.tele = b.st / tl; b.lean = -14 * Math.min(1, b.st / 0.4); b.arm = -60; b.armB = -70; b.curl = 0.1; b.trail = 6;
          b.tdir = face; if (b.st < 0.02) SND('warn');
          if (b.st > tl) { b.n = 1; b.st = 0; b.hit = false; SND('wave'); }
        } else if (b.n === 1) {
          b.lean = 20; b.arm = -80; b.armB = -90; b.trail = 12; b.tele = 0.3;
          b.x += b.tdir * (b.p2 ? 400 : 330) * dt; b.face = b.tdir;
          if (Math.random() < 0.6) mistP(b.x - b.tdir * 10, b.y - 70 + Math.random() * 40, '#6fc9a6', 1);
          if (!b.hit && ov(b.x - 24, b.y - 130, b.x + 24, b.y - 6, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(20, b.x, 80)) b.hit = true; }
          if (b.x <= ar.l || b.x >= ar.r) { b.x = BM.clamp(b.x, ar.l, ar.r); b.n = 2; b.st = 0; }
        } else { b.lean = 0; b.trail = 0; b.arm = undefined; if (b.st > 0.6 * spd) bossGoto('idle'); }
        break;
      }
      case 'vanish': {
        if (b.n === 0) { b.alpha = Math.max(0, 1 - b.st / 0.45); b.tele = 0.5; b.vuln = false; if (b.st < 0.02) SND('vanish'); if (b.st >= 0.45) { b.n = 1; b.st = 0; b.alpha = 0; b.marker = { x: BM.clamp(p.x - p.face * 55, ar.l, ar.r), t: 0 }; } }
        else if (b.n === 1) { b.alpha = 0; b.vuln = false; b.marker.t = b.st; if (b.st >= 0.85 * spd) { b.n = 2; b.st = 0; b.x = b.marker.x; b.marker = null; b.face = p.x >= b.x ? 1 : -1; SND('claw'); spark(b.x, b.y - 60, 14, '#6fe0c0', 120, 0, 0.5); shake = 4; } }
        else if (b.n === 2) {
          b.alpha = Math.min(1, b.st / 0.12); b.arm = BM.mix(-120, 90, Math.min(1, b.st / 0.25)); b.curl = 0.4 + b.st; b.tele = 0.4;
          if (b.st > 0.12 && b.st < 0.34 && !b.hit && ov(b.x - 80, b.y - 125, b.x + 80, b.y - 4, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(20, b.x, 70)) b.hit = true; }
          if (b.st > 0.75 * spd) bossGoto('idle');
        }
        break;
      }
      case 'shards': {
        const tl = 0.7 * spd, N = b.p2 ? 5 : 3, gap = b.p2 ? 0.22 : 0.32;
        b.face = face;
        if (b.n === 0) {
          b.tele = b.st / tl; b.arm = -120; b.armB = -120; b.curl = 0.05; b.head = -4;
          if (b.st > 0.02 && b.shards.length === 0) { for (let i = 0; i < N; i++) b.shards.push({ a: i / N * 6.283, fired: false }); SND('shard'); }
          if (b.st > tl) { b.n = 1; b.st = 0; b.fi = 0; }
        } else {
          b.arm = -120; b.armB = -120; b.curl = 0.05; b.tele = 0.5;
          if (b.fi < N && b.st > 0.4 + b.fi * gap) {
            const s = b.shards[b.fi]; s.fired = true;
            const sx = b.x + Math.cos(s.a + b.t * 4) * 36, sy = b.y - 100 + Math.sin(s.a + b.t * 4) * 20;
            const ang = Math.atan2((p.y - 24) - sy, p.x - sx), sp = b.p2 ? 210 : 175;
            proj.push({ k: 'shard', x: sx, y: sy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 3.2, dmg: 14, r: 5, ph: Math.random() * 6 });
            SND('shard'); b.fi++;
          }
          if (b.fi >= N && b.st > 0.4 + N * gap + 0.4) { b.shards = []; bossGoto('idle'); }
        }
        break;
      }
      case 'scream': {
        const tl = 1.0 * spd;
        b.face = face;
        if (b.n === 0) {
          b.tele = b.st / tl; b.mouth = Math.min(1, b.st / tl); b.head = -8 * b.mouth; b.arm = -40; b.armB = -50; b.curl = 0.1; b.lean = -5 * b.mouth;
          shake = Math.max(shake, 1.2 * b.tele); if (b.st < 0.02) SND('warn');
          if (b.st > tl) { b.n = 1; b.st = 0; SND('roar'); shake = 6; emitWaves(); }
        } else {
          b.mouth = 1; b.head = -8; b.arm = -40; b.armB = -50; b.tele = 0.5;
          if (b.p2 && b.n === 1 && b.st > 0.55) { b.n = 2; emitWaves(true); }
          if (b.st > 0.8 * spd) bossGoto('idle');
        }
        break;
      }
      case 'slash': {
        const cnt = b.p2 ? 3 : 1, c = b.c, tl = (c === 0 ? 0.78 : 0.34) * spd, sl = 0.16, rec = (c + 1 < cnt ? 0.05 : 0.5) * spd, rev = c % 2 === 1;
        if (b.n === 0) {
          const k = Math.min(1, b.st / tl); b.face = face; b.tele = k; b.swDir = rev ? -1 : 1;
          b.sw = rev ? BM.mix(70, -130, k) : BM.mix(80, -140, Math.min(1, k * 1.2)); b.lean = -6 * k; b.arm = BM.mix(34, -60, k); b.armB = -40;
          if (c === 0 && b.st < 0.02) SND('warn');
          if (b.st > tl) { b.n = 1; b.st = 0; b.hit = false; b.x = BM.clamp(b.x + b.face * 26, ar.l, ar.r); SND('claw'); shake = 4; }
        } else if (b.n === 1) {
          const k = Math.min(1, b.st / sl); b.swDir = rev ? -1 : 1; b.sw = rev ? BM.mix(-130, 70, 1 - k) : BM.mix(-140, 72, k); b.swT = 1 - k * 0.3; b.lean = 8 * k; b.tele = 0.3;
          const x0 = b.face > 0 ? b.x - 5 : b.x - 112, x1 = b.face > 0 ? b.x + 112 : b.x + 5;
          if (!b.hit && ov(x0, b.y - 120, x1, b.y - 4, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(24, b.x, 70)) b.hit = true; }
          if (b.st > sl) { b.n = 2; b.st = 0; proj.push({ k: 'cres', x: b.x + b.face * 50, y: b.y - 6, vx: b.face * (b.p2 ? 250 : 215), vy: 0, life: 1.7, dmg: 14, w: 16, h: 40, ph: 0, f: b.face }); }
        } else {
          b.sw = rev ? -130 : 72; b.swT = Math.max(0, 0.6 - b.st * 2); b.tele = 0;
          if (b.st > rec) { if (c + 1 < cnt) { b.c++; b.n = 0; b.st = 0; b.hit = false; b.face = face; } else bossGoto('idle'); }
        }
        break;
      }
      case 'slam': {
        const tl = 0.95 * spd, sl = 0.12, rec = 0.75 * spd;
        if (b.n === 0) {
          const k = Math.min(1, b.st / tl); b.face = face; b.tele = k; b.sw = BM.mix(80, -105, Math.min(1, k * 1.3)); b.lean = -10 * k; b.arm = -70; b.armB = -80;
          shake = Math.max(shake, 0.8 * k); if (b.st < 0.02) SND('warn');
          if (b.st > tl) { b.n = 1; b.st = 0; b.hit = false; }
        } else if (b.n === 1) {
          const k = Math.min(1, b.st / sl); b.sw = BM.mix(-105, 96, k); b.swT = 1; b.swDir = 1; b.lean = 12 * k; b.tele = 0.3;
          if (b.st > sl) {
            b.n = 2; b.st = 0; SND('seal'); shake = 9; spark(b.x + b.face * 70, b.y - 4, 16, '#d4fbee', 120, 90, 0.5);
            const x0 = b.face > 0 ? b.x : b.x - 100, x1 = b.face > 0 ? b.x + 100 : b.x;
            if (ov(x0, b.y - 120, x1, b.y - 4, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(26, b.x, 70);
            [-1, 1].forEach(d => proj.push({ k: 'wave', x: b.x + d * 70, y: b.y, vx: d * (b.p2 ? 205 : 165), vy: 0, life: 3.2, dmg: 16, w: 16, h: 18, ph: 0 }));
          }
        } else { b.sw = 96; b.swT = Math.max(0, 0.6 - b.st * 2); b.lean = 8; if (b.st > rec) bossGoto('idle'); }
        break;
      }
      case 'thrust': {
        const tl = 0.72 * spd;
        if (b.n === 0) {
          const k = Math.min(1, b.st / tl); b.face = face; b.tele = k; b.tdir = face; b.sw = BM.mix(80, -14, Math.min(1, k * 1.4)); b.lean = -16 * k; b.trail = 6; b.arm = -30; b.armB = -30;
          if (b.st < 0.02) SND('warn');
          if (b.st > tl) { b.n = 1; b.st = 0; b.hit = false; SND('wave'); }
        } else if (b.n === 1) {
          b.sw = 0; b.swT = 0.5; b.swDir = 1; b.lean = 16; b.trail = 12; b.tele = 0.3; b.face = b.tdir;
          b.x += b.tdir * (b.p2 ? 470 : 400) * dt;
          if (Math.random() < 0.6) mistP(b.x - b.tdir * 10, b.y - 60 + Math.random() * 30, '#d4fbee', 1);
          const x0 = b.tdir > 0 ? b.x : b.x - 105, x1 = b.tdir > 0 ? b.x + 105 : b.x;
          if (!b.hit && ov(x0, b.y - 100, x1, b.y - 22, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(24, b.x, 90)) b.hit = true; }
          if (b.st > 0.3 || b.x <= ar.l || b.x >= ar.r) { b.x = BM.clamp(b.x, ar.l, ar.r); b.n = 2; b.st = 0; }
        } else { b.lean = 0; b.trail = 0; b.sw = 0; b.swT = 0; if (b.st > 0.65 * spd) bossGoto('idle'); }
        break;
      }
      case 'rain': {
        const N = b.p2 ? 6 : 4, tl = 1.0 * spd;
        b.face = face;
        if (b.n === 0) {
          const k = Math.min(1, b.st / tl); b.tele = k; b.sw = BM.mix(80, -92, Math.min(1, k * 2)); b.arm = -100; b.armB = -100; b.lean = -4; b.head = -5;
          if (b.st < 0.02) SND('warn');
          if (!b.markers && b.st > 0.1) { b.markers = []; for (let i = 0; i < N; i++) b.markers.push({ x: BM.clamp(p.x + (i - (N - 1) / 2) * 42 + (Math.random() - 0.5) * 18, ar.l, ar.r), d: i * 0.14, fired: false }); SND('shard'); }
          if (b.st > tl) { b.n = 1; b.st = 0; }
        } else {
          b.sw = -92; b.tele = 0.5; b.arm = -100; b.armB = -100;
          let all = true;
          b.markers.forEach(m => { if (!m.fired) { if (b.st > 0.25 + m.d) { m.fired = true; proj.push({ k: 'fall', x: m.x, y: b.y - 250, vx: 0, vy: 520, life: 2.2, dmg: 20, w: 8, h: 44, ph: 0 }); SND('wave'); } else all = false; } });
          if (all && b.st > 0.25 + N * 0.14 + 0.9) bossGoto('idle');
        }
        break;
      }
      case 'kneel': {
        const k = Math.min(1, b.st / 1.1); b.kneel = k; b.alpha = 1; b.tele = 0; b.sw = 92; b.arm = 78; b.armB = 70; b.armE = 4; b.armBE = 4; b.curl = 0.8; b.mouth = 0.1; b.head = 6 * k; b.lean = 8 * k; b.vx = 0;
        lock = true; p.vx = 0; timeScale = b.st < 0.5 ? 0.4 : 1;
        if (Math.random() < 0.3) mistP(b.x + (Math.random() - 0.5) * 50, b.y - 10 - Math.random() * 60, '#8fdcc0', 1);
        if (b.st > 1.5 && !cine) startEndCine();
        break;
      }
      case 'p2': {
        b.alpha = 1; b.tele = 0.8; b.mouth = 1; b.head = -6; b.arm = -50; b.armB = -50; b.curl = 0.1; shake = Math.max(shake, 2);
        if (Math.random() < 0.6) mistP(b.x + (Math.random() - 0.5) * 60, b.y - 20 - Math.random() * 100, '#d46fa8', 1);
        if (b.st > 1.7) bossGoto('idle');
        break;
      }
      case 'dying': {
        b.die = Math.min(1, b.st / 3.0); b.tele = 0; b.mouth = 0.2; b.head = 6; b.sw = 92; b.arm = 78; b.armB = 70; b.armE = 4; b.armBE = 4; b.curl = 0.8; b.kneel = 1; b.lean = 8; shake = Math.max(shake, 1.5);
        if (Math.random() < 0.8) mistP(b.x + (Math.random() - 0.5) * 50, b.y - 20 - Math.random() * 110, '#8fdcc0', 1);
        if (b.st > 3.2) bossDefeated();
        break;
      }
    }
    b.x = BM.clamp(b.x, 3 * T, 42 * T);
  }
  function boss_floor() { return boss ? boss.y + 2 : 1e9; }
  function emitWaves(second) {
    const b = boss, sp = b.p2 ? 195 : 145;
    [-1, 1].forEach(d => proj.push({ k: 'wave', x: b.x + d * 20, y: b.y, vx: d * sp, vy: 0, life: 4, dmg: 18, w: 18, h: 26, ph: 0 }));
  }
  function bossDefeated() {
    boss = null; timeScale = 1; save.bossDown = true; storeSave();
    room.fill(2, 11, 3, 16, 0); rebuildTiles(); SND('seal');
    U().bossBar && U().bossBar(null);
    if (BM.audio) BM.audio.music(true, false);
    dropEssence(30 * T, 17 * T - 80, 30);
    lock = true;
    setTimeout(() => {
      think(THOUGHTS.win);
      if (U().memoryCards) U().memoryCards(MEMORIES, () => { lock = false; });
      else lock = false;
      SND('mem');
      MEMORIES.forEach(m => { if (save.memories.indexOf(m.id) < 0) save.memories.push(m.id); });
      storeSave();
    }, 900);
  }
  function updateProj(dt) {
    for (const s of proj) {
      s.life -= dt; s.ph += dt * 10;
      if (s.k === 'shard') {
        s.x += s.vx * dt; s.y += s.vy * dt;
        if (Math.random() < 0.5) mistP(s.x, s.y, '#d4fbee', 1);
        if (boxSolid(s.x - 3, s.y - 3, s.x + 3, s.y + 3)) { s.life = 0; spark(s.x, s.y, 6, '#8fdcc0', 70, 0, 0.3); }
        if (ov(s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(s.dmg, s.x, 30)) { s.life = 0; spark(s.x, s.y, 8, '#d4fbee', 80, 0, 0.3); } }
      } else if (s.k === 'cres') {
        s.x += s.vx * dt; if (Math.random() < 0.7) mistP(s.x, s.y - Math.random() * 36, '#d4fbee', 1);
        if (boxSolid(s.x - 2, s.y - 20, s.x + 2, s.y - 8)) { s.life = 0; spark(s.x, s.y - 20, 6, '#d4fbee', 70, 0, 0.3); }
        if (ov(s.x - s.w / 2, s.y - s.h, s.x + s.w / 2, s.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(s.dmg, s.x, 50)) s.life = 0; }
      } else if (s.k === 'fall') {
        s.y += s.vy * dt;
        if (ov(s.x - 5, s.y - s.h, s.x + 5, s.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) { if (hurtPlayer(s.dmg, s.x, 40)) s.life = 0; }
        if (boxSolid(s.x - 2, s.y - 2, s.x + 2, s.y + 3) || s.y > boss_floor()) { s.life = 0; spark(s.x, s.y, 12, '#d4fbee', 100, 90, 0.5); SND('shard'); shake = Math.max(shake, 2); }
      } else if (s.k === 'fogw') {
        s.x += s.vx * dt; if (Math.random() < 0.9) mistP(s.x + (Math.random() - 0.5) * 20, s.y - Math.random() * 26, '#a9b7ae', 1);
        if (boxSolid(s.x - 2, s.y - 10, s.x + 2, s.y - 2)) s.life = 0;
        if (ov(s.x - s.w / 2, s.y - s.h, s.x + s.w / 2, s.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(s.dmg, s.x, 55);
      } else if (s.k === 'wave') {
        s.x += s.vx * dt;
        if (Math.random() < 0.8) mistP(s.x, s.y - Math.random() * 20, '#6fc9a6', 1);
        if (boxSolid(s.x - 2, s.y - 8, s.x + 2, s.y - 2)) s.life = 0;
        if (ov(s.x - s.w / 2, s.y - s.h, s.x + s.w / 2, s.y, p.x - 6, p.y - p.h, p.x + 6, p.y)) hurtPlayer(s.dmg, s.x, 50);
      }
    }
    proj = proj.filter(s => s.life > 0);
  }

  /* ---------- itens ---------- */
  function updateItems(dt) {
    for (const it of items) {
      it.ph += dt * 3;
      if (it.dyn) {
        it.vy += 500 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
        if (boxSolid(it.x - 2, it.y - 2, it.x + 2, it.y + 2)) { it.y -= it.vy * dt; it.vy = it.vy > 30 ? -it.vy * 0.35 : 0; it.vx *= 0.8; }
      }
      const dx = p.x - it.x, dy = (p.y - 20) - it.y, d = Math.hypot(dx, dy);
      if (it.t === 'essence' && it.dyn && d > 0.01 && d < 70 && it.vy >= -1) { it.x += dx / d * 120 * dt; it.y += dy / d * 120 * dt; }
      if (p.mode !== 'dead' && d < (it.t === 'essence' ? 14 : 18)) collect(it);
    }
    items = items.filter(i => !i.got);
  }
  function collect(it) {
    it.got = true;
    if (it.key) save.collected[it.key] = 1;
    switch (it.t) {
      case 'essence': save.essence += it.v * (it.dyn ? 1 : (has('rosario') ? 1.5 : 1)) | 0 || 1; SND('pickup'); spark(it.x, it.y, 5, '#8fdcc0', 50, -20, 0.5); break;
      case 'bead': save.beads++; p.hp = maxHp(); SND('bead'); spark(it.x, it.y, 18, '#a05f38', 80, 0, 0.8); think(THOUGHTS.bead); break;
      case 'relic': save.relics[it.id] = true; if (save.equipped.length < 2) save.equipped.push(it.id); SND('relic'); spark(it.x, it.y, 22, '#f2c86a', 90, 0, 0.9); think(THOUGHTS[it.id]); U().toast && U().toast('Relíquia: ' + (G.RELICS[it.id] ? G.RELICS[it.id].n : it.id)); break;
      case 'flasks': pickAt = performance.now(); save.flaskMax = 3; save.flasks = 3; SND('relic'); spark(it.x, it.y, 18, '#8fdcc0', 80, 0, 0.9); think(THOUGHTS.flasks); U().toast && U().toast('Potes de Cura ×3 — aperte Q para beber'); break;
      case 'robe': pickAt = performance.now(); save.robe = true; SND('relic'); spark(it.x, it.y, 18, '#d6b45a', 80, 0, 0.9); think(THOUGHTS.robe); U().toast && U().toast('Túnica do Bellion recuperada'); break;
      case 'frag': if (save.frags.indexOf(it.id) < 0) save.frags.push(it.id); SND('mem'); spark(it.x, it.y, 14, '#d4fbee', 70, -10, 0.9); think(THOUGHTS[it.id]); break;
    }
    storeSave();
  }

  /* ---------- câmera / partículas ---------- */
  function updateCamera(dt) {
    let tx = BM.clamp(p.x - VW / 2 + p.face * 20, 0, room.pw - VW), ty = BM.clamp(p.y - VH * 0.64, 0, room.ph - VH);
    if (mcine) { const mm = enemies.find(q => q.t === 'mummy'); tx = BM.clamp(mm ? (p.x + mm.x) / 2 - VW / 2 : 47.5 * T - VW * 0.62, 0, room.pw - VW); }
    if (cine && boss) { tx = BM.clamp((p.x + boss.x) / 2 - VW / 2 + 10, 0, room.pw - VW); ty = BM.clamp(boss.y - VH * 0.78, 0, room.ph - VH); }
    if (ironCine && room.ironDoor) { tx = BM.clamp(room.ironDoor.x0 * T - VW * 0.62, 0, room.pw - VW); ty = BM.clamp(14 * T - VH * 0.72, 0, room.ph - VH); }
    const k = 1 - Math.exp(-7 * dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * (1 - Math.exp(-5 * dt));
  }
  function updateParts(dt) {
    for (const q of parts) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; }
    parts = parts.filter(q => q.life > 0);
  }

  /* ---------- atualização de visual do jogador ---------- */
  function updateVisual(dt) {
    const V = p.V;
    const S = { mode: p.mode, t: p.modeT, phase: p.phase, step: p.atk ? p.atk.step : 1, at: p.atk ? p.atk.t / p.atk.dur : 0, grounded: p.grounded };
    const tgt = BM.playerTarget(S);
    const rate = p.mode === 'attack' ? 30 : p.mode === 'run' || p.mode === 'walk' ? 24 : p.mode === 'idle' ? 10 : 18;
    const kk = 1 - Math.exp(-rate * dt);
    for (const k in tgt) V.pose[k] = V.pose[k] === undefined ? tgt[k] : V.pose[k] + (tgt[k] - V.pose[k]) * kk;
    const sp = p.vx * p.face;
    V.hairLag += ((sp * 0.045 - p.vy * 0.008) - V.hairLag) * (1 - Math.exp(-7 * dt));
    V.hairWave = Math.sin(V.t * 4) * (1 + Math.abs(sp) * 0.02);
    V.robeTrail += (BM.clamp(sp * 0.06, -2, 7) - V.robeTrail) * (1 - Math.exp(-8 * dt));
    V.robeWave = Math.abs(sp) * 0.03 + (p.mode === 'idle' ? 0.2 : 0);
    V.beadSwing += ((-sp * 0.025 + Math.sin(V.t * 2) * 0.5) - V.beadSwing) * (1 - Math.exp(-8 * dt));
    V.sashSwing += ((-sp * 0.03 + Math.sin(V.t * 2.5) * 0.7) - V.sashSwing) * (1 - Math.exp(-8 * dt));
    V.alpha = p.mode === 'dead' ? Math.max(0.2, 1 - p.modeT * 0.4) : 1;
    // mãos espectrais (só duas)
    const J = V.joints || BM.playerJoints(V.pose);
    const tg = BM.handTargets(S, J, V);
    for (let i = 0; i < 2; i++) {
      const h = V.hands[i], g = tg[i], k = 1 - Math.exp(-(g.k || 9) * dt);
      h.x += (g.x - h.x) * k; h.y += (g.y - h.y) * k; h.rot += (g.rot - h.rot) * k; h.curl += (g.curl - h.curl) * k;
      if (frenzy()) { h.tint = [140, 40, 36]; h.tintM = [226, 96, 70]; h.tintL = [255, 214, 190]; } else { h.tint = null; h.tintM = null; h.tintL = null; }
      if (Math.random() < 0.55) mistP(p.x + p.face * h.x, p.y + h.y + 2, frenzy() ? '#e26046' : '#6fc9a6', 1);
    }
  }

  /* ---------- passo de simulação ---------- */
  function step(dt) {
    if (hitstop > 0) { hitstop -= dt; return; }
    dt *= timeScale;
    t += dt; save.playMs += dt * 1000;
    if (fadeDir !== 0) {
      fade += fadeDir * dt / 0.2;
      if (fadeDir > 0 && fade >= 1) { fade = 1; fadeDir = -1; const cb = fadeCb; fadeCb = null; if (cb) cb(); }
      else if (fadeDir < 0 && fade <= 0) { fade = 0; fadeDir = 0; }
    }
    if (shake > 0) shake = Math.max(0, shake - dt * 18);
    if (flash > 0) flash -= dt;
    updatePlayer(dt); updateEnemies(dt); updateBoss(dt); updateProj(dt); updateItems(dt); updateParts(dt); updateVisual(dt); updateCine(dt); updateIronCine(dt); updateCamera(dt);
    const I = BM.input;
    if (I.wasPressed('pause') && U().openMenu && !cine) U().openMenu('pause');
    if (I.wasPressed('map') && U().openMenu) U().openMenu('map');
  }

  /* ---------- render ---------- */
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  function digits(str, x, y, col) {
    ctx.fillStyle = col;
    for (const ch of String(str)) { const d = DIG[+ch]; if (d) for (let i = 0; i < 15; i++) if (d[i] === '1') ctx.fillRect(x + (i % 3), y + ((i / 3) | 0), 1, 1); x += 4; }
  }
  function blit(surf, o, x, y, flip, alpha) {
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    if (flip) { ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1); ctx.drawImage(surf.cv, -o.ox, Math.round(y) - o.oy); ctx.restore(); }
    else ctx.drawImage(surf.cv, Math.round(x) - o.ox, Math.round(y) - o.oy);
    ctx.globalAlpha = 1;
  }
  function glowAt(g, x, y, a, sc) { const s = (sc || 1); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(g, Math.round(x - g.width / 2 * s), Math.round(y - g.height / 2 * s), g.width * s, g.height * s); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }

  let PENV = null;
  function tutoText() {
    if (room.id === 'r5' && leverNear && !save.ironDoorOpen) { const I0 = BM.input; return 'Alavanca emperrada: pressione ' + I0.keyName(I0.keys.attack[0]) + ' para forçar (' + leverHits + '/3)'; }
    if (room.id !== 'r0' || p.mode === 'dead' || mcine) return '';
    const I = BM.input, K = n => I.keyName(I.keys[n][0]);
    if (save.tutoDone) return '';
    if (!save.doorOpen) {
      if (doorNear || door.anim >= 0) {
        if (door.anim >= 0) return '';
        const n = Math.round(BM.clamp(door.prog, 0, 1) * 10), bar = '▮'.repeat(n) + '▯'.repeat(10 - n);
        return door.touched ? 'Pressione mais!  ' + bar : 'A porta é dura. Pressione ' + K('attack') + ' (clique / toque em ATACAR) para empurrar';
      }
      if (tutoMax < 48) return 'Andar: ' + K('left') + ' / ' + K('right') + '  ·  Pular: ' + K('jump') + '  ·  Dash: ' + K('dash');
      return '';
    }
    if (enemies.some(e => e.t === 'mummy' && e.state !== 'die')) return 'Atacar: ' + K('attack') + ' ou clique (3 golpes = combo)  ·  Dash para esquivar: ' + K('dash');
    return '';
  }
  function render() {
    if (!PENV) PENV = { glowAt, glowRed, glowGold, glowTeal };
    { const tx = tutoText(); if (tx !== tutoTxt) { tutoTxt = tx; U().tuto && U().tuto(tx); } }
    const L = layers[room.id];
    let sx = 0, sy = 0; if (shake > 0) { sx = Math.round((Math.random() - 0.5) * shake); sy = Math.round((Math.random() - 0.5) * shake); }
    const cx = Math.round(BM.clamp(cam.x, 0, room.pw - VW)), cy = Math.round(BM.clamp(cam.y, 0, room.ph - VH));
    ctx.setTransform(1, 0, 0, 1, sx, sy);
    ctx.fillStyle = '#05060a'; ctx.fillRect(-8, -8, VW + 16, VH + 16);
    // fundo
    ctx.drawImage(L.bg.L0, -Math.round(cx * L.bg.f0), -Math.round(cy * L.bg.f0));
    // corvos distantes
    ctx.fillStyle = '#0a0a0d';
    for (const c of crows) {
      const wx = ((c.x + t * c.v) % (room.pw + 200) + room.pw + 200) % (room.pw + 200) - 100, X = Math.round(wx - cx * 0.4), Y = Math.round(c.y - cy * 0.3 + Math.sin(t * 0.7 + c.ph) * 6);
      if (X < -8 || X > VW + 8) continue;
      const w = Math.sin(t * 9 + c.ph) > 0;
      ctx.fillRect(X, Y, 4, 2); ctx.fillRect(X - 1, Y + (w ? -1 : 1), 2, 1); ctx.fillRect(X + 3, Y + (w ? -1 : 1), 2, 1);
    }
    ctx.drawImage(L.bg.L1, -Math.round(cx * L.bg.f1), -Math.round(cy * L.bg.f1));
    ctx.fillStyle = 'rgba(5,6,10,0.38)'; ctx.fillRect(-8, -8, VW + 16, VH + 16);
    ctx.drawImage(L.decor, cx, cy, VW, VH, 0, 0, VW, VH);
    if (room.id === 'r0') BM.props.drawBack(ctx, PENV, room, cx, cy, t, mt);
    // altares
    for (const a of room.altars) drawAltar(a, cx, cy);
    // velas
    for (const c of candles) {
      const X = Math.round(c.x - cx), Y = Math.round(c.y - cy);
      if (X < -30 || X > VW + 30 || Y < -10 || Y > VH + 60) continue;
      ctx.fillStyle = '#26272b'; ctx.fillRect(X - 1, Y - 12, 2, 12); ctx.fillRect(X - 4, Y - 1, 8, 1); ctx.fillRect(X - 3, Y - 13, 6, 1);
      ctx.fillStyle = '#d8cfae'; ctx.fillRect(X - 2, Y - 17, 1, 4); ctx.fillRect(X + 1, Y - 16, 1, 3);
      const fl = 0.8 + Math.sin(t * 11 + c.ph) * 0.2 + Math.sin(t * 17 + c.ph * 2) * 0.1;
      ctx.fillStyle = '#f2c86a'; ctx.fillRect(X - 2, Y - 19 + (fl < 0.8 ? 1 : 0), 1, 2); ctx.fillRect(X + 1, Y - 18, 1, 2);
      glowAt(glowGold, X, Y - 16, 0.35 * fl);
    }
    ctx.drawImage(L.tiles, cx, cy, VW, VH, 0, 0, VW, VH);
    if (room.id === 'r0') BM.props.drawDoor(ctx, PENV, room, cx, cy, t, door, save.doorOpen);
    if (room.id === 'r5') drawIronGate(cx, cy);
    // grades de névoa / selo
    const tx0 = Math.max(0, Math.floor(cx / T)), tx1 = Math.min(room.w - 1, Math.ceil((cx + VW) / T)), ty0 = Math.max(0, Math.floor(cy / T)), ty1 = Math.min(room.h - 1, Math.ceil((cy + VH) / T));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const v = room.t[ty * room.w + tx];
      if (v === 2 || v === 4) {
        const X = tx * T - cx, Y = ty * T - cy, seal = v === 4;
        ctx.fillStyle = seal ? 'rgba(120,70,160,0.35)' : 'rgba(40,110,100,0.30)'; ctx.fillRect(X, Y, T, T);
        for (let i = 0; i < 4; i++) {
          const wx = X + 1 + i * 4 + Math.round(Math.sin(t * 2 + ty * 0.7 + i * 1.3) * 2), a = 0.35 + 0.25 * Math.sin(t * 3 + i + ty);
          ctx.fillStyle = seal ? `rgba(200,150,255,${a})` : `rgba(160,235,205,${a})`; ctx.fillRect(wx, Y, 2, T);
        }
        ctx.fillStyle = 'rgba(230,255,245,0.5)'; ctx.fillRect(X + ((t * 20 + ty * 7 + tx * 3) % 14 | 0), Y + ((t * 12 + tx * 5) % 14 | 0), 1, 1);
      }
    }
    // itens
    for (const it of items) drawItem(it, cx, cy);
    // inimigos
    for (const e of enemies) drawEnemy(e, cx, cy);
    drawZones(cx, cy);
    // marcador do chefão
    if (boss && boss.marker) { const m = boss.marker, k = Math.min(1, m.t / 0.85), X = m.x - cx, Y = boss.y - cy; ctx.strokeStyle = `rgba(212,111,168,${0.5 + 0.4 * Math.sin(t * 20)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X, Y - 1, 8 + 26 * (1 - k), 3 + 5 * (1 - k), 0, 0, 6.283); ctx.stroke(); ctx.fillStyle = 'rgba(212,111,168,0.35)'; ctx.fillRect(X - 1, Y - 60 * k, 2, 60 * k); }
    if (boss && boss.state === 'charge' && boss.n === 0) { const X = boss.x - cx, Y = boss.y - cy - 6; ctx.fillStyle = `rgba(255,90,70,${0.3 + 0.4 * Math.sin(t * 24)})`; for (let i = 1; i < 14; i++) ctx.fillRect(X + boss.tdir * (30 + i * 12), Y, 5, 2); }
    if (boss) drawBoss(cx, cy);
    drawPlayer(cx, cy);
    // projéteis
    for (const s of proj) drawProj(s, cx, cy);
    // partículas
    for (const q of parts) {
      const a = Math.max(0, q.life / q.max), X = Math.round(q.x - cx), Y = Math.round(q.y - cy);
      if (q.soft) { ctx.globalAlpha = a * 0.5; } else ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = q.c; ctx.fillRect(X, Y, q.s, q.s);
    }
    ctx.globalAlpha = 1;
    // luz do jogador + névoa de primeiro plano
    glowAt(glowTeal, p.x - cx, p.y - 24 - cy, 0.22 + (frenzy() ? 0.1 : 0));
    if (frenzy()) glowAt(glowRed, p.x - cx, p.y - 24 - cy, 0.3 + 0.1 * Math.sin(t * 8), 1.2);
    ctx.globalAlpha = 0.55; const mo = -((t * 7 + cx * 0.5) % 256);
    for (let i = 0; i < 3; i++) ctx.drawImage(mistTex, Math.round(mo + i * 256), VH - 52);
    ctx.globalAlpha = 0.3; const mo2 = -((t * 3 + cx * 0.8 + 90) % 256);
    for (let i = 0; i < 3; i++) ctx.drawImage(mistTex, Math.round(mo2 + i * 256), VH - 30);
    ctx.globalAlpha = 1;
    if (room.fog) { // névoa pesada da cripta
      for (let r = 0; r < 5; r++) { ctx.globalAlpha = 0.42 - r * 0.04; const sp = (r % 2 ? -1 : 1) * (3 + r * 2), mo4 = -(((t * sp + cx * (0.45 + r * 0.12) + r * 61) % 256) + 256) % 256; for (let i = 0; i < 3; i++) ctx.drawImage(mistTex, Math.round(mo4 + i * 256 - 256), VH - 40 - r * 34); }
      ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(4,10,12,0.22)'; ctx.fillRect(0, 0, VW, VH);
    }
    // névoa densa da cutscene do chefão
    if (fog > 0.02) {
      ctx.globalAlpha = Math.min(0.9, fog * 0.55);
      for (let r = 0; r < 5; r++) { const mo3 = -((t * (4 + r * 2) * (r % 2 ? -1 : 1) + cx * 0.6 + r * 77) % 256 + 256) % 256; for (let i = 0; i < 3; i++) ctx.drawImage(mistTex, Math.round(mo3 + i * 256 - 256), VH - 60 - r * 38 + Math.sin(t + r) * 3); }
      ctx.globalAlpha = 1; ctx.fillStyle = `rgba(3,10,12,${fog * 0.3})`; ctx.fillRect(0, 0, VW, VH);
    }
    if (cine && boss && cine.phase === 'wait') {
      const k = Math.min(1, cine.st / 1.2);
      for (let i = 0; i < 16; i++) {
        const ex = boss.x - cx + (BM.hash(i, 3, 1) - 0.5) * 110, ey = boss.y - cy - 20 - BM.hash(i, 5, 2) * 120, a = k * (0.35 + 0.65 * Math.max(0, Math.sin(t * 5 + i * 1.7)));
        ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#9fe8c8'; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) - 2, 7, 5);
        ctx.globalAlpha = a; ctx.fillStyle = '#eef6e0'; ctx.fillRect(Math.round(ex) - 1, Math.round(ey), 3, 1);
      }
      ctx.globalAlpha = 1;
    }
    if (whiteout > 0) { ctx.fillStyle = `rgba(236,244,236,${whiteout * 0.85})`; ctx.fillRect(0, 0, VW, VH); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(vig, 0, 0);
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(0.35, flash * 2)})`; ctx.fillRect(0, 0, VW, VH); }
    if (ironDark > 0.01) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, ironDark)})`; ctx.fillRect(0, 0, VW, VH); }
    drawHUD();
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, fade)})`; ctx.fillRect(0, 0, VW, VH); }
  }

  function drawIronGate(cx, cy) {
    const d = room.ironDoor, lv = room.lever;
    if (lv) { // alavanca na galeria
      const X = Math.round(lv.x * T - cx), Y = Math.round(lv.y * T - cy);
      const turned = save.ironDoorOpen || ironCine;
      const ang = turned ? 0.85 : -0.85 + leverHits * 0.18 + (leverNear ? Math.sin(t * 6) * 0.04 : 0);
      ctx.fillStyle = '#1b1d23'; ctx.fillRect(X - 7, Y - 4, 14, 4);
      ctx.fillStyle = '#3d424d'; ctx.fillRect(X - 5, Y - 10, 10, 7); ctx.fillStyle = '#565e6c'; ctx.fillRect(X - 5, Y - 10, 10, 1);
      const hx = X + Math.round(Math.sin(ang) * 20), hy = Y - 8 - Math.round(Math.cos(ang) * 20);
      ctx.strokeStyle = '#7a828f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, Y - 8); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = '#8a4a2a'; ctx.beginPath(); ctx.arc(hx, hy, 4, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#c47a45'; ctx.beginPath(); ctx.arc(hx - 1, hy - 1, 2, 0, 6.3); ctx.fill();
      ctx.fillStyle = '#a98a3a'; ctx.fillRect(X - 2, Y - 10, 4, 4);
      if (leverNear && !save.ironDoorOpen) glowAt(glowGold, X, Y - 14, 0.35 + 0.2 * Math.sin(t * 5), 1.1);
    }
    if (!d || save.ironDoorOpen) return;
    const prog = ironCine ? ironCine.prog : 0;
    const X = Math.round(d.x0 * T - cx), Y = Math.round(d.y0 * T - cy), W = (d.x1 - d.x0 + 1) * T, H = (d.y1 - d.y0 + 1) * T;
    const lift = Math.round(prog * prog * (H - 6));
    ctx.save(); ctx.beginPath(); ctx.rect(X - 3, Y - 2, W + 6, H + 2); ctx.clip();
    ctx.translate(X + (ironCine && prog > 0 && prog < 1 ? Math.round((Math.random() - 0.5) * 2) : 0), Y - lift);
    ctx.fillStyle = '#23262d'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { // barras verticais de ferro
      const bx = 2 + i * 8;
      ctx.fillStyle = '#4e5461'; ctx.fillRect(bx, 0, 5, H);
      ctx.fillStyle = '#79828f'; ctx.fillRect(bx, 0, 1, H);
      ctx.fillStyle = '#17191f'; ctx.fillRect(bx + 4, 0, 1, H);
      ctx.fillStyle = 'rgba(138,74,42,0.55)'; // ferrugem
      for (let k = 0; k < 5; k++) ctx.fillRect(bx + (BM.hash(i, k, 7) * 4 | 0), (BM.hash(k, i, 9) * (H - 8) | 0), 2, 3);
    }
    for (let j = 0; j < 4; j++) { const by = 6 + j * 32; ctx.fillStyle = '#333945'; ctx.fillRect(0, by, W, 7); ctx.fillStyle = '#5b6270'; ctx.fillRect(0, by, W, 1); ctx.fillStyle = '#14161b'; ctx.fillRect(0, by + 6, W, 1);
      ctx.fillStyle = '#8a919c'; for (let i = 0; i < 4; i++) ctx.fillRect(3 + i * 8, by + 2, 3, 3); }
    // fechadura central
    ctx.fillStyle = '#1b1d23'; ctx.fillRect(W / 2 - 7, H / 2 - 9, 14, 18);
    ctx.fillStyle = '#a98a3a'; ctx.fillRect(W / 2 - 7, H / 2 - 9, 14, 2); ctx.fillRect(W / 2 - 7, H / 2 + 7, 14, 2);
    ctx.fillStyle = '#0b0c10'; ctx.beginPath(); ctx.arc(W / 2, H / 2 - 2, 3, 0, 6.3); ctx.fill(); ctx.fillRect(W / 2 - 1, H / 2 - 1, 2, 6);
    ctx.restore();
    ctx.fillStyle = '#14161b'; ctx.fillRect(X - 4, Y - 6, W + 8, 6); ctx.fillStyle = '#3d424d'; ctx.fillRect(X - 4, Y - 6, W + 8, 1); // verga
    if (!ironCine) glowAt(glowRed, X + W / 2, Y + H / 2, 0.1 + 0.05 * Math.sin(t * 2), 1.6);
  }
  function drawAltar(a, cx, cy) {
    const X = Math.round(a.x * T + 8 - cx), Y = Math.round(a.y * T - cy);
    if (X < -40 || X > VW + 40) return;
    ctx.fillStyle = '#14171c'; ctx.fillRect(X - 14, Y - 5, 28, 5); ctx.fillStyle = '#2a2f38'; ctx.fillRect(X - 12, Y - 9, 24, 4); ctx.fillStyle = '#3b414c'; ctx.fillRect(X - 12, Y - 9, 24, 1);
    ctx.fillStyle = '#1d2128'; ctx.fillRect(X - 5, Y - 24, 10, 15); ctx.fillStyle = '#3b414c'; ctx.fillRect(X - 5, Y - 24, 2, 15);
    ctx.fillStyle = '#a98a3a'; ctx.fillRect(X - 8, Y - 27, 16, 3); ctx.fillStyle = '#d6b45a'; ctx.fillRect(X - 8, Y - 27, 16, 1);
    const fl = 0.8 + Math.sin(t * 9 + a.x) * 0.2;
    ctx.fillStyle = '#f2c86a'; ctx.fillRect(X - 1, Y - 33 - (fl > 0.9 ? 1 : 0), 3, 6); ctx.fillStyle = '#fff1b0'; ctx.fillRect(X, Y - 31, 1, 3);
    glowAt(glowGold, X, Y - 30, 0.5 * fl, 1.4);
    if (altarNear === a || (p.med && altarNear)) {
      glowAt(glowGold, X, Y - 12, 0.25 + 0.2 * Math.sin(t * 3), 2.2);
    }
  }
  function drawItem(it, cx, cy) {
    const X = Math.round(it.x - cx), Y = Math.round(it.y - cy + Math.sin(it.ph) * 1.5);
    if (X < -12 || X > VW + 12 || Y < -12 || Y > VH + 12) return;
    switch (it.t) {
      case 'essence': ctx.fillStyle = '#8fdcc0'; ctx.fillRect(X - 1, Y - 2, 2, 4); ctx.fillRect(X - 2, Y - 1, 4, 2); ctx.fillStyle = '#d4fbee'; ctx.fillRect(X, Y - 1, 1, 2); glowAt(glowTeal, X, Y, 0.35, 0.35); break;
      case 'bead': ctx.fillStyle = '#3d1c10'; ctx.fillRect(X - 4, Y - 3, 8, 7); ctx.fillRect(X - 3, Y - 4, 6, 9); ctx.fillStyle = '#a05f38'; ctx.fillRect(X - 3, Y - 3, 6, 6); ctx.fillStyle = '#d58b5c'; ctx.fillRect(X - 2, Y - 3, 2, 2); glowAt(glowGold, X, Y, 0.5, 0.7); break;
      case 'relic': ctx.fillStyle = '#4a3a1c'; ctx.fillRect(X - 6, Y - 6, 12, 12); ctx.fillStyle = '#a98a3a'; ctx.fillRect(X - 5, Y - 5, 10, 10); ctx.fillStyle = '#d6b45a'; ctx.fillRect(X - 4, Y - 5, 8, 2); ctx.fillStyle = '#0b0d11'; ctx.fillRect(X - 2, Y - 2, 4, 5); glowAt(glowGold, X, Y, 0.65, 1.1); break;
      case 'flasks': for (let i = -1; i <= 1; i++) { const bx = X + i * 7; ctx.fillStyle = '#07080c'; ctx.fillRect(bx - 3, Y - 6, 7, 11); ctx.fillStyle = '#2a6b64'; ctx.fillRect(bx - 2, Y - 2, 5, 6); ctx.fillStyle = '#8fdcc0'; ctx.fillRect(bx - 1, Y - 1, 3, 4); ctx.fillStyle = '#a98a3a'; ctx.fillRect(bx - 1, Y - 6, 3, 3); } glowAt(glowTeal, X, Y, 0.35, 1.2); break;
      case 'robe': ctx.fillStyle = '#07080c'; ctx.fillRect(X - 8, Y - 6, 17, 13); ctx.fillStyle = '#1b2a4a'; ctx.fillRect(X - 7, Y - 5, 15, 11); ctx.fillStyle = '#2e4678'; ctx.fillRect(X - 7, Y - 5, 15, 3); ctx.fillStyle = '#6a3520'; ctx.fillRect(X - 7, Y, 15, 3); ctx.fillStyle = '#a05f38'; ctx.fillRect(X - 7, Y, 15, 1); glowAt(glowGold, X, Y, 0.3, 1.2); break;
      case 'frag': ctx.fillStyle = 'rgba(212,251,238,0.9)'; ctx.fillRect(X - 1, Y - 5, 2, 10); ctx.fillRect(X - 4, Y - 1, 8, 2); ctx.fillStyle = '#8fdcc0'; ctx.fillRect(X - 2, Y - 3, 4, 6); glowAt(glowTeal, X, Y, 0.6, 0.9); break;
    }
  }
  function drawEnemy(e, cx, cy) {
    const X = e.x - cx, Y = e.y - cy;
    if (X < -60 || X > VW + 60 || Y < -60 || Y > VH + 80) return;
    const E = { t: e.tm, mode: e.state === 'wind' ? 'wind' : e.state === 'strike' ? 'strike' : e.state === 'hurt' ? 'hurt' : 'idle', wind: e.wind || 0, die: e.die > 0 ? e.die : 0, lean: e.vx * 0.05 * e.face, phase: e.phase || 0 };
    if (e.t === 'spirit') {
      BM.renderSpirit(surfE, E); surfE.flush();
      let src = surfE.cv; if (e.flash > 0) src = BM.tintCanvas(surfE.cv, '#ffffff', tintTmp);
      const o = BM.SPIRIT; ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(Math.round(X), Math.round(Y)); if (e.face < 0) ctx.scale(-1, 1); ctx.drawImage(src, -o.ox, -o.oy); ctx.restore();
      if (e.state === 'wind') { glowAt(glowRed, X + e.face * 2, Y - 3, 0.5 * e.wind, 0.7); }
    } else {
      E.mode = (e.state === 'wind' || e.state === 'mist_w' || e.state === 'cloud_w') ? 'wind' : (e.state === 'strike' || e.state === 'mist_r') ? 'strike' : e.state === 'hurt' ? 'hurt' : e.state === 'die' ? 'die' : (Math.abs(e.vx) > 4 ? 'walk' : 'idle');
      (e.t === 'mummy' ? BM.renderMummy : BM.renderSoul)(surfE, E); surfE.flush();
      let src = surfE.cv; if (e.flash > 0) src = BM.tintCanvas(surfE.cv, '#ffffff', tintTmp);
      const o = BM.SOUL;
      let Ym = Y, clipped = false;
      if (e.state === 'emerge') { const k = e.st / 2.2, kk = BM.clamp(k / 0.55, 0, 1); Ym = Y + (1 - kk * kk * (3 - 2 * kk)) * 38 - (k > 0.55 ? Math.sin((k - 0.55) / 0.45 * 3.14) * 8 : 0); if (k < 0.55) { clipped = true; ctx.save(); ctx.beginPath(); ctx.rect(X - 60, Y - 400, 120, 400 - 26); ctx.clip(); } }
      ctx.save(); ctx.translate(Math.round(X), Math.round(Ym)); if (e.face < 0) ctx.scale(-1, 1); ctx.globalAlpha = e.alpha === undefined ? 1 : e.alpha; if (ctx.globalAlpha > 0.02) ctx.drawImage(src, -o.ox, -o.oy); ctx.restore(); ctx.globalAlpha = 1;
      if (clipped) ctx.restore();
      if (e.state === 'wind') { glowAt(glowRed, X + e.face * 10, Y - 40, 0.5 * e.wind, 0.8); ctx.fillStyle = `rgba(255,80,60,${0.5 + 0.5 * Math.sin(t * 30)})`; ctx.fillRect(Math.round(X) - 1, Math.round(Y - 58), 2, 5); ctx.fillRect(Math.round(X) - 1, Math.round(Y - 51), 2, 2); }
    }
  }
  function drawBoss(cx, cy) {
    const b = boss, o = BM.BOSS, B = { t: b.t, p2: b.p2, lean: b.lean, arm: b.arm, armE: b.armE, armB: b.armB, armBE: b.armBE, curl: b.curl, tele: b.tele, mouth: b.mouth, head: b.head, trail: b.trail, sw: b.sw, swT: b.swT, swDir: b.swDir, kneel: b.kneel, noFade: b.state === 'cine' ? false : false, die: b.die, mode: b.state === 'idle' ? 'idle' : 'x', hair: b.trail };
    BM.renderBoss(surfB, B); surfB.flush();
    const X = b.x - cx, Y = b.y - 75 - cy;
    let src = surfB.cv;
    if (b.flash > 0) src = BM.tintCanvas(surfB.cv, '#ffffff', tintTmp);
    ctx.save(); ctx.translate(Math.round(X), Math.round(Y)); ctx.scale(b.face < 0 ? -0.74 : 0.74, 0.74);
    ctx.globalAlpha = b.alpha === undefined ? 1 : b.alpha; ctx.drawImage(src, -o.ox, -o.oy);
    if (b.tele > 0.05 && b.state !== 'dying') {
      const tc = BM.tintCanvas(surfB.cv, b.state === 'p2' ? '#d46fa8' : '#ff5a4a', tintTmp);
      ctx.globalAlpha = Math.min(0.6, b.tele * 0.5) * (0.6 + 0.4 * Math.sin(t * 26)) * (b.alpha === undefined ? 1 : b.alpha);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(tc, -o.ox, -o.oy); ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore(); ctx.globalAlpha = 1;
    // estilhaços orbitando
    for (const s of b.shards || []) {
      if (s.fired) continue;
      const a = s.a + b.t * 4, sx = Math.round(b.x - cx + Math.cos(a) * 36), sy = Math.round(b.y - 100 - cy + Math.sin(a) * 20);
      drawShard(sx, sy, b.t * 8);
    }
    for (const m of b.markers || []) if (!m.fired) { const mx = Math.round(m.x - cx), my = Math.round(b.y - cy); ctx.fillStyle = `rgba(255,120,96,${0.35 + 0.35 * Math.sin(t * 22)})`; ctx.fillRect(mx - 1, my - 70, 2, 70); ctx.fillRect(mx - 7, my - 2, 14, 2); }
    if (b.alpha > 0.5) glowAt(b.p2 ? glowRed : glowTeal, X, Y - 40, 0.18, 2.5);
  }
  function drawShard(x, y, ph) {
    ctx.fillStyle = '#d4fbee'; ctx.fillRect(x - 1, y - 4, 2, 8); ctx.fillRect(x - 3, y - 2, 6, 4);
    ctx.fillStyle = '#6fe0c0'; ctx.fillRect(x - 2, y - 3, 4, 6);
    ctx.fillStyle = (Math.floor(ph) % 2) ? '#ffffff' : '#8fdcc0'; ctx.fillRect(x, y - 1, 1, 2);
    glowAt(glowTeal, x, y, 0.5, 0.5);
  }
  function drawProj(s, cx, cy) {
    const X = Math.round(s.x - cx), Y = Math.round(s.y - cy);
    if (s.k === 'fogw') { for (let i = 0; i < 7; i++) glowAt(glowTox, X - Math.sign(s.vx) * i * 5 + Math.sin(s.ph * 0.3 + i) * 2, Y - 10 - (i % 3) * 7, 0.5 - i * 0.04, 1.15); glowAt(glowTox, X, Y - 14, 0.5, 1.5); }
    else if (s.k === 'shard') drawShard(X, Y, s.ph);
    else if (s.k === 'cres') {
      for (let i = -8; i <= 8; i++) {
        const yy = Y - 20 + i * 2.2, xx = X + s.f * (Math.abs(i) * 0.9 - 7), a = 0.9 - Math.abs(i) * 0.06;
        ctx.fillStyle = `rgba(240,236,214,${a})`; ctx.fillRect(Math.round(xx), Math.round(yy), 3, 2);
        ctx.fillStyle = `rgba(150,225,200,${a * 0.5})`; ctx.fillRect(Math.round(xx - s.f * 3), Math.round(yy), 3, 2);
      }
      glowAt(glowTeal, X, Y - 20, 0.45, 1);
    } else if (s.k === 'fall') {
      ctx.fillStyle = 'rgba(150,225,200,0.5)'; ctx.fillRect(X - 3, Y - 44, 6, 44);
      ctx.fillStyle = '#f4efd8'; ctx.fillRect(X - 1, Y - 40, 3, 40); ctx.fillStyle = '#d6b45a'; ctx.fillRect(X - 5, Y - 44, 11, 3); ctx.fillRect(X - 1, Y - 50, 3, 6);
      glowAt(glowTeal, X, Y - 20, 0.4, 0.9);
    } else if (s.k === 'wave') {
      for (let i = 0; i < 9; i++) {
        const h = s.h * (0.55 + 0.45 * Math.sin(s.ph + i)), x = X - 9 + i * 2, a = 0.5 + 0.3 * Math.sin(s.ph * 0.7 + i);
        ctx.fillStyle = `rgba(150,225,200,${a})`; ctx.fillRect(x, Y - h, 2, h);
        ctx.fillStyle = 'rgba(230,255,245,0.6)'; ctx.fillRect(x, Y - h, 2, 2);
      }
      glowAt(glowTeal, X, Y - 10, 0.35, 1);
    }
  }
  function drawPlayer(cx, cy) {
    const V = p.V;
    if (p.invuln > 0 && !p.dashing && p.mode !== 'dead' && Math.floor(t * 16) % 2 === 0 && p.hurtT <= 0) { return; }
    const X = Math.round(p.x - cx), Y = Math.round(p.y - cy), o = BM.PSURF;
    BM.renderPlayer(surfP, V); surfP.flush();
    let src = surfP.cv;
    // rastros do dash astral
    if (trail.length) {
      const tc = BM.tintCanvas(surfP.cv, '#7fe0c0', tintTmp);
      trail.forEach((tr, i) => {
        ctx.globalAlpha = Math.max(0, 0.45 - (t - tr.t) * 2.4);
        ctx.save(); ctx.translate(Math.round(tr.x - cx), Math.round(tr.y - cy)); if (tr.f < 0) ctx.scale(-1, 1); ctx.drawImage(tc, -o.ox, -o.oy); ctx.restore();
      });
      ctx.globalAlpha = 1;
    }
    if (p.hurtT > 0.2) src = BM.tintCanvas(surfP.cv, '#ffffff', tintTmp);
    ctx.save(); ctx.translate(X, Y);
    if (p.mode === 'dead') { const k = Math.min(1, p.modeT / 0.7); ctx.rotate(-p.face * k * 1.45); ctx.translate(0, k * 6); }
    if (p.face < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = V.alpha === undefined ? 1 : V.alpha;
    ctx.drawImage(src, -o.ox, -o.oy);
    if (frenzy()) { const tc = BM.tintCanvas(surfP.cv, '#ff5a3a', tintTmp); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(t * 10); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(tc, -o.ox, -o.oy); ctx.globalCompositeOperation = 'source-over'; }
    if (!save.robe && p.mode !== 'dead') { const tc2 = BM.tintCanvas(surfP.cv, '#c0574a', tintTmp); ctx.globalAlpha = 0.42; ctx.drawImage(tc2, -o.ox, -o.oy); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function drawHUD() {
    // barra de vida (comprimento cresce com as contas)
    const mh = maxHp(), w = Math.round(30 + mh * 0.5), x = 6, y = 6;
    ctx.fillStyle = '#07080c'; ctx.fillRect(x - 1, y - 1, w + 2, 8);
    ctx.fillStyle = '#1d2128'; ctx.fillRect(x, y, w, 6);
    const fw = Math.round(w * BM.clamp(p.hp / mh, 0, 1)), fr = frenzy();
    ctx.fillStyle = fr ? '#a8322e' : '#2a6b64'; ctx.fillRect(x, y, fw, 6);
    ctx.fillStyle = fr ? '#e26046' : '#6fc9a6'; ctx.fillRect(x, y, fw, 3);
    ctx.fillStyle = fr ? '#ffd2b0' : '#d4fbee'; ctx.fillRect(x, y, fw, 1);
    ctx.fillStyle = '#a98a3a'; ctx.fillRect(x - 2, y - 2, w + 4, 1); ctx.fillRect(x - 2, y + 7, w + 4, 1); ctx.fillRect(x - 2, y - 1, 1, 8); ctx.fillRect(x + w + 1, y - 1, 1, 8);
    for (let i = 0; i < save.beads; i++) { ctx.fillStyle = '#6a3520'; ctx.fillRect(x + i * 5, y + 9, 4, 4); ctx.fillStyle = '#a05f38'; ctx.fillRect(x + i * 5, y + 9, 3, 3); }
    // essência
    const ey = y + (save.beads ? 16 : 10);
    ctx.fillStyle = '#8fdcc0'; ctx.fillRect(x + 2, ey, 2, 6); ctx.fillRect(x, ey + 2, 6, 2); ctx.fillStyle = '#d4fbee'; ctx.fillRect(x + 2, ey + 2, 2, 2);
    digits(save.essence, x + 9, ey + 1, '#d4fbee');
    // potes de cura
    for (let i = 0; i < save.flaskMax; i++) {
      const fx = x + 34 + i * 8, fy = ey - 1, on = i < save.flasks;
      ctx.fillStyle = '#07080c'; ctx.fillRect(fx - 1, fy - 1, 7, 9);
      ctx.fillStyle = on ? '#2a6b64' : '#1d2128'; ctx.fillRect(fx, fy + 2, 5, 5);
      if (on) { ctx.fillStyle = '#8fdcc0'; ctx.fillRect(fx + 1, fy + 3, 3, 3); }
      ctx.fillStyle = '#a98a3a'; ctx.fillRect(fx + 1, fy, 3, 2);
    }
    // dash pronto
    ctx.fillStyle = p.dashCd <= 0 ? '#6fc9a6' : '#2a2f38'; ctx.fillRect(x + w - 5, y + 9, 5, 2);
    // mini-mapa
    const ox = VW - 6 - 20 * 3, oy = 6;
    ctx.globalAlpha = 0.8;
    for (const id of BM.ROOM_ORDER) {
      const r = BM.ROOMS[id], vis = save.visited[id]; if (!vis) continue;
      vis.forEach(k => { const [i, j] = k.split(',').map(Number); ctx.fillStyle = id === room.id ? '#3b414c' : '#222730'; ctx.fillRect(ox + (r.map.x + i) * 3, oy + (r.map.y + j) * 3, 3, 3); ctx.fillStyle = '#727b87'; ctx.fillRect(ox + (r.map.x + i) * 3, oy + (r.map.y + j) * 3, 3, 1); });
    }
    const m = room.map, pi = BM.clamp(Math.floor(p.x / room.pw * m.w), 0, m.w - 1), pj = BM.clamp(Math.floor((p.y - 2) / room.ph * m.h), 0, m.h - 1);
    if (Math.floor(t * 3) % 2) { ctx.fillStyle = '#f2c86a'; ctx.fillRect(ox + (m.x + pi) * 3, oy + (m.y + pj) * 3, 3, 3); }
    ctx.globalAlpha = 1;
    { const m = enemies.find(q => q.t === 'mummy' && q.state !== 'emerge' && !(q.die > 0)); if (m && !boss) {
      const bw = 150, bx = Math.round((VW - bw) / 2), by = VH - 14, f = Math.round(bw * BM.clamp(m.hp / m.max, 0, 1));
      ctx.fillStyle = '#07080c'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = '#1d2128'; ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = m.p2 ? '#a8322e' : '#8f7f52'; ctx.fillRect(bx, by, f, 5); ctx.fillStyle = m.p2 ? '#e26a8a' : '#d8c9a0'; ctx.fillRect(bx, by, f, 2);
      ctx.fillStyle = '#a98a3a'; ctx.fillRect(bx - 2, by - 2, bw + 4, 1); ctx.fillRect(bx - 2, by + 6, bw + 4, 1);
    } }
    // barra do chefão
    if (boss && boss.state !== 'intro') {
      const bw = 240, bx = Math.round((VW - bw) / 2), by = VH - 14;
      ctx.fillStyle = '#07080c'; ctx.fillRect(bx - 1, by - 1, bw + 2, 7); ctx.fillStyle = '#1d2128'; ctx.fillRect(bx, by, bw, 5);
      const f = Math.round(bw * boss.hp / boss.max); ctx.fillStyle = boss.p2 ? '#a8322e' : '#a98a3a'; ctx.fillRect(bx, by, f, 5); ctx.fillStyle = boss.p2 ? '#e26a8a' : '#d6b45a'; ctx.fillRect(bx, by, f, 2);
      ctx.fillStyle = '#a98a3a'; ctx.fillRect(bx - 2, by - 2, bw + 4, 1); ctx.fillRect(bx - 2, by + 6, bw + 4, 1);
    }
  }

  /* ---------- laço principal ---------- */
  function frame(ts) {
    rafId = requestAnimationFrame(frame);
    if (!active || paused) { lastT = ts; return; }
    let dt = Math.max(0, Math.min(0.05, (ts - lastT) / 1000)); lastT = ts; acc += dt;
    let n = 0;
    while (acc >= 1 / 60 && n < 4) { step(1 / 60); acc -= 1 / 60; n++; }
    if (n === 4) acc = 0;
    render();
  }
  G.hold = function (on) { paused = !!on; BM.input.active = active && !paused; if (paused) BM.input.clearAll(); lastT = performance.now(); };
  G.isActive = () => active;
  G.needsIntro = () => !save.started;
  G.markStarted = function () { save.started = true; storeSave(); };
  G.setActive = function (on) {
    active = !!on && !document.hidden;
    BM.input.active = active && !paused;
    if (!active) { BM.input.clearAll(); if (BM.audio) BM.audio.suspend(); }
    else if (BM.audio) BM.audio.resume();
    lastT = performance.now();
  };
  G.setPaused = function (on) {
    paused = !!on; BM.input.active = active && !paused;
    if (paused) BM.input.clearAll();
    if (BM.audio) { if (paused) BM.audio.sfx('menu'); }
    lastT = performance.now();
  };
  G.isPaused = () => paused;
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (BM.audio) BM.audio.suspend(); BM.input.clearAll(); } else if (active && BM.audio) BM.audio.resume(); active = active && !document.hidden; });

  G.init = function (canvas, rootEl) {
    cv = canvas; root = rootEl; cv.width = VW; cv.height = VH;
    ctx = cv.getContext('2d', { alpha: false }); ctx.imageSmoothingEnabled = false;
    surfP = new BM.Surf(BM.PSURF.w, BM.PSURF.h); surfE = new BM.Surf(96, 96); surfB = new BM.Surf(BM.BOSS.w, BM.BOSS.h);
    tintTmp = document.createElement('canvas'); tintTmp.width = 256; tintTmp.height = 240;
    glowTeal = BM.makeGlow(40, [90, 220, 190], 0.5); glowGold = BM.makeGlow(32, [242, 200, 106], 0.55); glowRed = BM.makeGlow(40, [255, 70, 50], 0.5); glowTox = BM.makeGlow(36, [150, 190, 110], 0.55);
    vig = BM.makeVignette(); mistTex = BM.makeMist();
    loadSave();
    p = newPlayer(); p.hp = maxHp();
    const a = save.altar || { room: 'r1', x: 6 * T + 8, y: 14 * T };
    if (!save.started) loadRoom('r0', 14.5 * T, 14 * T, 1); else loadRoom(a.room === 'r6' ? 'r5' : a.room, a.x, a.y, 1);
    p.mode = 'rise'; p.modeT = 0;
    lastT = performance.now();
    rafId = requestAnimationFrame(frame);
    render();
  };
  G.newGame = function () { cine = null; fog = 0; fogT = 0; lock = false; boss = null; if (U().cine) U().cine(false); G.resetSave(); layers = {}; p = newPlayer(); loadRoom('r0', 14.5 * T, 14 * T, 1); p.mode = 'rise'; p.modeT = 0; save.started = false; if (U().death) U().death(false); if (BM.intro) BM.intro.start(false); };
  G.debug = { get p() { return p; }, get boss() { return boss; }, get enemies() { return enemies; }, get room() { return room; }, get save() { return save; }, loadRoom, startBoss, step, render, hurtPlayer, set timeScale(v) { timeScale = v; }, get door() { return door; }, mumAtk: a => { const e = enemies.find(q => q.t === 'mummy'); if (e) { e.state = 'chase'; mummyPick(e, 100, a); } }, get zones() { return zones; }, goto: (id, x, y) => loadRoom(id, x * T, y * T, 1), collect, items: () => items, proj: () => proj, get cam() { return cam; }, get ironCine() { return ironCine; }, get leverHits() { return leverHits; } };
  G.drawMap = function (canvas) {
    const g = canvas.getContext('2d'), cs = Math.floor(Math.min(canvas.width / 21, canvas.height / 9));
    g.clearRect(0, 0, canvas.width, canvas.height);
    const ox = 4 + 3 * cs, oy = 6;
    for (const id of BM.ROOM_ORDER) {
      const r = BM.ROOMS[id], vis = save.visited[id]; if (!vis) continue;
      const set = new Set(vis);
      vis.forEach(k => {
        const [i, j] = k.split(',').map(Number), X = ox + (r.map.x + i) * cs, Y = oy + (r.map.y + j) * cs;
        g.fillStyle = id === room.id ? '#3b414c' : '#2a2f38'; g.fillRect(X, Y, cs, cs);
        g.fillStyle = '#727b87';
        if (!set.has((i - 1) + ',' + j)) g.fillRect(X, Y, 2, cs);
        if (!set.has((i + 1) + ',' + j)) g.fillRect(X + cs - 2, Y, 2, cs);
        if (!set.has(i + ',' + (j - 1))) g.fillRect(X, Y, cs, 2);
        if (!set.has(i + ',' + (j + 1))) g.fillRect(X, Y + cs - 2, cs, 2);
      });
      (r.altars || []).forEach(a => { const i = Math.floor(a.x * T / r.pw * r.map.w), j = Math.floor((a.y * T - 2) / r.ph * r.map.h); if (set.has(i + ',' + j)) { g.fillStyle = '#f2c86a'; g.beginPath(); g.arc(ox + (r.map.x + i) * cs + cs / 2, oy + (r.map.y + j) * cs + cs / 2, cs * 0.22, 0, 6.3); g.fill(); } });
      r.exits.forEach(e => { const j = Math.floor(((e.y0 + e.y1) / 2 * T) / r.ph * r.map.h), i = e.side === 'L' ? 0 : r.map.w - 1; if (set.has(i + ',' + j)) { g.fillStyle = '#6fc9a6'; const X = ox + (r.map.x + i) * cs, Y = oy + (r.map.y + j) * cs + cs * 0.3; g.fillRect(e.side === 'L' ? X - 1 : X + cs - 2, Y, 3, cs * 0.4); } });
    }
    const m = room.map, pi = BM.clamp(Math.floor(p.x / room.pw * m.w), 0, m.w - 1), pj = BM.clamp(Math.floor((p.y - 2) / room.ph * m.h), 0, m.h - 1);
    g.fillStyle = (Math.floor(performance.now() / 350) % 2) ? '#f2c86a' : '#fff1b0'; g.fillRect(ox + (m.x + pi) * cs + cs * 0.25, oy + (m.y + pj) * cs + cs * 0.25, cs * 0.5, cs * 0.5);
  };
  G.stats = () => ({ deaths: save.deaths, playMs: save.playMs, hits: save.hits, beads: save.beads, essence: save.essence, memories: save.memories.length, frags: save.frags.length, bossDown: save.bossDown });
})();
