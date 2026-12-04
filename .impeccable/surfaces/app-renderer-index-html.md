---
version: 1
slug: "app-renderer-index-html"
primary_target: "app/renderer/index.html"
related_targets: []
---

# Surface brief: Central de Volume (DriftBoost)

Scope: a página única do app, na web e na janela do Electron (topo + pista + console das mecânicas + árvore). Mode: Experience (a pista e as mecânicas lideram desde o primeiro quadro).
Audience/job: quem avalia a disciplina descobre as regras explorando e leva o volume a 67%, 23%, mudo/volta e 10%→90%. Constraints: estado único 0–100, todo inteiro alcançável, quatro mecânicas (mouse, teclado, tempo, drift como limitador), tom de teste com parada imediata, Windows só no Electron, estados escritos (não só cor), sem modo direto.

## Direction contract

THESIS: O volume do PC é uma árvore de largada de arrancada: seis lâmpadas empilhadas, acesas até a marcha conquistada; cada drift imprime um timeslip. Recusa o HUD neon de jogo de corrida com velocímetro no canto.

OWN-WORLD: Asfalto noturno de pista (preto azulado) como chão; a árvore é uma caixa preta com lâmpadas âmbar incandescentes, verde na 6ª, vermelho para batida; timeslip em papel térmico creme com impressão escura. Numerais condensados de placa de pista; impressão do slip em fonte de impressora. Âmbar, verde e vermelho viram campos inteiros quando têm um trabalho (aviso, marcha nova).

STORY: Ligar o motor, armar um valor no volante e na embreagem, esbarrar no limitador, derrapar para acender a próxima lâmpada, soltar a largada no verde e ver o volume, o tom e o histórico mudarem juntos.

FIRST VIEWPORT: Pista em canvas ocupando ~70% à esquerda; à direita a árvore em pé com 6 lâmpadas (1ª no topo, 6ª verde embaixo), cada uma com seu % ao lado; acima o volume do PC em numeral enorme; depois o desafio e o slot de onde sai o histórico. Rodapé da pista: teclas e Descer marcha; abaixo, o console com volante, embreagem e largada; no topo, etapa e comandos do tom.

FORM: candidato 7 da lista (Árvore de Largada), seed:0ec625b5376fb2ac. Interação assinatura: a lâmpada aquece como filamento enquanto o volume sobe em rampa, e o numeral conta junto com o volume real.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
