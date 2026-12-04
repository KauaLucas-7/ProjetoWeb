---
name: Central de Volume · DriftBoost
description: O pior controlador de volume que ainda funciona, montado como árvore de largada de arrancada sobre asfalto noturno.
colors:
  night: "#0a0d10"
  asphalt: "#141a1f"
  asphalt-hi: "#1e262c"
  housing: "#050607"
  rule: "#2a343b"
  key-edge: "#3a464e"
  lamp-off-label: "#7a858c"
  paint: "#ebe6d8"
  paint-dim: "#a3adb3"
  paper: "#efe9dc"
  paper-ink: "#24201a"
  paper-faint: "#6d6456"
  amber: "#ffb31a"
  amber-hot: "#fff1c4"
  amber-deep: "#7a4a00"
  green: "#36d26e"
  green-hot: "#e2ffe9"
  green-deep: "#0d5a2a"
  red: "#e8392b"
  signal-red: "#c22a1e"
  red-text: "#ff7a6e"
  track-asphalt: "#1a2127"
  kerb-red: "#c9332a"
  kerb-white: "#e9e3d4"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(96px, 9.5vw, 136px)"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, sans-serif"
    fontSize: "clamp(18px, 3.2vh, 26px)"
    fontWeight: 700
    lineHeight: 1
    fontFeature: "tnum"
  body:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Segoe UI, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4
  print:
    fontFamily: "Consolas, Cascadia Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.04em"
    fontFeature: "tnum"
rounded:
  key: "4px"
  control: "6px"
  panel: "8px"
  housing: "10px"
  bulb: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "14px"
  lg: "18px"
  xl: "24px"
  2xl: "32px"
components:
  button:
    backgroundColor: "{colors.asphalt-hi}"
    textColor: "{colors.paint}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-hover:
    backgroundColor: "#28323a"
  button-stop:
    backgroundColor: "{colors.signal-red}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-stop-hover:
    backgroundColor: "#a8231a"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.paint}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  button-on-amber:
    backgroundColor: "{colors.housing}"
    textColor: "{colors.amber}"
    rounded: "{rounded.control}"
    padding: "8px 14px"
  key-cap:
    backgroundColor: "{colors.asphalt-hi}"
    textColor: "{colors.paint}"
    rounded: "{rounded.key}"
    padding: "1px 6px"
  notice-amber:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.housing}"
    padding: "14px 26px"
  notice-red:
    backgroundColor: "{colors.signal-red}"
    textColor: "#ffffff"
    padding: "14px 26px"
  lamp-housing:
    backgroundColor: "{colors.housing}"
    rounded: "{rounded.housing}"
    padding: "14px 18px"
  lamp-bulb:
    rounded: "{rounded.bulb}"
    size: "36px"
  timeslip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    typography: "{typography.print}"
    padding: "16px 14px 20px"
  nitro-bar:
    backgroundColor: "#1a2026"
    rounded: "{rounded.key}"
    height: "8px"
---

# Design System: Central de Volume · DriftBoost

## Overview

**Creative North Star: "A Árvore de Largada"**

A janela é uma pista de arrancada à noite. O chão é asfalto preto azulado; sobre ele, a única coisa que brilha é o que tem um trabalho a fazer: as lâmpadas incandescentes da árvore de largada, que contam a marcha conquistada e, com ela, o volume real do Windows. Tudo o mais fica no escuro, pintado com tinta de pista creme. O sistema recusa o HUD neon de jogo de corrida: não há velocímetro no canto, não há brilho decorativo, não há painel de vidro. A luz é física (filamento, viseira, travessa, poste) e cai para baixo como cairia de uma lâmpada de verdade.

A densidade é média e o contraste é alto. No topo, uma faixa de caixa preta com o nome, a etapa atual e os comandos do tom de teste. A pista em canvas ocupa a maior parte da coluna esquerda; logo abaixo, um console de asfalto com as três mecânicas manuais (volante, embreagem, largada). A coluna da árvore, à direita, empilha em ordem fixa o numeral do volume, o aviso (quando existe), o limitador de seis lâmpadas com o nitro, o painel de desafio e a impressora que imprime o histórico. Cada objeto da árvore tem uma matéria reconhecível: caixa preta, lâmpada com viseira, papel térmico com borda serrilhada saindo de uma fenda. Âmbar, verde e vermelho não são enfeite: viram campo inteiro quando precisam falar (aviso, 6ª marcha, batida) e somem quando não precisam.

