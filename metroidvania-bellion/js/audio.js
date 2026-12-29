/* Metroidvania Bellion — áudio sintetizado: coral gregoriano sombrio + efeitos */
(function () {
  const BM = window.BM;
  const A = (BM.audio = {});
  let ctx = null, master, musicG, sfxG, reverb, noiseBuf, started = false, musicOn = false, bossMode = false, miniMode = false, timer = null, drumTimer = null, voices = [];
  const vol = { master: 0.8, music: 0.6, sfx: 0.8 };
  A.vol = vol;

  A.setVolumes = function (v) {
    Object.assign(vol, v);
    if (!ctx) return;
    master.gain.value = vol.master;
    musicG.gain.value = vol.music * 0.9;
    sfxG.gain.value = vol.sfx;
  };

  function makeReverb() {
    const len = ctx.sampleRate * 3.4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
    const cv = ctx.createConvolver(); cv.buffer = buf; return cv;
  }

  A.init = function () {
    if (started) { if (ctx && ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.connect(ctx.destination);
      musicG = ctx.createGain(); sfxG = ctx.createGain();
      reverb = makeReverb(); const rg = ctx.createGain(); rg.gain.value = 0.55;
      musicG.connect(master); musicG.connect(reverb); reverb.connect(rg); rg.connect(master);
      sfxG.connect(master);
      const sg = ctx.createGain(); sg.gain.value = 0.18; sfxG.connect(sg); sg.connect(reverb);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      started = true; A.setVolumes({});
      if (musicOn && !A.introMode) startMusic();
    } catch (e) { ctx = null; }
  };
  A.suspend = function () { if (ctx && ctx.state === 'running') ctx.suspend(); };
  A.resume = function () { if (ctx && ctx.state === 'suspended') ctx.resume(); };

  /* ---------- efeitos ---------- */
  function tone(f, dur, type, v, slide, when) {
    if (!ctx) return; const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, v, f0, f1, q, type, when) {
    if (!ctx) return; const t = ctx.currentTime + (when || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); s.stop(t + dur + 0.05);
  }
  const SFX = {
    punch1: () => { noise(0.09, 0.5, 900, 300, 0.8); tone(140, 0.08, 'triangle', 0.35, 70); },
    punch2: () => { noise(0.09, 0.5, 800, 280, 0.8); tone(125, 0.09, 'triangle', 0.4, 60); },
    punch3: () => { noise(0.12, 0.55, 700, 200, 0.8); tone(110, 0.12, 'triangle', 0.45, 50); },
    claw: () => { noise(0.35, 0.6, 3200, 500, 1.4); tone(90, 0.4, 'sawtooth', 0.25, 40); tone(300, 0.3, 'sine', 0.2, 900, 0.05); },
    hit: () => { noise(0.1, 0.7, 1500, 400, 0.7); tone(200, 0.1, 'square', 0.2, 80); },
    jump: () => { noise(0.12, 0.18, 500, 1100, 0.8); },
    land: () => { noise(0.1, 0.35, 300, 120, 0.6, 'lowpass'); tone(70, 0.1, 'sine', 0.3, 40); },
    dash: () => { noise(0.28, 0.5, 400, 3000, 1.2); tone(220, 0.25, 'sine', 0.15, 700); },
    hurt: () => { tone(260, 0.3, 'sawtooth', 0.3, 80); noise(0.2, 0.5, 1200, 300, 0.7); },
    die: () => { tone(200, 1.2, 'sawtooth', 0.3, 40); noise(1.0, 0.4, 900, 100, 0.6, 'lowpass'); },
    edie: () => { noise(0.5, 0.5, 1800, 200, 1.0); tone(520, 0.5, 'sine', 0.18, 120); },
    ehurt: () => { noise(0.08, 0.4, 1000, 500, 1); tone(330, 0.1, 'square', 0.12, 200); },
    pickup: () => { tone(880, 0.35, 'sine', 0.18); tone(1320, 0.5, 'sine', 0.12, 0, 0.04); },
    bead: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.9, 'sine', 0.18, 0, i * 0.09)); },
    relic: () => { [392, 523, 659, 784, 988].forEach((f, i) => tone(f, 1.2, 'triangle', 0.2, 0, i * 0.12)); },
    altar: () => { [196, 294, 392, 494].forEach((f, i) => tone(f, 2.4, 'sine', 0.16, 0, i * 0.18)); },
    warn: () => { tone(160, 0.35, 'sawtooth', 0.18, 90); noise(0.3, 0.2, 400, 200, 2, 'bandpass'); },
    roar: () => { noise(1.2, 0.7, 500, 120, 0.8, 'lowpass'); tone(70, 1.2, 'sawtooth', 0.4, 36); tone(105, 1.0, 'sawtooth', 0.25, 50); },
    shard: () => { tone(900, 0.25, 'triangle', 0.14, 300); },
    wave: () => { noise(0.7, 0.5, 300, 100, 0.6, 'lowpass'); },
    vanish: () => { noise(0.5, 0.35, 2500, 300, 1.2); tone(600, 0.5, 'sine', 0.12, 120); },
    seal: () => { tone(60, 1.0, 'sawtooth', 0.35, 40); noise(0.9, 0.45, 400, 100, 0.8, 'lowpass'); },
    menu: () => { tone(660, 0.08, 'triangle', 0.1); },
    mem: () => { [392, 494, 587].forEach((f, i) => tone(f, 1.6, 'sine', 0.14, 0, i * 0.16)); },
    /* alavanca emperrada: clank metálico curto + rangido que não cede */
    leverStuck: () => { tone(1180, 0.16, 'square', 0.07, 620); tone(1740, 0.1, 'triangle', 0.08, 900); noise(0.14, 0.22, 2600, 900, 6); tone(92, 0.3, 'sawtooth', 0.16, 64, 0.02); noise(0.35, 0.12, 700, 420, 9, 'bandpass', 0.05); },
    /* alavanca destravando: estalo, corrente e o primeiro rangido */
    leverFree: () => { tone(1500, 0.2, 'square', 0.08, 500); noise(0.3, 0.3, 3200, 700, 4); tone(70, 0.7, 'sawtooth', 0.28, 44, 0.05); noise(0.8, 0.2, 500, 1100, 8, 'bandpass', 0.1); [0.15, 0.3, 0.48].forEach(w => noise(0.08, 0.16, 2400, 1200, 7, 'bandpass', w)); },
    /* porta de ferro abrindo: rangido longo e grave, correntes e baque final (~2,6s) */
    ironDoor: () => {
      tone(54, 2.6, 'sawtooth', 0.34, 38); tone(81, 2.4, 'sawtooth', 0.18, 57);
      noise(2.6, 0.4, 240, 90, 0.7, 'lowpass');
      // rangidos agudos que sobem e descem, como metal forçado
      [[0, 620, 980, 0.7], [0.55, 880, 540, 0.8], [1.25, 700, 1150, 0.7], [1.9, 980, 480, 0.6]].forEach(([w, f0, f1, d]) => { tone(f0, d, 'sawtooth', 0.05, f1, w); noise(d, 0.14, f0 * 1.6, f1 * 1.6, 11, 'bandpass', w); });
      // elos de corrente arrastando
      for (let i = 0; i < 9; i++) noise(0.07, 0.13, 2000 + (i % 3) * 700, 1100, 8, 'bandpass', 0.2 + i * 0.26);
      tone(46, 0.9, 'sine', 0.5, 30, 2.45); noise(0.7, 0.45, 300, 80, 0.6, 'lowpass', 2.45); // baque ao assentar
    }
  };
  A.sfx = function (n) { if (!ctx || ctx.state !== 'running') return; const f = SFX[n]; if (f) { try { f(); } catch (e) { } } };

  /* ---------- coral gregoriano (modo dórico em ré) ---------- */
  const N = { D2: 73.4, A2: 110, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2 };
  const PH = [
    ['D3', 'F3', 'E3', 'D3', 'C4'.replace('C4', 'F3'), 'G3', 'F3', 'E3', 'D3'],
    ['A3', 'G3', 'A3', 'C4', 'A3', 'G3', 'F3', 'G3', 'A3'],
    ['D3', 'E3', 'F3', 'G3', 'A3', 'G3', 'F3', 'E3', 'D3', 'D3'],
    ['F3', 'G3', 'A3', 'B3', 'A3', 'G3', 'A3', 'F3', 'E3', 'D3']
  ];
  const FORMS = [[520, 1], [900, 0.7], [2400, 0.25]]; // "oh/ah"
  function voice(freq, t0, dur, v, oct) {
    const outs = ctx.createGain(); outs.gain.setValueAtTime(0.0001, t0);
    outs.gain.linearRampToValueAtTime(v, t0 + Math.min(0.7, dur * 0.35)); outs.gain.setValueAtTime(v, t0 + dur - 0.8 > t0 ? t0 + dur - 0.8 : t0 + dur * 0.6);
    outs.gain.linearRampToValueAtTime(0.0001, t0 + dur + 0.5);
    FORMS.forEach(([ff, fg]) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = 5;
      const gg = ctx.createGain(); gg.gain.value = fg;
      [-6, 5].forEach(det => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * (oct || 1); o.detune.value = det;
        const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 4.6 + Math.random(); lg.gain.value = 3.5; lfo.connect(lg); lg.connect(o.detune);
        o.connect(bp); o.start(t0); o.stop(t0 + dur + 0.6); lfo.start(t0); lfo.stop(t0 + dur + 0.6);
      });
      bp.connect(gg); gg.connect(outs);
    });
    outs.connect(musicG);
  }
  function drone() {
    const t0 = ctx.currentTime, dur = 16;
    [[N.D2, 0.16], [N.A2, 0.09]].forEach(([f, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
      o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 3); g.gain.linearRampToValueAtTime(v, t0 + dur - 2); g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      o.connect(lp); lp.connect(g); g.connect(musicG); o.start(t0); o.stop(t0 + dur + 0.2);
    });
  }
  let phraseIdx = 0, nextNote = 0, droneAt = 0, notePtr = 0;
  function schedule() {
    if (!ctx || !musicOn || ctx.state !== 'running') { timer = setTimeout(schedule, 800); return; }
    const now = ctx.currentTime;
    if (now > droneAt - 1) { drone(); droneAt = now + 15; }
    if (now >= nextNote - 0.4) {
      const ph = PH[phraseIdx % PH.length]; const nm = ph[notePtr % ph.length];
      const f = N[nm], dur = 1.6 + Math.random() * 1.4 + (nm === 'D3' ? 1.0 : 0);
      if (!bossMode) { voice(f, Math.max(now, nextNote), dur, 0.1, 1); voice(f * 0.75, Math.max(now, nextNote), dur, 0.07, 1); }
      nextNote = Math.max(now, nextNote) + dur * 0.92; notePtr++;
      if (notePtr >= ph.length) { notePtr = 0; phraseIdx++; nextNote += 1.4 + Math.random() * 1.4; }
    }
    timer = setTimeout(schedule, 250);
  }
  /* ---- trilha do chefão: percussão, baixo pulsante e coro em acordes menores ---- */
  let bStep = 0, bNext = 0, bossHard = false;
  const BASS = [73.42, 0, 73.42, 0, 73.42, 0, 87.31, 0, 73.42, 0, 73.42, 0, 65.41, 0, 82.41, 0];
  const CHORDS = [[146.83, 174.61, 220], [116.54, 146.83, 174.61], [130.81, 164.81, 196], [110, 138.59, 164.81]];
  function hit(t0, f0, f1, vol, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.7);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(musicG); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function noiseHit(t0, vol, dur, freq) {
    if (!noiseBuf) return;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp); bp.connect(g); g.connect(musicG); src.start(t0); src.stop(t0 + dur + 0.05);
  }
  function bass(t0, f, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t0); lp.frequency.exponentialRampToValueAtTime(180, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp); lp.connect(g); g.connect(musicG); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function drumLoop() {
    if (!ctx || !musicOn || !bossMode) { drumTimer = null; return; }
    if (ctx.state === 'running') {
      const sp = miniMode ? (bossHard ? 0.115 : 0.135) : (bossHard ? 0.098 : 0.115), mm = miniMode ? 1.335 : 1;
      if (bNext < ctx.currentTime - 0.5) bNext = ctx.currentTime + 0.1;
      while (bNext < ctx.currentTime + 0.3) {
        const st = bStep % 16, bar = Math.floor(bStep / 16) % 4, t0 = bNext;
        if ((miniMode ? [0, 6, 10, 12] : [0, 4, 8, 11, 12]).includes(st) || (bossHard && st === 14)) hit(t0, 100, 36, miniMode ? 0.42 : 0.55, 0.32);
        if (st === 4 || st === 12) noiseHit(t0, 0.18, 0.18, 1800);
        if (bossHard && st % 2 === 1) noiseHit(t0, 0.05, 0.05, 6000);
        if (st === 0 && bar === 3) hit(t0, 70, 30, 0.6, 0.6);
        if (BASS[st]) bass(t0, mm * BASS[st] * (bar === 1 ? 0.8 : bar === 2 ? 0.89 : bar === 3 ? 0.75 : 1), sp * 1.6);
        if (st === 0) CHORDS[bar].forEach((f, i) => voice(f * mm, t0, sp * 14, miniMode ? 0.04 : 0.065, 1));
        if (st === 8 && bossHard) voice(CHORDS[bar][2] * 2, t0, sp * 7, 0.05, 1);
        bNext += sp; bStep++;
      }
    }
    drumTimer = setTimeout(drumLoop, 60);
  }
  A.bossHard = function (on) { bossHard = !!on; };
  function startMusic() { if (timer) return; nextNote = ctx.currentTime + 0.2; droneAt = 0; schedule(); }
  A.music = function (on, boss, mini) {
    if (A.introMode) { musicOn = !!on; return; }
    musicOn = !!on; const wasBoss = bossMode; bossMode = !!boss; miniMode = !!boss && !!mini; if (bossMode && !wasBoss) { bStep = 0; bNext = 0; bossHard = false; }
    if (musicOn && ctx && !timer) startMusic();
    if (!musicOn && timer) { clearTimeout(timer); timer = null; }
    if (musicOn && bossMode && !drumTimer && ctx) drumLoop();
    if (!bossMode && wasBoss && drumTimer) { clearTimeout(drumTimer); drumTimer = null; }
  };
  /* ---------- trilha da abertura ---------- */
  A.introMode = false; let iScene = 0, iNext = 0, iStep = 0, iTimer = null, iDrone = 0;
  function bell(t0, f, v) { [1, 2.76, 5.4].forEach((m, i) => { const o = ctx.createOscillator(), gg = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; gg.gain.setValueAtTime(0.0001, t0); gg.gain.exponentialRampToValueAtTime(v / (i + 1), t0 + 0.01); gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2 / (i + 1)); o.connect(gg); gg.connect(musicG); o.start(t0); o.stop(t0 + 3.4); }); }
  function introLoop() {
    iTimer = setTimeout(introLoop, 60);
    if (!ctx || ctx.state !== 'running' || !A.introMode || !iScene) return;
    const now = ctx.currentTime; if (iNext < now - 0.5) iNext = now + 0.1;
    if (now > iDrone - 1) { drone(); iDrone = now + 15; }
    while (iNext < now + 0.3) {
      const t0 = iNext, s = iStep++;
      if (iScene === 1) { hit(t0, 90, 36, 0.5, 0.5); hit(t0 + 0.34, 80, 34, 0.28, 0.4); if (s % 2 === 0) CHORDS[(s / 2 | 0) % 4].forEach(f => voice(f, t0, 3.2, 0.05, 1)); iNext += 1.7; }
      else if (iScene === 2) { hit(t0, 100, 34, 0.55, 0.45); if (s % 3 === 0) { CHORDS[(s / 3 | 0) % 4].forEach(f => { voice(f, t0, 2.6, 0.075, 1); voice(f * 2, t0, 2.6, 0.04, 1); }); } if (s % 2) noiseHit(t0, 0.1, 0.15, 2200); iNext += 0.8; }
      else if (iScene === 3) { if (s % 3 === 0) { bell(t0, 98, 0.16); voice(146.83, t0, 3, 0.06, 1); voice(207.65, t0, 3, 0.05, 1); } noiseHit(t0, 0.12, 1.1, 140); for (let k = 0; k < 4; k++) noiseHit(t0 + Math.random() * 0.9, 0.05, 0.03, 4000 + Math.random() * 3000); iNext += 1.0; }
      else { hit(t0, 70, 32, 0.6, 0.4); hit(t0 + 0.26, 62, 30, 0.4, 0.35); iNext += 1.15; }
    }
  }
  A.introBegin = function () { A.introMode = true; if (timer) { clearTimeout(timer); timer = null; } if (drumTimer) { clearTimeout(drumTimer); drumTimer = null; } iScene = 0; iNext = 0; iStep = 0; iDrone = 0; if (!iTimer) introLoop(); };
  A.introScene = function (n) { if (n === iScene) return; iScene = n; iStep = 0; iNext = 0; if (ctx && n === 3) { bell(ctx.currentTime + 0.1, 98, 0.2); } };
  A.introHit = function (k) { if (!ctx) return; const t0 = ctx.currentTime; if (k === 'punch') { hit(t0, 150, 40, 0.8, 0.5); noiseHit(t0, 0.4, 0.2, 1200); } else if (k === 'boom') { hit(t0, 60, 22, 0.9, 1.4); noiseHit(t0, 0.5, 1.6, 400); } else { hit(t0, 140, 40, 0.6, 0.9); noiseHit(t0, 0.3, 0.8, 3000); [293.7, 440, 587].forEach(f => voice(f, t0, 2.4, 0.07, 1)); } };
  A.introEnd = function () { if (!A.introMode) return; A.introMode = false; iScene = 0; clearTimeout(iTimer); iTimer = null; if (ctx && musicOn && !timer) startMusic(); };
})();
