/* Metroidvania Bellion — cenário: tiles de pedra, fundo gótico em camadas, névoa, vinheta */
(function () {
  const BM = window.BM, T = BM.T, P = BM.P, C = BM.col, hash = BM.hash;
  const lerpC = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const hx = (h) => { const s = h.replace('#', ''); return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; };
  const ST = [P.stone0, P.stone1, P.stone2, P.stone3, P.stone4, P.stone5, P.stone6].map(hx);
  const GOLD = [P.gold0, P.gold1, P.gold2, P.gold3].map(hx);
  const pack = (c, a) => BM.rgba(Math.max(0, Math.min(255, c[0] | 0)), Math.max(0, Math.min(255, c[1] | 0)), Math.max(0, Math.min(255, c[2] | 0)), a === undefined ? 255 : a);

  /* ---------- Tiles ---------- */
  BM.renderTiles = function (room) {
    const W = room.pw, H = room.ph, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'), img = cx.createImageData(W, H), u = new Uint32Array(img.data.buffer);
    const solid = (x, y) => { const v = room.at(x, y); return v === 1 || v === 4 || v === 5; };
    const dist = (x, y) => { // distância (em tiles) até o vazio mais próximo, até 4
      for (let d = 1; d <= 3; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== d) continue;
        if (!solid(x + dx, y + dy) && room.at(x + dx, y + dy) !== 2 && x + dx >= 0 && x + dx < room.w && y + dy >= 0 && y + dy < room.h) return d;
      }
      return 4;
    };
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      const v = room.at(tx, ty);
      if (v !== 1 && v !== 4) continue;
      const up = solid(tx, ty - 1), dn = solid(tx, ty + 1), lf = solid(tx - 1, ty), rt = solid(tx + 1, ty);
      const d = dist(tx, ty), depthDark = d >= 4 ? 0.55 : d === 3 ? 0.72 : d === 2 ? 0.88 : 1;
      const mossy = hash(tx, ty, 77) < 0.35;
      for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
        const X = tx * T + px, Y = ty * T + py;
        const brow = ty * 2 + (py >> 3), off = (brow & 1) * 8, bxp = X + off, bid = hash((bxp >> 4), brow, 3);
        const mortar = (py & 7) === 7 || (bxp & 15) === 15;
        let lvl = 2 + bid * 2.2 + (hash(X, Y, 5) - 0.5) * 0.9;
        let c = lerpC(ST[Math.min(5, Math.floor(lvl))], ST[Math.min(6, Math.floor(lvl) + 1)], lvl - Math.floor(lvl));
        if (mortar) c = ST[0];
        else if ((py & 7) === 0) c = lerpC(c, ST[5], 0.22);
        if (hash(X >> 1, Y >> 1, 9) < 0.03) c = lerpC(c, ST[0], 0.6);       // rachaduras
        // bordas iluminadas
        if (!up && py < 3) { c = lerpC(c, ST[6], py === 0 ? 0.85 : py === 1 ? 0.45 : 0.2); if (mossy && py < 2 && hash(X, ty, 4) < 0.6) c = lerpC(c, hx('#3b6a52'), 0.5); }
        if (!up && py === 3 && hash(tx >> 1, ty, 21) < 0.22 && px > 1 && px < 14) c = lerpC(GOLD[0], GOLD[2], hash(X, 1, 2));      // friso dourado apagado
        if (!lf && px === 0) c = lerpC(c, ST[5], 0.5);
        if (!rt && px === T - 1) c = lerpC(c, ST[0], 0.5);
        if (!dn && py > 12) c = lerpC(c, ST[0], py === T - 1 ? 0.8 : 0.4);
        c = [c[0] * depthDark, c[1] * depthDark, c[2] * depthDark * 1.02];
        if (v === 4) c = lerpC(c, hx(P.glass2), 0.35);
        u[Y * W + X] = pack(c);
      }
    }
    // espinhos de osso
    for (let ty = 0; ty < room.h; ty++) for (let tx = 0; tx < room.w; tx++) {
      if (room.at(tx, ty) !== 3) continue;
      for (let k = 0; k < 4; k++) {
        const bx = tx * T + 1 + k * 4, tip = ty * T + 4 + ((tx + k) % 2) * 2;
        for (let y = tip; y < ty * T + T; y++) {
          const w = Math.max(0, Math.round((y - tip) / 4.5)); // largura cresce
          for (let x = bx + 1 - w; x <= bx + 1 + w && x < bx + 3; x++) {
            const l = (x - (bx + 1 - w)) < 1;
            u[y * W + x] = pack(l ? hx('#cfc8b4') : hx('#8b8472'));
          }
        }
        u[tip * W + bx + 1] = pack(hx(P.blood));
        u[(tip + 1) * W + bx + 1] = pack(hx('#6a2420'));
      }
    }
    cx.putImageData(img, 0, 0);
    return cv;
  };

  /* ---------- Fundo gótico ---------- */
  function ogive(g, x, yBase, w, hgt) {          // caminho de arco ogival
    const xm = x + w / 2;
    g.beginPath();
    g.moveTo(x, yBase);
    g.lineTo(x, yBase - hgt * 0.55);
    g.bezierCurveTo(x, yBase - hgt * 0.8, xm - w * 0.2, yBase - hgt * 0.92, xm, yBase - hgt);
    g.bezierCurveTo(xm + w * 0.2, yBase - hgt * 0.92, x + w, yBase - hgt * 0.8, x + w, yBase - hgt * 0.55);
    g.lineTo(x + w, yBase);
    g.closePath();
  }
  function threshold(cv) {
    const g = cv.getContext('2d'), id = g.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
    g.putImageData(id, 0, 0);
  }
  function window_(g, x, yBase, w, hgt, seed) {
    // vitral ogival verde-azulado com travessas
    ogive(g, x, yBase, w, hgt);
    const grad = g.createLinearGradient(0, yBase - hgt, 0, yBase);
    grad.addColorStop(0, P.glass3); grad.addColorStop(0.25, P.glass2); grad.addColorStop(0.7, P.glass1); grad.addColorStop(1, P.glass0);
    g.fillStyle = grad; g.fill();
    g.save(); ogive(g, x, yBase, w, hgt); g.clip();
    const R = BM.rng(seed);
    for (let i = 0; i < 14; i++) {        // cacos de vidro
      g.fillStyle = `rgba(${(20 + R() * 60) | 0},${(120 + R() * 110) | 0},${(120 + R() * 100) | 0},${0.25 + R() * 0.35})`;
      const px = x + R() * w, py = yBase - R() * hgt;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + 3 + R() * 6, py + R() * 4); g.lineTo(px + R() * 4, py + 4 + R() * 7); g.closePath(); g.fill();
    }
    g.strokeStyle = '#0b1514'; g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(x + w / 2, yBase); g.lineTo(x + w / 2, yBase - hgt);
    g.moveTo(x, yBase - hgt * 0.45); g.lineTo(x + w, yBase - hgt * 0.45);
    g.moveTo(x, yBase - hgt * 0.2); g.lineTo(x + w, yBase - hgt * 0.2);
    g.stroke();
    g.beginPath(); g.arc(x + w / 2, yBase - hgt * 0.68, w * 0.2, 0, 7); g.stroke();
    g.restore();
    ogive(g, x, yBase, w, hgt); g.strokeStyle = '#06090a'; g.lineWidth = 2; g.stroke();
  }

  BM.renderBackground = function (room, seed) {
    const VW = BM.VW, VH = BM.VH;
    // camada 0 — céu dramático quente apagado + ruínas distantes (paralaxe .25)
    const f0 = 0.25, w0 = Math.ceil(VW + (room.pw - VW) * f0) + 8, h0 = Math.ceil(VH + (room.ph - VH) * f0) + 8;
    const L0 = document.createElement('canvas'); L0.width = w0; L0.height = h0;
    let g = L0.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, h0);
    sky.addColorStop(0, '#1a1512'); sky.addColorStop(0.45, '#3a2c22'); sky.addColorStop(0.78, '#6a4a30'); sky.addColorStop(1, '#2a1e18');
    g.fillStyle = sky; g.fillRect(0, 0, w0, h0);
    const R = BM.rng(seed * 31 + 7);
    for (let i = 0; i < 16; i++) {                    // nuvens riscadas
      g.fillStyle = `rgba(${(90 + R() * 50) | 0},${(60 + R() * 30) | 0},${(40 + R() * 20) | 0},${0.12 + R() * 0.15})`;
      g.fillRect(R() * w0, R() * h0 * 0.8, 40 + R() * 120, 2 + R() * 5);
    }
    g.fillStyle = '#12100f';                          // silhuetas de torres/arcobotantes em ruínas
    for (let x = -10; x < w0; x += 38 + R() * 40) {
      const th = 50 + R() * 110, tw = 14 + R() * 22, by = h0 * 0.85;
      g.fillRect(x, by - th, tw, th + 40);
      g.beginPath(); g.moveTo(x - 2, by - th); g.lineTo(x + tw / 2, by - th - 20 - R() * 24); g.lineTo(x + tw + 2, by - th); g.fill();
      if (R() < 0.5) g.clearRect(x + tw / 2 - 2, by - th * 0.6, 4, 12);
    }
    threshold(L0);
    // camada 1 — nave gótica com vitrais (paralaxe .5)
    const f1 = 0.5, w1 = Math.ceil(VW + (room.pw - VW) * f1) + 16, h1 = Math.ceil(VH + (room.ph - VH) * f1) + 16;
    const L1 = document.createElement('canvas'); L1.width = w1; L1.height = h1;
    g = L1.getContext('2d');
    const bay = 112, floorY = h1 - 24;
    const R1 = BM.rng(seed * 17 + 3);
    for (let x = -20, i = 0; x < w1; x += bay, i++) {
      const bh = 150 + ((i * 37) % 3) * 24;
      // parede de fundo
      g.fillStyle = '#10131a'; g.fillRect(x, floorY - 260, bay, 280);
      // colunas
      for (const cxx of [x, x + bay - 16]) {
        const cg = g.createLinearGradient(cxx, 0, cxx + 16, 0);
        cg.addColorStop(0, '#0e1116'); cg.addColorStop(0.45, '#262b33'); cg.addColorStop(1, '#0b0d11');
        g.fillStyle = cg; g.fillRect(cxx, floorY - 260, 16, 262);
        g.fillStyle = '#323843'; g.fillRect(cxx - 2, floorY - 260 + 2, 20, 4);
        g.fillStyle = '#0a0b0e'; g.fillRect(cxx - 3, floorY - 4, 22, 6);
      }
      // arco ogival com moldura e vitral
      ogive(g, x + 16, floorY - 6, bay - 32, bh + 20); g.fillStyle = '#1b1f27'; g.fill();
      window_(g, x + 24, floorY - 40, bay - 48, bh - 24, seed + i * 5);
      // nicho escuro embaixo
      g.fillStyle = '#07080b'; g.fillRect(x + 30, floorY - 40, bay - 60, 40);
      if ((i + seed) % 3 === 0) {                     // estátua quebrada
        g.fillStyle = '#1a1d23'; g.fillRect(x + bay / 2 - 5, floorY - 36, 10, 36); g.fillStyle = '#2a2f37'; g.fillRect(x + bay / 2 - 4, floorY - 36, 3, 36);
        g.fillStyle = '#1a1d23'; g.fillRect(x + bay / 2 - 4, floorY - 44, 8, 8);
      }
    }
    threshold(L1);
    // névoa sobre a camada 1 (gradiente)
    const fog = g.createLinearGradient(0, h1 - 120, 0, h1);
    fog.addColorStop(0, 'rgba(40,70,70,0)'); fog.addColorStop(1, 'rgba(40,70,70,0.55)');
    g.fillStyle = fog; g.fillRect(0, h1 - 120, w1, 120);
    return { L0, L1, f0, f1 };
  };

  /* ---------- Decoração fixa por sala (correntes, sinos quebrados, estandartes) ---------- */
  BM.renderDecor = function (room, seed) {
    const cv = document.createElement('canvas'); cv.width = room.pw; cv.height = room.ph;
    const g = cv.getContext('2d'), R = BM.rng(seed * 101 + 5);
    const solid = (x, y) => { const v = room.at(x, y); return v === 1 || v === 4 || v === 5; };
    // correntes pendendo do teto
    for (let tx = 3; tx < room.w - 3; tx++) {
      if (R() > 0.1) continue;
      let ty = 0; while (ty < room.h && solid(tx, ty)) ty++;
      if (ty >= room.h - 2) continue;
      const len = 3 + Math.floor(R() * 6) * 1, x = tx * T + 8;
      for (let y = ty * T; y < (ty + len) * T; y += 4) {
        g.fillStyle = (y / 4) % 2 ? '#3a3a3c' : '#6a6a68'; g.fillRect(x - ((y / 4) % 2), y, 2, 3);
      }
      if (R() < 0.45) {   // sino quebrado na ponta
        const by = (ty + len) * T;
        g.fillStyle = '#4a3a1c'; g.beginPath(); g.moveTo(x - 9, by + 16); g.lineTo(x - 5, by + 2); g.lineTo(x + 5, by + 2); g.lineTo(x + 9, by + 16); g.lineTo(x + 6, by + 18); g.lineTo(x + 2, by + 14); g.lineTo(x - 3, by + 19); g.closePath(); g.fill();
        g.fillStyle = '#7a6126'; g.fillRect(x - 6, by + 4, 3, 10);
        g.fillStyle = '#a98a3a'; g.fillRect(x - 5, by + 4, 1, 8);
      } else if (R() < 0.5) {  // estandarte rasgado
        g.fillStyle = '#2a1416'; g.fillRect(x - 6, (ty + len - 1) * T, 12, 28);
        g.fillStyle = '#4a2024'; g.fillRect(x - 6, (ty + len - 1) * T, 3, 28);
        g.clearRect(x - 6, (ty + len - 1) * T + 24, 4, 4); g.clearRect(x + 1, (ty + len - 1) * T + 26, 5, 3);
        g.fillStyle = '#7a6126'; g.fillRect(x - 6, (ty + len - 1) * T, 12, 2);
      }
    }
    // entulho e ossos no chão
    for (let tx = 3; tx < room.w - 3; tx++) {
      if (R() > 0.12) continue;
      let ty = 1; while (ty < room.h && !solid(tx, ty)) ty++;
      if (ty >= room.h || room.at(tx, ty - 1) !== 0) continue;
      const x = tx * T + 2 + R() * 8, y = ty * T;
      g.fillStyle = '#23272e'; g.fillRect(x, y - 3, 6, 3); g.fillRect(x + 2, y - 5, 4, 2);
      g.fillStyle = '#3d434d'; g.fillRect(x, y - 3, 6, 1);
    }
    return cv;
  };

  /* ---------- sprites auxiliares pré-renderizados ---------- */
  BM.makeGlow = function (r, rgb, a) {
    const cv = document.createElement('canvas'); cv.width = cv.height = r * 2;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`); gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return cv;
  };
  BM.makeVignette = function () {
    const cv = document.createElement('canvas'); cv.width = BM.VW; cv.height = BM.VH;
    const g = cv.getContext('2d'), gr = g.createRadialGradient(BM.VW / 2, BM.VH / 2, BM.VH * 0.35, BM.VW / 2, BM.VH / 2, BM.VW * 0.62);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)');
    g.fillStyle = gr; g.fillRect(0, 0, BM.VW, BM.VH); return cv;
  };
  BM.makeMist = function () {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const g = cv.getContext('2d'), R = BM.rng(99);
    for (let i = 0; i < 34; i++) {
      const x = R() * 256, y = 20 + R() * 40, r = 14 + R() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(120,170,160,0.20)'); gr.addColorStop(1, 'rgba(120,170,160,0)');
      g.fillStyle = gr;
      for (const dx of [-256, 0, 256]) { g.save(); g.translate(dx, 0); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    }
    return cv;
  };
})();