Os números são a voz do sistema: numerais condensados de placa de pista, com algarismos tabulares, e a impressão do timeslip em fonte de impressora, porque é dado saído de uma máquina.

**Key Characteristics:**
- Asfalto noturno como chão; tinta creme como texto; luz só onde há estado.
- Lâmpadas incandescentes com filamento, viseira e luz caindo na travessa.
- Numerais condensados enormes e tabulares; volume legível de longe.
- Papel térmico creme com impressão escura para o resultado de cada drift.
- Cores de sinal (âmbar, verde, vermelho) ocupam campos inteiros, não selos.

## Colors

Uma noite quase monocromática, azulada e fria, interrompida por três cores de lâmpada quentes e saturadas e por um papel creme.

### Primary
- **Âmbar Incandescente** (amber): a lâmpada acesa, o numeral do volume, a marcha atual, o preenchimento do nitro, o anel de foco e a seleção de texto. É a cor da marcha conquistada.
- **Âmbar Filamento** (amber-hot) e **Âmbar Queimado** (amber-deep): centro e borda do gradiente radial da lâmpada acesa. Só existem dentro do bulbo.

### Secondary
- **Verde de Largada** (green): a 6ª marcha (volume 100%). Substitui o âmbar no numeral, na lâmpada de baixo e no nitro a partir da 5ª. Com green-hot e green-deep forma o gradiente do bulbo verde.

### Tertiary
- **Vermelho de Batida** (red): a batida na pista (flash sobre o canvas) e a cor de sinal do mundo.
- **Vermelho de Sinal** (signal-red): o vermelho que leva texto branco: botão "Parar som", o aviso em tom vermelho e a faixa de erro no topo de um painel de mecânica. É mais escuro que red para segurar contraste com branco.
- **Vermelho de Texto** (red-text): o rótulo de estado "erro" sobre o asfalto (queimou, atrasou, limitador, motor desligado).

### Neutral
- **Noite** (night): fundo da janela, do palco da pista e da coluna da árvore.
- **Asfalto** (asphalt): a barra de controles sob a pista.
- **Asfalto Alto** (asphalt-hi): superfície de botões, teclas e da dica flutuante.
- **Caixa** (housing): a caixa preta da árvore, a placa da impressora, a pílula de pausa, o fundo do botão sobre âmbar.
- **Risco** (rule): filete de 1px entre a pista e a barra.
- **Borda de Tecla** (key-edge): contorno de botões e teclas.
- **Marcha Apagada** (lamp-off-label): número e % das marchas ainda não conquistadas.
- **Tinta de Pista** (paint): texto principal, faixa de borda da pista, carro.
- **Tinta Gasta** (paint-dim): legendas, rótulos das teclas, texto secundário.
- **Papel Térmico** (paper), **Tinta de Impressora** (paper-ink), **Impressão Fraca** (paper-faint): o timeslip.
- **Pista** (track-asphalt), **Zebra Vermelha** (kerb-red), **Zebra Branca** (kerb-white): só no canvas, para o traçado e as zebras.

### Named Rules
**The Light Has a Job Rule.** Âmbar, verde e vermelho só aparecem ligados a um estado: marcha acesa, marcha atual, nitro, aviso, batida, foco. Uma superfície sem estado fica no asfalto e na tinta creme.

**The Full Field Rule.** Quando uma cor de sinal precisa falar, ela vira um campo inteiro de ponta a ponta da coluna (o aviso âmbar ou vermelho sangra as margens da árvore), nunca um selo, pílula ou etiqueta pequena.

**The Green Is the Top Rule.** Verde é lâmpada de partida: a 6ª marcha (limitador em 100%) e o verde da árvore da largada (M3), o instante em que se pode soltar. Não serve para "sucesso" genérico nem para outro estado; sucesso usa âmbar filamento e texto.

## Typography

**Display Font:** Barlow Condensed 500/700/800, auto-hospedada (com Arial Narrow, sans-serif)
**Body Font:** Segoe UI (com system-ui, sans-serif)
**Label/Mono Font:** Consolas (com Cascadia Mono, ui-monospace, monospace), só para a impressão do timeslip

**Character:** Numerais condensados de placa de pista contra o texto de sistema do Windows: o número grita, a instrução conversa. A fonte de impressora marca o que é dado saído da máquina.

