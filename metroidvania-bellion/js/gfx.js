/* Metroidvania Bellion — gráficos: superfície de pixels, formas, ruído, paleta */
(function () {
  const BM = (window.BM = window.BM || {});
  BM.VW = 448; BM.VH = 252; BM.T = 16;

  const cache = {};
  BM.col = function (h, a) {
    const k = h + (a === undefined ? '' : a);
    if (cache[k] !== undefined) return cache[k];
    let s = h.replace('#', '');
    if (s.length === 3) s = s.split('').map(c => c + c).join('');
    const r = parseInt(s.slice(0, 2), 16), g = parseInt(s.slice(2, 4), 16), b = parseInt(s.slice(4, 6), 16);
    const al = a === undefined ? 255 : a;
    return (cache[k] = ((al << 24) | (b << 16) | (g << 8) | r) >>> 0);
  };
  BM.rgba = (r, g, b, a) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  BM.hexOf = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, v | 0)).toString(16).padStart(2, '0')).join('');

  // hash/ruído determinístico
  BM.hash = function (x, y, s) {
    let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };
  BM.rng = function (seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

  /* Superfície de pixels (RGBA empacotado) */
  class Surf {
    constructor(w, h) {
      this.w = w; this.h = h;
      this.img = new ImageData(w, h);
      this.u = new Uint32Array(this.img.data.buffer);
      this.cv = document.createElement('canvas');
      this.cv.width = w; this.cv.height = h;
      this.cx = this.cv.getContext('2d');
    }
    clear() { this.u.fill(0); }
    set(x, y, c) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const a = c >>> 24;
      if (a === 255) { this.u[y * this.w + x] = c; return; }
      if (a === 0) return;
      const i = y * this.w + x, d = this.u[i], da = d >>> 24;
      if (da === 0) { this.u[i] = c; return; }
      const ia = 255 - a;
      const r = (((c & 255) * a + (d & 255) * ia) / 255) | 0;
      const g = ((((c >>> 8) & 255) * a + ((d >>> 8) & 255) * ia) / 255) | 0;
      const b = ((((c >>> 16) & 255) * a + ((d >>> 16) & 255) * ia) / 255) | 0;
      const aa = Math.min(255, a + ((da * ia) / 255 | 0));
      this.u[i] = ((aa << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
    get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0; return this.u[(y | 0) * this.w + (x | 0)]; }
    flush() { this.cx.putImageData(this.img, 0, 0); return this.cv; }
  }
  BM.Surf = Surf;

  /* Formas: bounds + inside(x,y) (centros de pixel) */
  BM.capsule = function (x1, y1, x2, y2, r1, r2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1e-6, rm = Math.max(r1, r2) + 1;
    return {
      x0: Math.min(x1, x2) - rm, y0: Math.min(y1, y2) - rm, x1: Math.max(x1, x2) + rm, y1: Math.max(y1, y2) + rm,
      inside(x, y) {
        let t = ((x - x1) * dx + (y - y1) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = x1 + dx * t - x, cy = y1 + dy * t - y, r = r1 + (r2 - r1) * t;
        return cx * cx + cy * cy <= r * r;
      }
    };
  };
  BM.ellipse = function (cx, cy, rx, ry) {
    return {
      x0: cx - rx - 1, y0: cy - ry - 1, x1: cx + rx + 1, y1: cy + ry + 1,
      inside(x, y) { const a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1; }
    };
  };
  BM.polygon = function (pts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const n = pts.length;
    return {
      x0: x0 - 1, y0: y0 - 1, x1: x1 + 1, y1: y1 + 1,
      inside(x, y) {
        let c = false;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
        }
        return c;
      }
    };
  };
  BM.union = function (...sh) {
    return {
      x0: Math.min(...sh.map(s => s.x0)), y0: Math.min(...sh.map(s => s.y0)),
      x1: Math.max(...sh.map(s => s.x1)), y1: Math.max(...sh.map(s => s.y1)),
      inside(x, y) { for (let i = 0; i < sh.length; i++) if (sh[i].inside(x, y)) return true; return false; }
    };
  };

  /* Desenha forma com sombreamento de 3 tons (pal = [escuro, médio, claro]) e contorno opcional */
  BM.shape = function (s, sh, pal, ol, fn) {
    const x0 = Math.floor(sh.x0), x1 = Math.ceil(sh.x1), y0 = Math.floor(sh.y0), y1 = Math.ceil(sh.y1);
    const dk = pal[0], md = pal[1], lt = pal[2];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        if (sh.inside(px, py)) {
          let c;
          if (!sh.inside(px + 1, py + 1)) c = dk;
          else if (!sh.inside(px - 1, py - 1)) c = lt;
          else c = md;
          if (fn) { const o = fn(x, y, c, dk, md, lt); if (o) c = o; }
          s.set(x, y, c);
        } else if (ol) {
          if (sh.inside(px + 1, py) || sh.inside(px - 1, py) || sh.inside(px, py + 1) || sh.inside(px, py - 1)) s.set(x, y, ol);
        }
      }
    }
  };
  /* Silhueta plana (sem sombreamento) */
  BM.flat = function (s, sh, c) {
    const x0 = Math.floor(sh.x0), x1 = Math.ceil(sh.x1), y0 = Math.floor(sh.y0), y1 = Math.ceil(sh.y1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (sh.inside(x + 0.5, y + 0.5)) s.set(x, y, c);
  };
  /* Contorno final em volta de tudo que é opaco */
  BM.outline = function (s, c) {
    const w = s.w, h = s.h, u = s.u, tmp = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if ((u[y * w + x] >>> 24) > 40) continue;
      if ((x > 0 && (u[y * w + x - 1] >>> 24) > 120) || (x < w - 1 && (u[y * w + x + 1] >>> 24) > 120) ||
        (y > 0 && (u[(y - 1) * w + x] >>> 24) > 120) || (y < h - 1 && (u[(y + 1) * w + x] >>> 24) > 120)) tmp.push(y * w + x);
    }
    for (const i of tmp) u[i] = c;
  };

  /* Tint: silhueta de uma cor a partir de um canvas */
  BM.tintCanvas = function (src, color, out) {
    const c = out || document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    const x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over';
    return c;
  };

  BM.mix = function (a, b, t) { return a + (b - a) * t; };
  BM.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  BM.rad = d => d * Math.PI / 180;
  // direção para ângulo em graus: 0 = para baixo, positivo = para a frente (+x)
  BM.dir = function (deg, len) { const r = deg * Math.PI / 180; return [Math.sin(r) * len, Math.cos(r) * len]; };

  /* Paleta do jogo */
  BM.P = {
    ink: '#07080c', stone0: '#0b0d11', stone1: '#14171c', stone2: '#1d2128', stone3: '#2a2f38', stone4: '#3b414c', stone5: '#555d69', stone6: '#727b87',
    gold0: '#4a3a1c', gold1: '#7a6126', gold2: '#a98a3a', gold3: '#d6b45a',
    spec0: '#2a6b64', spec1: '#4fae94', spec2: '#8fdcc0', spec3: '#d4fbee',
    robe0: '#0a1226', robe1: '#142143', robe2: '#1f3263', robe3: '#34508f',
    skin0: '#a9806f', skin1: '#d2ac98', skin2: '#ecd6c4',
    hair0: '#07070d', hair1: '#14141f', hair2: '#272738',
    bead0: '#3d1c10', bead1: '#6a3520', bead2: '#a05f38',
    sash0: '#3d2916', sash1: '#684722', sash2: '#8a6330',
    glass0: '#0f3a3d', glass1: '#1d6b66', glass2: '#37a58f', glass3: '#7fd8b8',
    blood: '#a8322e', candle: '#f2c86a'
  };
})();
