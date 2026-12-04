# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Electron + JavaScript puro (sem bundler), escolhido pelo usuário em 2026-12-04. A janela é uma página web (HTML, CSS, Canvas 2D) dentro do Electron; o processo principal muda o volume do Windows pela API Core Audio, através de um helper PowerShell.

## Users

Professor e colegas da disciplina, que avaliam o projeto e testam a interface por exploração, sem explicação prévia (avaliação cruzada). Segundo público: recrutadores que veem o projeto como peça técnica de portfólio.

## Product Purpose

Central de Volume (DriftBoost) é um controlador de volume deliberadamente difícil e contraintuitivo, mas correto: drift, volante, embreagem e largada combinam-se para levar o volume a qualquer inteiro de 0 a 100. Sucesso = quem não conhece o app descobre as regras explorando, chega aos alvos dos desafios A–D, e o som (tom do app e, no desktop, o Windows) responde sempre ao mesmo estado.

## Positioning

"Central de Volume": o pior controlador de volume que ainda funciona (projeto da disciplina Programação para Web, documento Projeto_Disciplina_Central_de_Volume.pdf). A pista de drift não é o slider: é o limitador. O volume (0–100) só muda armando um valor com volante (mouse) e embreagem (teclado) e aplicando-o numa largada cronometrada (tempo).

## Operating Context

Apresentação em laboratório: a interface é entregue a outra equipe, que recebe só as metas (67%, 23%, mudo e voltar, 10%→90% com duas mecânicas). Roda no navegador (Live Server) ou como app Electron no Windows, onde o volume master do sistema acompanha o estado.

## Capabilities and Constraints

- Estado único de volume, inteiro 0–100 (state.js `aplicarVolume`); todo inteiro é alcançável (decisão do usuário, 2026-12-04: "drift vira limitador").
- Quatro mecânicas: M1 volante (mouse, 30° = ±1), M2 embreagem (C + dígito = dezena), M3 largada (três âmbares de 0,5 s, janela de 0,6 s após o verde), M4 drift (marcha = teto: 25/40/55/70/90/100%).
- O motor (tom de teste Web Audio) precisa estar ligado para volante, embreagem e largada; "Parar som" corta na hora.
- Mudo com retorno ao volume anterior; histórico das últimas 20 alterações; desafios A–D com tempo e ações; reinício sem recarregar.
- Duas camadas de saída: tom do app (sempre) e volume master do Windows (Electron, nível avançado; decisão do usuário, 2026-12-04). Ao fechar, o volume original do PC é devolvido.
- Começa em 30% na web e no volume do PC, nunca acima de 50%, no desktop. Rampa de ~300 ms no Windows. Aviso auditivo ao passar de 70%.
- Modo direto removido (decisão do usuário, 2026-12-04): a marcha só se conquista na pista; Q desce.
- O Windows não passa de 100%. Só Windows no nível avançado; a versão web roda em qualquer navegador moderno.
- Física do drift segue o documento de escopo DriftBoost; pontuação × 6 (5ª marcha em ~1 min de drift).

## Evidence on Hand

Documento de escopo "DriftBoost — Aumentador de Volume com Minigame de Drift" (Claude Doc, 2026-12-04). Não há logo, marca registrada, depoimentos nem números de uso; nada disso deve ser inventado.

## Product Principles

1. Difícil por regra, nunca por defeito: toda dificuldade vem de uma regra fixa e descobrível; nada aleatório, nada inalcançável.
2. Segurança auditiva antes de diversão: começa moderado, rampa, aviso, mudo e "Parar som" sempre ao alcance.
3. Um estado só: toda mecânica passa por aplicarVolume.
4. Leve: abre rápido e não pesa no PC enquanto outro programa toca.

## Accessibility & Inclusion

Pista, embreagem, largada, mudo e desafios funcionam pelo teclado; o volante (M1) é mecânica de mouse por exigência do projeto. Estados nunca dependem só de cor (texto em cada painel). Interface em português do Brasil.
