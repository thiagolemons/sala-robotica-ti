/* Metroidvania Bellion — inimigos e chefão (pixel art por código, articulados) */
(function () {
  const BM = window.BM, C = BM.col, D = BM.dir;
  const OL = C('#05060b');

  /* ---------- Espírito Corrompido (flutua) ---------- */
  BM.SPIRIT = { w: 96, h: 96, ox: 48, oy: 46 };
  const spPal = { body: [BM.rgba(28, 38, 58, 215), BM.rgba(96, 118, 150, 225), BM.rgba(168, 192, 216, 235)], hood: [BM.rgba(8, 10, 20, 240), BM.rgba(30, 38, 62, 240), BM.rgba(62, 78, 112, 240)], arm: [BM.rgba(40, 58, 80, 230), BM.rgba(120, 150, 170, 235), BM.rgba(190, 222, 226, 240)] };
  BM.renderSpirit = function (s, E) {
    s.clear();
    const O = BM.SPIRIT, X = O.ox, Y = O.oy, t = E.t, lean = E.lean || 0, wu = E.wind || 0, k = E.k || 0;
    const dissolve = E.die || 0;
    const cap = (a, b, c, d, r1, r2) => BM.capsule(a + X, b + Y, c + X, d + Y, r1, r2);
    const ell = (a, b, rx, ry) => BM.ellipse(a + X, b + Y, rx, ry);
    // cauda ondulante
    const L = [], R = [];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6, w = 8.5 * (1 - u * 0.92) + 0.6, sx = Math.sin(t * 3.2 + i * 0.85) * (1.5 + i * 1.5) - lean * 0.25 * i;
      const y = 6 + i * 4.4;
      L.push([sx - w + X, y + Y]); R.push([sx + w + X, y + Y]);
    }
    const tail = BM.polygon([...L, ...R.reverse()]);
    const ragged = (x, y, c, dk, md, lt) => ((x * 7 + y * 3) % 11 === 0 && c === md) ? dk : (((x + y) % 17 === 0 && c === md) ? lt : 0);
    const shaped = (sh, pal, ol, fn) => BM.shape(s, sh, pal, ol, fn);
    // braço de trás
    const sh0 = [-5, -12], sh1 = [5, -12];
    const armPose = (n) => {
      // n=0 trás, 1 frente. Ângulos 0=baixo, +frente
      let a = n ? 38 + Math.sin(t * 2.6) * 6 : 20 + Math.sin(t * 2.6 + 1) * 6, e = 40;
      if (E.mode === 'wind') { a = n ? -150 + 30 * (1 - wu) : -135; e = 20; }
      if (E.mode === 'strike') { a = n ? 96 : 80; e = 10; }
      if (E.mode === 'hurt') { a = n ? -40 : -20; e = 20; }
      return [a, e];
    };
    const drawArm = (n) => {
      const sh = n ? sh1 : sh0, [a, e] = armPose(n);
      const el = [sh[0] + D(a, 9)[0], sh[1] + D(a, 9)[1]], wr = [el[0] + D(a + e, 9)[0], el[1] + D(a + e, 9)[1]];
      shaped(cap(sh[0], sh[1], el[0], el[1], 2.2, 1.9), spPal.arm, OL);
      shaped(cap(el[0], el[1], wr[0], wr[1], 1.9, 1.3), spPal.arm, OL);
      // garra
      for (let i = -1; i <= 1; i++) {
        const ang = a + e + i * 24, tip = [wr[0] + D(ang, 6.5)[0], wr[1] + D(ang, 6.5)[1]];
        shaped(cap(wr[0], wr[1], tip[0], tip[1], 1.2, 0.35), [C('#5a2a3e'), C('#c9d6a8'), C('#f2ffd0')], null);
      }
    };
    drawArm(0);
    shaped(tail, spPal.body, OL, ragged);
    // corpo/capa
    shaped(ell(lean * 0.2, -6, 8.4, 11), spPal.body, OL, ragged);
    // capuz
    shaped(ell(lean * 0.4 + 1, -18, 7.6, 8), spPal.hood, OL);
    shaped(ell(lean * 0.5 + 3, -17.5, 4.8, 5.4), [C('#020206'), C('#05060c'), C('#0b0d18')], null);
    // olhos
    const gx = Math.round(X + lean * 0.5 + 3.6), gy = Math.round(Y - 18.4);
    const eyeC = wu > 0.3 ? C('#ff6a4a') : C('#cfff7a');
    s.set(gx, gy, eyeC); s.set(gx + 1, gy, eyeC); s.set(gx - 3, gy + 1, eyeC); s.set(gx - 2, gy + 1, eyeC);
    s.set(gx, gy - 1, BM.rgba(255, 255, 160, 120)); s.set(gx - 3, gy, BM.rgba(255, 255, 160, 120));
    // veias da corrupção
    const rr = BM.rng(7);
    for (let i = 0; i < 10; i++) { const vx = X + (rr() - 0.5) * 12, vy = Y - 12 + rr() * 22; s.set(vx, vy, C('#4a2f6a')); s.set(vx + 1, vy + 1, C('#6a3f8a')); }
    drawArm(1);
    if (dissolve > 0) {
      // dissolve: remove pixels aleatoriamente de baixo para cima
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = y * s.w + x; if (!(s.u[i] >>> 24)) continue;
        const thr = dissolve * 1.25 - (y / s.h) * 0.25;
        if (BM.hash(x, y, 3) < thr) s.u[i] = 0;
      }
    }
  };

  /* ---------- Alma Penada (anda) ---------- */
  BM.SOUL = { w: 96, h: 96, ox: 48, oy: 90 };
  const soPal = { rag: [C('#1d2029'), C('#454c5a'), C('#7a8394')], skin: [C('#6e7a80'), C('#a3b0b3'), C('#d2dcdb')], hair: [C('#3c424d'), C('#6c7583'), C('#a0a9b6')], chain: [C('#2a2a2a'), C('#6a6a66'), C('#a8a79a')] };
  BM.renderSoul = function (s, E) {
    s.clear();
    const O = BM.SOUL, X = O.ox, Y = O.oy, t = E.t, ph = E.phase || 0, wu = E.wind || 0;
    const cap = (a, b, c, d, r1, r2) => BM.capsule(a + X, b + Y, c + X, d + Y, r1, r2);
    const ell = (a, b, rx, ry) => BM.ellipse(a + X, b + Y, rx, ry);
    const poly = (p) => BM.polygon(p.map(q => [q[0] + X, q[1] + Y]));
    let lean = 30 + Math.sin(t * 1.8) * 2, bob = 0;
    let aR = [-4, 25], aL = [10, 20];                        // [ombro, cotovelo] ângulos
    if (E.mode === 'walk') { lean = 32; bob = Math.abs(Math.sin(ph)) * 1.2; }
    if (E.mode === 'wind') { lean = -10 + 8 * wu; aR = [-165, 10]; aL = [-60, 30]; }
    if (E.mode === 'strike') { lean = 46; aR = [95, 4]; aL = [60, 10]; }
    if (E.mode === 'hurt') { lean = -6; aR = [-60, 20]; aL = [-30, 20]; }
    let kneel = 0;
    if (E.mode === 'die') { kneel = BM.clamp(E.die * 3, 0, 1); lean = 30 + 25 * kneel; }
    const hip = [0, -22 + kneel * 12 - bob];
    // pernas curtas
    const lg = (n) => {
      const a = E.mode === 'walk' ? 24 * Math.sin(ph + (n ? Math.PI : 0)) : 4 * (n ? 1 : -1);
      const kn = [hip[0] + D(a, 9)[0], hip[1] + D(a, 9)[1]], an = [kn[0] + D(a - (E.mode === 'walk' ? 20 * Math.max(0, Math.cos(ph + (n ? Math.PI : 0))) : 6), 9)[0], kn[1] + D(a, 9)[1]];
      return [kn, an];
    };
    const [kB, aB] = lg(0), [kF, aF] = lg(1);
    const lo = Math.max(aB[1], aF[1]);
    const shiftY = (-1 - lo) * (kneel < 1 ? 1 : 0); hip[1] += shiftY;
    for (const q of [kB, aB, kF, aF]) q[1] += shiftY;
    const tl = BM.rad(lean), neck = [hip[0] + Math.sin(tl) * 14, hip[1] - Math.cos(tl) * 14];
    const head = [neck[0] + Math.sin(tl) * 4 + 3, neck[1] - Math.cos(tl) * 2 + 2];
    const sh = [neck[0] + 1, neck[1] + 3];
    const arm = (a, n) => {
      const el = [sh[0] + D(a[0], 10)[0], sh[1] + D(a[0], 10)[1]], wr = [el[0] + D(a[0] + a[1], 11)[0], el[1] + D(a[0] + a[1], 11)[1]];
      BM.shape(s, cap(sh[0], sh[1], el[0], el[1], 1.8, 1.5), soPal.skin, OL);
      BM.shape(s, cap(el[0], el[1], wr[0], wr[1], 1.5, 1.2), soPal.skin, OL);
      // mão com garras longas
      for (let i = -1; i <= 1; i++) {
        const ang = a[0] + a[1] + i * 20, tip = [wr[0] + D(ang, 5.5)[0], wr[1] + D(ang, 5.5)[1]];
        BM.shape(s, cap(wr[0], wr[1], tip[0], tip[1], 1.0, 0.3), soPal.skin, null);
      }
      // algema/corrente
      BM.shape(s, ell(wr[0] - D(a[0] + a[1], 1)[0], wr[1] - D(a[0] + a[1], 1)[1], 1.9, 1.9), soPal.chain, OL);
      if (!n) { const cy = wr[1] + 5 + Math.sin(t * 3) * 1; BM.shape(s, cap(wr[0], wr[1], wr[0] - 1, cy + 4, 0.9, 0.9), soPal.chain, null); }
      return wr;
    };
    arm(aL, 0);
    BM.shape(s, cap(hip[0], hip[1], kB[0], kB[1], 3, 2.2), soPal.rag, OL); BM.shape(s, cap(kB[0], kB[1], aB[0], aB[1], 2.2, 1.7), soPal.skin, OL);
    BM.shape(s, cap(hip[0], hip[1], kF[0], kF[1], 3.2, 2.4), soPal.rag, OL); BM.shape(s, cap(kF[0], kF[1], aF[0], aF[1], 2.3, 1.8), soPal.skin, OL);
    // tronco curvado + trapos
    BM.shape(s, poly([[hip[0] - 5.5, hip[1]], [hip[0] + 5.5, hip[1]], [neck[0] + 5.5, neck[1] + 3], [neck[0] - 5, neck[1] + 2]]), soPal.rag, OL, (x, y, c, dk, md) => (c === md && (x * 5 + y * 2) % 9 === 0) ? dk : 0);
    const hem = Math.min(hip[1] + 14, -5);
    const sw = Math.sin(t * 2.4) * 1.5;
    BM.shape(s, poly([[hip[0] - 6, hip[1] - 1], [hip[0] + 6, hip[1] - 1], [hip[0] + 8 + sw, hem + 1], [hip[0] + 4, hem - 2], [hip[0] + 1, hem + 3], [hip[0] - 3, hem - 1], [hip[0] - 6 - sw, hem + 2]]), soPal.rag, OL, (x, y, c, dk, md) => (c === md && (x * 3 + y * 5) % 10 === 0) ? dk : 0);
    // cabeça baixa com cabelo longo cobrindo o rosto
    BM.shape(s, ell(head[0], head[1], 4.6, 5.2), soPal.skin, OL);
    const hairSw = Math.sin(t * 1.7) * 1.2;
    BM.shape(s, poly([[head[0] - 5.4, head[1] - 4], [head[0] + 1, head[1] - 6.4], [head[0] + 5.2, head[1] - 3], [head[0] + 5.4, head[1] + 4 + hairSw], [head[0] + 3, head[1] + 13 + hairSw], [head[0] + 0.5, head[1] + 7], [head[0] - 2, head[1] + 14], [head[0] - 4, head[1] + 7], [head[0] - 6, head[1] + 2]]), soPal.hair, OL);
    const ex = Math.round(head[0] + 3 + X), ey = Math.round(head[1] + 0.5 + Y);
    const eye = wu > 0.3 ? C('#ff6a4a') : C('#d8ff8a');
    s.set(ex, ey, eye); s.set(ex + 1, ey, eye); s.set(ex - 3, ey, eye); s.set(ex - 2, ey, eye);
    arm(aR, 1);
    if (E.die > 0) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = y * s.w + x; if (!(s.u[i] >>> 24)) continue;
        if (BM.hash(x, y, 5) < E.die * 1.2 - (y / s.h) * 0.2) s.u[i] = 0;
      }
    }
  };

  /* ---------- A Primeira Memória (chefão) — véu cremoso coberto de olhos, coroa de espinhos dourada ---------- */
  BM.BOSS = { w: 256, h: 240, ox: 128, oy: 156 };
  const EYES = [[-6, -92, 1.7], [4, -86, 1.3], [8, -96, 1.2], [-2, -74, 2.4], [-12, -60, 1.4], [10, -58, 1.5], [2, -44, 1.6], [-8, -34, 1.5], [9, -30, 1.7], [-3, -20, 1.4], [6, -12, 1.5], [-10, -8, 1.3], [1, 0, 1.7], [-6, 12, 1.4], [8, 16, 1.4], [-2, 28, 1.5], [-12, 34, 1.2], [6, 40, 1.3], [-4, 52, 1.2], [3, 62, 1.1]];
  const WEYES = [[-30, -80, 1.8], [-38, -58, 1.6], [-30, -42, 1.7], [-44, -30, 1.4], [-36, -14, 1.5], [-50, -70, 1.3]];
  BM.renderBoss = function (s, B) {
    s.clear();
    const O = BM.BOSS, X = O.ox, Y = O.oy, t = B.t, p2 = B.p2 ? 1 : 0;
    const cap = (a, b, c, d, r1, r2) => BM.capsule(a + X, b + Y, c + X, d + Y, r1, r2);
    const ell = (a, b, rx, ry) => BM.ellipse(a + X, b + Y, rx, ry);
    const poly = (p) => BM.polygon(p.map(q => [q[0] + X, q[1] + Y]));
    const glow = p2 ? [236, 90, 90] : [120, 226, 200], glowC = BM.rgba(glow[0], glow[1], glow[2], 255);
    const cream = [BM.rgba(96, 88, 70, 245), BM.rgba(190, 180, 152, 245), BM.rgba(240, 234, 210, 250)];
    const gold = [BM.rgba(74, 52, 16, 255), BM.rgba(168, 130, 44, 255), BM.rgba(236, 204, 96, 255)];
    const lean = B.lean || 0, tele = B.tele || 0, mouth = B.mouth || 0, hd = B.head || 0;
    const bob = Math.sin(t * 1.7) * 2.4;
    const wv = (i, sp) => Math.sin(t * (sp || 2.4) + i * 0.8);
    const kn = B.kneel || 0;
    const waist = [lean * 0.12, -6 + bob + kn * 20], chest = [lean * 0.4 + kn * 3, -36 + bob + kn * 24], neck = [lean * 0.55 + 1 + kn * 7, -50 + bob + kn * 28], head = [lean * 0.7 + 4 + hd * 0.2 + kn * 11, -66 + bob + kn * 34];
    // textura de cera derretida: buracos escuros e veios verticais
    const wax = (x, y, c, dk, md, lt) => {
      const h = BM.hash(x, y, 5);
      if (c === md && h < 0.07) return dk;
      if (c === md && (x * 7 + (y >> 2) * 3) % 11 === 0) return lt;
      if (c === lt && h < 0.12) return md;
      return 0;
    };
    // ---- asa/véu rasgado enorme (atrás) ----
    const wing = [], sw = wv(0, 1.4) * 3;
    const wp = [[-6, -34], [-16, -70], [-30, -104], [-50, -128 + sw], [-62, -134 + sw], [-56, -118], [-52, -92], [-48, -70], [-54, -48], [-46, -26], [-50, 0], [-40, 22], [-44, 50], [-32, 40], [-28, 62], [-20, 36], [-14, 18], [-8, 0]];
    wp.forEach((q, i) => wing.push([q[0] + lean * 0.3 * Math.min(1, i / 8) + (i > 4 ? wv(i, 1.9) * 1.6 : 0), q[1] + bob * 0.5]));
    BM.shape(s, poly(wing.map(q => [q[0] + chest[0] * 0.2, q[1] + 6])), cream, OL, wax);
    // tiras pendentes da asa
    for (let i = 0; i < 5; i++) {
      const bx = -54 + i * 8 + wv(i, 1.6) * 1.5, by = -12 + (i % 2) * 8;
      BM.shape(s, cap(bx, by, bx + wv(i + 2) * 3, by + 14 + (i % 3) * 6, 1.4, 0.4), cream, OL);
    }
    // ---- braço de trás (garra) ----
    const arm = (n) => {
      const sh = [chest[0] + (n ? 7 : -8), chest[1] + 2];
      let a = n ? 34 : 18, e = 30;
      if (B.arm !== undefined && n) { a = B.arm; e = B.armE !== undefined ? B.armE : 20; }
      if (B.armB !== undefined && !n) { a = B.armB; e = B.armBE !== undefined ? B.armBE : 20; }
      if (B.mode === 'idle') { a += Math.sin(t * 2 + n) * 5; }
      const el = [sh[0] + D(a, 24)[0], sh[1] + D(a, 24)[1]], wr = [el[0] + D(a + e, 26)[0], el[1] + D(a + e, 26)[1]];
      BM.shape(s, cap(sh[0], sh[1], el[0], el[1], 3.6, 2.8), cream, OL, wax);
      BM.shape(s, cap(el[0], el[1], wr[0], wr[1], 2.8, 2.0), cream, OL, wax);
      return { x: wr[0], y: wr[1], rot: a + e - 90, curl: B.curl !== undefined ? B.curl : 0.35 + 0.1 * Math.sin(t * 3 + n), sc: 1.9, tint: [150, 140, 110], tintM: [214, 204, 170], tintL: [246, 240, 214] };
    };
    const hB = arm(0);
    // ---- corpo: manto longo e derretido ----
    const Lf = [], Rt = [];
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const u = i / N, w = 17 + 13 * Math.sin(Math.min(1, u * 1.6) * 1.7) * (1 - u * 0.55) - u * 8, sx = wv(i) * (1.2 + i * 1.6) - lean * 0.5 * u - (B.trail || 0) * u;
      const y = chest[1] - 8 + u * 112 + (i % 2 ? 6 : 0);
      Lf.push([sx - w, y]); Rt.push([sx + w, y]);
    }
    BM.shape(s, poly([...Lf, ...Rt.reverse()]), cream, OL, wax);
    // franjas derretidas do manto
    for (let i = 0; i < 9; i++) {
      const bx = -21 + i * 5.2 + wv(i, 1.2) * 1.2, by = 46 + (i % 3) * 8, len = 12 + ((i * 7) % 5) * 4;
      BM.shape(s, cap(bx, by, bx + wv(i + 1) * 2.5, by + len, 1.5, 0.5), cream, OL);
    }
    // ---- ombros/tronco ----
    BM.shape(s, poly([[waist[0] - 11, waist[1] + 4], [waist[0] + 11, waist[1] + 4], [chest[0] + 12, chest[1] - 2], [neck[0] + 6, neck[1] + 2], [neck[0] - 6, neck[1] + 2], [chest[0] - 13, chest[1] - 2]]), cream, OL, wax);
    // ---- pescoço e cabeça alongada coberta de olhos ----
    BM.shape(s, cap(neck[0], neck[1] + 2, head[0], head[1] + 9, 4.4, 5), cream, OL, wax);
    const hs = tele > 0.5 ? 1 + Math.sin(t * 40) * 0.04 : 1;
    BM.shape(s, ell(head[0], head[1], 9.6 * hs, 14), cream, OL, wax);
    BM.shape(s, ell(head[0] + 1, head[1] + 12 + mouth * 3, 6, 7 + mouth * 3), cream, null);
    // lágrimas de cera
    for (let i = 0; i < 5; i++) { const dx = head[0] - 7 + i * 3.6, ph = ((t * 14 + i * 9) % 26); BM.flat(s, ell(dx, head[1] + 4 + ph * 0.7, 0.7, 1.4), BM.rgba(226, 216, 184, 220 - ph * 6)); }
    // ---- olhos por todo o corpo ----
    const eg = 0.65 + 0.35 * Math.sin(t * 5) + tele * 0.6;
    const eye = (x, y, r0, big) => {
      const r = r0 * 1.35;
      BM.flat(s, ell(x, y, r * 1.5 + 0.8, r + 0.8), BM.rgba(30, 22, 18, 255));
      BM.flat(s, ell(x, y, r * 1.5, r), BM.rgba(232, 226, 206, 255));
      const lk = Math.sin(t * 0.8 + x) * 0.6;
      BM.flat(s, ell(x + lk, y, r * 0.62, r * 0.62), tele > 0.3 || p2 ? glowC : BM.rgba(40, 56, 70, 255));
      s.set(Math.round(x + lk + X), Math.round(y + Y), BM.rgba(8, 8, 12, 255));
      if (big) BM.flat(s, ell(x, y, r * 3, r * 2.4), BM.rgba(glow[0], glow[1], glow[2], Math.round(46 * eg)));
    };
    EYES.forEach((e, i) => eye(e[0] + chest[0] * (e[1] < -30 ? 0.5 : 0.2), e[1] + bob * (e[1] < -30 ? 1 : 0.4) + (e[1] > -30 ? 6 : 0) + kn * (e[1] < -66 ? 34 : e[1] < -30 ? 26 : 20), e[2], i === 3));
    eye(head[0] + 2, head[1] - 2, 3.8, true);
    eye(head[0] - 5, head[1] + 5, 1.6); eye(head[0] + 6, head[1] + 7, 1.4); eye(head[0] - 3, head[1] - 9, 1.3);
    WEYES.forEach(e => eye(e[0] + 2, e[1] + 6 + bob * 0.5, e[2]));
    // boca (grito)
    if (mouth > 0.1) { BM.shape(s, ell(head[0] + 2, head[1] + 13, 3 + mouth * 2.5, 2 + mouth * 7), [C('#000'), C('#0a0408'), C('#140a10')], null); BM.flat(s, ell(head[0] + 2, head[1] + 13, 1.4 + mouth, 1 + mouth * 3), BM.rgba(glow[0], glow[1], glow[2], 230)); }
    // ---- coroa de espinhos dourada (halo) + cruz ----
    const hx = head[0], hy = head[1] - 17;
    for (let a = 0; a < 6.283; a += 0.05) {
      const px = hx + Math.cos(a + t * 0.4) * 17, py = hy + Math.sin(a + t * 0.4) * 4.6;
      s.set(Math.round(px + X), Math.round(py + Y), (a * 10 | 0) % 4 === 0 ? gold[2] : gold[1]);
      if ((a * 10 | 0) % 5 === 0) { const ox2 = Math.cos(a + t * 0.4), oy2 = Math.sin(a + t * 0.4); s.set(Math.round(px + ox2 * 2 + X), Math.round(py + oy2 * 1.2 - 1 + Y), gold[2]); s.set(Math.round(px + ox2 * 3 + X), Math.round(py + oy2 * 1.8 - 2 + Y), gold[1]); }
    }
    BM.shape(s, cap(hx + 3, hy - 3, hx + 3, hy - 22, 0.9, 0.9), gold, null);
    BM.shape(s, cap(hx - 3, hy - 16, hx + 9, hy - 16, 0.8, 0.8), gold, null);
    
    // ---- espada de espinhos (gira em torno da empunhadura; B.sw em graus: 0 = frente, -90 = cima, 90 = baixo) ----
    const swA = ((B.sw !== undefined ? B.sw : 78 + Math.sin(t * 1.3) * 2) * Math.PI) / 180, sdx = Math.cos(swA), sdy = Math.sin(swA);
    const gxp = chest[0] + 9, gyp = chest[1] + 9, BL = 74;
    if (B.swT > 0.05) {   // rastro do golpe
      const dirS = B.swDir || 1;
      for (let k = 1; k <= 9; k++) {
        const aa = swA - dirS * k * 0.17, al = Math.round(150 * B.swT * (1 - k / 10));
        for (let r = 30; r <= BL; r += 2) s.set(Math.round(gxp + Math.cos(aa) * r + X), Math.round(gyp + Math.sin(aa) * r + Y), BM.rgba(236, 232, 208, al));
      }
    }
    const tipx = gxp + sdx * BL, tipy = gyp + sdy * BL;
    BM.shape(s, cap(gxp + sdx * 9, gyp + sdy * 9, tipx, tipy, 2.2, 0.9), [BM.rgba(120, 108, 84, 255), BM.rgba(206, 196, 164, 255), BM.rgba(250, 244, 222, 255)], OL);
    for (let r = 14; r < BL - 4; r += 5) s.set(Math.round(gxp + sdx * r + X), Math.round(gyp + sdy * r + Y), BM.rgba(250, 250, 236, 255));
    if (B.tele > 0.2) for (let r = 10; r < BL; r += 3) { const j = Math.sin(t * 30 + r) * 1.2; s.set(Math.round(gxp + sdx * r - sdy * j + X), Math.round(gyp + sdy * r + sdx * j + Y), glowC); }
    const gcx = gxp + sdx * 9, gcy = gyp + sdy * 9;
    BM.shape(s, cap(gcx - sdy * 9, gcy + sdx * 9, gcx + sdy * 9, gcy - sdx * 9, 1.3, 1.3), gold, OL);
    for (let i = -2; i <= 2; i++) { s.set(Math.round(gcx - sdy * i * 4 + X - sdx * 2), Math.round(gcy + sdx * i * 4 + Y - sdy * 2), gold[2]); }
    BM.flat(s, ell(gcx, gcy, 2.1, 2.1), BM.rgba(232, 226, 206, 255)); s.set(Math.round(gcx + X), Math.round(gcy + Y), BM.rgba(30, 40, 60, 255));
    BM.shape(s, cap(gxp - sdx * 7, gyp - sdy * 7, gxp + sdx * 1, gyp + sdy * 1, 1.8, 1.8), [BM.rgba(40, 26, 14, 255), BM.rgba(86, 58, 30, 255), BM.rgba(128, 90, 50, 255)], OL);
    // ---- braço da frente (garra) ----
    const hF = arm(1);
    // ---- garras gigantes espectrais ----
    BM.drawSpecHand(s, hB, 200); BM.drawSpecHand(s, hF, 225);
    B.handF = { x: hF.x, y: hF.y }; B.handB = { x: hB.x, y: hB.y };
    // ---- névoa de rostos fantasmas na base ----
    for (let k = 0; k < 4; k++) {
      const wpts = [];
      for (let i = 0; i <= 10; i++) { const u = i / 10; wpts.push([-34 + u * 68 + Math.sin(t * 1.3 + k + u * 5) * 6, 70 + k * 5 + Math.sin(t * 1.7 + u * 7 + k * 2) * 5 - Math.sin(u * 3.14) * (9 + k * 3)]); }
      const back = wpts.slice().reverse().map(q => [q[0], q[1] + 6 + k * 1.5]);
      BM.flat(s, poly([...wpts, ...back]), BM.rgba(124 + k * 8, 170 + k * 6, 190, 70 - k * 8));
    }
    for (let k = 0; k < 3; k++) {
      const a = t * 0.7 + k * 2.1, fx = Math.cos(a) * 34, fy = 78 + Math.sin(a * 1.3) * 6;
      BM.flat(s, ell(fx, fy, 5, 6.5), BM.rgba(160, 196, 212, 110)); BM.flat(s, ell(fx - 1.8, fy - 1.5, 0.9, 1.3), BM.rgba(20, 30, 44, 200)); BM.flat(s, ell(fx + 1.8, fy - 1.5, 0.9, 1.3), BM.rgba(20, 30, 44, 200)); BM.flat(s, ell(fx, fy + 2.6, 1, 1.8), BM.rgba(20, 30, 44, 190));
    }
    // ---- acabamento: dobras do manto, luz azul de contorno e corpo que se desfaz em névoa ----
    {
      const u = s.u, w = s.w, hh = s.h, fy0 = Y + 22 + kn * 20;
      for (let y = 1; y < hh - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x, px = u[i], a = px >>> 24; if (!a) continue;
          let r = px & 255, g = (px >>> 8) & 255, bl = (px >>> 16) & 255;
          if (r > 110 && bl > r * 0.62) {
            const f = (0.78 + 0.27 / (1 + Math.exp(-(x - X) / 26))) * (0.95 + 0.05 * Math.sin(x * 0.7 + Math.sin(y * 0.09 + t * 0.6) * 2.6));
            r *= f; g *= f; bl *= f;
            if (!(u[i + 1] >>> 24)) { r = r * 0.8 + 20; g = g * 0.9 + 36; bl = Math.min(255, bl * 0.9 + 70); }
            if (!(u[i - 1] >>> 24)) { r *= 0.7; g *= 0.7; bl *= 0.72; }
          }
          let na = a;
          if (y > fy0 && !B.noFade) { const k = (y - fy0) / 64; na = Math.max(0, a * (1 - k * 1.1)); if (BM.hash(x, y, 17) < k * 0.5) na = 0; }
          u[i] = ((na | 0) << 24) | ((bl > 255 ? 255 : bl | 0) << 16) | ((g > 255 ? 255 : g | 0) << 8) | (r > 255 ? 255 : r | 0);
        }
      }
    }
    if (B.die > 0) {
      for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
        const i = y * s.w + x; if (!(s.u[i] >>> 24)) continue;
        if (BM.hash(x, y, 11) < B.die * 1.3 - (y / s.h) * 0.3) s.u[i] = 0;
      }
    }
  };

  /* ---------- múmia: o morto-vivo ataduras (reaproveita o esqueleto da alma penada e repinta) ---------- */
  BM.renderMummy = function (s, E) {
    BM.renderSoul(s, E);
    const u = s.u, w = s.w, h = s.h, t = E.t || 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = u[y * w + x], a = c >>> 24; if (!a) continue;
      const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
      if (r > 150 && r > g * 1.7 && r > b * 1.7) continue;                     // olhos incandescentes ficam
      const l = (r * .3 + g * .59 + b * .11) / 255, k = Math.min(1, l * 2.1 + .12);
      let R = 38 + (206 - 38) * k, G = 31 + (188 - 31) * k, B = 24 + (142 - 24) * k;
      const band = (x + y * 1.7 + ((x * 7 + y * 3) % 5 === 0 ? 1 : 0)) % 6;
      if (band < 1) { R *= .62; G *= .6; B *= .58; } else if (band > 4.4) { R = Math.min(255, R * 1.1); G = Math.min(255, G * 1.08); B = Math.min(255, B * 1.04); }
      u[y * w + x] = ((a << 24) | ((B | 0) << 16) | ((G | 0) << 8) | (R | 0)) >>> 0;
    }
    const O = BM.SOUL, hx = O.ox + 2, hy = O.oy - 40;
    for (let k = 0; k < 3; k++) {                                                // tiras soltas balançando
      let x = hx - 3 - k * 2, y = hy + 4 + k * 3;
      for (let i = 0; i < 9; i++) { x -= 0.7 + Math.sin(t * 3 + i * 0.5 + k) * 0.5; y += 1; s.set(x, y, BM.col(i % 2 ? '#bfae86' : '#8c7d5c')); s.set(x + 1, y, BM.col('#a89868')); }
    }
  };
})();
