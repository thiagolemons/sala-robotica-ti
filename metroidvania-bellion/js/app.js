/* Metroidvania Bellion — casca do espaço: abas, Perguntas, Debrief, Dossiê, botão de trabalho */
(function () {
  const BM = window.BM, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const TABS = ['jogar', 'perguntas', 'debrief', 'dossie'];
  let current = 'jogar', qFilter = 'todas';

  /* ---------- abas ---------- */
  function showTab(t) {
    if (TABS.indexOf(t) < 0) t = 'jogar';
    current = t;
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
    TABS.forEach(n => $('tab-' + n).classList.toggle('show', n === t));
    BM.game.setActive(t === 'jogar');
    $('workbar').hidden = !(t === 'perguntas' || t === 'debrief');
    try { history.replaceState(null, '', '#' + t); } catch (e) { }
    if (t === 'perguntas') renderQuestions();
    if (t === 'debrief') { renderDebriefs(); renderSession(); }
    if (t === 'dossie') renderDossie();
    updateWork();
    window.scrollTo(0, 0);
  }
  document.querySelectorAll('.tab').forEach(b => b.onclick = () => showTab(b.dataset.tab));

  /* ---------- Perguntas ---------- */
  const typing = {}; // textos digitados que ainda não foram salvos, por pergunta
  const timers = {};
  function qStatus(q) { return q.status || 'aberta'; }
  function answered(q) { return !!(q.choice || (q.idea && q.idea.trim())); }
  function filterQ(q) {
    switch (qFilter) {
      case 'abertas': return !answered(q) && qStatus(q) !== 'feita';
      case 'respondidas': return answered(q) && qStatus(q) !== 'feita';
      case 'feitas': return qStatus(q) === 'feita';
      case 'debrief': return q.source === 'debrief';
      default: return true;
    }
  }
  function counts() {
    const qs = BM.store.list('questions');
    return { todas: qs.length, abertas: qs.filter(q => !answered(q) && qStatus(q) !== 'feita').length, resp: qs.filter(q => answered(q) && qStatus(q) !== 'feita').length, feitas: qs.filter(q => qStatus(q) === 'feita').length, deb: qs.filter(q => q.source === 'debrief').length };
  }
  function markSaved(card, state) {
    const s = card.querySelector('.saved'); if (!s) return;
    s.className = 'saved ' + (state === 'ok' ? 'ok' : state === 'err' ? 'err' : '');
    s.textContent = state === 'ok' ? 'Salvo ✓' : state === 'err' ? 'Não consegui salvar. Tente de novo.' : 'Salvando…';
  }
  function save(q, patch, card) {
    markSaved(card, 'saving');
    const full = Object.assign({}, patch, { answeredAt: Date.now() });
    const p = BM.store.patch('questions', q.id, Object.assign(full, { status: qStatus(q) === 'feita' ? 'feita' : 'respondida' }));
    p.then(() => markSaved(card, 'ok'), () => markSaved(card, 'err'));
  }
  const built = {}; // id -> card
  function buildCard(q, i) {
    const card = el('div', 'q'); card.dataset.id = q.id;
    const head = el('div', 'qhead');
    head.appendChild(el('span', 'qn', '#' + (i + 1)));
    head.appendChild(el('span', 'qtext', q.text));
    const tg = el('span', 'tag', q.source === 'debrief' ? 'do debrief' : 'criação'); if (q.source === 'debrief') tg.classList.add('deb'); head.appendChild(tg);
    const st = el('span', 'tag st'); st.dataset.role = 'st'; head.appendChild(st);
    card.appendChild(head);
    const opts = el('div', 'opts'); opts.dataset.role = 'opts';
    (q.options || []).forEach(o => {
      const b = el('button', 'opt'); b.type = 'button'; b.dataset.v = o;
      b.appendChild(el('span', 'dot')); b.appendChild(el('span', '', o));
      b.onclick = () => { const cur = BM.store.get('questions', q.id) || q; const nv = cur.choice === o ? '' : o; save(cur, { choice: nv }, card); };
      opts.appendChild(b);
    });
    card.appendChild(opts);
    const lab = el('label', 'muted', 'Minha ideia (opcional)'); lab.style.fontSize = '.82rem';
    const ta = el('textarea'); ta.rows = 2; ta.placeholder = 'Escreva aqui a sua ideia…'; ta.dataset.role = 'idea'; lab.appendChild(ta);
    card.appendChild(lab);
    ta.addEventListener('input', () => {
      typing[q.id] = true; markSaved(card, 'saving'); clearTimeout(timers[q.id]);
      timers[q.id] = setTimeout(() => { const cur = BM.store.get('questions', q.id) || q; typing[q.id] = false; save(cur, { idea: ta.value }, card); }, 450);
    });
    ta.addEventListener('blur', () => { if (typing[q.id]) { clearTimeout(timers[q.id]); typing[q.id] = false; const cur = BM.store.get('questions', q.id) || q; save(cur, { idea: ta.value }, card); } });
    card.appendChild(el('div', 'saved'));
    const note = el('div', 'note'); note.dataset.role = 'note'; card.appendChild(note);
    return card;
  }
  function syncCard(card, q) {
    const done = qStatus(q) === 'feita';
    card.className = 'q' + (done ? ' feita' : answered(q) ? ' respondida' : '');
    const st = card.querySelector('[data-role=st]');
    st.textContent = done ? 'feita' : qStatus(q) === 'em_fila' ? 'em andamento' : answered(q) ? 'respondida' : 'aberta';
    st.className = 'tag ' + (done ? 'st-feita' : qStatus(q) === 'em_fila' ? 'st-fila' : answered(q) ? 'st-respondida' : '');
    card.querySelectorAll('.opt').forEach(b => { b.classList.toggle('sel', b.dataset.v === q.choice); b.disabled = done; });
    const ta = card.querySelector('[data-role=idea]');
    if (document.activeElement !== ta && !typing[q.id]) ta.value = q.idea || '';
    ta.disabled = done;
    const n = card.querySelector('[data-role=note]'); n.textContent = q.doneNote ? 'Feito: ' + q.doneNote : '';
  }
  function renderQuestions() {
    const list = BM.store.list('questions').slice().sort((a, b) => (a.order || a.createdAt || 0) - (b.order || b.createdAt || 0));
    const c = counts();
    $('c-todas').textContent = c.todas; $('c-abertas').textContent = c.abertas; $('c-resp').textContent = c.resp; $('c-feitas').textContent = c.feitas; $('c-deb').textContent = c.deb;
    const b = $('b-perg'); b.textContent = c.abertas; b.hidden = !c.abertas;
    const host = $('q-list'); let shown = 0;
    const keep = new Set();
    list.forEach((q, i) => {
      let card = built[q.id]; if (!card) card = built[q.id] = buildCard(q, i);
      syncCard(card, q);
      const vis = filterQ(q); card.hidden = !vis; if (vis) shown++;
      keep.add(q.id);
      if (card.parentNode !== host) host.appendChild(card);
    });
    // reordena sem recriar (mantém foco/texto)
    list.forEach(q => host.appendChild(built[q.id]));
    $('q-empty').hidden = shown > 0;
    updateWork();
  }
  $('q-filters').addEventListener('click', e => {
    const b = e.target.closest('.chip'); if (!b) return;
    qFilter = b.dataset.f; document.querySelectorAll('#q-filters .chip').forEach(x => x.classList.toggle('on', x === b)); renderQuestions();
  });

  /* ---------- Debrief ---------- */
  const DEB_KEY = 'bellion.debdraft';
  function renderSession() {
    const s = BM.game.stats(), min = Math.round(s.playMs / 60000);
    const host = $('session-stats'); host.textContent = '';
    [['Tempo jogado', min + ' min'], ['Mortes', s.deaths], ['Contas', s.beads], ['Memórias', s.memories + '/9'], ['Chefão', s.bossDown ? 'derrotado' : 'em pé']].forEach(([k, v]) => { const sp = el('span', '', k + ': '); sp.appendChild(el('b', '', v)); host.appendChild(sp); });
  }
  const ta = $('deb-text');
  try { ta.value = localStorage.getItem(DEB_KEY) || ''; } catch (e) { }
  ta.addEventListener('input', () => { try { localStorage.setItem(DEB_KEY, ta.value); } catch (e) { } });

  function heuristicQuestions(text) {
    const t = text.toLowerCase(), out = [];
    const add = (text2, options) => out.push({ text: text2, options });
    if (/(difícil|dificil|morri|morte|injust)/.test(t)) add('Você relatou dificuldade ou mortes. O que fazemos?', ['Aliviar um pouco o dano dos inimigos', 'Dar mais tempo para reagir aos ataques (aviso maior)', 'Manter assim: é para ser punitivo', 'Só aliviar o chefão']);
    if (/(fácil|facil|sem graça|entedi)/.test(t)) add('Você achou fácil ou parado demais. O que fazemos?', ['Mais inimigos nas salas', 'Inimigos mais agressivos', 'Mais armadilhas e plataformas difíceis', 'Chefão com mais fases']);
    if (/(pul|salt|plataforma|queda|cair|caí)/.test(t)) add('Sobre o pulo e as plataformas, o que muda?', ['Pulo mais alto', 'Pulo mais flutuante, controle no ar', 'Plataformas mais largas', 'Está bom, só ajustar pontos específicos']);
    if (/(ataque|soco|combo|bater|garra|mão|mao)/.test(t)) add('Sobre o ataque e as mãos espectrais, o que muda?', ['Golpes mais rápidos', 'Mais alcance', 'Mais impacto (tremor, pausa ao acertar)', 'Está bom como está']);
    if (/(dash|esquiv|grade|névoa|nevoa)/.test(t)) add('Sobre o dash astral, o que muda?', ['Mais distância', 'Recarga mais curta', 'Mais tempo invulnerável', 'Está bom como está']);
    if (/(mapa|perdi|perdido|onde ir|caminho)/.test(t)) add('Você se perdeu. O que ajuda mais?', ['Mais marcas no mapa', 'Dicas na narração de Bellion', 'Salas com marcos visuais mais claros', 'Setas discretas']);
    if (/(feio|visual|arte|desenho|sprite|cenário|cenario|mão|mao|cabelo)/.test(t)) add('Sobre o visual, o que mais precisa de cuidado?', ['O personagem (animação e detalhes)', 'Os inimigos', 'O chefão', 'O cenário e as luzes']);
    if (/(música|musica|som|áudio|audio|barulho)/.test(t)) add('Sobre o som e a música, o que muda?', ['Música mais sombria e lenta', 'Efeitos mais fortes', 'Menos repetição', 'Está bom']);
    if (/(celular|toque|botão|botao|tela|touch)/.test(t)) add('Sobre os controles no celular, o que muda?', ['Botões maiores', 'Botões mais afastados', 'Deslizar para andar', 'Está bom']);
    if (/(chefe|chefão|chefao|boss|memória|memoria)/.test(t)) add('Sobre o chefão A Primeira Memória, o que muda?', ['Ataques mais claros de ver chegando', 'Mais rápido na fase 2', 'Mais vida', 'Menos vida']);
    add('Qual é a PRIORIDADE número 1 para a próxima rodada?', ['Corrigir o que está quebrado', 'Equilibrar a dificuldade', 'Melhorar animações e visual', 'Criar a próxima área']);
    return out.slice(0, 6);
  }
  async function generateQuestions(text) {
    try {
      if (window.claude && window.claude.use) {
        const smp = await window.claude.use('sample');
        if (smp && smp.json) {
          const r = await smp.json('Você ajuda a criar um jogo metroidvania 2D pixel art chamado Metroidvania Bellion (protagonista monge com duas mãos espectrais). O jogador escreveu este relato de teste. Gere de 3 a 6 perguntas curtas de design em português, cada uma com 3 a 4 opções de resposta. Responda só com JSON no formato {"perguntas":[{"texto":"...","opcoes":["...","..."]}]}. Relato: ' + JSON.stringify(text));
          const arr = (r && (r.perguntas || r.questions)) || [];
          const out = arr.map(x => ({ text: esc(x.texto || x.text), options: (x.opcoes || x.options || []).map(esc).slice(0, 4) })).filter(x => x.text && x.options.length >= 2).slice(0, 6);
          if (out.length) return out;
        }
      }
    } catch (e) { console.warn('sample indisponível', e); }
    return heuristicQuestions(text);
  }
  let sending = false;
  $('deb-send').onclick = async () => {
    const text = ta.value.trim(), st = $('deb-status');
    if (!text) { st.textContent = 'Escreva o relato antes de enviar.'; return; }
    if (sending) return; sending = true; $('deb-send').disabled = true; st.textContent = 'Gerando perguntas…';
    try {
      const gen = await generateQuestions(text);
      const did = BM.store.newId('d'), now = Date.now(), qids = [];
      const base = BM.store.list('questions').reduce((m, q) => Math.max(m, q.order || 0), 0);
      for (let i = 0; i < gen.length; i++) {
        const id = BM.store.newId('q'); qids.push(id);
        await BM.store.put('questions', { id, text: gen[i].text, options: gen[i].options, source: 'debrief', debriefId: did, status: 'aberta', choice: '', idea: '', order: base + i + 1, createdAt: now + i });
      }
      await BM.store.put('debriefs', { id: did, text, createdAt: now, questionIds: qids, status: 'enviado', result: '', stats: BM.game.stats() });
      ta.value = ''; try { localStorage.removeItem(DEB_KEY); } catch (e) { }
      st.textContent = 'Enviado ✓ ' + qids.length + ' perguntas novas foram para a aba Perguntas.';
    } catch (e) { console.error(e); st.textContent = 'Não consegui salvar o relato. Ele continua no campo; tente de novo.'; }
    sending = false; $('deb-send').disabled = false; renderDebriefs(); renderQuestions();
  };
  function renderDebriefs() {
    const host = $('deb-list'); host.textContent = '';
    const list = BM.store.list('debriefs').slice().sort((a, b) => b.createdAt - a.createdAt);
    $('deb-empty').hidden = list.length > 0;
    list.forEach((d, idx) => {
      const r = el('div', 'round'), h = el('div', 'rhead');
      h.appendChild(el('b', '', 'Rodada ' + (list.length - idx)));
      h.appendChild(el('span', 'muted', new Date(d.createdAt).toLocaleString('pt-BR')));
      const done = d.status === 'feito';
      h.appendChild(el('span', 'tag ' + (done ? 'st-feita' : ''), done ? 'feito pelo Muse' : 'aguardando o Muse'));
      r.appendChild(h);
      const b = el('div', 'rbody');
      b.appendChild(el('div', 'relato', d.text));
      b.appendChild(el('h4', '', 'Perguntas geradas'));
      (d.questionIds || []).forEach(id => {
        const q = BM.store.get('questions', id); if (!q) return;
        const g = el('div', 'gq'); g.appendChild(el('div', '', q.text));
        const a = answered(q); const ans = el('div', a ? 'a' : 'none', a ? 'Resposta: ' + [q.choice, q.idea && q.idea.trim() ? '“' + q.idea.trim() + '”' : ''].filter(Boolean).join(' · ') : 'Sem resposta ainda');
        g.appendChild(ans); if (q.status === 'feita') g.appendChild(el('div', 'a', 'Feito' + (q.doneNote ? ': ' + q.doneNote : '')));
        b.appendChild(g);
      });
      if (d.result) { b.appendChild(el('h4', '', 'O que o Muse fez')); b.appendChild(el('div', 'relato', d.result)); }
      r.appendChild(b); host.appendChild(r);
    });
  }

  /* ---------- botão "Começar a trabalhar agora" ---------- */
  function readyItems() {
    const qs = BM.store.list('questions').filter(q => answered(q) && qStatus(q) === 'respondida');
    const ds = BM.store.list('debriefs').filter(d => d.status === 'enviado');
    return { qs, ds };
  }
  function activeWork() { return BM.store.list('work').find(w => w.status === 'pedido' || w.status === 'em_andamento'); }
  function updateWork() {
    const { qs, ds } = readyItems(), aw = activeWork();
    const n = qs.length;
    $('w-count').textContent = n + (n === 1 ? ' resposta pronta' : ' respostas prontas') + (ds.length ? ' + ' + ds.length + (ds.length === 1 ? ' debrief' : ' debriefs') : '');
    const btn = $('w-go');
    btn.disabled = !!aw || (n === 0 && ds.length === 0);
    $('w-sub').textContent = aw ? (aw.status === 'em_andamento' ? 'O Muse está trabalhando agora.' : 'Pedido registrado. Avise o Muse no chat.') : (n || ds.length ? 'Pronto para enviar ao Muse.' : 'Responda perguntas ou envie um debrief.');
    btn.textContent = aw ? (aw.status === 'em_andamento' ? 'Trabalhando…' : 'Pedido enviado') : 'Começar a trabalhar agora';
    $('w-after').hidden = !aw;
    if (aw) $('w-msg').textContent = 'Pedido ' + aw.id + ' registrado.';
  }
  $('w-go').onclick = async () => {
    if (activeWork()) return;
    const { qs, ds } = readyItems(); if (!qs.length && !ds.length) return;
    const id = BM.store.newId('w');
    $('w-go').disabled = true;
    await BM.store.put('work', { id, requestedAt: Date.now(), status: 'pedido', qIds: qs.map(q => q.id), dIds: ds.map(d => d.id), result: '' });
    for (const q of qs) await BM.store.patch('questions', q.id, { status: 'em_fila', workId: id });
    updateWork(); renderQuestions();
  };
  $('w-copy').onclick = async () => {
    const aw = activeWork(); const msg = 'Muse, pode começar a trabalhar agora no Metroidvania Bellion. Pedido ' + (aw ? aw.id : '') + '.';
    try { await navigator.clipboard.writeText(msg); $('w-msg').textContent = 'Copiado. Cole no chat e envie.'; } catch (e) { $('w-msg').textContent = 'Escreva no chat: “' + msg + '”'; }
  };

  /* ---------- Dossiê ---------- */
  function line(host, k, v) { host.appendChild(el('dt', '', k)); host.appendChild(el('dd', '', v)); }
  function renderDossie() {
    const sv = BM.game.getSave(), s = BM.game.stats();
    const g = $('d-game'); g.textContent = '';
    const dl = el('dl');
    line(dl, 'Gênero', 'Metroidvania 2D, pixel art dark fantasy');
    line(dl, 'Estilo', 'Catedral gótica em ruínas, pedra cinza, ouro apagado e verde espiritual');
    line(dl, 'Área atual', 'Cidade Morta: 5 salas e a câmara do chefão');
    line(dl, 'Habilidade', 'Dash astral atravessa grades de névoa');
    line(dl, 'Chefão', 'A Primeira Memória (2 fases)');
    line(dl, 'Controles', 'WASD, mouse esquerdo, Shift, Q (pote); toque no celular');
    line(dl, 'Cura', '3 potes (recarregam nos altares) e meditação nos altares');
    g.appendChild(dl);
    const p = $('d-prog'); p.textContent = '';
    const dl2 = el('dl');
    line(dl2, 'Tempo jogado', Math.round(s.playMs / 60000) + ' min');
    line(dl2, 'Mortes', String(s.deaths));
    line(dl2, 'Contas do colar', String(s.beads) + '/5');
    line(dl2, 'Essência astral', String(s.essence));
    line(dl2, 'Relíquias', String(Object.keys(sv.relics || {}).length) + '/3');
    line(dl2, 'Fragmentos', String(s.frags));
    line(dl2, 'Chefão', s.bossDown ? 'derrotado' : 'ainda de pé');
    p.appendChild(dl2);
    const m = $('d-mem'); m.textContent = '';
    (BM.MEMORIES || []).forEach(mm => {
      if (sv.memories.indexOf(mm.id) >= 0) { const c = el('div', 'mem'); c.appendChild(el('h4', '', mm.t)); c.appendChild(el('p', '', mm.x)); m.appendChild(c); }
      else m.appendChild(el('div', 'mem lock', '??? memória ainda perdida'));
    });
    const d = $('d-dec'); d.textContent = '';
    const ans = BM.store.list('questions').filter(answered);
    if (!ans.length) d.appendChild(el('p', 'muted', 'Nenhuma decisão ainda. Responda as perguntas na aba Perguntas.'));
    ans.forEach(q => {
      const r = el('div', 'dec'); r.appendChild(el('div', 'q2', q.text));
      r.appendChild(el('div', '', [q.choice, q.idea && q.idea.trim() ? '“' + q.idea.trim() + '”' : ''].filter(Boolean).join(' · ') + (q.status === 'feita' ? '  ✓ feito' : '')));
      d.appendChild(r);
    });
    const w = $('d-work'); w.textContent = '';
    const ws = BM.store.list('work').slice().sort((a, b) => b.requestedAt - a.requestedAt);
    if (!ws.length) w.appendChild(el('p', 'muted', 'Nenhuma sessão de trabalho ainda.'));
    ws.forEach(x => { const r = el('div', 'dec'); r.appendChild(el('div', 'q2', new Date(x.requestedAt).toLocaleString('pt-BR') + ' · ' + x.status + ' · ' + (x.qIds || []).length + ' respostas, ' + (x.dIds || []).length + ' debriefs')); if (x.result) r.appendChild(el('div', '', x.result)); w.appendChild(r); });
  }
  window.addEventListener('bellion:save', () => { if (current === 'dossie') renderDossie(); });

  /* ---------- início ---------- */
  async function boot() {
    BM.input.load(); BM.ui.init();
    BM.input.bindCanvas($('gc')); BM.input.bindTouch($('touch'));
    BM.game.init($('gc'), $('stage'));
    BM.store.on('questions', () => { if (current === 'perguntas') renderQuestions(); else { const c = counts(); const b = $('b-perg'); b.textContent = c.abertas; b.hidden = !c.abertas; } if (current === 'dossie') renderDossie(); updateWork(); });
    BM.store.on('debriefs', () => { if (current === 'debrief') renderDebriefs(); updateWork(); });
    BM.store.on('work', () => { updateWork(); if (current === 'dossie') renderDossie(); });
    const h = (location.hash || '').replace('#', '');
    showTab(TABS.indexOf(h) >= 0 ? h : 'jogar');
    if (BM.intro) BM.intro.maybeStart();
    await BM.store.init();
    $('sync').textContent = BM.store.mode === 'db' ? 'salvo no espaço ✓' : 'salvo só neste navegador';
    if (current === 'perguntas') renderQuestions();
  }
  window.addEventListener('hashchange', () => { const h = location.hash.replace('#', ''); if (TABS.indexOf(h) >= 0 && h !== current) showTab(h); });
  boot().catch(e => { console.error(e); });
})();
