/* Metroidvania Bellion — adereços da Cripta do Despertar (túmulo, selos, correntes, porta de pedra, estátua, mesa de itens) */
(function () {
  const BM = window.BM, T = BM.T;
  const P = (BM.props = {});
  const TOMB_X = 10 * T + 8, FLOOR = 14 * T, DOOR_X = 21 * T, DOOR_Y = 9 * T, STATUE_X = 30 * T + 8, TABLE_X = 36 * T;
  P.TOMB_X = TOMB_X; P.DOOR_X = DOOR_X;
  const CRACKS = [[[0, 0], [-4, -6], [-3, -12], [-8, -17]], [[0, 0], [5, 5], [4, 12], [9, 19]], [[0, 0], [7, -4], [10, -11]], [[0, 0], [-6, 6], [-9, 14]], [[-4, -6], [-10, -5], [-14, -9]], [[4, 12], [-1, 17], [1, 24]]];

  function seal(c, env, X, Y, r, a, tt) {
    const pul = 0.55 + 0.45 * Math.sin(tt * 1.7 + X * 0.05);
    env.glowAt(env.glowRed, X, Y, 0.35 * a * pul, r / 14);
    c.lineWidth = 1; c.strokeStyle = `rgba(214,70,48,${0.75 * a * pul + 0.15})`;
    c.beginPath(); c.arc(X, Y, r, 0, 6.3); c.stroke(); c.beginPath(); c.arc(X, Y, r * 0.78, 0, 6.3); c.stroke();
    c.strokeStyle = `rgba(232,178,92,${0.65 * a * pul + 0.12})`; c.beginPath();
    for (let i = 0; i < 7; i++) { const an = -1.57 + ((i * 3) % 7) * 6.2832 / 7; const x = X + Math.cos(an) * r * 0.78, y = Y + Math.sin(an) * r * 0.78; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath(); c.stroke();
    for (let i = 0; i < 28; i++) { const an = i * 6.2832 / 28, l = 2 + (BM.hash(i, 3, Math.round(r)) * 3 | 0); c.beginPath(); c.moveTo(X + Math.cos(an) * r * 0.82, Y + Math.sin(an) * r * 0.82); c.lineTo(X + Math.cos(an) * (r * 0.82 + l), Y + Math.sin(an) * (r * 0.82 + l)); c.stroke(); }
  }
  function chain(c, x0, y0, x1, y1, sag, sw) {
    const n = Math.max(6, Math.hypot(x1 - x0, y1 - y0) / 4 | 0);
    for (let i = 0; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k + sw * Math.sin(k * 3.14), y = y0 + (y1 - y0) * k + Math.sin(k * 3.14) * sag;
      c.fillStyle = i % 2 ? '#3a3f48' : '#6d7480'; if (i % 2) c.fillRect(Math.round(x) - 1, Math.round(y), 2, 3); else c.fillRect(Math.round(x), Math.round(y) - 1, 3, 2);
    }
  }
  function tomb(c, env, X, Y, tt) {
    c.fillStyle = '#16181d'; c.fillRect(X - 54, Y - 7, 108, 7); c.fillStyle = '#2a2e36'; c.fillRect(X - 54, Y - 7, 108, 1);
    c.fillStyle = '#383c46'; c.fillRect(X - 46, Y - 28, 92, 21); c.fillStyle = '#4b505c'; c.fillRect(X - 46, Y - 28, 92, 2); c.fillStyle = '#23262d'; c.fillRect(X - 46, Y - 9, 92, 2);
    c.fillStyle = '#23262d'; for (let i = 0; i < 4; i++) c.fillRect(X - 34 + i * 23, Y - 25, 1, 15);
    c.fillStyle = 'rgba(214,70,48,.7)'; c.fillRect(X - 3, Y - 24, 6, 1); c.fillRect(X - 1, Y - 26, 2, 12); c.fillRect(X - 9, Y - 19, 18, 1); // cruz selada
    // interior aberto (a tampa foi arrancada)
    c.fillStyle = '#05060a'; c.fillRect(X - 40, Y - 32, 80, 5);
    env.glowAt(env.glowTeal, X, Y - 30, 0.5 + 0.12 * Math.sin(tt * 2), 1.9);
    // tampa partida caída
    c.save(); c.translate(X + 62, Y); c.fillStyle = '#2d313a'; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-2, -24); c.lineTo(10, -22); c.lineTo(34, 0); c.closePath(); c.fill();
    c.fillStyle = '#434853'; c.beginPath(); c.moveTo(-2, -24); c.lineTo(10, -22); c.lineTo(11, -19); c.lineTo(-3, -21); c.closePath(); c.fill();
    c.fillStyle = 'rgba(214,70,48,.6)'; c.fillRect(8, -12, 1, 7); c.fillRect(5, -9, 7, 1); c.restore();
    // elipse ritual no chão
    c.strokeStyle = `rgba(214,70,48,${0.35 + 0.2 * Math.sin(tt * 1.5)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(X, Y + 1, 86, 7, 0, 0, 6.3); c.stroke(); c.beginPath(); c.ellipse(X, Y + 1, 70, 5, 0, 0, 6.3); c.stroke();
    for (let i = 0; i < 40; i++) { const an = i * 6.2832 / 40, rx = Math.cos(an) * 78, ry = Math.sin(an) * 6; if (ry < -1) continue; c.fillStyle = `rgba(232,178,92,${0.4 + 0.3 * Math.sin(tt * 2 + i)})`; c.fillRect(Math.round(X + rx), Math.round(Y + ry), 1, 1 + (i % 3 === 0)); }
  }
  function statue(c, env, X, Y, tt) {
    c.fillStyle = '#23262d'; c.fillRect(X - 20, Y - 9, 40, 9); c.fillStyle = '#3a3f49'; c.fillRect(X - 20, Y - 9, 40, 1); c.fillStyle = '#4b505c'; c.fillRect(X - 16, Y - 14, 32, 5);
    // corpo encapuzado de monge, mãos em prece
    c.fillStyle = '#434853'; c.beginPath(); c.moveTo(X - 15, Y - 14); c.lineTo(X - 10, Y - 56); c.lineTo(X - 9, Y - 70); c.quadraticCurveTo(X, Y - 88, X + 9, Y - 70); c.lineTo(X + 10, Y - 56); c.lineTo(X + 15, Y - 14); c.closePath(); c.fill();
    c.fillStyle = '#5c626f'; c.beginPath(); c.moveTo(X - 15, Y - 14); c.lineTo(X - 10, Y - 56); c.lineTo(X - 9, Y - 70); c.quadraticCurveTo(X - 6, Y - 82, X - 2, Y - 85); c.lineTo(X - 5, Y - 56); c.lineTo(X - 9, Y - 14); c.closePath(); c.fill();
    c.fillStyle = '#2c3038'; c.beginPath(); c.moveTo(X + 8, Y - 14); c.lineTo(X + 5, Y - 56); c.lineTo(X + 9, Y - 70); c.lineTo(X + 10, Y - 56); c.lineTo(X + 15, Y - 14); c.closePath(); c.fill();
    c.fillStyle = '#0c0d11'; c.beginPath(); c.ellipse(X, Y - 68, 5, 7, 0, 0, 6.3); c.fill(); // rosto na sombra do capuz
    c.fillStyle = '#6a717e'; c.fillRect(X - 5, Y - 46, 10, 7); c.fillStyle = '#4b505c'; c.fillRect(X - 1, Y - 46, 2, 7); // mãos
    c.fillStyle = 'rgba(70,110,80,.35)'; for (let i = 0; i < 7; i++) c.fillRect(X - 14 + i * 4, Y - 14 - (i % 3) * 3, 3, 2); // musgo
    env.glowAt(env.glowTeal, X, Y - 44, 0.14 + 0.05 * Math.sin(tt * 2), 1.4);
  }
  function table(c, env, X, Y, tt) {
    c.fillStyle = '#23262d'; c.fillRect(X - 8, Y - 12, 80 + 16, 12); c.fillStyle = '#3d424d'; c.fillRect(X - 8, Y - 12, 96, 2); c.fillStyle = '#16181d'; c.fillRect(X - 4, Y - 2, 88, 2);
    c.fillStyle = '#4b505c'; c.fillRect(X + 40, Y - 14, 1, 2);
    env.glowAt(env.glowGold, X + 40, Y - 20, 0.28 + 0.06 * Math.sin(tt * 3), 1.9);
  }
  function mumTomb(c, env, X, Y, tt, m) {
    c.fillStyle = '#16181d'; c.fillRect(X - 46, Y - 6, 92, 6); c.fillStyle = '#2a2e36'; c.fillRect(X - 46, Y - 6, 92, 1);
    c.fillStyle = '#383c46'; c.fillRect(X - 40, Y - 26, 80, 20); c.fillStyle = '#4b505c'; c.fillRect(X - 40, Y - 26, 80, 2); c.fillStyle = '#23262d'; c.fillRect(X - 40, Y - 8, 80, 2);
    c.fillStyle = '#23262d'; for (let i = 0; i < 3; i++) c.fillRect(X - 26 + i * 26, Y - 23, 1, 14);
    c.fillStyle = 'rgba(190,150,70,.55)'; c.fillRect(X - 14, Y - 20, 28, 1); c.fillRect(X - 10, Y - 15, 20, 1);
    const open = m >= 1.1, tm = Math.max(0, m);
    if (m >= 0 && m < 1.1) { // tampa treme
      const j = Math.round(Math.sin(tm * 60) * Math.min(1.6, tm * 2.4)), up = tm > 0.6 ? Math.round((tm - 0.6) * 5) : 0;
      c.fillStyle = '#434853'; c.fillRect(X - 42 + j, Y - 33 - up, 84, 7); c.fillStyle = '#5b6270'; c.fillRect(X - 42 + j, Y - 33 - up, 84, 1);
      c.fillStyle = 'rgba(214,70,48,.75)'; c.fillRect(X - 1 + j, Y - 32 - up, 2, 5);
      env.glowAt(env.glowRed, X, Y - 30, 0.25 + 0.2 * Math.sin(tm * 14), 1.3);
    } else if (m < 0) { // fechado, selado
      c.fillStyle = '#434853'; c.fillRect(X - 42, Y - 33, 84, 7); c.fillStyle = '#5b6270'; c.fillRect(X - 42, Y - 33, 84, 1);
      c.fillStyle = 'rgba(214,70,48,.7)'; c.fillRect(X - 1, Y - 32, 2, 5); c.fillRect(X - 4, Y - 30, 8, 1);
      env.glowAt(env.glowRed, X, Y - 30, 0.1 + 0.05 * Math.sin(tt * 2), 1.1);
    } else { // aberto: a tampa voa e cai ao lado
      const k = Math.min(1, (m - 1.1) / 0.6), e = k * k, lx = X + 4 + e * 66, ly = Y - 33 + e * 33, ang = e * 0.5;
      c.fillStyle = '#05060a'; c.fillRect(X - 36, Y - 29, 72, 4); env.glowAt(env.glowTeal, X, Y - 28, 0.4, 1.5);
      c.save(); c.translate(lx, ly); c.rotate(ang); c.fillStyle = '#434853'; c.fillRect(-42, -3, 84, 7); c.fillStyle = '#5b6270'; c.fillRect(-42, -3, 84, 1); c.restore();
    }
  }
  P.drawBack = function (c, env, room, cx, cy, tt, mt) {
    const X = n => Math.round(n - cx), Y = n => Math.round(n - cy);
    // selos na parede
    seal(c, env, X(TOMB_X), Y(7 * T + 4), 34, 1, tt); seal(c, env, X(4.6 * T), Y(8 * T), 17, .85, tt); seal(c, env, X(17.6 * T), Y(8.2 * T), 17, .85, tt);
    seal(c, env, X(27 * T), Y(8 * T), 14, .35, tt + 2); seal(c, env, X(43 * T), Y(7.6 * T), 16, .3, tt + 1);
    // correntes presas ao túmulo
    const sw = Math.sin(tt * .8) * 1.5;
    chain(c, X(TOMB_X - 46), Y(FLOOR - 24), X(TOMB_X - 96), Y(5 * T + 6), 10, sw); chain(c, X(TOMB_X + 46), Y(FLOOR - 24), X(TOMB_X + 96), Y(5 * T + 6), 10, -sw);
    chain(c, X(TOMB_X - 30), Y(FLOOR - 30), X(TOMB_X - 40), Y(5 * T + 6), 6, sw); chain(c, X(TOMB_X + 30), Y(FLOOR - 30), X(TOMB_X + 40), Y(5 * T + 6), 6, -sw);
    // talismãs de papel pendurados
    for (let i = 0; i < 7; i++) { const x = TOMB_X - 110 + i * 36 + (i % 2) * 6, sway = Math.sin(tt * 1.3 + i) * 2; c.fillStyle = '#3a3f48'; c.fillRect(X(x), Y(5 * T + 6), 1, 8 + (i % 3) * 5); c.fillStyle = '#cdbf99'; c.fillRect(X(x) - 2 + Math.round(sway), Y(5 * T + 14 + (i % 3) * 5), 5, 12); c.fillStyle = '#b02e26'; c.fillRect(X(x) + Math.round(sway), Y(5 * T + 16 + (i % 3) * 5), 1, 7); c.fillRect(X(x) - 1 + Math.round(sway), Y(5 * T + 19 + (i % 3) * 5), 3, 1); }
    tomb(c, env, X(TOMB_X), Y(FLOOR), tt);
    statue(c, env, X(STATUE_X), Y(FLOOR), tt);
    table(c, env, X(TABLE_X), Y(FLOOR), tt);
    mumTomb(c, env, X(47.5 * T), Y(FLOOR), tt, mt ? mt.t : -1);
  };
  P.drawDoor = function (c, env, room, cx, cy, tt, door, open) {
    if (open && door.anim < 0) return;
    const X = Math.round(DOOR_X - cx), Y = Math.round(DOOR_Y - cy), lift = door.anim >= 0 ? Math.round(BM.clamp(door.anim, 0, 1) * 82) : 0;
    const jx = door.shake > 0 ? Math.round((Math.random() - .5) * 2.4 * Math.min(1, door.shake * 4)) : 0;
    c.save(); c.beginPath(); c.rect(X - 4, Y - 2, 40, 84); c.clip();
    c.translate(X + jx, Y - lift);
    c.fillStyle = '#4e5461'; c.fillRect(0, 0, 32, 80); c.fillStyle = '#6b7381'; c.fillRect(0, 0, 3, 80); c.fillRect(0, 0, 32, 2); c.fillStyle = '#2c3038'; c.fillRect(29, 0, 3, 80); c.fillRect(0, 78, 32, 2);
    c.fillStyle = '#383c46'; for (let i = 1; i < 4; i++) c.fillRect(3, i * 20, 26, 1);
    c.fillStyle = '#5b6270'; for (let i = 0; i < 4; i++) { c.fillRect(5, 3 + i * 20, 2, 2); c.fillRect(25, 3 + i * 20, 2, 2); }
    const pul = .5 + .5 * Math.sin(tt * 2 + 1);
    c.strokeStyle = `rgba(214,70,48,${.5 + .4 * pul})`; c.lineWidth = 1; c.beginPath(); c.arc(16, 40, 11, 0, 6.3); c.stroke(); c.beginPath(); c.arc(16, 40, 7, 0, 6.3); c.stroke();
    c.strokeStyle = `rgba(232,178,92,${.4 + .3 * pul})`; for (let i = 0; i < 8; i++) { const an = i * .785; c.beginPath(); c.moveTo(16 + Math.cos(an) * 7, 40 + Math.sin(an) * 7); c.lineTo(16 + Math.cos(an) * 11, 40 + Math.sin(an) * 11); c.stroke(); }
    c.fillStyle = `rgba(232,178,92,${.5 + .3 * pul})`; c.fillRect(15, 38, 2, 4);
    c.fillStyle = 'rgba(214,70,48,.5)'; for (let i = 0; i < 5; i++) { c.fillRect(8, 8 + i * 4, 1, 2); c.fillRect(23, 8 + i * 4, 1, 2); c.fillRect(8, 56 + i * 4, 1, 2); c.fillRect(23, 56 + i * 4, 1, 2); }
    const nc = Math.floor(BM.clamp(door.prog, 0, 1) * CRACKS.length); c.strokeStyle = '#0b0c10'; c.lineWidth = 1;
    for (let k = 0; k < nc; k++) { c.beginPath(); CRACKS[k].forEach((q, i) => i ? c.lineTo(16 + q[0], 40 + q[1]) : c.moveTo(16 + q[0], 40 + q[1])); c.stroke(); }
    c.restore();
    c.fillStyle = '#1b1d23'; c.fillRect(X - 5, Y - 6, 42, 6); c.fillStyle = '#3d424d'; c.fillRect(X - 5, Y - 6, 42, 1); // verga
    if (door.anim < 0) env.glowAt(env.glowRed, X + 16, Y + 40, .18 + .1 * Math.sin(tt * 2), 1.3);
  };
  P.drawTableItems = function () { };
})();
