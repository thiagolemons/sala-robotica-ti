# Metroidvania Bellion — o que foi mudado e arrumado

Documento para o Claude (e para o Thiago): resumo das correções e da nova
mecânica aplicadas sobre o arquivo mais recente do artefato
**Metroidvania Bellion** baixado em 28/12/2026. Nenhum espaço novo foi
criado — as mudanças foram feitas direto no código do jogo
(`js/game.js`, `js/levels.js`, `js/audio.js`, `js/art.js`, `js/input.js`)
e entregues em `metroidvania-bellion-corrigido.zip`.

## 1. Bug principal corrigido: pulo que jogava o Bellion pra fora do mapa

**Sintoma (relatado pelo Thiago):** ao pular, às vezes o Bellion subia
muito além do normal e saía do mapa, em pelo menos 2 lugares.

**Causa raiz (em `moveBody`, `js/game.js`):** a colisão vertical antiga
resolvia *qualquer* sobreposição com tile sólido teleportando o corpo
para o topo do tile sobreposto (`if (b.vy >= 0) b.y = ty * T`). Se a
cabeça do Bellion estava dentro de um teto ou da lateral de uma
plataforma quando a velocidade vertical ficava ≥ 0 (perto do ápice do
pulo, por exemplo), ele era teleportado para cima do tile; no frame
seguinte ainda estava sobreposto ao tile acima, teleportava de novo, e
assim "escalava" por dentro da pedra até sair do mapa. Reproduzi em
simulação: o corpo subia 48px por frame e chegou a y = −8592.

**Correção:** reescrevi `moveBody` com:

- **Subpassos** (movimento fatiado em passos de no máximo ~4px), para
  não atravessar tiles em velocidades altas (dash/queda).
- **Resolução pela posição anterior:** só pousa em um tile quem vinha
  de cima dele; só bate a cabeça quem vinha de baixo. Sobreposição
  lateral ou corpo embutido na pedra é desfeita empurrando **para
  baixo** até um espaço livre (nunca para cima).
- **Limites duros:** velocidade vertical limitada, posição sempre
  dentro dos limites da sala e proteção contra NaN (volta para a
  posição segura).

Resultado nos testes: altura máxima do pulo ~64px (normal ≈ 67px pela
física v=410, g=1250), nenhum teleporte, ninguém sai do mapa em 35
pontos de pulo testados nas 7 salas.

## 2. Outros bugs encontrados e corrigidos

1. **Trava de cutscene congelava o jogador ao trocar de sala.**
   `loadRoom` não limpava `cine`/`lock`; sair da sala durante a
   cutscene do chefão quebrava o jogo (`Cannot read properties of
   null`) ou deixava o Bellion congelado para sempre. Agora `loadRoom`
   limpa `cine`, `mcine`, névoa, `ironCine` e `lock`.
2. **Soltar uma de duas teclas da mesma ação cancelava a ação**
   (`js/input.js`): ex. segurar A + ← e soltar o A parava o movimento
   mesmo com a seta pressionada. Agora o input rastreia os códigos
   físicos pressionados (`codesHeld`).
3. **Divisão por zero no magnetismo de essência** (`updateItems`):
   se a essência estivesse exatamente no centro do Bellion, `dx / d`
   com `d = 0` gerava NaN. Adicionada guarda `d > 0.01`.
4. **`dt` negativo no laço principal** (`frame`): um timestamp menor
   que o anterior gerava `dt` negativo; agora é limitado a ≥ 0.
5. Verificação geral: sintaxe de todos os `js/*.js` OK
   (`node --check`), todos os `SND('...')` usados existem em
   `js/audio.js`, e todos os `getElementById` apontam para ids que
   existem no `index.html`.

## 3. Novo: porta de ferro + alavanca emperrada + cutscene (antes do boss)

Na **Antecâmara da Memória (r5)**, antes da Câmara da Primeira Memória:

- **Porta de ferro** (tile novo `5`) em x=34–35, do chão até a pedra
  do teto — não dá para passar por cima, por baixo nem com dash.
  Desenho próprio: barras verticais enferrujadas, travessas com
  rebites, fechadura central dourada e verga.
- **Para abrir, tem que subir:** chão → plataforma existente (15,11) →
  **galeria nova (21,8)** onde fica a **alavanca**, e há um degrau de
  descida (28,11) até a porta.
