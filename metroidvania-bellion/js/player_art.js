/* Metroidvania Bellion — Bellion articulado (esqueleto + pixel art por código)
   Convenção: sprite virado para a direita. Ângulos em graus: 0 = para baixo, + = para a frente. */
(function () {
  const BM = window.BM, P = BM.P, C = BM.col, D = BM.dir;
  const OX = 64, OY = 84;       // origem (pés, centro) dentro da superfície 128x96
  BM.PSURF = { w: 128, h: 96, ox: OX, oy: OY };

  const pal = {
    robe: [C(P.robe0), C(P.robe1), C(P.robe2)],
    robeFar: [C('#04060d'), C(P.robe0), C(P.robe1)],
    cowl: [C(P.robe1), C(P.robe2), C(P.robe3)],
    skin: [C(P.skin0), C(P.skin1), C(P.skin2)],
    skinFar: [C('#7d5a4c'), C(P.skin0), C(P.skin1)],
    hair: [C(P.hair0), C(P.hair1), C(P.hair2)],
    sash: [C(P.sash0), C(P.sash1), C(P.sash2)],
    bead: [C(P.bead0), C(P.bead1), C(P.bead2)],
    wrap: [C('#05070f'), C(P.robe0), C(P.robe1)],
    sandal: [C('#2a1a10'), C('#4a2f1c'), C('#6a4a2c')]
  };
  const OL = C('#05060b'), OLR = C('#070b18');

  /* ---------- Pose ---------- */
  BM.basePose = function () {
    return { lean: 2, head: 0, tF: 6, kF: 4, tB: -4, kB: 3, fF: 0, fB: 0, aFs: 8, aFe: 14, aBs: -6, aBe: 14, drop: 0, flare: 0, ground: 1, fistF: 0, fistB: 0, twist: 0 };
  };
  const lerpPose = (a, b, t) => { const o = {}; for (const k in a) o[k] = a[k] + ((b[k] === undefined ? a[k] : b[k]) - a[k]) * t; return o; };
  BM.lerpPose = lerpPose;
  const with_ = (o) => Object.assign(BM.basePose(), o);

  function legs(p, ph, A, K0, K1, arm, elbow) {
    p.tF = A * Math.sin(ph);
    p.kF = K0 + K1 * Math.max(0, Math.cos(ph + 0.5));
    p.tB = A * Math.sin(ph + Math.PI);
    p.kB = K0 + K1 * Math.max(0, Math.cos(ph + Math.PI + 0.5));
    p.fF = -22 * Math.max(0, -Math.sin(ph)); p.fB = -22 * Math.max(0, Math.sin(ph));
    p.aFs = arm * Math.sin(ph + Math.PI) + 6; p.aFe = elbow + 8 * Math.max(0, Math.sin(ph + Math.PI));
    p.aBs = arm * Math.sin(ph) - 6; p.aBe = elbow + 8 * Math.max(0, Math.sin(ph));
  }

  /* keyframes de ataque: W (preparação), S (golpe), R (volta) */
  const ATK = {
    1: { W: with_({ lean: -2, aFs: -12, aFe: 100, aBs: 38, aBe: 100, tF: 26, kF: 14, tB: -22, kB: 10, twist: -1 }),
         S: with_({ lean: 14, aFs: 88, aFe: 2, aBs: 36, aBe: 104, tF: 34, kF: 14, tB: -26, kB: 8, drop: 1, twist: 1, fistF: 1 }) },
    2: { W: with_({ lean: -3, aFs: 40, aFe: 100, aBs: -16, aBe: 100, tF: 22, kF: 12, tB: -26, kB: 14 }),
         S: with_({ lean: 19, aFs: 38, aFe: 104, aBs: 86, aBe: 2, tF: 30, kF: 16, tB: -30, kB: 6, drop: 1, fistB: 1 }) },
    3: { W: with_({ lean: -6, aFs: -34, aFe: 55, aBs: 42, aBe: 100, tF: 38, kF: 50, tB: -20, kB: 20, drop: 4 }),
         S: with_({ lean: 10, aFs: 132, aFe: 6, aBs: 28, aBe: 96, tF: 24, kF: 8, tB: -8, kB: 4, drop: -1, fistF: 1 }) },
    4: { W: with_({ lean: -9, aFs: -52, aFe: 24, aBs: -62, aBe: 20, tF: 40, kF: 48, tB: -30, kB: 34, drop: 5, head: -4 }),
         S: with_({ lean: 24, aFs: 18, aFe: 60, aBs: 6, aBe: 54, tF: 46, kF: 26, tB: -38, kB: 8, drop: 3, head: 6 }) }
  };
  const ease = t => t * t * (3 - 2 * t);
  function atkPose(step, at) {
    const K = ATK[step] || ATK[1];
    const R = with_({ lean: 6, aFs: 20, aFe: 50, aBs: 20, aBe: 60, tF: 18, kF: 10, tB: -14, kB: 8 });
    if (at < 0.3) return lerpPose(R, K.W, ease(at / 0.3));
    if (at < 0.5) return lerpPose(K.W, K.S, ease((at - 0.3) / 0.2));
    return lerpPose(K.S, R, ease((at - 0.5) / 0.5));
  }
  BM.atkPhase = at => (at < 0.3 ? 0 : at < 0.5 ? 1 : 2);

  /* pose alvo a partir do estado lógico */
  BM.playerTarget = function (S) {
    const p = BM.basePose(), t = S.t || 0;
    switch (S.mode) {
      case 'idle': {
        const b = Math.sin(t * 2.3);
        p.lean = 2.5 + b * 1.2; p.head = b * 1.2; p.drop = 0.3 * b;
        p.aFs = 8 + b * 2; p.aFe = 16; p.aBs = -5 - b * 2; p.aBe = 16;
        p.tF = 7; p.kF = 3; p.tB = -5; p.kB = 3;
        break;
      }
      case 'walk': legs(p, S.phase, 24, 5, 34, 24, 18); p.lean = 5; p.drop = 0.5 * Math.abs(Math.cos(S.phase)); break;
      case 'run': legs(p, S.phase, 50, 12, 88, 52, 76); p.lean = 14; p.head = -3; p.flare = 0.2; break;
      case 'crouch': Object.assign(p, { lean: 18, tF: 62, kF: 108, tB: 34, kB: 96, drop: 8, aFs: 40, aFe: 70, aBs: 22, aBe: 64, head: -6 }); break;
      case 'jump': Object.assign(p, { lean: 7, tF: 66, kF: 82, tB: -14, kB: 34, aFs: 84, aFe: 36, aBs: -56, aBe: 22, ground: 0, flare: 0.5, head: -3 }); break;
      case 'fall': Object.assign(p, { lean: 3, tF: 22, kF: 26, tB: -12, kB: 30, aFs: 122, aFe: 12, aBs: -118, aBe: 12, ground: 0, flare: 1, head: -2 }); break;
      case 'land': {
        const k = Math.max(0, 1 - t / 0.2);
        Object.assign(p, { lean: 10 + 8 * k, tF: 38 + 20 * k, kF: 70 + 34 * k, tB: 22 + 14 * k, kB: 66 + 28 * k, drop: 4 + 4 * k, aFs: 46, aFe: 60, aBs: 30, aBe: 60 });
        break;
      }
      case 'dash': Object.assign(p, { lean: 56, head: -16, tF: -42, kF: 18, tB: -72, kB: 8, aFs: -78, aFe: 4, aBs: -88, aBe: 2, ground: 0, flare: 0.2, drop: 2 }); break;
      case 'hurt': Object.assign(p, { lean: -14, head: -10, tF: 8, kF: 16, tB: -16, kB: 24, aFs: 74, aFe: 30, aBs: 52, aBe: 24, ground: S.grounded ? 1 : 0 }); break;
      case 'meditate': Object.assign(p, { lean: 3, head: 10, tF: 30, kF: 132, tB: 74, kB: 150, fF: 20, fB: 70, drop: 12, aFs: 48, aFe: 104, aBs: 40, aBe: 108 }); p.lean += Math.sin(t * 1.6) * 0.8; break;
      case 'rise': {
        const k = BM.clamp(t / 1.4, 0, 1), e = ease(k);
        const a = Object.assign(BM.basePose(), { lean: 3, head: 10, tF: 30, kF: 132, tB: 74, kB: 150, fF: 20, fB: 70, drop: 12, aFs: 48, aFe: 104, aBs: 40, aBe: 108 });
        return lerpPose(a, BM.playerTarget({ mode: 'idle', t }), e);
      }
      case 'dead': Object.assign(p, { lean: -30, head: -18, tF: 20, kF: 40, tB: -10, kB: 20, aFs: 84, aFe: 40, aBs: 60, aBe: 40, ground: 0 }); break;
      case 'attack': {
        const q = atkPose(S.step, S.at);
        if (!S.grounded) { q.ground = 0; }
        return q;
      }
      default: break;
    }
    return p;
  };

  /* alvos das mãos espectrais (coordenadas locais, pés = 0,0) */
  BM.handTargets = function (S, J, V) {
    const t = S.t || 0, bob = Math.sin(t * 2.2) * 1.8, bob2 = Math.sin(t * 2.2 + 1.7) * 1.8;
    const base = J ? J.neck : [0, -37];
    let A = { x: base[0] + 13, y: base[1] - 10 + bob, rot: -14, curl: 0.55, k: 9 };
    let B = { x: base[0] - 12, y: base[1] - 14 + bob2, rot: -28, curl: 0.5, k: 8 };
    switch (S.mode) {
      case 'walk': A.x += 2; B.x -= 1; break;
      case 'run': A.x += 5; A.y += 2; B.x -= 2; A.curl = 0.7; B.curl = 0.65; A.rot = 4; B.rot = -4; break;
      case 'jump': A.y -= 7; B.y -= 9; A.rot = -45; B.rot = -50; A.curl = 0.35; B.curl = 0.3; break;
      case 'fall': A.y -= 12; B.y -= 14; A.x -= 4; B.x += 3; A.rot = -75; B.rot = -80; A.curl = 0.2; B.curl = 0.25; break;
      case 'land': A.y += 8; B.y += 9; A.rot = 24; B.rot = 20; break;
      case 'crouch': A.y += 10; B.y += 10; A.x += 3; break;
      case 'dash': A = { x: base[0] + 34, y: base[1] + 4, rot: 0, curl: 0.15, k: 26 }; B = { x: base[0] + 24, y: base[1] + 9, rot: 6, curl: 0.2, k: 26 }; break;
      case 'hurt': A.x -= 6; B.x -= 8; A.rot = -50; B.rot = -40; A.curl = 0.1; B.curl = 0.1; break;
      case 'meditate': {
        const g = Math.sin(t * 1.6) * 1.2;
        A = { x: base[0] + 7, y: base[1] + 8 + g, rot: 24, curl: 0.25, k: 8 }; B = { x: base[0] - 7, y: base[1] + 6 + g, rot: 18, curl: 0.25, k: 8 };
        break;
      }
      case 'rise': { const k = BM.clamp(t / 1.4, 0, 1); A.y += (1 - k) * 12; B.y += (1 - k) * 12; A.curl = B.curl = 0.25 + k * 0.3; break; }
      case 'dead': A.y += 20; B.y += 22; A.curl = B.curl = 0; break;
      case 'attack': {
        const at = S.at, ph = BM.atkPhase(at);
        const sp = BM.clamp((at - 0.28) / 0.22, 0, 1);       // progresso do golpe
        const back = at > 0.5 ? BM.clamp(1 - (at - 0.5) / 0.5, 0, 1) : 1;
        if (S.step <= 3) {
          // a mão espectral da frente soca junto com o punho
          const reach = [26, 28, 30][S.step - 1];
          const ay = S.step === 3 ? base[1] - 2 - sp * 18 : base[1] + 6 + (S.step === 2 ? 2 : 0);
          const f = ph === 0 ? 0 : ph === 1 ? 1 : back;
          A.x = base[0] + 6 + reach * (ph === 0 ? 0.1 : 1) * Math.max(f, 0.2);
          A.y = ay + (ph === 0 ? 4 : 0);
          A.rot = S.step === 3 ? -50 * f : -4 * f; A.curl = 0.5 + 0.45 * f; A.k = 30;
          B.x -= 1;
        } else {
          // golpe final: as DUAS mãos fecham como garras, uma de cada lado
          const w = BM.clamp(at / 0.3, 0, 1);
          const tx = base[0] + 38, ty = base[1] + 7;
          if (at < 0.3) {
            A = { x: base[0] - 2 - 4 * w, y: base[1] - 22 - 6 * w, rot: -70, curl: 0.15, k: 26 };
            B = { x: base[0] - 6 - 3 * w, y: base[1] + 22, rot: -20, curl: 0.15, k: 26 };
          } else if (at < 0.5) {
            A = { x: tx - 2 + sp * 4, y: ty - 12 + sp * 7, rot: 52, curl: 0.15 + sp * 0.85, k: 40 };
            B = { x: tx - 2 + sp * 4, y: ty + 12 - sp * 7, rot: -52, curl: 0.15 + sp * 0.85, k: 40 };
          } else {
            const r = BM.clamp((at - 0.5) / 0.5, 0, 1);
            A = { x: tx + 2 - r * 30, y: ty - 5 - r * 22, rot: 52 - r * 60, curl: 1 - r * 0.5, k: 12 };
            B = { x: tx + 2 - r * 34, y: ty + 5 + r * 4, rot: -52 + r * 30, curl: 1 - r * 0.5, k: 12 };
          }
        }
        break;
      }
      default: break;
    }
    return [A, B];
  };

  /* ---------- Desenho ---------- */
  function cap(x1, y1, x2, y2, r1, r2) { return BM.capsule(x1 + OX, y1 + OY, x2 + OX, y2 + OY, r1, r2); }
  function ell(x, y, rx, ry) { return BM.ellipse(x + OX, y + OY, rx, ry); }
  function poly(pts) { return BM.polygon(pts.map(p => [p[0] + OX, p[1] + OY])); }
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  BM.playerJoints = function (p) {
    const L1 = 11, L2 = 10.5;
    let hip = [0, -23 + p.drop];
    const mk = (h) => {
      const kF = add(h, D(p.tF, L1)), aF = add(kF, D(p.tF - p.kF, L2));
      const kB = add(h, D(p.tB, L1)), aB = add(kB, D(p.tB - p.kB, L2));
      return { kF, aF, kB, aB };
    };
    let L = mk(hip);
    if (p.ground) {
      const low = Math.max(L.aF[1], L.aB[1]);
      hip = [0, hip[1] + (-2 - low)];
      L = mk(hip);
    }
    const tl = BM.rad(p.lean);
    const neck = [hip[0] + Math.sin(tl) * 13, hip[1] - Math.cos(tl) * 13];
    const hl = BM.rad(p.lean * 0.55 + p.head);
    const head = [neck[0] + Math.sin(hl) * 6.2 + 0.4, neck[1] - Math.cos(hl) * 6.2];
    const shF = [neck[0] + 1.6, neck[1] + 2.6], shB = [neck[0] - 2.6, neck[1] + 2.6];
    const elF = add(shF, D(p.aFs, 8)), wrF = add(elF, D(p.aFs + p.aFe, 7.5));
    const elB = add(shB, D(p.aBs, 8)), wrB = add(elB, D(p.aBs + p.aBe, 7.5));
    return Object.assign(L, { hip, neck, head, shF, shB, elF, wrF, elB, wrB });
  };

  function drawArm(s, sh, el, wr, aS, aE, far, fist) {
    const sp = far ? pal.robeFar : pal.robe;
    BM.shape(s, cap(sh[0], sh[1], el[0], el[1], 2.6, 3.0), sp, OLR);
    BM.shape(s, cap(el[0], el[1], wr[0], wr[1], 3.0, 3.9), far ? pal.robeFar : pal.cowl, OLR,
      (x, y, c, dk, md) => ((x + y) % 7 === 0 && c === md) ? dk : 0);
    // mão humana aparecendo da manga
    const hd = D(aS + aE, 3.4);
    const hx = wr[0] + hd[0], hy = wr[1] + hd[1];
    const sk = far ? pal.skinFar : pal.skin;
    if (fist) BM.shape(s, ell(hx + (aS + aE > 60 ? 0.8 : 0), hy, 2.8, 2.6), sk, OL);
    else BM.shape(s, cap(wr[0] + hd[0] * 0.3, wr[1] + hd[1] * 0.3, hx + hd[0] * 0.5, hy + hd[1] * 0.5, 1.9, 1.6), sk, OL);
  }

  /* mão espectral: lado, em garra, sem palma. rot em graus (0 = direita, + = para baixo) */
  BM.drawSpecHand = function (s, h, alpha, ox, oy) {
    const sc = h.sc || 1, a = BM.rad(h.rot), ca = Math.cos(a), sa = Math.sin(a);
    const X = (u, v) => (h.x + OX + (ox || 0)) + (u * ca - v * sa) * sc;
    const Y = (u, v) => (h.y + OY + (oy || 0)) + (u * sa + v * ca) * sc;
    const al = Math.round(alpha === undefined ? 200 : alpha);
    const cr = h.tint || [40, 140, 120], cm = h.tintM || [120, 214, 186], cl = h.tintL || [214, 252, 238];
    const dk = BM.rgba(cr[0], cr[1], cr[2], Math.round(al * 0.62)), md = BM.rgba(cm[0], cm[1], cm[2], Math.round(al * 0.8)), lt = BM.rgba(cl[0], cl[1], cl[2], al);
    const palS = [dk, md, lt];
    BM.flat(s, BM.capsule(X(0, 0), Y(0, 0), X(9, 0.5), Y(9, 0.5), 4.8 * sc, 5.4 * sc), BM.rgba(cm[0], cm[1], cm[2], Math.round(al * 0.16)));
    BM.shape(s, BM.polygon([[X(-1, -2.2), Y(-1, -2.2)], [X(5, -2.9), Y(5, -2.9)], [X(7, -2.2), Y(7, -2.2)], [X(7.2, 2.2), Y(7.2, 2.2)], [X(5, 2.7), Y(5, 2.7)], [X(-1, 2.2), Y(-1, 2.2)]]), palS, null);
    const cu = h.curl, len = [3.6, 4.3, 4.0, 3.2];
    for (let i = 0; i < 4; i++) {
      const v0 = -1.9 + i * 1.35;
      let ang = BM.rad(cu * 38 + (i - 1) * 3), px = 6.8, py = v0;
      for (let sg = 0; sg < 3; sg++) {
        const L = sg === 2 ? 2.6 : len[i] * (sg === 0 ? 1 : 0.8);
        const nx = px + Math.cos(ang) * L, ny = py + Math.sin(ang) * L;
        BM.shape(s, BM.capsule(X(px, py), Y(px, py), X(nx, ny), Y(nx, ny), (sg === 2 ? 0.8 : 1.15) * sc, (sg === 2 ? 0.3 : 0.95) * sc), palS, null);
        px = nx; py = ny; ang += BM.rad(cu * (sg === 0 ? 48 : 40));
      }
    }
    let ang = BM.rad(40 + cu * 40), px = 2.4, py = 2.3;
    for (let sg = 0; sg < 2; sg++) {
      const L = sg === 0 ? 3.2 : 2.6, nx = px + Math.cos(ang) * L, ny = py + Math.sin(ang) * L;
      BM.shape(s, BM.capsule(X(px, py), Y(px, py), X(nx, ny), Y(nx, ny), 1.1 * sc, (sg ? 0.35 : 0.95) * sc), palS, null);
      px = nx; py = ny; ang += BM.rad(cu * 35);
    }
  };

  BM.renderPlayer = function (s, V) {
    s.clear();
    const p = V.pose, J = BM.playerJoints(p), hip = J.hip, neck = J.neck, head = J.head;
    V.joints = J;
    const H = V.hands;
    // mão espectral de trás
    if (H && H[1]) BM.drawSpecHand(s, H[1], 120 * (V.alpha === undefined ? 1 : V.alpha));
    // cabelo comprido (atrás da cabeça)
    const lag = V.hairLag || 0, wv = V.hairWave || 0;
    BM.shape(s, poly([
      [head[0] + 3, head[1] - 5], [head[0] - 2, head[1] - 6.2], [head[0] - 5.4, head[1] - 3], [head[0] - 6.5 - lag * 0.3, head[1] + 3],
      [head[0] - 7.5 - lag * 0.7 + wv, head[1] + 10], [head[0] - 6.2 - lag + wv * 1.5, head[1] + 15], [head[0] - 3.5 - lag * 0.8, head[1] + 11],
      [head[0] - 2.5 - lag * 0.4, head[1] + 14], [head[0] - 0.5 - lag * 0.2, head[1] + 6], [head[0] + 1, head[1] + 1]]), pal.hair, null);
    // braço de trás
    drawArm(s, J.shB, J.elB, J.wrB, p.aBs, p.aBe, true, p.fistB);
    // perna de trás
    BM.shape(s, cap(hip[0], hip[1], J.kB[0], J.kB[1], 3.4, 2.7), pal.robeFar, OLR);
    BM.shape(s, cap(J.kB[0], J.kB[1], J.aB[0], J.aB[1], 2.7, 2.0), pal.wrap, OLR, (x, y, c, dk, md) => (y % 3 === 0) ? dk : 0);
    footDraw(s, J.aB, p.fB, true);
    // perna da frente
    BM.shape(s, cap(hip[0], hip[1], J.kF[0], J.kF[1], 3.6, 2.9), pal.robe, OLR);
    BM.shape(s, cap(J.kF[0], J.kF[1], J.aF[0], J.aF[1], 2.8, 2.1), pal.wrap, OLR, (x, y, c, dk, md) => (y % 3 === 0) ? dk : 0);
    footDraw(s, J.aF, p.fF, false);
    // tronco
    const tl = BM.rad(p.lean), tx = Math.sin(tl) * 13;
    BM.shape(s, poly([[hip[0] - 5.2, hip[1] - 1], [hip[0] + 5.2, hip[1] - 1], [neck[0] + 5.6, neck[1] + 2], [neck[0] - 5.2, neck[1] + 2]]), pal.robe, OLR,
      (x, y, c, dk, md) => (c === md && (x * 3 + y) % 11 === 0) ? dk : 0);
    // saia da túnica (com balanço)
    const tr = V.robeTrail || 0, hemY = Math.min(hip[1] + 15.5, -7), fl = (p.flare || 0), fw = Math.max(0, p.tF) * 0.12;
    const rag = [0, 2, -1, 3, 0, 2, 1];
    const sk = [[hip[0] - 6.2, hip[1] - 2], [hip[0] + 6.2, hip[1] - 2]];
    for (let i = 0; i <= 6; i++) {
      const u = i / 6, x = BM.mix(8 + fw, -8, u) - tr * (u > 0.4 ? u * 1.1 : u * 0.5) + (V.robeWave || 0) * Math.sin(i + (V.t || 0) * 5) * 0.5;
      sk.push([hip[0] + x, hemY + rag[i] - fl * (3 + 3 * u) + (p.drop > 6 ? 3 : 0)]);
    }
    BM.shape(s, poly(sk), pal.robe, OLR, (x, y, c, dk, md, lt) => {
      if (c === md && ((x * 2 + (y >> 1)) % 9 === 0)) return dk;
      if (c === md && (x + y * 2) % 13 === 0) return lt;
      return 0;
    });
    // faixa marrom na cintura
    const sw = V.sashSwing || 0;
    BM.shape(s, cap(hip[0] - 5.8, hip[1] - 2.2, hip[0] + 5.8, hip[1] - 2.2, 2.1, 2.1), pal.sash, OL);
    BM.shape(s, cap(hip[0] + 3.2, hip[1] - 1, hip[0] + 3 + sw * 0.4, hip[1] + 6, 1.7, 1.2), pal.sash, OL);
    BM.shape(s, cap(hip[0] + 4.2, hip[1] - 1, hip[0] + 5.6 + sw, hip[1] + 4.5, 1.3, 1.0), pal.sash, OL);
    // capuz / gola (cowl)
    BM.shape(s, poly([[neck[0] - 4.8, neck[1] - 1], [neck[0] + 4.8, neck[1] - 1.6], [neck[0] + 5.8, neck[1] + 4.6], [neck[0] + 1, neck[1] + 9.5], [neck[0] - 2.4, neck[1] + 4]]), pal.cowl, OLR,
      (x, y, c, dk, md) => (c === md && (x * 2 - y) % 5 === 0) ? dk : 0);
    // pescoço + cabeça
    BM.shape(s, cap(neck[0], neck[1] + 1, head[0], head[1] + 3, 2.1, 2.1), pal.skin, null);
    BM.shape(s, ell(head[0] + 0.4, head[1], 4.2, 5.1), pal.skin, OL);
    BM.shape(s, ell(head[0] + 1.2, head[1] + 2.6, 3.0, 3.0), pal.skin, null);
    // franja e mechas
    BM.shape(s, poly([[head[0] - 4.5, head[1] - 4.5], [head[0] - 1, head[1] - 6.4], [head[0] + 3.2, head[1] - 5.6], [head[0] + 4.9, head[1] - 2.6], [head[0] + 3, head[1] - 3.6], [head[0] + 1.2, head[1] - 2.6], [head[0] - 0.6, head[1] - 0.4], [head[0] - 2.4, head[1] - 2.6], [head[0] - 4.8, head[1] - 1]]), pal.hair, OL);
    BM.shape(s, cap(head[0] + 1.6, head[1] - 3.4, head[0] + 1.2 + (V.hairWave || 0) * 0.1, head[1] + 2.6, 0.9, 0.6), pal.hair, null);
    // rosto: olho, sobrancelha, marca na testa, boca
    const ex = Math.round(head[0] + 3.1 + OX), ey = Math.round(head[1] + OY - 0.4);
    s.set(ex, ey, C('#120a10')); s.set(ex + 1, ey, C('#2a1a1c'));
    s.set(ex - 1, ey - 1, C('#0b0b12')); s.set(ex, ey - 1, C('#0b0b12')); s.set(ex + 1, ey - 1, C('#0b0b12'));
    s.set(ex - 1, ey - 3, C('#8a3f3a')); s.set(ex - 1, ey - 4, C('#6a2c2c'));
    s.set(ex + 2, ey + 3, C('#7a4a46')); s.set(ex + 3, ey + 1, C(P.skin2));
    // colar de contas de oração
    const sh = V.beadSwing || 0;
    for (let i = 0; i < 8; i++) {
      const u = i / 7, bx = neck[0] + BM.mix(-3.6, 5.4, u) + sh * Math.sin(u * Math.PI) * 0.7, by = neck[1] + 4.6 + 6.2 * (1 - Math.pow(2 * u - 1, 2));
      BM.shape(s, ell(bx, by, 1.6, 1.6), pal.bead, OL, null);
    }
    // braço da frente (por cima do tronco)
    drawArm(s, J.shF, J.elF, J.wrF, p.aFs, p.aFe, false, p.fistF);
    // mão espectral da frente
    if (H && H[0]) BM.drawSpecHand(s, H[0], 205 * (V.alpha === undefined ? 1 : V.alpha));
  };

  function footDraw(s, ank, ang, far) {
    const a = BM.rad(ang), tx = ank[0] + Math.cos(a) * 5.2, ty = ank[1] + 1.4 + Math.sin(-a) * 3;
    BM.shape(s, cap(ank[0] - 0.8, ank[1] + 0.2, tx, ty, 1.7, 1.4), far ? [C('#1a110b'), C('#2a1a10'), C('#4a2f1c')] : pal.skin, OL);
    BM.shape(s, cap(ank[0] - 0.6, ank[1] + 1.5, tx - 0.4, ty + 1.2, 0.8, 0.8), pal.sandal, null);
  }
})();