### Hierarchy
- **Display** (800, clamp(96px, 9.5vw, 136px), 0.82): o volume do PC em %, topo da árvore. Algarismos tabulares, tracking negativo. Encolhe por altura de janela (até 60px com aviso aberto em janelas baixas), nunca some.
- **Headline** (800, 22–28px, caixa alta): nome do app no topo e títulos dos painéis de mecânica ("M1 VOLANTE"); títulos da coluna (Limitador, Desafio) a 18px.
- **Title** (700, clamp(18px, 3.2vh, 26px), 1): número da marcha e % ao lado de cada lâmpada; a leitura de km/h usa a mesma face a 28px; o valor armado usa 800 64px (embreagem) e 44px (largada). Sempre tabular.
- **Body** (400, 15px, 1.45): dica e texto de apoio; parágrafos curtos com no máximo 46ch e `text-wrap: balance`.
- **Label** (600, 14px): botões, texto do aviso. Legendas e controles a 13px (12px em janelas estreitas ou baixas), em Tinta Gasta.
- **Print** (400/700, 13px, 1.5): o timeslip. Rótulos em caixa alta com 0.04em, valores em negrito alinhados à direita; cabeçalho com 0.06em.

### Named Rules
**The Plate Numeral Rule.** Todo número que o jogador acompanha (volume, marcha, %, km/h, pontos no canvas) usa Barlow Condensed com algarismos tabulares. Número nunca dança de largura enquanto conta.

**The Printer Is Data Rule.** A fonte de impressora pertence só ao timeslip, porque ele é saída de máquina em papel. Não serve para rótulos, botões ou textos de interface.

## Layout

Uma faixa de topo e, abaixo, duas colunas fixas em tela cheia: à esquerda a pista (linha `minmax(0, 1fr)`) sobre o console das mecânicas (linha `auto`, três colunas iguais separadas por filetes); à direita a árvore (`clamp(300px, 26vw, 380px)`), que ocupa as duas linhas com `contain: size` para nunca impor sua altura à grade e rola por dentro se faltar altura. O canvas é absoluto dentro do palco: nunca dá altura a ele. Abaixo de 900px de largura (navegador), tudo empilha e a página rola: topo, pista, mecânicas, árvore; abaixo de 640px o console vira uma coluna e a dica some. A pista é um palco centrado sobre uma barra de controles (teclas, km/h, Descer marcha) com padding 10px 24px e gap 24px. As sobreposições (dica, pausa) vivem dentro do palco, nunca sobre a árvore.

A árvore é uma grade de cinco linhas em ordem fixa (numeral, aviso, lâmpadas, nitro, slot), cada parte presa à sua linha para que o aviso escondido não puxe as outras. Padding 26px 22px 16px.

A resposta é por **altura** de janela, não por largura: as lâmpadas têm tamanho fixo por faixa de altura (`--bulb` 44px acima de 900px, 36px padrão, 26px até 820px, 22px até 720px) para nunca virarem pontinhos; abaixo de 820px o aviso vira faixa única com o botão ao lado e o timeslip mostra só as linhas principais quando há aviso; abaixo de 720px o numeral encolhe e o slip fica sempre resumido. Abaixo de 1180px de largura, a barra de controles quebra em duas linhas com as teclas em cima.

Ritmo de espaço observado: 4, 8, 14, 18, 24, 32px.

## Elevation & Depth

A profundidade é de objeto, não de interface. A noite é plana; o que ganha sombra são os objetos físicos da árvore: a caixa das lâmpadas e o pedal da embreagem se apoiam no escuro com uma sombra preta difusa e deslocada para baixo, a placa da impressora projeta sobre o papel e o papel sobre a coluna. Botões, dica e barra não têm sombra; separam-se por tom (asphalt-hi sobre asphalt/night) e por filete.

### Shadow Vocabulary
- **Caixa** (`box-shadow: 0 10px 24px -8px rgb(0 0 0 / 0.9)`): caixa das lâmpadas e pedal da embreagem.
- **Placa da impressora** (`box-shadow: 0 6px 10px -4px rgb(0 0 0 / 0.9)`): a fenda de onde sai o papel.
- **Papel** (`box-shadow: 0 6px 12px rgb(0 0 0 / 0.5)`): o timeslip.
- **Bulbo apagado** (`box-shadow: inset 0 0 0 3px #111, inset 0 2px 6px rgb(0 0 0 / 0.8)`): vidro escuro encaixado no aro.
- **Luz da lâmpada** (`box-shadow: inset 0 0 0 3px #111, 0 9px 12px -7px rgb(255 160 20 / 0.7)`; verde `rgb(54 210 110 / 0.7)` na 6ª): a luz da lâmpada acesa caindo na travessa logo abaixo.

