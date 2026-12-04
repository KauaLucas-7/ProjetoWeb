---
version: 1
slug: "app-renderer-index-html"
primary_target: "app/renderer/index.html"
related_targets: []
---

# Surface brief: janela do jogo (DriftBoost Desktop)

Scope: a janela única do app Electron (pista + árvore + controles). Mode: Experience (o jogo lidera desde o primeiro quadro).
Audience/job: quem quer o PC mais alto joga algumas voltas e volta ao vídeo. Constraints: volume real do Windows, só sobe pelo jogo, descer/parar sempre à mão, jogável só com teclado, modo direto sem jogar.

## Direction contract

THESIS: O volume do PC é uma árvore de largada de arrancada: seis lâmpadas empilhadas, acesas até a marcha conquistada; cada drift imprime um timeslip. Recusa o HUD neon de jogo de corrida com velocímetro no canto.

OWN-WORLD: Asfalto noturno de pista (preto azulado) como chão; a árvore é uma caixa preta com lâmpadas âmbar incandescentes, verde na 6ª, vermelho para batida; timeslip em papel térmico creme com impressão escura. Numerais condensados de placa de pista; impressão do slip em fonte de impressora. Âmbar, verde e vermelho viram campos inteiros quando têm um trabalho (aviso, marcha nova).

STORY: Ver a pista e a árvore, derrapar, ver a lâmpada acender e o volume do PC subir de verdade; descer (Q), parar (devolve o original) ou usar o modo direto.

FIRST VIEWPORT: Pista em canvas ocupando ~70% à esquerda; à direita a árvore em pé com 6 lâmpadas (1ª no topo, 6ª verde embaixo), cada uma com seu % ao lado; acima o volume do PC em numeral enorme; abaixo o slot de onde sai o timeslip. Rodapé da pista: teclas e as ações Descer, Modo direto, Parar.

FORM: candidato 7 da lista (Árvore de Largada), seed:0ec625b5376fb2ac. Interação assinatura: a lâmpada aquece como filamento enquanto o volume sobe em rampa, e o numeral conta junto com o volume real.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