- **Alavanca emperrada:** encostar nela mostra o pensamento do Bellion
  e o prompt na tela. É preciso **forçar 3 vezes** (tecla de ataque):
  nos 2 primeiros empurrões ela só range e treme ("A alavanca está
  emperrada… força! (1/3)"), com som metálico de clank.
- **Cutscene no 3º empurrão:** o controle trava, **a tela escurece
  até o preto**, ouve-se o destrave e então, com a câmera focada na
  porta, ela **sobe rangendo** por ~2,4s (tremor de tela, poeira
  caindo na base, som sintetizado novo `ironDoor`: rangido grave
  longo, rangidos agudos de metal forçado, correntes arrastando e
  baque final ao assentar). A escuridão sai, o Bellion comenta e o
  controle volta. Dá para pular a cutscene (Esc / botão de pular).
- **Persistência:** `save.ironDoorOpen` no save existente
  (`bellion.save.v1`). Porta aberta continua aberta ao sair/voltar e
  ao recarregar o jogo. Saves antigos sem o campo funcionam (quem já
  derrotou o boss ganha a porta aberta automaticamente).
- Sons novos em `js/audio.js`: `leverStuck`, `leverFree`, `ironDoor`,
  todos sintetizados no mesmo sistema (sem arquivos de áudio novos).

## 4. Testes feitos (e o que não deu para testar)

Não havia navegador headless disponível no ambiente, então montei um
**harness em Node** com stubs de DOM/canvas/áudio que carrega
`levels.js` + `game.js` de verdade e dirige o jogo pela API
`BM.game.debug` com entradas simuladas. **26 verificações, todas
passando**, incluindo:

- Pulo em 35 pontos das 7 salas: nunca sai do mapa, altura ≤ 75px.
- Corpo embutido no teto cai para o chão (não escala mais).
- Porta de ferro bloqueia; subida chão → plataforma → galeria;
  alavanca emperrada nos 2 primeiros empurrões; 3º dispara a
  cutscene (tela escura + porta abrindo); tiles removidos; estado
  persistido; atravessar até a câmara do boss; porta continua aberta
  ao voltar à sala.
- Chefão dispara, cutscene avança até a luta, luta roda 10s sem erro.
- Inimigos simulados por 30s em cada sala sem NaN nem sair do mapa.
- Dash atravessa a grade de névoa; coleta de item; morte e respawn;
  novo jogo começa na cripta; render de todas as salas sem exceção.

**Não testado de verdade:** o jogo rodando visualmente num navegador
(screenshot/olho humano), o som audível da porta (só a síntese foi
revisada no código), controles touch no celular e as abas
Perguntas/Debrief/Dossiê. Vale o Thiago jogar e confirmar o visual da
porta/alavanca e o rangido.

## 5. Sugestões de conteúdo para as áreas e novas rotas

O mapa atual é uma linha: Cripta (r0) → Portão do Lamento (r1) →
Nave Desabada (r2) → Claustro dos Sinos (r3) → Ossuário (r4) →
Antecâmara (r5) → Primeira Memória (r6), com a Toca do Pesadelo (r7)
reservada. Sugestões, da mais barata para a mais ambiciosa:

1. **Atalho de retorno Nave ↔ Antecâmara:** depois de abrir a porta de
   ferro, um elevador/grade de névoa na galeria da alavanca descendo
   para a Nave Desabada encurta o backtracking pós-boss e recompensa
   quem explorou a galeria.
2. **Rota alta do Claustro:** a câmara secreta do Sino Rachado já
   existe; ligar a galeria dela (plat 43,8) à porta lacrada da Toca
   do Pesadelo com uma segunda alavanca (reaproveitando a mecânica
   nova) daria uso à r7 sem criar sala nova — um mini-chefe ou a
   próxima memória lá dentro.
3. **Ossuário com rota por baixo:** hoje o fosso de espinhos é
   atravessado por plataformas; uma rota inferior (túnel sob os
   espinhos, acessível com dash pela grade em x=50) com um fragmento
   de memória opcional criaria a primeira bifurcação real do mapa.
4. **Portão do Lamento revisitado:** a plataforma alta (40,9) e a
   conta (bead1) já pedem retorno; colocar ali uma grade que só abre
   com o Sino Rachado equipado, levando a um altar de atalho para a
   Cripta, fecha o loop inicial.
5. **Antecâmara viva:** com a porta de ferro, a sala virou o "portão
   do boss" clássico. Um sino/vela de preparação (restaurar potes uma
   vez) e marcas de garra na parede perto da porta reforçam a tensão
   sem mudar o layout.
6. **Nova área pós-boss — "Profundezas do Sino":** descida vertical
   espelhando a Nave Desabada a partir da Toca do Pesadelo, reusando
   espíritos/almas com paleta mais fria e a segunda memória como
   recompensa. É o passo natural depois da Primeira Memória.
7. **Inimigo novo barato:** "Acolito de Cera" — alma que derrete e se
   divide em duas ao morrer (reusa IA da alma + spawn), bom para o
   Claustro e para a rota alta.
8. **Mapa:** marcar no mini-mapa portas/alavancas já descobertas
   (ícone dourado) ajuda o jogador a lembrar onde ficou algo trancado.

## 6. Arquivos alterados

- `js/game.js` — colisão reescrita, limpeza de cutscene no
  `loadRoom`, alavanca/porta/cutscene, desenho da porta e da
  alavanca, save `ironDoorOpen`, guardas de NaN/`dt`.
- `js/levels.js` — tile `5` (porta de ferro), galeria da alavanca e
  degrau na Antecâmara (r5).
- `js/audio.js` — SFX `leverStuck`, `leverFree`, `ironDoor`.
- `js/art.js` — sombreamento de tiles considera a porta como sólido.
- `js/input.js` — duas teclas da mesma ação sem se cancelarem.
- `metroidvania-bellion-mudancas.md` — este documento (cópia dentro
  do ZIP).
