/* Metroidvania Bellion — cutscene de abertura (animada, desenhada por código; função pura do tempo, então dá para pular/rever) */
(function () {
  const BM = window.BM, I = (BM.intro = {});
  const W = 448, H = 252;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const sm = k => k * k * (3 - 2 * k), ease = k => sm(clamp(k, 0, 1)), seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const BLACK = '#040509';
  const S1 = 0, S2 = 26, SF = 52, S3 = 66, S4 = 84, END = 97;

  let root, cv, g, subEl, subWho, subTx, hintEl, fadeEl;
  let running = false, T = 0, lastTs = 0, raf = 0, replay = false, ending = false, endFade = 0, subIdx = -2, flags = {};
  let fogW, fogC, grain, vig, glowY, glowO, glowR, glowS, bs, bV;

  /* ---------- falas (tempo em segundos) ---------- */
  const SUBS = [
    [1.2, 4.6, '', 'Casa Milner — a noite do Rito'],
    [5.0, 9.0, 'Vozes', 'Sangue de Milner… ouve-nos.'],
    [9.4, 14.0, 'Vozes', 'Sete vozes chamam. Uma só memória responde.'],
    [14.4, 19.0, 'Bellion', '…Eu ouço vocês. Mas não reconheço rosto algum.'],
    [21.6, 25.2, 'Vozes', 'Ele chegou.'],
    [S2 + 2.0, S2 + 6.0, 'Fiéis', 'Ajoelhem-se. A névoa se abre.'],
    [S2 + 8.0, S2 + 12.0, 'Fiéis', 'Este é o sucessor da família Milner!'],
    [S2 + 12.4, S2 + 17.6, 'Fiéis', 'Ele é lindo… e forte. Nasceu para reinar.'],
    [S2 + 18.0, S2 + 24.0, 'Fiéis', 'Nós o adoramos! Glória ao sucessor!'],
    [SF + 0.6, SF + 4.4, 'Narração', 'Surgiu um monstro.'],
    [SF + 4.8, SF + 8.8, 'Narração', 'Aquele que liderará os Milners.'],
    [SF + 9.4, SF + 13.4, 'Narração', 'E nenhum rival ficou de pé.'],
    [S3 + 2.0, S3 + 6.5, 'Bellion', 'Então o fogo veio.'],
    [S3 + 8.0, S3 + 13.0, 'Bellion', 'E levou tudo.'],
    [S4 + 6.6, S4 + 11.6, 'Bellion', '…Estamos juntos.']
  ];


  /* ---------- texturas auxiliares ---------- */
  function mkFog(rgb, a, seed) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'), R = BM.rng(seed);
    for (let i = 0; i < 40; i++) {
      const px = R() * 256, py = 18 + R() * 60, r = 16 + R() * 30;
      for (const dx of [-256, 0, 256]) { const gr = x.createRadialGradient(px + dx, py, 0, px + dx, py, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(px + dx - r, py - r, r * 2, r * 2); }
    }
    return c;
  }
  function mkGrain() {
    const c = document.createElement('canvas'); c.width = 112; c.height = 63; const x = c.getContext('2d'), d = x.createImageData(112, 63), R = BM.rng(7);
    for (let i = 0; i < d.data.length; i += 4) { const v = R() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 9; }
    x.putImageData(d, 0, 0); return c;
  }
  function fogBand(y, h, speed, alpha, tex, tt) {
    const w = 256 * (h / 96) * 1.6; let ox = -((tt * speed) % w); if (ox > 0) ox -= w;
    g.globalAlpha = alpha; for (let x = ox; x < W; x += w) g.drawImage(tex, x, y, w, h); g.globalAlpha = 1;
  }
  function glow(tex, x, y, sx, sy, a) { g.globalAlpha = a; g.drawImage(tex, x - sx / 2, y - sy / 2, sx, sy); g.globalAlpha = 1; }
  const rnd = (i, s) => BM.hash(i, s || 1, 5);

  /* ---------- silhuetas humanas ---------- */
  const KINDS = {
    m1: { sw: .125, hair: 'hood', robe: .20, fem: 0 }, f1: { sw: .09, hair: 'long', robe: .22, fem: 1 },
    m2: { sw: .14, hair: 'bald', robe: .21, fem: 0 }, f2: { sw: .088, hair: 'bun', robe: .19, fem: 1 },
    m3: { sw: .13, hair: 'short', robe: .19, fem: 0 }, f3: { sw: .09, hair: 'hood', robe: .20, fem: 1 }, m4: { sw: .13, hair: 'long', robe: .2, fem: 0 }, bel: { sw: .085, hair: 'long', robe: .15, fem: 0, hs: 1.35 }
  };
  function body(h, k, o) {
    const K = KINDS[k], kn = o.kneel ? 1 : 0, hh = h * (kn ? 0.66 : 1), sw = K.sw * h, t = o.t || 0, ph = o.ph || 0;
    const sway = Math.sin(t * 1.3 + ph) * 0.012 * h, arms = o.arms === undefined ? 0 : o.arms;
    g.beginPath(); // manto / vestido
    const wst = (K.fem ? .052 : .07) * h, fl = K.robe * h * (kn ? 1.25 : 1);
    g.moveTo(-sw + sway, -.80 * hh); g.lineTo(sw + sway, -.80 * hh);
    g.bezierCurveTo(sw * .8 + sway * .6, -.68 * hh, wst, -.6 * hh, wst * 1.05, -.52 * hh);
    g.bezierCurveTo(wst * 1.3, -.3 * hh, fl * .8, -.12 * hh, fl, 0);
    g.quadraticCurveTo(0, 2 + Math.sin(t * 2 + ph) * 1.2, -fl, 0);
    g.bezierCurveTo(-fl * .8, -.12 * hh, -wst * 1.3, -.3 * hh, -wst * 1.05, -.52 * hh);
    g.bezierCurveTo(-wst, -.6 * hh, -sw * .8 + sway * .6, -.68 * hh, -sw + sway, -.80 * hh);
    g.closePath(); g.fill();
    g.fillRect(-.016 * h + sway, -.86 * hh, .032 * h, .08 * hh); // pescoço
    const hx = sway * 1.4, hy = -.905 * hh, hr = .078 * h * (K.hs || 1);
    g.beginPath(); g.ellipse(hx, hy, hr * .9, hr * 1.12, 0, 0, 6.3); g.fill();
    g.beginPath();
    if (K.hair === 'long') { g.moveTo(hx - hr, hy - hr * .6); g.bezierCurveTo(hx - hr * 1.6, hy + hr, hx - hr * 1.4 + Math.sin(t * 1.5 + ph) * 2, hy + hr * 4.5, hx - hr * .6, hy + hr * 5.5); g.lineTo(hx + hr * .2, hy + hr * 3); g.lineTo(hx + hr * 1.1, hy + hr * 5); g.bezierCurveTo(hx + hr * 1.7, hy + hr * 2, hx + hr * 1.3, hy, hx + hr, hy - hr * .6); g.closePath(); }
    else if (K.hair === 'hood') { g.moveTo(hx, hy - hr * 2); g.bezierCurveTo(hx + hr * 1.6, hy - hr * 1.3, hx + hr * 2.1, hy, hx + sw * 1.15, -.78 * hh); g.lineTo(hx - sw * 1.15, -.78 * hh); g.bezierCurveTo(hx - hr * 2.1, hy, hx - hr * 1.6, hy - hr * 1.3, hx, hy - hr * 2); g.closePath(); }
    else if (K.hair === 'bun') { g.arc(hx + hr * .2, hy - hr * 1.5, hr * .65, 0, 6.3); g.moveTo(hx - hr, hy); g.arc(hx, hy - hr * .3, hr * 1.02, 3.3, 6.1); }
    else if (K.hair === 'short') { g.ellipse(hx, hy - hr * .35, hr * 1.1, hr * 1.1, 0, 3.2, 6.2); }
    g.fill();
    g.lineWidth = .062 * h; g.lineCap = g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const sh = [s * sw * .95 + sway, -.79 * hh], ap = Math.sin(t * 1.7 + ph + (s > 0 ? 1.2 : 0)) * .02 * h;
      const el = [s * (sw + lerp(.02, .09, arms) * h), lerp(-.62, -.72, arms) * hh], hd = [s * (sw + lerp(.045, .1, arms) * h), lerp(-.5, -1.07, arms) * hh + ap];
      g.beginPath(); g.moveTo(sh[0], sh[1]); g.quadraticCurveTo(el[0], el[1], hd[0], hd[1]); g.stroke();
      g.beginPath(); g.arc(hd[0], hd[1], .03 * h, 0, 6.3); g.fill();
    }
  }
  function person(x, y, h, kind, o) {
    o = o || {};
    const pass = (col, dx, dy) => { g.save(); g.translate(x + dx, y + dy); g.fillStyle = col; g.strokeStyle = col; body(h, kind, o); g.restore(); };
    if (o.alpha !== undefined) g.globalAlpha = o.alpha;
    pass(o.rim || 'rgba(205,92,52,.5)', o.rd || -1, -.9); pass(BLACK, 0, 0);
    g.globalAlpha = 1;
  }

  /* ---------- CENA 1: o ritual ---------- */
  const RING = ['m1', 'f1', 'm2', 'f2', 'm3', 'f3', 'm4'];
  function ritualBg(u, a) {
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#05060a'); gr.addColorStop(.45, '#0b0d14'); gr.addColorStop(1, '#14100f'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // paredes e colunas (pontas de luar frio)
    for (let i = 0; i < 7; i++) {
      const x = 8 + i * 72, cx = x + 36;
      g.fillStyle = '#0a0c13'; g.beginPath(); g.moveTo(x + 14, 118); g.lineTo(x + 14, 62); g.quadraticCurveTo(cx, 8, x + 58, 62); g.lineTo(x + 58, 118); g.fill();
      gr = g.createLinearGradient(0, 30, 0, 118); gr.addColorStop(0, 'rgba(60,84,118,.34)'); gr.addColorStop(1, 'rgba(60,84,118,.02)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(cx - 9, 112); g.lineTo(cx - 9, 66); g.quadraticCurveTo(cx, 34, cx + 9, 66); g.lineTo(cx + 9, 112); g.fill();
      g.fillStyle = '#0d1018'; g.fillRect(x - 3, 28, 17, 100); g.fillStyle = '#1a1d28'; g.fillRect(x + 10, 28, 2, 100); g.fillStyle = '#05060a'; g.fillRect(x - 6, 120, 23, 8); g.fillRect(x - 5, 24, 21, 6);
    }
    // piso
    gr = g.createLinearGradient(0, 118, 0, H); gr.addColorStop(0, '#0a0b10'); gr.addColorStop(1, '#17110f'); g.fillStyle = gr; g.fillRect(0, 118, W, H - 118);
    g.strokeStyle = 'rgba(30,30,40,.8)'; g.lineWidth = 1;
    for (let j = 0; j < 9; j++) { const y = 120 + Math.pow(j / 8, 1.8) * 130; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    for (let j = -8; j <= 8; j++) { g.beginPath(); g.moveTo(224 + j * 14, 118); g.lineTo(224 + j * 46, H); g.stroke(); }
  }
  function circle(u, glowA) {
    const cx = 224, cy = 168, rx = 150, ry = 42, pul = .75 + .25 * Math.sin(u * 3.1);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.save(); g.translate(cx, cy); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx * 1.25); gr.addColorStop(0, `rgba(210,80,40,${.5 * glowA * pul})`); gr.addColorStop(.6, `rgba(150,40,26,${.25 * glowA})`); gr.addColorStop(1, 'rgba(90,20,14,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx * 1.25, 0, 6.3); g.fill(); g.restore();
    const pts = []; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + i * 6.2832 / 7; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
    g.lineWidth = 3; g.strokeStyle = `rgba(200,70,38,${.18 * glowA})`; star(pts); g.lineWidth = 1; g.strokeStyle = `rgba(255,170,100,${.8 * glowA * pul})`; star(pts);
    for (const k of [1, 1.12]) { g.lineWidth = k > 1 ? 1 : 1.6; g.strokeStyle = `rgba(255,150,90,${(k > 1 ? .5 : .85) * glowA})`; g.beginPath(); g.ellipse(cx, cy, rx * k, ry * k, 0, 0, 6.3); g.stroke(); }
    g.beginPath(); g.ellipse(cx, cy, rx * .42, ry * .42, 0, 0, 6.3); g.strokeStyle = `rgba(255,190,120,${.6 * glowA})`; g.stroke();
    for (let i = 0; i < 70; i++) { // runas
      const a = i / 70 * 6.2832, x1 = cx + Math.cos(a) * rx * 1.015, y1 = cy + Math.sin(a) * ry * 1.015, x2 = cx + Math.cos(a) * rx * 1.1, y2 = cy + Math.sin(a) * ry * 1.1;
      const l = .4 + rnd(i) * .6, tw = .5 + .5 * Math.sin(u * 2 - i * .3);
      g.strokeStyle = `rgba(255,${150 + (rnd(i, 2) * 70 | 0)},90,${.8 * glowA * tw})`; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * l, y1 + (y2 - y1) * l); g.stroke();
      if (rnd(i, 3) > .55) { g.beginPath(); g.moveTo(x1 + (x2 - x1) * l * .5, y1 + (y2 - y1) * l * .5); g.lineTo(x1 + (x2 - x1) * l * .5 + 2.5, y1 + (y2 - y1) * l * .5 - 1.5); g.stroke(); }
    }
    g.restore(); return pts;
  }
  function star(p) { g.beginPath(); for (let i = 0; i < 7; i++) { const q = p[(i * 3) % 7]; i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); } g.closePath(); g.stroke(); }

  function drawBellion(x, y, sc, mode, tm, flash) {
    const S = { mode, t: tm }, pose = BM.playerTarget(S), J = BM.playerJoints(pose), tg = BM.handTargets(S, J, bV);
    bV.pose = pose; bV.hands = tg.map(q => ({ x: q.x, y: q.y, rot: q.rot, curl: q.curl })); bV.t = tm; bV.hairWave = Math.sin(tm * 2.2); bV.robeWave = .2; bV.beadSwing = Math.sin(tm * 1.5) * .6; bV.sashSwing = Math.sin(tm * 1.9) * .6; bV.hairLag = 0; bV.robeTrail = 0; bV.alpha = 1;
    BM.renderPlayer(bs, bV); bs.flush();
    const o = BM.PSURF; g.imageSmoothingEnabled = false;
    g.drawImage(bs.cv, Math.round(x - o.ox * sc), Math.round(y - o.oy * sc), o.w * sc, o.h * sc);
    if (flash) { g.globalCompositeOperation = 'lighter'; glow(glowO, x, y - 28 * sc, 90 * sc, 90 * sc, flash); g.globalCompositeOperation = 'source-over'; }
  }

  function scene1(u) {
    const vanishT = i => 19 + i * .5, aGlow = ease(seg(u, 0, 4)) * (1 - ease(seg(u, 23, 25.5)) * .9);
    ritualBg(u);
    // névoa baixa
    g.globalCompositeOperation = 'lighter'; fogBand(120, 90, 4, .35, fogW, u); g.globalCompositeOperation = 'source-over';
    const pts = circle(u, aGlow);
    // brasas
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) { const life = 3 + rnd(i) * 3, age = (u * .6 + rnd(i, 4) * life) % life, a = rnd(i, 5) * 6.28; const x = 224 + Math.cos(a) * 140 * rnd(i, 6), y = 168 + Math.sin(a) * 38 * rnd(i, 6) - age * 22; g.fillStyle = `rgba(255,${130 + rnd(i, 7) * 90 | 0},70,${(1 - age / life) * .8 * aGlow})`; g.fillRect(x + Math.sin(age * 2 + i) * 4, y, 1.5, 1.5); }
    g.globalCompositeOperation = 'source-over';
    // pessoas (ordenadas por profundidade) + Bellion
    const list = pts.map((p, i) => ({ y: p[1], i, x: p[0] })); list.push({ y: 172, bel: true }); list.sort((a, b) => a.y - b.y);
    for (const e of list) {
      if (e.bel) { // Bellion jovem, sem pele, irreconhecível: um vulto pequeno
        const stand = u > 23.4;
        glow(glowR, 224, 150, 90, 90, (.35 + .15 * Math.sin(u * 4)) * aGlow);
        person(224, 178, 54, 'bel', { t: u, ph: 0, kneel: !stand, arms: stand ? .05 : .22 + .1 * Math.sin(u * 1.4), rd: -1, rim: `rgba(215,50,40,${.65 + .2 * Math.sin(u * 5)})` });
        continue;
      }
      const dep = (Math.sin(Math.atan2(e.y - 168, e.x - 224)) + 1) / 2, h = 70 + 32 * (e.y - 126) / 84;
      const vt = vanishT(e.i), lv = u - vt; if (lv > 1.0) continue;
      const arms = .5 + .5 * Math.sin(u * 1.1 + e.i) * ease(seg(u, 3, 6)) + .3 * ease(seg(u, 9, 12));
      const rd = e.x < 224 ? 1 : -1, al = lv > 0 ? 1 - lv : 1;
      person(e.x, e.y, h, RING[e.i], { t: u, ph: e.i * 1.7, arms: clamp(arms, 0, 1), rd, alpha: al, rim: `rgba(215,96,54,${.35 + .3 * aGlow})` });
      if (lv > -0.1 && lv < 1.6) { // fumaça negra + clarão
        const k = clamp(lv, 0, 1.6);
        g.globalCompositeOperation = 'lighter'; glow(glowO, e.x, e.y - h * .5, 90 * (1 + k), 100, .6 * (1 - k / 1.6)); g.globalCompositeOperation = 'source-over';
        for (let j = 0; j < 14; j++) { const rr = rnd(j + e.i * 31), px = e.x + (rr - .5) * 26 * (1 + k), py = e.y - h * (.1 + rnd(j, 9) * .8) - k * 40 * (.5 + rnd(j, 8)), r = 4 + k * 8 * rnd(j, 11); g.fillStyle = `rgba(2,2,4,${.55 * (1 - k / 1.6)})`; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill(); }
      }
    }
    g.globalCompositeOperation = 'lighter'; fogBand(168, 84, 7, .22, fogW, u + 9); g.globalCompositeOperation = 'source-over';
    // clarão do desaparecimento
    const fl = Math.max(0, 1 - Math.abs(u - 19) * 1.2); if (fl > 0) { g.fillStyle = `rgba(255,220,180,${fl * .4})`; g.fillRect(0, 0, W, H); }
    return 1 - ease(seg(u, 0, 2.4)) * 1 + (ease(seg(u, 25, 26)) * 1) - ((1 - ease(seg(u, 0, 2.4))) * 0);
  }

  /* ---------- CENA 2: o trono ---------- */
  function sovereign(x, y, s, u, appear) {
    // Sentado no trono como um soberano (estilo Doutor Destino): túnica de monge branca com detalhes dourados, roupa masculina.
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    const br = Math.sin(u * 1.2) * .8, W1 = '#ece6d4', W2 = '#b6af99', W3 = '#7a7466', GOLD = '#dcb85c', GOLD2 = '#8d6d2a', INK = '#0b0809', SKIN = '#cdb7a2';
    const grd = (x0, c0, x1, c1) => { const q = g.createLinearGradient(x0, 0, x1, 0); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; };
    g.fillStyle = '#1a1110'; g.beginPath(); g.moveTo(-34, -94 + br); g.quadraticCurveTo(-74, -40, -82, 34); g.lineTo(82, 34); g.quadraticCurveTo(74, -40, 34, -94 + br); g.closePath(); g.fill();
    for (const sd of [-1, 1]) { // coxas abertas e botas
      g.fillStyle = grd(sd * 10, W2, sd * 56, W3); g.beginPath(); g.moveTo(sd * 10, -40); g.lineTo(sd * 44, -34); g.quadraticCurveTo(sd * 50, -18, sd * 47, 4); g.lineTo(sd * 45, 28); g.lineTo(sd * 28, 28); g.lineTo(sd * 27, 2); g.quadraticCurveTo(sd * 20, -14, sd * 8, -20); g.closePath(); g.fill();
      g.fillStyle = INK; g.fillRect(sd > 0 ? 26 : -50, 26, 24, 9); g.fillStyle = GOLD; g.fillRect(sd > 0 ? 27 : -49, 26, 22, 2);
    }
    g.fillStyle = W1; g.beginPath(); g.moveTo(-17, -42); g.lineTo(17, -42); g.lineTo(25, 30); g.lineTo(-25, 30); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.14)'; for (let i = -2; i <= 2; i++) g.fillRect(i * 9 - 1, -38, 2, 66);
    g.fillStyle = GOLD; g.fillRect(-2, -42, 4, 72); g.fillRect(-25, 28, 50, 3); g.fillStyle = GOLD2; g.fillRect(-25, 31, 50, 1);
    g.fillStyle = grd(-34, W1, 34, W2); g.beginPath(); g.moveTo(-16, -40); g.lineTo(-35, -91 + br); g.quadraticCurveTo(0, -101 + br, 35, -91 + br); g.lineTo(16, -40); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.moveTo(4, -40); g.lineTo(2, -98 + br); g.lineTo(35, -91 + br); g.lineTo(16, -40); g.closePath(); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = 3; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 24, -92 + br); g.lineTo(sd * 12, -44); g.stroke(); }
    g.fillStyle = GOLD; g.fillRect(-18, -47, 36, 6); g.fillStyle = GOLD2; g.fillRect(-18, -42, 36, 1.5);
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(7, -42); g.lineTo(15, -42); g.lineTo(14, -6); g.lineTo(10, -10); g.lineTo(7, -4); g.closePath(); g.fill();
    for (const sd of [-1, 1]) { // mangas largas, mãos nos braços do trono
      g.strokeStyle = W1; g.lineWidth = 14; g.beginPath(); g.moveTo(sd * 32, -88 + br); g.quadraticCurveTo(sd * 58, -72, sd * 60, -48); g.stroke();
      g.strokeStyle = W3; g.lineWidth = 3; g.beginPath(); g.moveTo(sd * 38, -80 + br); g.quadraticCurveTo(sd * 60, -62, sd * 64, -50); g.stroke();
      g.strokeStyle = GOLD; g.lineWidth = 15; g.beginPath(); g.moveTo(sd * 59, -54); g.lineTo(sd * 60, -49); g.stroke();
      g.fillStyle = SKIN; g.beginPath(); g.ellipse(sd * 61, -42, 6, 5, 0, 0, 6.3); g.fill();
    }
    g.fillStyle = SKIN; g.fillRect(-4.5, -104 + br, 9, 10);
    g.fillStyle = GOLD; g.beginPath(); g.moveTo(-15, -97 + br); g.quadraticCurveTo(0, -88 + br, 15, -97 + br); g.lineTo(13, -102 + br); g.quadraticCurveTo(0, -95 + br, -13, -102 + br); g.closePath(); g.fill();
    g.fillStyle = '#08070a'; for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 8, -118 + br); g.bezierCurveTo(sd * 18, -108 + br, sd * 21, -82, sd * 25 + Math.sin(u * 1.4) * 1.5, -52); g.lineTo(sd * 16, -56); g.bezierCurveTo(sd * 15, -82, sd * 11, -96, sd * 6, -102 + br); g.closePath(); g.fill(); }
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(0, -112 + br, 8.2, 10.4, 0, 0, 6.3); g.fill();
    g.fillStyle = 'rgba(40,20,20,.35)'; g.beginPath(); g.ellipse(2.5, -111 + br, 5.5, 10, 0, -1.5, 1.6); g.fill();
    g.fillStyle = '#08070a'; g.beginPath(); g.ellipse(0, -119 + br, 9, 6.5, 0, 3.1, 6.3); g.fill();
    g.fillRect(-7, -118 + br, 14, 3); g.fillRect(-6.2, -113.5 + br, 4.4, 1.2); g.fillRect(1.8, -113.5 + br, 4.4, 1.2); // sobrancelhas
    g.fillStyle = 'rgba(255,215,130,.95)'; g.fillRect(-4.6, -111.6 + br, 3, 1.2); g.fillRect(1.6, -111.6 + br, 3, 1.2); // olhos
    g.fillStyle = '#b82e2a'; g.fillRect(-.6, -121 + br, 1.4, 4.5);
    g.fillStyle = GOLD;
    for (let i = -6; i <= 6; i++) { const a = i * .17 - 1.57, L = 9 + (Math.abs(i) % 2) * 7 + (i === 0 ? 9 : 0), bx = Math.cos(a) * 10, by = -116 + br + Math.sin(a) * 6 - 5; g.beginPath(); g.moveTo(bx - 1.6, by); g.lineTo(bx + Math.cos(a) * L, by + Math.sin(a) * L * 1.2 - 3); g.lineTo(bx + 1.6, by); g.fill(); }
    g.restore();
  }
  function hallBack(u, k) {
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#08080c'); gr.addColorStop(.5, '#14110f'); gr.addColorStop(1, '#0b0a09'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter'; glow(glowY, 224, 120, 380, 320, (.35 + .25 * k) * (.85 + .15 * Math.sin(u * 2))); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
      const x = 224 + sd * (96 + i * 46), w = 18 - i * 1.5, top = 4 + i * 6, b = 196 - i * 6;
      g.fillStyle = `rgba(10,10,14,${1 - i * .06})`; g.fillRect(x - w / 2, top, w, b - top); g.fillStyle = 'rgba(160,120,80,.18)'; g.fillRect(x - sd * w / 2 - 1, top, 1.5, b - top);
      g.globalCompositeOperation = 'lighter'; glow(glowO, x, b - 30, 20, 36, .35 + .15 * Math.sin(u * 5 + i)); g.globalCompositeOperation = 'source-over';
    }
    fogBand(86, 120, 3, .4, fogC, u);
  }
  /* herói de perfil (túnica branca e dourada) */
  function hero(x, y, h, o) {
    const W1 = '#ece6d4', W2 = '#b6af99', GOLD = '#dcb85c', INK = '#09080a', SKIN = '#cdb7a2', t = o.t || 0;
    g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    const step = o.step || 0, bob = Math.sin(t * 3) * .6;
    for (const sd of [-1, 1]) { // pernas e botas
      g.strokeStyle = INK; g.lineWidth = .075 * h; g.beginPath(); g.moveTo(sd * .02 * h, -.34 * h); g.lineTo(sd * (.08 + step * .05) * h, -.04 * h); g.stroke();
      g.fillStyle = INK; g.fillRect((sd * (.08 + step * .05) - .02) * h, -.045 * h, .12 * h, .045 * h);
    }
    g.save(); g.translate(0, -.45 * h + bob); g.rotate(o.lean || 0);
    const guard = (sd, p) => { // braço: sd=1 da frente
      const sh = [.0 * h, -.35 * h], el = [lerp(.07, .22, p) * h, lerp(-.2, -.3, p) * h], fi = [lerp(.13, .46, p) * h, lerp(-.3, -.36, p) * h];
      g.strokeStyle = sd > 0 ? W1 : W2; g.lineWidth = .078 * h; g.beginPath(); g.moveTo(sh[0], sh[1]); g.lineTo(el[0], el[1]); g.lineTo(fi[0], fi[1]); g.stroke();
      g.strokeStyle = GOLD; g.lineWidth = .08 * h; g.beginPath(); g.moveTo(el[0] + (fi[0] - el[0]) * .62, el[1] + (fi[1] - el[1]) * .62); g.lineTo(fi[0] - (fi[0] - el[0]) * .08, fi[1] - (fi[1] - el[1]) * .08); g.stroke();
      g.fillStyle = SKIN; g.beginPath(); g.arc(fi[0] + .02 * h, fi[1], .04 * h, 0, 6.3); g.fill();
      return fi;
    };
    guard(-1, o.pB || 0);
    g.fillStyle = W2; g.beginPath(); g.moveTo(-.09 * h, -.3 * h); g.lineTo(.04 * h, -.3 * h); g.lineTo(.12 * h + step * .02 * h, .3 * h); g.lineTo(-.14 * h, .3 * h); g.closePath(); g.fill(); // saia da túnica (traseira)
    g.fillStyle = W1; g.beginPath(); g.moveTo(-.1 * h, -.35 * h); g.lineTo(.09 * h, -.36 * h); g.lineTo(.065 * h, .02 * h); g.lineTo(-.08 * h, .02 * h); g.closePath(); g.fill();
    g.fillStyle = W1; g.beginPath(); g.moveTo(-.02 * h, .02 * h); g.lineTo(.1 * h + step * .03 * h, .3 * h); g.lineTo(-.11 * h, .3 * h); g.lineTo(-.08 * h, .02 * h); g.closePath(); g.fill();
    g.fillStyle = GOLD; g.fillRect(-.09 * h, -.01 * h, .16 * h, .035 * h); g.fillRect(-.15 * h, .29 * h, .27 * h, .015 * h);
    const sw = Math.sin(t * 5) * .02 * h + (o.sash || 0); g.beginPath(); g.moveTo(-.05 * h, .0); g.lineTo(-.15 * h - sw, .1 * h); g.lineTo(-.11 * h - sw, .13 * h); g.lineTo(-.03 * h, .04 * h); g.fill();
    g.fillStyle = GOLD; g.fillRect(-.02 * h, -.35 * h, .018 * h, .35 * h); g.strokeStyle = GOLD; g.lineWidth = .018 * h; g.beginPath(); g.moveTo(.07 * h, -.36 * h); g.lineTo(.05 * h, -.02 * h); g.stroke();
    // cabeça
    const hw = Math.sin(t * 4) * .012 * h;
    g.fillStyle = '#08070a'; g.beginPath(); g.moveTo(-.01 * h, -.46 * h); g.bezierCurveTo(-.12 * h, -.44 * h, -.2 * h + hw, -.3 * h, -.27 * h + hw * 2, -.12 * h); g.lineTo(-.17 * h, -.2 * h); g.lineTo(-.14 * h, -.4 * h); g.closePath(); g.fill();
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(.025 * h, -.43 * h, .055 * h, .068 * h, 0, 0, 6.3); g.fill();
    g.fillStyle = '#08070a'; g.beginPath(); g.ellipse(.01 * h, -.465 * h, .066 * h, .05 * h, 0, 3.0, 6.3); g.fill(); g.fillRect(.0, -.5 * h, .06 * h, .04 * h);
    g.fillStyle = 'rgba(255,215,130,.95)'; g.fillRect(.045 * h, -.435 * h, .022 * h, .008 * h);
    g.fillStyle = '#b82e2a'; g.fillRect(.05 * h, -.5 * h, .008 * h, .03 * h);
    g.fillStyle = SKIN; g.fillRect(.0, -.37 * h, .03 * h, .035 * h);
    g.strokeStyle = GOLD; g.lineWidth = .02 * h; g.beginPath(); g.moveTo(-.02 * h, -.35 * h); g.lineTo(.07 * h, -.36 * h); g.stroke();
    const fi = guard(1, o.pA || 0); o.fist = [x + fi[0] * Math.cos(o.lean || 0), y - .45 * h + fi[1]];
    g.restore(); g.restore();
  }
  function brute(x, y, h, kind, o) {
    // inimigo: vulto negro de perfil, olhando para a esquerda
    const t = o.t || 0, fall = o.fall || 0, al = o.alpha === undefined ? 1 : o.alpha; if (al <= 0) return;
    const draw = col => {
      g.fillStyle = col; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round';
      const sway = Math.sin(t * 3 + kind) * .01 * h;
      if (kind === 0) { // fera chifruda e curvada
        g.beginPath(); g.moveTo(-.2 * h, -.55 * h); g.bezierCurveTo(-.3 * h, -.3 * h, -.12 * h, -.12 * h, -.14 * h, 0); g.lineTo(.18 * h, 0); g.bezierCurveTo(.2 * h, -.3 * h, .3 * h, -.5 * h, .12 * h, -.7 * h); g.bezierCurveTo(0, -.78 * h, -.14 * h, -.7 * h, -.2 * h, -.55 * h); g.fill();
        g.beginPath(); g.ellipse(-.2 * h, -.66 * h, .07 * h, .06 * h, 0, 0, 6.3); g.fill();
        g.lineWidth = .02 * h; g.beginPath(); g.moveTo(-.18 * h, -.7 * h); g.quadraticCurveTo(-.3 * h, -.82 * h, -.2 * h, -.96 * h); g.moveTo(-.14 * h, -.71 * h); g.quadraticCurveTo(-.08 * h, -.84 * h, -.1 * h, -.94 * h); g.stroke();
        g.lineWidth = .04 * h; g.beginPath(); g.moveTo(-.1 * h, -.5 * h); g.quadraticCurveTo(-.3 * h, -.38 * h, -.36 * h + sway, -.18 * h); g.stroke();
        g.lineWidth = .014 * h; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-.36 * h + sway, -.18 * h); g.lineTo(-.42 * h + sway, -.12 * h + i * .02 * h); g.stroke(); }
      } else if (kind === 1) { // guerreiro encapuzado com lança
        g.beginPath(); g.moveTo(-.1 * h, -.72 * h); g.bezierCurveTo(-.2 * h, -.5 * h, -.16 * h, -.2 * h, -.14 * h, 0); g.lineTo(.16 * h, 0); g.bezierCurveTo(.16 * h, -.3 * h, .2 * h, -.5 * h, .12 * h, -.7 * h); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(-.12 * h, -.82 * h); g.lineTo(-.02 * h, -.98 * h); g.lineTo(.12 * h, -.8 * h); g.lineTo(.1 * h, -.7 * h); g.lineTo(-.12 * h, -.7 * h); g.closePath(); g.fill();
        g.lineWidth = .016 * h; g.beginPath(); g.moveTo(-.3 * h, -.05 * h + sway); g.lineTo(-.2 * h, -1.1 * h); g.stroke();
        g.beginPath(); g.moveTo(-.3 * h, -.02 * h); g.lineTo(-.36 * h, -.14 * h); g.lineTo(-.24 * h, -.12 * h); g.fill(); g.beginPath(); g.moveTo(-.2 * h, -1.2 * h); g.lineTo(-.23 * h, -1.07 * h); g.lineTo(-.17 * h, -1.07 * h); g.fill();
        g.lineWidth = .045 * h; g.beginPath(); g.moveTo(-.08 * h, -.6 * h); g.lineTo(-.24 * h, -.42 * h); g.stroke();
      } else { // gigante com elmo de espinhos
        g.beginPath(); g.moveTo(-.28 * h, -.72 * h); g.bezierCurveTo(-.36 * h, -.4 * h, -.22 * h, -.1 * h, -.2 * h, 0); g.lineTo(.26 * h, 0); g.bezierCurveTo(.3 * h, -.3 * h, .34 * h, -.5 * h, .24 * h, -.78 * h); g.bezierCurveTo(.1 * h, -.88 * h, -.14 * h, -.85 * h, -.28 * h, -.72 * h); g.fill();
        g.beginPath(); g.ellipse(-.1 * h, -.86 * h, .1 * h, .09 * h, 0, 0, 6.3); g.fill();
        for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-.2 * h + i * .045 * h, -.93 * h); g.lineTo(-.18 * h + i * .045 * h, -1.07 * h - (i % 2) * .04 * h); g.lineTo(-.15 * h + i * .045 * h, -.93 * h); g.fill(); }
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(.1 * h + i * .04 * h, -.8 * h + i * .02 * h); g.lineTo(.12 * h + i * .04 * h, -.93 * h + i * .02 * h); g.lineTo(.15 * h + i * .04 * h, -.8 * h + i * .02 * h); g.fill(); }
        g.lineWidth = .08 * h; g.beginPath(); g.moveTo(-.22 * h, -.6 * h); g.lineTo(-.4 * h, -.35 * h + sway); g.stroke();
        g.lineWidth = .05 * h; g.beginPath(); g.moveTo(-.4 * h, -.35 * h); g.lineTo(-.5 * h, -.9 * h); g.stroke(); g.fillRect(-.6 * h, -.96 * h, .22 * h, .1 * h);
      }
    };
    g.save(); g.translate(x, y); g.rotate(fall * 1.45); if (al < 1) g.globalAlpha = al;
    g.save(); g.translate(1.2, -.8); draw('rgba(210,70,50,.55)'); g.restore(); draw(BLACK);
    g.fillStyle = 'rgba(230,60,40,.95)'; const ex = kind === 0 ? -.23 : kind === 1 ? -.07 : -.15, ey = kind === 0 ? -.67 : kind === 1 ? -.79 : -.86; if (fall < .2) { g.fillRect(ex * h, ey * h, .035 * h, .014 * h); }
    g.restore(); g.globalAlpha = 1;
  }
  const HITS = [[2.0, 0], [5.0, 1], [8.5, 0], [9.6, 1]];
  const EN = [{ ti: 2.0, kind: 0, h: 100 }, { ti: 5.0, kind: 1, h: 112 }, { ti: 9.6, kind: 2, h: 132 }];
  function sceneF(u) {
    hallBack(u, 1);
    g.fillStyle = '#0b0908'; g.fillRect(0, 205, W, 60); g.fillStyle = 'rgba(190,140,90,.25)'; g.fillRect(0, 205, W, 1);
    g.globalCompositeOperation = 'lighter'; const sg = g.createLinearGradient(0, 205, 0, 250); sg.addColorStop(0, 'rgba(190,140,80,.12)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(0, 205, W, 45); g.globalCompositeOperation = 'source-over';
    const hx = 104 + 28 * ease(seg(u, 2.2, 3.2)) + 30 * ease(seg(u, 5.2, 6.2)) + 26 * ease(seg(u, 8.6, 9.8));
    const pulse = (th, d) => { const a = seg(u, th - .3, th - .02), b = seg(u, th + .02, th + .4); return d(a) * (1 - ease(b)); };
    let pA = 0, pB = 0; HITS.forEach(([th, arm]) => { const v = pulse(th, a => ease(a)); if (arm === 0) pA = Math.max(pA, v); else pB = Math.max(pB, v); });
    const pun = Math.max(pA, pB), lean = .1 + .12 * pun, ho = { t: u, lean, pA, pB, step: ease(seg(u, 2.2, 3.2)) * .2 + Math.sin(u * 2) * .05, sash: pun * .08 };
    // inimigos
    EN.forEach((e, i) => {
      const ex = hx + 96 + e.h * .05 + (1 - ease(seg(u, e.ti - 1.9, e.ti - .35))) * 300, k = seg(u, e.ti, e.ti + 1.1), kb = ease(k), lie = u - e.ti - 1.1, fadeA = i === 2 ? 1 - seg(u, e.ti + 2.4, e.ti + 3.6) : 1 - seg(u, e.ti + 1.2, e.ti + 2.3);
      if (u < e.ti - 2) return;
      const lunge = u < e.ti && u > e.ti - .6 ? -Math.sin((u - (e.ti - .6)) / .6 * 1.57) * 8 : 0, hitF = u > e.ti && u < e.ti + .12 ? 1 : 0;
      const jump = Math.sin(kb * 3.14) * 34 * (kind3(i));
      const bx = ex + lunge + kb * (i === 2 ? 70 : 90), by = 205 - jump;
      brute(bx, by, e.h, e.kind, { t: u, fall: kb, alpha: fadeA });
      if (hitF || (u > e.ti && u < e.ti + .45)) { // impacto
        const q = (u - e.ti) / .45, ix = hx + 90, iy = 205 - e.h * .62;
        g.globalCompositeOperation = 'lighter'; glow(glowY, ix, iy, 120 * (1 - q * .5), 120 * (1 - q * .5), (1 - q) * .95);
        g.strokeStyle = `rgba(255,236,190,${1 - q})`; g.lineWidth = 2; g.beginPath(); g.arc(ix, iy, 8 + q * 50, 0, 6.3); g.stroke();
        for (let j = 0; j < 9; j++) { const a = j * .7 + e.ti; g.beginPath(); g.moveTo(ix + Math.cos(a) * (10 + q * 20), iy + Math.sin(a) * (10 + q * 20)); g.lineTo(ix + Math.cos(a) * (22 + q * 60), iy + Math.sin(a) * (22 + q * 60)); g.stroke(); }
        g.globalCompositeOperation = 'source-over';
      }
      if (lie > 0 && fadeA > 0) { // brasas saindo do corpo caído
        g.globalCompositeOperation = 'lighter'; for (let j = 0; j < 10; j++) { g.fillStyle = `rgba(255,${120 + j * 8},70,${.6 * fadeA})`; g.fillRect(bx + 10 + rnd(j, i) * 60, 204 - lie * (10 + rnd(j, 4) * 20) - rnd(j, 6) * 8, 1.6, 1.6); } g.globalCompositeOperation = 'source-over';
      }
    });
    hero(hx, 205, 124, ho);
    // chão: reflexo + névoa de frente
    g.globalCompositeOperation = 'lighter'; fogBand(176, 96, 8, .3, fogC, u + 3); g.globalCompositeOperation = 'source-over';
    const flash = HITS.reduce((m, [th]) => Math.max(m, u > th && u < th + .2 ? 1 - (u - th) / .2 : 0), 0); if (flash > 0) { g.fillStyle = `rgba(255,240,215,${flash * .22})`; g.fillRect(0, 0, W, H); }
    // tremor
    return 1;
  }
  const kind3 = i => (i === 2 ? .35 : 1);
  function throne(x, y, s, u, appear) {
    g.save(); g.translate(x, y); g.scale(s, s);
    // fundo brilhante do arco
    g.fillStyle = BLACK; g.beginPath(); g.moveTo(-84, 40); g.lineTo(-84, -150); g.lineTo(-74, -168); g.lineTo(-70, -156); g.quadraticCurveTo(-60, -240, 0, -278); g.quadraticCurveTo(60, -240, 70, -156); g.lineTo(74, -168); g.lineTo(84, -150); g.lineTo(84, 40); g.closePath(); g.fill();
    const gr = g.createLinearGradient(0, -250, 0, 0); gr.addColorStop(0, `rgba(190,150,86,${.55 * appear})`); gr.addColorStop(1, `rgba(120,86,60,${.25 * appear})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(-58, 30); g.lineTo(-58, -150); g.quadraticCurveTo(-50, -212, 0, -246); g.quadraticCurveTo(50, -212, 58, -150); g.lineTo(58, 30); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(150,110,70,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-84, -150); g.lineTo(-84, 40); g.moveTo(84, -150); g.lineTo(84, 40); g.stroke();
    for (const sd of [-1, 1]) { g.fillStyle = BLACK; g.fillRect(sd * 80 - 4, -60, 8, 100); }
    g.restore();
  }
  function crowdRow(side, n, x0, y0, dx, dy, h0, dh, u, arms, kneel) {
    for (let i = 0; i < n; i++) {
      const k = i / Math.max(1, n - 1), kind = RING[(i + (side > 0 ? 3 : 0)) % 7];
      person(x0 + side * i * dx, y0 + i * dy, h0 + dh * k, kind, { t: u, ph: i * 1.3 + side, arms: clamp(arms + .3 * Math.sin(u * 1.3 + i), 0, 1), kneel, rd: -side, rim: 'rgba(200,150,90,.45)' });
    }
  }
  function scene2(u) {
    const appear = ease(seg(u, 7, 8.8)), cam = ease(seg(u, .5, 17)), push = ease(seg(u, 18, 25));
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#08080c'); gr.addColorStop(.5, '#14110f'); gr.addColorStop(1, '#0b0a09'); g.fillStyle = gr; g.fillRect(0, -80, W, H + 220);
    g.save();
    const sc = 1 + push * .42; g.translate(224, 130); g.scale(sc, sc); g.translate(-224, -130 + lerp(-78, 0, cam) * 1.0 + 78 * 0 + 0);
    g.translate(0, lerp(-70, 0, cam) * 0);
    // halo dourado
    g.globalCompositeOperation = 'lighter'; glow(glowY, 224, 120, 360 + 60 * Math.sin(u * 1.5), 330, (.45 + .5 * appear) * (.8 + .2 * Math.sin(u * 2)));
    g.globalCompositeOperation = 'source-over';
    // colunatas em perspectiva
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
      const x = 224 + sd * (96 + i * 46), w = 18 - i * 1.5, top = 4 + i * 6, b = 196 - i * 6;
      g.fillStyle = `rgba(10,10,14,${1 - i * .06})`; g.fillRect(x - w / 2, top, w, b - top);
      g.fillStyle = 'rgba(160,120,80,.18)'; g.fillRect(x - sd * w / 2 - 1, top, 1.5, b - top);
      g.fillStyle = BLACK; g.beginPath(); g.moveTo(x - w / 2 - 2, top + 6); g.lineTo(x + w / 2 + 2, top + 6); g.lineTo(x + w / 2, top - 2); g.lineTo(x - w / 2, top - 2); g.fill();
      g.globalCompositeOperation = 'lighter'; glow(glowO, x, b - 30, 20, 36, .35 + .15 * Math.sin(u * 5 + i)); g.globalCompositeOperation = 'source-over'; // tochas
    }
    // raios de luz
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const a = -.5 + i * .17 + Math.sin(u * .4 + i) * .02, p = .5 + .5 * Math.sin(u * 1.2 + i * 2); g.fillStyle = `rgba(230,190,120,${.05 * (.4 + p) * (.3 + appear)})`; g.beginPath(); g.moveTo(224 - 4, -10); g.lineTo(224 + 4, -10); g.lineTo(224 + Math.tan(a) * 260 + 30, 250); g.lineTo(224 + Math.tan(a) * 260 - 30, 250); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    fogBand(86, 120, 3, .5, fogC, u);
    // trono + soberano
    const showThrone = 1; throne(224, 198, .7, u, appear);
    // degraus
    for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? '#0a090b' : '#060608'; const y = 198 + i * 9, hw = 92 + i * 38; g.fillRect(224 - hw, y, hw * 2, 9); g.fillStyle = 'rgba(190,140,90,.35)'; g.fillRect(224 - hw, y, hw * 2, 1); }
    g.fillStyle = '#050507'; g.fillRect(0, 225, W, 140);
    if (appear > 0) { g.globalAlpha = appear; sovereign(224, 198, .7, u, appear); g.globalAlpha = 1; }
    // brilho de surgimento
    const fl = Math.max(0, 1 - Math.abs(u - 7.2) * 1.1); if (fl > 0) { g.globalCompositeOperation = 'lighter'; glow(glowY, 224, 130, 520, 400, fl * .9); g.globalCompositeOperation = 'source-over'; }
    // multidão ajoelhada nas laterais e em primeiro plano
    const ar = ease(seg(u, 1, 4)) * .8 + ease(seg(u, 8, 11)) * .2;
    crowdRow(-1, 5, 150, 206, 30, 1, 42, 6, u, ar, 1); crowdRow(1, 5, 298, 206, 30, 1, 42, 6, u, ar, 1);
    crowdRow(-1, 4, 96, 230, 48, 2, 74, 10, u, ar, 1); crowdRow(1, 4, 352, 230, 48, 2, 74, 10, u, ar, 1);
    g.fillStyle = BLACK; g.fillRect(0, 246, W, 120);
    g.restore();
    g.globalCompositeOperation = 'lighter'; fogBand(150, 110, 6, .3, fogC, u + 5); g.globalCompositeOperation = 'source-over';
    // cinzas caindo
    for (let i = 0; i < 50; i++) { const life = 6 + rnd(i) * 4, age = (u * 1 + rnd(i, 3) * life) % life; g.fillStyle = `rgba(230,200,150,${.5 * (1 - age / life)})`; g.fillRect((rnd(i, 4) * W + Math.sin(age + i) * 8 + 448) % 448, -10 + age / life * 270, 1.3, 1.3); }
    return 1;
  }

  /* ---------- CENA 3: o templo em chamas ---------- */
  function flameAt(x, y, r, u, seed, n) {
    for (let j = 0; j < n; j++) {
      const life = 1.1 + rnd(j, seed) * .9, age = (u * (.9 + rnd(j, seed + 2) * .5) + rnd(j, seed + 1) * life) % life, k = age / life;
      const px = x + Math.sin(age * 5 + j * 2) * r * .5 * (1 - k * .4), py = y - age * r * 3.4, sz = r * (1.7 - k * 1.2);
      glow(k < .45 ? glowY : glowO, px, py, sz * 1.2, sz * 2.1, (1 - k) * (k < .45 ? .5 : .8));
      if (k > .5) glow(glowR, px, py - 2, sz * 1.6, sz * 2.2, (1 - k) * .45);
    }
  }
  function cathedral(u, col, fire) {
    const wl = fire > 0 ? col : '#0d0709';
    g.fillStyle = '#080406';
    const poly = pp => { g.beginPath(); pp.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); };
    poly([[60, 202], [60, 150], [124, 146], [124, 202]]); poly([[324, 202], [324, 146], [388, 150], [388, 202]]);
    poly([[160, 202], [160, 112], [224, 78], [288, 112], [288, 202]]);
    poly([[124, 202], [124, 84], [160, 84], [160, 202]]);
    poly([[288, 202], [288, 84], [324, 84], [324, 202]]);
    poly([[124, 84], [142, 30], [160, 84]]);
    // torre direita: topo separado (cai)
    const cut = ease(seg(u, 10.2, 13.2));
    if (cut === 0) poly([[288, 84], [306, 30], [324, 84]]);
    else { g.save(); g.translate(324, 84); g.rotate(cut * 1.1); g.translate(cut * 60, cut * cut * 130); g.translate(-324, -84); poly([[288, 84], [306, 30], [324, 84]]); g.restore(); }
    g.fillStyle = '#0b0506'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(104 - i * 8, 202); g.lineTo(124, 120 + i * 6); g.lineTo(126, 130 + i * 6); g.fill(); g.beginPath(); g.moveTo(344 + i * 8, 202); g.lineTo(324, 120 + i * 6); g.lineTo(322, 130 + i * 6); g.fill(); }
    // janelas acesas
    const win = (x, y, w, h) => { g.fillStyle = `rgba(255,${120 + 60 * Math.sin(u * 7 + x)},40,${.5 + .4 * fire})`; g.beginPath(); g.moveTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + w * .6); g.quadraticCurveTo(x, y - w * .4, x + w / 2, y + w * .6); g.lineTo(x + w / 2, y + h); g.fill(); };
    [[142, 96, 10, 36], [306, 96, 10, 36], [190, 140, 10, 40], [258, 140, 10, 40], [224, 160, 22, 42], [84, 168, 9, 22], [104, 168, 9, 22], [344, 168, 9, 22], [364, 168, 9, 22]].forEach(q => win(q[0], q[1], q[2], q[3]));
    g.fillStyle = `rgba(255,160,70,${.6 + .3 * fire})`; g.beginPath(); g.arc(224, 122, 15, 0, 6.3); g.fill(); g.strokeStyle = '#080406'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(224, 122); g.lineTo(224 + Math.cos(i * .785) * 15, 122 + Math.sin(i * .785) * 15); g.stroke(); } g.beginPath(); g.arc(224, 122, 7, 0, 6.3); g.stroke();
  }
  function scene3(u) {
    const fire = ease(seg(u, 0, 4)), zoom = 1.18 - ease(seg(u, 0, 16)) * .18, shake = u > 10.2 && u < 12.2 ? (1 - (u - 10.2) / 2) * 3 : 0;
    g.save(); g.translate(224 + (Math.random() - .5) * shake, 150 + (Math.random() - .5) * shake); g.scale(zoom, zoom); g.translate(-224, -150);
    let gr = g.createLinearGradient(0, -40, 0, 215); gr.addColorStop(0, '#12030a'); gr.addColorStop(.45, '#5a1410'); gr.addColorStop(.8, '#c4571f'); gr.addColorStop(1, '#e8962f'); g.fillStyle = gr; g.fillRect(-60, -60, W + 120, 300);
    g.fillStyle = '#2a0b0c'; g.beginPath(); g.moveTo(-60, 190); for (let x = -60; x <= 510; x += 20) g.lineTo(x, 150 + 22 * Math.sin(x * .02) + 14 * Math.sin(x * .07)); g.lineTo(510, 240); g.lineTo(-60, 240); g.fill();
    g.fillStyle = '#140607'; g.beginPath(); g.moveTo(-60, 210); for (let x = -60; x <= 510; x += 20) g.lineTo(x, 182 + 12 * Math.sin(x * .03 + 1) + 8 * Math.sin(x * .09)); g.lineTo(510, 240); g.lineTo(-60, 240); g.fill();
    g.globalCompositeOperation = 'lighter'; glow(glowO, 224, 130, 520, 280, .5 * fire); g.globalCompositeOperation = 'source-over';
    cathedral(u, '#ff8a30', fire);
    // chamas
    g.globalCompositeOperation = 'lighter';
    const src = [[142, 70, 9], [306, 70, 9], [190, 118, 8], [258, 118, 8], [224, 96, 14], [224, 150, 12], [160, 150, 8], [288, 150, 8], [90, 148, 9], [360, 148, 9], [124, 84, 8], [200, 90, 9], [250, 92, 9]];
    src.forEach((q, i) => { const on = ease(seg(u, i * .22, i * .22 + 3)); if (on > 0) flameAt(q[0], q[1] + 6, q[2] * (.7 + .5 * on), u, 10 + i, 7); });
    if (u > 10.2) flameAt(318, 70, 15, u, 99, 8);
    g.globalCompositeOperation = 'source-over';
    // fumaça
    for (let i = 0; i < 34; i++) { const life = 7 + rnd(i) * 4, age = (u * 1.3 + rnd(i, 2) * life) % life, k = age / life, x = 120 + rnd(i, 3) * 220 + age * 6 + Math.sin(age + i) * 8, y = 100 - age * 16, r = 14 + k * 40 * (.6 + rnd(i, 4)); glow(glowS, x, y, r * 2.4, r * 2.4, .55 * Math.sin(k * 3.14) * fire); }
    // brasas
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) { const life = 3 + rnd(i) * 3, age = (u * 1.2 + rnd(i, 2) * life) % life, k = age / life; g.fillStyle = `rgba(255,${140 + rnd(i, 3) * 90 | 0},60,${(1 - k) * .9 * fire})`; g.fillRect(100 + rnd(i, 4) * 250 + age * 12 + Math.sin(age * 2 + i) * 6, 160 - age * 38, 1.6, 1.6); }
    g.globalCompositeOperation = 'source-over';
    // primeiro plano: colina e figuras
    g.fillStyle = BLACK; g.beginPath(); g.moveTo(-60, 250); g.lineTo(-60, 214); g.quadraticCurveTo(100, 196, 230, 214); g.quadraticCurveTo(360, 198, 510, 212); g.lineTo(510, 250); g.fill();
    [[40, 4], [90, 5], [150, 3], [300, 5], [350, 4], [410, 3]].forEach((q, i) => { person(q[0], 214 + (i % 2) * 3, 26 + q[1] * 2, RING[i], { t: u, ph: i, arms: .1, kneel: i % 2, rim: 'rgba(255,150,70,.6)', rd: 1 }); });
    g.strokeStyle = BLACK; g.lineWidth = 2; [[18, 214, 28], [430, 214, 36]].forEach(q => { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + 2, q[1] - q[2]); g.moveTo(q[0] + 1, q[1] - q[2] * .6); g.lineTo(q[0] + 12, q[1] - q[2] * .9); g.moveTo(q[0] + 2, q[1] - q[2] * .8); g.lineTo(q[0] - 9, q[1] - q[2] * 1.1); g.stroke(); });
    g.restore();
    if (u > 10.2 && u < 11.4) { g.fillStyle = `rgba(255,200,120,${(1 - (u - 10.2) / 1.2) * .6})`; g.fillRect(0, 0, W, H); }
    const wh = ease(seg(u, 14.5, 17.6)); if (wh > 0) { g.fillStyle = `rgba(255,236,210,${wh})`; g.fillRect(0, 0, W, H); }
    return ease(seg(u, 0, 1.5)) * 1 - 0;
  }

  /* ---------- CENA 4: o despertar ---------- */
  function scene4(u) {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const open = u < 1.8 ? 0 : u < 3.2 ? .22 * Math.sin((u - 1.8) / 1.4 * 3.14) + .02 : u < 4.0 ? 0.02 : u < 5.0 ? .12 * Math.sin((u - 4) * 3.14) : u < 6 ? ease(seg(u, 5.6, 6)) * .2 : .2 + ease(seg(u, 6.3, 8.2)) * .8;
    const lum = ease(seg(u, 1.6, 8)) * .9, cx = 224, cy = 128, beat = Math.pow(Math.max(0, Math.sin(u * 5.2)), 12);
    let gr = g.createRadialGradient(cx - 40, cy - 70, 10, cx, cy, 300); gr.addColorStop(0, `rgb(${70 * lum | 0},${78 * lum | 0},${92 * lum | 0})`); gr.addColorStop(1, '#020203'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // cabelo
    g.strokeStyle = '#020204'; g.lineWidth = 3.5; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(40 + i * 46, -10); g.bezierCurveTo(60 + i * 40, 40, 190 + i * 12 + Math.sin(u + i) * 3, 52 + i * 3, 220 + i * 6, 84 + i * 2); g.stroke(); }
    // marca da testa
    const ma = .35 + .35 * Math.sin(u * 2) + beat * .3; g.strokeStyle = `rgba(190,50,40,${ma * lum})`; g.lineWidth = 2; g.beginPath(); g.moveTo(224, 28); g.lineTo(224, 58); g.moveTo(216, 38); g.lineTo(224, 46); g.lineTo(232, 38); g.stroke();
    // sobrancelha
    g.strokeStyle = `rgba(6,6,8,${.9})`; g.lineWidth = 7; g.beginPath(); g.moveTo(132, 96); g.quadraticCurveTo(210, 62, 312, 90); g.stroke();
    // olho
    const L = 146, R = 302, eyeY = 128, top = eyeY - 8 - open * 58, bot = eyeY + 6 + open * 26;
    g.save(); g.beginPath(); g.moveTo(L, eyeY + 2); g.quadraticCurveTo(cx - 6, top, R, eyeY + 4); g.quadraticCurveTo(cx + 4, bot, L, eyeY + 2); g.closePath();
    g.fillStyle = '#0a0809'; g.fill(); g.clip();
    gr = g.createRadialGradient(cx, eyeY, 10, cx, eyeY, 90); gr.addColorStop(0, `rgb(${210 * lum | 0},${204 * lum | 0},${190 * lum | 0})`); gr.addColorStop(1, `rgb(${70 * lum | 0},${60 * lum | 0},${60 * lum | 0})`); g.fillStyle = gr; g.fillRect(L, top - 5, R - L, bot - top + 10);
    const lx = Math.sin(u * .7) * 5 * ease(seg(u, 7, 9)), pr = lerp(17, 9, ease(seg(u, 6.4, 9)));
    gr = g.createRadialGradient(cx + lx, eyeY, 2, cx + lx, eyeY, 27); gr.addColorStop(0, '#05080a'); gr.addColorStop(.35, '#0e2a2a'); gr.addColorStop(.8, '#1c5a52'); gr.addColorStop(1, '#06100f'); g.fillStyle = gr; g.beginPath(); g.arc(cx + lx, eyeY, 27, 0, 6.3); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(cx + lx, eyeY, pr, 0, 6.3); g.fill();
    const rf = 1 - ease(seg(u, 6.4, 8.4)); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,${120 + i * 10},50,${.5 * rf * (.5 + .5 * Math.sin(u * 9 + i))})`; g.fillRect(cx + lx - 14 + (i % 3) * 10, eyeY - 12 + ((i / 3) | 0) * 10 + Math.sin(u * 7 + i) * 2, 3, 3); } g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(255,255,255,${.75 * lum})`; g.beginPath(); g.arc(cx + lx - 8, eyeY - 9, 3.2, 0, 6.3); g.fill();
    gr = g.createLinearGradient(0, top, 0, eyeY + 6); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.45, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(L, top, R - L, eyeY - top + 8);
    g.restore();
    g.strokeStyle = '#030304'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(L - 4, eyeY + 2); g.quadraticCurveTo(cx - 6, top - 2, R + 4, eyeY + 4); g.stroke();
    g.strokeStyle = `rgba(40,44,56,${.8 * lum})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(L, eyeY - 14); g.quadraticCurveTo(cx - 6, top - 12 - open * 8, R + 6, eyeY - 8); g.stroke();
    g.beginPath(); g.moveTo(L + 6, eyeY + 7); g.quadraticCurveTo(cx, bot + 4, R - 4, eyeY + 9); g.stroke();
    // nevoa fria
    g.globalCompositeOperation = 'lighter'; fogBand(90, 120, 3, .12 * lum, fogC, u); g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(0,0,0,${beat * .1})`; g.fillRect(0, 0, W, H);
    return 1;
  }

  /* ---------- quadro completo ---------- */
  function frameAt(tt) {
    g.imageSmoothingEnabled = false; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    let sc, u, alpha = 1;
    if (tt < S2) { u = tt - S1; scene1(u); alpha = Math.min(ease(seg(u, 0, 2.4)), 1 - ease(seg(u, 24.8, 25.9))); }
    else if (tt < SF) { u = tt - S2; scene2(u); alpha = Math.min(ease(seg(u, 0, 1.6)), 1 - ease(seg(u, 24.2, 25.8))); }
    else if (tt < S3) { u = tt - SF; sceneF(u); alpha = Math.min(ease(seg(u, 0, 1.0)), 1 - ease(seg(u, 12.6, 14))); }
    else if (tt < S4) { u = tt - S3; scene3(u); alpha = ease(seg(u, 0, 1.4)); }
    else { u = tt - S4; scene4(u); alpha = ease(seg(u, 0, .4)) * (1 - ease(seg(u, 10.6, 12.2))); }
    g.drawImage(grain, Math.floor(Math.random() * 20) - 10, Math.floor(Math.random() * 20) - 10, 448 + 20, 252 + 20);
    g.globalAlpha = .9; g.drawImage(vig, 0, 0); g.globalAlpha = 1;
    if (alpha < 1) { g.fillStyle = `rgba(0,0,0,${1 - alpha})`; g.fillRect(0, 0, W, H); }
  }

  /* ---------- legendas ---------- */
  function updateSubs() {
    let idx = -1; for (let i = 0; i < SUBS.length; i++) if (T >= SUBS[i][0] && T < SUBS[i][1]) { idx = i; break; }
    if (idx === subIdx) return; subIdx = idx;
    if (idx < 0) { subEl.classList.remove('show'); return; }
    const s = SUBS[idx]; subWho.textContent = s[2]; subWho.className = s[2] === 'Bellion' ? 'bel' : s[2] === '' ? 'cap' : 'vz'; subTx.textContent = s[3]; subEl.classList.toggle('cap', s[2] === '');
    subEl.classList.remove('show'); void subEl.offsetWidth; subEl.classList.add('show');
  }
  function audioCues() {
    const A = BM.audio; if (!A || !A.introScene) return;
    const sc = T < S2 ? 1 : T < S3 ? 2 : T < S4 ? 3 : 4; A.introScene(sc);
    const ev = [[19, 'flash'], [S2 + 7.1, 'flash'], [SF + 2.0, 'punch'], [SF + 5.0, 'punch'], [SF + 8.5, 'punch'], [SF + 9.6, 'punch'], [S3 + 10.2, 'boom'], [S3 + 14.6, 'flash']];
    ev.forEach(([tm, k]) => { const key = k + tm; if (T >= tm && !flags[key]) { flags[key] = 1; if (T - tm < .5) A.introHit(k); } });
  }

  /* ---------- controle ---------- */
  function loop(ts) {
    raf = requestAnimationFrame(loop); if (!running) return;
    const dt = Math.min(.05, (ts - lastTs) / 1000); lastTs = ts;
    if (!BM.game.isActive()) return;
    if (ending) { endFade += dt; fadeEl.style.opacity = String(clamp(endFade / .5, 0, 1)); if (endFade > .5) finish(); return; }
    T += dt; if (T >= END) { beginEnd(); return; }
    if (T > S4 + 10.4 && !flags.unhold) { flags.unhold = 1; revealGame(); }
    frameAt(T); updateSubs(); audioCues();
    if (hintEl && T > 7) hintEl.classList.remove('show');
  }
  function revealGame() { // o jogo já está carregado por baixo; a tela preta se abre
    BM.game.hold(false); BM.game.markStarted(); if (BM.audio && BM.audio.introEnd) BM.audio.introEnd();
  }
  function beginEnd() { if (!flags.unhold) revealGame(); finish(); }
  function finish() {
    running = false; ending = false; root.classList.remove('show'); subEl.classList.remove('show'); fadeEl.style.opacity = '0'; if (!flags.unhold) revealGame();
    if (BM.audio && BM.audio.introEnd) BM.audio.introEnd();
    if (BM.ui && BM.ui.banner && !replay) BM.ui.banner(BM.game.debug.room.name);
  }
  I.skip = function () { if (!running || ending) return; ending = true; endFade = 0; if (BM.audio && BM.audio.introScene) BM.audio.introScene(0); BM.game.hold(false); BM.game.markStarted(); flags.unhold = 1; };
  I.start = function (isReplay) {
    if (running) return; replay = !!isReplay; T = 0; subIdx = -2; flags = {}; ending = false; endFade = 0; lastTs = performance.now();
    if (!cv) setup(); fadeEl.style.opacity = '0';
    root.classList.add('show'); running = true; BM.game.hold(true); if (hintEl) hintEl.classList.add('show');
    if (BM.audio && BM.audio.introBegin) BM.audio.introBegin();
    frameAt(0);
  };
  I.seek = function (tt) { if (!cv) setup(); T = tt; frameAt(tt); subIdx = -2; updateSubs(); };
  I.running = () => running;
  I.maybeStart = function () { if (BM.game.needsIntro()) I.start(false); };

  function setup() {
    root = document.getElementById('intro'); cv = document.getElementById('ic'); cv.width = W; cv.height = H; g = cv.getContext('2d', { alpha: false });
    subEl = document.getElementById('intro-sub'); subWho = document.getElementById('intro-who'); subTx = document.getElementById('intro-text'); hintEl = document.getElementById('intro-hint'); fadeEl = document.getElementById('intro-fade');
    fogW = mkFog('150,120,100', .22, 3); fogC = mkFog('120,130,140', .26, 8); grain = mkGrain(); vig = BM.makeVignette();
    glowY = BM.makeGlow(48, [255, 225, 150], .9); glowO = BM.makeGlow(48, [255, 140, 50], .8); glowR = BM.makeGlow(48, [210, 50, 30], .7); glowS = BM.makeGlow(48, [16, 6, 6], 1);
    bs = new BM.Surf(BM.PSURF.w, BM.PSURF.h); bV = { pose: BM.basePose(), hands: [{}, {}], hairLag: 0, hairWave: 0, robeTrail: 0, sashSwing: 0, beadSwing: 0, t: 0 };
    document.getElementById('intro-skip').onclick = e => { e.stopPropagation(); I.skip(); };
    window.addEventListener('keydown', e => { if (!running) return; if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); I.skip(); } }, true);
    raf = requestAnimationFrame(loop);
  }
})();
