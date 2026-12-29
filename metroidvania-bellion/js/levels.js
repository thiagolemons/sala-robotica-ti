/* Metroidvania Bellion — Cidade Morta: salas (construídas por código, em tiles de 16px)
   Tiles: 0 vazio · 1 pedra · 2 grade de névoa (atravessável só no dash) · 3 espinhos · 4 selo do chefão · 5 porta de ferro */
(function () {
  const BM = window.BM, T = BM.T;
  class Room {
    constructor(id, name, w, h, map) {
      this.id = id; this.name = name; this.w = w; this.h = h; this.map = map;
      this.t = new Uint8Array(w * h);
      this.ents = []; this.items = []; this.exits = []; this.entries = {}; this.altars = []; this.notes = [];
      this.pw = w * T; this.ph = h * T;
    }
    at(x, y) { if (x < 0 || x >= this.w) return 1; if (y < 0) return 1; if (y >= this.h) return 1; return this.t[y * this.w + x]; }
    set(x, y, v) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.t[y * this.w + x] = v; }
    fill(x0, y0, x1, y1, v) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, v); }
    /* moldura: paredes de 2, teto de `ceil`, piso a partir de `floor` */
    frame(floor, ceil) {
      this.fill(0, 0, this.w - 1, this.h - 1, 1);
      this.fill(2, ceil, this.w - 3, floor - 1, 0);
    }
    plat(x, top, len, thick = 2) { this.fill(x, top, x + len - 1, top + thick - 1, 1); }
    door(side, y0, y1, to, entry) {
      const x0 = side === 'L' ? 0 : this.w - 2, x1 = side === 'L' ? 1 : this.w - 1;
      this.fill(x0, y0, x1, y1, 0);
      this.exits.push({ side, y0, y1, to, entry });
    }
    enemy(t, x, y, o) { this.ents.push(Object.assign({ t, x, y }, o || {})); }
    item(t, x, y, o) { this.items.push(Object.assign({ t, x, y }, o || {})); }
    altar(x, floorRow) { this.altars.push({ x, y: floorRow }); }
    note(id, x0, x1, text, once = true) { this.notes.push({ id, x0, x1, text }); }
    solid(x, y) { const v = this.at(x, y); return v === 1 || v === 4 || v === 5; }
  }

  const R = {};

  /* ---------- 0. Cripta do Despertar (antes do Portão do Lamento) ---------- */
  (function () {
    const r = new Room('r0', 'Cripta do Despertar', 56, 18, { x: -3, y: 6, w: 3, h: 2 });
    r.frame(14, 3);
    r.fill(2, 3, 20, 5, 1);                    // teto baixo na câmara do túmulo
    r.fill(21, 3, 22, 13, 1);                  // porta de pedra (as fileiras 9..13 são abertas ao empurrar)
    r.door('R', 8, 13, 'r1', 'L');
    r.entries.R = { x: 53 * T, y: 14 * T };
    r.entries.L = { x: 14.5 * T, y: 14 * T };
    r.altar(30, 14);                           // a estátua é o primeiro altar
    r.item('flasks', 36.9, 12.5, { id: 'flasks', name: 'Potes de Cura' });
    r.item('robe', 38.4, 12.5, { id: 'robe', name: 'Túnica do Bellion' });
    r.enemy('mummy', 47.5, 14);
    r.note('n_tomb', 3, 19, 'tomb');
    r.fog = 1;
    R.r0 = r;
  })();

  /* ---------- 1. Portão do Lamento ---------- */
  (function () {
    const r = new Room('r1', 'Portão do Lamento', 64, 18, { x: 0, y: 6, w: 4, h: 2 });
    r.frame(14, 3);
    r.door('R', 8, 13, 'r2', 'L');
    r.door('L', 8, 13, 'r0', 'R');
    r.plat(14, 11, 6);                         // plataforma baixa
    r.fill(23, 14, 25, 14, 3);                 // espinhos no chão
    r.fill(27, 12, 29, 13, 1); r.fill(30, 13, 32, 13, 1);   // entulho em degraus
    r.fill(34, 12, 38, 13, 1);                 // bloco
    r.plat(40, 9, 7);                          // plataforma alta (conta)
    r.fill(50, 3, 50, 13, 2);                  // grade de névoa — o dash astral
    r.entries.L = { x: 6 * T + 8, y: 14 * T };
    r.entries.R = { x: 61 * T, y: 14 * T };
    r.altar(6, 14);
    r.enemy('soul', 11, 14, { pa: 8, pb: 13 });
    r.enemy('spirit', 41, 7);
    r.enemy('soul', 46, 14, { pa: 43, pb: 49 });
    r.enemy('spirit', 57, 9);
    [[16, 13], [17, 10], [31, 12], [36, 11], [43, 8], [45, 8], [47, 13], [54, 13], [56, 13], [60, 12]].forEach(p => r.item('essence', p[0], p[1] - 0.3, { v: 3 }));
    r.item('bead', 44, 7.6, { id: 'bead1' });
    r.item('frag', 58, 13, { id: 'frag1' });
    r.note('n_start', 3, 12, 'rise');
    r.note('n_gate', 40, 49, 'gate');
    R.r1 = r;
  })();

  /* ---------- 2. Nave Desabada (vertical) ---------- */
  (function () {
    const r = new Room('r2', 'Nave Desabada', 36, 36, { x: 4, y: 2, w: 2, h: 6 });
    r.frame(32, 2);
    r.door('L', 26, 31, 'r1', 'R');
    r.door('R', 4, 9, 'r3', 'L');
    r.fill(14, 32, 24, 32, 3);                // espinhos no fundo
    r.plat(4, 29, 8); r.plat(15, 26, 8); r.plat(5, 23, 8); r.plat(17, 20, 8);
    r.plat(8, 17, 8); r.plat(16, 14, 7); r.plat(24, 12, 6); r.plat(28, 10, 6);
    r.entries.L = { x: 4 * T, y: 32 * T };
    r.entries.R = { x: 32 * T, y: 10 * T };
    r.enemy('spirit', 14, 24); r.enemy('spirit', 24, 17); r.enemy('soul', 20, 20, { pa: 17, pb: 24 });
    r.enemy('spirit', 12, 13);
    [[7, 28], [18, 25], [9, 22], [20, 19], [13, 16], [19, 13], [26, 11], [31, 9]].forEach(p => r.item('essence', p[0], p[1] - 0.3, { v: 4 }));
    r.item('relic', 11, 16.3, { id: 'urso', name: 'Medalhão do Urso' });
    r.item('bead', 26, 11.4, { id: 'bead2' });
    r.note('n_nave', 3, 14, 'nave');
    R.r2 = r;
  })();

  /* ---------- 3. Claustro dos Sinos ---------- */
  (function () {
    const r = new Room('r3', 'Claustro dos Sinos', 64, 20, { x: 6, y: 2, w: 4, h: 2 });
    r.frame(14, 3);
    r.door('L', 8, 13, 'r2', 'R');
    r.door('R', 8, 13, 'r4', 'L');
    r.fill(2, 14, 61, 19, 1);
    r.fill(50, 3, 58, 9, 1);                  // massa de pedra com câmara secreta
    r.fill(51, 4, 57, 7, 0);                  // câmara
    r.fill(50, 4, 50, 7, 2);                  // grade da câmara
    r.fill(32, 12, 36, 13, 1); r.fill(37, 10, 41, 11, 1);   // degraus
    r.plat(43, 8, 7);                          // galeria até a grade
    r.plat(12, 11, 6);
    r.entries.L = { x: 5 * T, y: 14 * T };
    r.entries.R = { x: 60 * T, y: 14 * T };
    // porta alta, lacrada: leva à Toca do Pesadelo (r7), que só será aberta no futuro
    r.door('R', 3, 6, 'r7', 'L');
    r.fill(59, 7, 61, 8, 1);
    r.fill(62, 3, 63, 6, 4);
    r.entries.U = { x: 60 * T, y: 7 * T };
    r.altar(26, 14);
    r.enemy('soul', 22, 14, { pa: 19, pb: 25 });
    r.enemy('spirit', 22, 9); r.enemy('spirit', 46, 5); r.enemy('soul', 56, 14, { pa: 52, pb: 60 });
    [[14, 10], [16, 10], [34, 11], [39, 9], [45, 7], [47, 7], [53, 6], [55, 6]].forEach(p => r.item('essence', p[0], p[1] - 0.3, { v: 3 }));
    r.item('relic', 55, 7.4, { id: 'sino', name: 'Sino Rachado' });
    r.item('bead', 44, 7.6, { id: 'bead3' });
    r.note('n_claustro', 3, 20, 'claustro');
    R.r3 = r;
  })();

  /* ---------- 4. Ossuário Cinzento ---------- */
  (function () {
    const r = new Room('r4', 'Ossuário Cinzento', 56, 24, { x: 10, y: 2, w: 4, h: 3 });
    r.frame(21, 3);
    r.fill(2, 14, 13, 14, 0);
    // pedra do chão e plataformas
    r.fill(2, 14, 13, 23, 1);                  // beirada de entrada (topo = 14)
    r.fill(14, 21, 45, 23, 1); r.fill(14, 21, 45, 21, 3);   // fosso com espinhos
    r.fill(46, 15, 53, 23, 1);                 // chão de chegada (topo = 15)
    r.plat(16, 17, 4); r.plat(23, 15, 5); r.plat(31, 17, 4); r.plat(37, 14, 4);
    r.fill(50, 3, 50, 14, 2);
    r.door('L', 8, 13, 'r3', 'R');
    r.door('R', 9, 14, 'r5', 'L');
    r.entries.L = { x: 5 * T, y: 14 * T };
    r.entries.R = { x: 52 * T, y: 15 * T };
    r.enemy('soul', 8, 14, { pa: 4, pb: 12 }); r.enemy('spirit', 21, 11); r.enemy('spirit', 34, 10);
    r.enemy('soul', 47, 15, { pa: 46, pb: 49 });
    [[17.5, 16], [25, 14], [33, 16], [38.5, 13], [40.5, 13], [48, 14]].forEach(p => r.item('essence', p[0], p[1] - 0.3, { v: 4 }));
    r.item('bead', 25.5, 13.5, { id: 'bead4' });
    r.item('frag', 52, 14, { id: 'frag2' });
    r.item('relic', 38.5, 12.4, { id: 'rosario', name: 'Rosário de Cinzas' });
    r.note('n_osso', 3, 12, 'osso');
    R.r4 = r;
  })();

  /* ---------- 5. Antecâmara da Memória ---------- */
  (function () {
    const r = new Room('r5', 'Antecâmara da Memória', 40, 18, { x: 14, y: 3, w: 3, h: 2 });
    r.frame(14, 3);
    r.door('L', 8, 13, 'r4', 'R');
    r.door('R', 6, 13, 'r6', 'L');
    r.plat(15, 11, 6);
    r.plat(21, 8, 5);                          // galeria da alavanca (subir: chão -> plat 15,11 -> esta)
    r.plat(28, 11, 4);                         // degrau de descida até a porta
    r.fill(34, 3, 35, 5, 1);                   // pedra sobre a porta (sem passar por cima)
    r.fill(34, 6, 35, 13, 5);                  // PORTA DE FERRO: só abre girando a alavanca da galeria
    r.lever = { x: 23.5, y: 8 };               // alavanca emperrada (em tiles; y = topo da plataforma)
    r.ironDoor = { x0: 34, x1: 35, y0: 6, y1: 13 };
    r.entries.L = { x: 4 * T, y: 14 * T };
    r.entries.R = { x: 37 * T, y: 14 * T };
    r.altar(8, 14);
    r.enemy('soul', 24, 14, { pa: 22, pb: 28 }); r.enemy('spirit', 30, 8);
    [[17, 10], [19, 10], [26, 13], [28, 13]].forEach(p => r.item('essence', p[0], p[1] - 0.3, { v: 5 }));
    r.item('bead', 18, 9.6, { id: 'bead5' });
    r.note('n_antec', 3, 14, 'antec');
    R.r5 = r;
  })();

  /* ---------- 6. Câmara da Primeira Memória (chefão) ---------- */
  (function () {
    const r = new Room('r6', 'Câmara da Primeira Memória', 44, 22, { x: 17, y: 2, w: 3, h: 3 });
    r.frame(17, 3);
    r.door('L', 11, 16, 'r5', 'R');
    r.fill(12, 14, 13, 16, 1); r.fill(14, 12, 15, 16, 1); r.plat(16, 10, 5, 1);   // escada esquerda: cada degrau sobe no máximo 2 blocos
    r.fill(38, 14, 39, 16, 1); r.fill(36, 12, 37, 16, 1); r.plat(31, 10, 5, 1);   // escada direita
    r.entries.L = { x: 4 * T, y: 17 * T };
    r.boss = { x: 30, y: 17 };
    r.note('n_boss', 3, 10, 'boss');
    R.r6 = r;
  })();

  /* bolsões baixos (menos de 3 blocos de altura livre) viram pedra maciça: o Bellion tem 2,75 blocos e ficaria preso */
  Object.keys(R).forEach(id => {
    const r = R[id], S = (x, y) => { const v = r.at(x, y); return v === 1 || v === 4 || v === 2; };
    const fills = [];
    for (let x = 2; x < r.w - 2; x++) for (let y = 1; y < r.h - 1; y++) {
      if (!S(x, y) && S(x, y + 1)) { let h = 0; while (y - h > 0 && !S(x, y - h)) h++; if (h < 3 && y - h > 0 && r.at(x, y - h) === 1) for (let k = 0; k < h; k++) fills.push([x, y - k]); }
    }
    fills.forEach(f => r.set(f[0], f[1], 1));
  });

  BM.ROOMS = R;
  /* ---------- 7. Toca do Pesadelo (vazia; reservada para o futuro) ---------- */
  (function () {
    const r = new Room('r7', 'Toca do Pesadelo', 32, 18, { x: 10, y: 0, w: 3, h: 2 });
    r.frame(15, 3);
    r.door('L', 9, 14, 'r3', 'U');
    r.entries.L = { x: 5 * T, y: 15 * T };
    R.r7 = r;
  })();

  BM.ROOM_ORDER = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r0'];
})();