### Named Rules
**The Lamp-Light Rule.** A única sombra colorida do sistema é a luz de uma lâmpada incandescente acesa caindo para baixo sobre a sua própria travessa (`0 9px 12px -7px`, na cor da lâmpada). Ela existe porque a lâmpada é uma fonte de luz física; não é permissão para brilho, halo ou glow em nenhum outro elemento.

**The Objects Cast, Interface Doesn't Rule.** Só objetos da árvore (caixa, placa, papel) projetam sombra, sempre preta e para baixo. Controles e textos ficam planos.

## Shapes

Cantos discretos e funcionais, crescendo com o tamanho do objeto: tecla 4px, botão e pílula 6px, dica e seletor 8px, caixa da árvore 10px. Lâmpadas são círculos perfeitos com uma viseira em meia-lua preta sobre a metade de cima. A travessa de cada par de lâmpadas é um retângulo de 6px preso a um poste vertical de 10px que passa por trás de todas. O timeslip tem topo reto (sai da fenda) e borda inferior serrilhada de corte de impressora (dentes de 10px), com separadores tracejados internos. O aviso é retangular e sangra as margens da coluna. Teclas (kbd) têm a borda inferior mais grossa (2px), como tecla física.

## Components

### Buttons
Discretos, de oficina: superfície escura, borda fina, texto creme. Nenhum deles brilha.
- **Shape:** cantos suaves (6px), borda 1px Borda de Tecla.
- **Padrão:** asphalt-hi com tinta creme, 600 14px, padding 8px 14px; pode carregar a tecla de atalho em kbd 11px.
- **Hover / Focus / Active:** fundo e borda clareiam um passo em 120ms; ao pressionar desce 1px; foco é anel âmbar de 2px com 3px de afastamento (global).
- **Parar som (stop):** campo Vermelho de Sinal com texto branco; é a saída de segurança do áudio.
- **Ligar motor:** campo âmbar com texto da caixa enquanto o motor está desligado; depois, contorno âmbar.
- **Ghost:** fundo transparente, para "Voltar a jogar" sobre a sobreposição.
- **Sobre âmbar:** dentro do aviso âmbar, o botão inverte para caixa preta com texto âmbar.
- **Disabled:** opacidade 0.45, cursor não permitido.

### Teclas (kbd)
Tecla física: asphalt-hi, borda 1px com base de 2px, cantos 4px, 600 12px Segoe UI, largura mínima 1.7em. Usadas na barra de controles, na dica e dentro de botões.

### Aviso (notice)
Campo inteiro que sangra as margens da árvore (margem -22px). Tom âmbar: fundo âmbar, texto da caixa preta, 600 14px. Tom vermelho: Vermelho de Sinal com texto branco. Botão opcional sobre âmbar. Em janelas baixas vira faixa única com o botão à direita.

### Árvore de Largada (lâmpadas) — componente assinatura
Caixa preta (housing, cantos 10px, sombra Caixa) com seis linhas de cima para baixo, 1ª no topo e 6ª embaixo. Cada linha: número da marcha, par de lâmpadas numa travessa (#0e1114) presa ao poste (#1a1f23), e o % à direita.
- **Apagada:** bulbo de vidro escuro com reflexo pequeno no canto superior esquerdo; número e % em Marcha Apagada.
- **Acesa:** gradiente radial com o centro de filamento abaixo do meio (50% 66%), de amber-hot a amber-deep; Luz da lâmpada cai na travessa; número e % em Tinta de Pista.
- **Atual:** o % fica âmbar (verde na 6ª).
- **6ª acesa:** mesma construção em verde.
- **Aquecendo:** ao subir de marcha o bulbo passa por `filter: brightness(0.25) saturate(0.6)` → 1.25 → 1 durante a rampa de volume (300ms, ease-out `cubic-bezier(0.16, 1, 0.3, 1)`), sincronizado com a rampa real do Windows.

### Faixa de topo
Caixa preta (housing) com filete preto embaixo. Nome em Barlow Condensed 800 28px caixa alta e subtítulo 12px; ao centro a **etapa** (14px, até 62ch), que diz o próximo passo em linguagem de oficina; à direita os comandos do tom: **Ligar motor** é o único botão âmbar enquanto o motor está desligado (é a primeira coisa a fazer) e vira contorno âmbar "Motor ligado" depois; **Parar som** é Vermelho de Sinal (desabilitado e neutro sem motor); **Mudo** com kbd M; **Reiniciar** ghost.

### Console das mecânicas
Asfalto com três painéis em colunas, cada um com título em Barlow 800 22px caixa alta ("M1 VOLANTE"), o código M1/M2/M3 em Tinta Gasta, uma linha de estado 12px caixa alta e a regra em 13px no pé. O estado sempre vem escrito (bloqueado, liberado, ativo, erro, sucesso), nunca só por cor; erro, ativo e sucesso acendem também uma faixa de 3px de ponta a ponta no topo do painel (Vermelho de Sinal, âmbar, âmbar filamento). Bloqueado apaga o controle a 0.68, legível.
- **Volante (M1):** SVG geométrico de aro creme, três raios e marca âmbar às 12h, sobre uma escala fixa de 12 entalhes (30°). Gira com o ponteiro; cursor grab/grabbing.
- **Embreagem (M2):** pedal de caixa preta com sapata que desce quando C está pressionado, ao lado do valor armado (rótulo "ARMADO dezena · unidade", nunca um número solto que pareça outro volume) em Barlow 800 64px: a dezena fica âmbar e sublinhada com a embreagem no fundo.
- **Largada (M3):** valor armado em 44px (Tinta Gasta quando igual ao volume, creme quando há algo a aplicar), mini-árvore deitada de três lâmpadas âmbar e uma verde, e o botão "Armar largada / Soltar" que vira âmbar durante o verde.

### Desafio e métricas
Título "DESAFIO" com a meta à direita (âmbar quando há desafio em andamento), select e botão Começar/Desistir, e três métricas em Barlow 700 22px tabular (tempo, ações, mecânicas). Desafio concluído vira campo âmbar de ponta a ponta com o resultado.

### Nitro
Barra de 8px, cantos 4px, trilho #1a2026, preenchimento âmbar (verde a partir da 5ª) que anda em 120ms linear. Abaixo, rótulo "nitro para a Nª" e contagem tabular em Tinta Gasta 13px.

### Histórico (timeslip)
Placa preta com fenda (20px) de onde o papel sai por baixo. Papel térmico creme, impressão Consolas 12px: cada linha é hora, "de→para" em negrito e a origem (largada, mudo, fim do mudo, partida do desafio, reinício), com separadores tracejados (#b9b09f) e borda serrilhada. A linha mais nova fica em cima e em negrito; cada mudança reimprime o papel em 500ms.

### Dica e pausa
Dica: cartão asphalt-hi de cantos 8px, centrado no pé da pista, até 620px, texto 14px balanceado; sai com fade e 8px de descida em 400ms depois do primeiro drift. Pausa (Esc ou janela em segundo plano): pílula da caixa preta no topo da pista, 14px, clicável.

## Do's and Don'ts

### Do:
- **Do** manter o chão em Noite e Asfalto e a tinta em creme (paint); a cor de sinal só entra com um estado.
- **Do** usar Barlow Condensed com algarismos tabulares para todo número que o jogador acompanha.
- **Do** construir lâmpadas como objetos: aro, vidro, viseira, filamento abaixo do centro, luz caindo na travessa (`0 9px 12px -7px`).
- **Do** fazer o aviso ocupar a largura inteira da coluna, em âmbar ou Vermelho de Sinal.
- **Do** sincronizar a animação da lâmpada com a rampa de volume de 300ms e respeitar `prefers-reduced-motion`.
- **Do** ajustar a árvore por altura de janela com tamanhos fixos de lâmpada, resumindo o timeslip antes de encolher as lâmpadas.
- **Do** usar o anel de foco âmbar de 2px com afastamento de 3px em todo elemento interativo.

### Don't:
- **Don't** fazer um HUD neon de jogo de corrida com velocímetro no canto.
- **Don't** usar glow, halo ou sombra colorida fora da Luz da lâmpada acesa sobre a travessa.
- **Don't** usar verde para nada além da 6ª marcha e do verde da largada.
- **Don't** reduzir uma cor de sinal a selo, pílula colorida ou etiqueta pequena.
- **Don't** usar a fonte de impressora fora do timeslip.
- **Don't** pôr texto branco sobre o vermelho claro (red); texto branco vai sobre Vermelho de Sinal.
