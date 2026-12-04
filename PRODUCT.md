# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Electron + JavaScript puro (sem bundler), escolhido pelo usuário em 2026-12-04. A janela é uma página web (HTML, CSS, Canvas 2D) dentro do Electron; o processo principal muda o volume do Windows pela API Core Audio, através de um helper PowerShell.

## Users

Estudantes e usuários comuns que assistem vídeos, aulas e músicas no PC (principalmente notebooks com alto-falantes fracos) e querem o som mais alto. Segundo público: recrutadores e professores que avaliam o projeto como peça técnica de portfólio.

## Product Purpose

DriftBoost Desktop transforma o ajuste do volume do PC num minigame de drift: quanto melhor o jogador derrapa, mais marchas libera, e cada marcha sobe o volume real do Windows. Sucesso = o volume do sistema muda de verdade, de forma suave e segura, e o jogo é divertido o bastante para valer a volta.

## Positioning

O velocímetro do carro é o medidor de volume do computador. Não é um slider com um jogo ao lado: a marcha conquistada na pista é o volume master do Windows.

## Operating Context

O usuário abre o app enquanto um vídeo ou música toca em outro programa, joga algumas voltas para subir o volume e volta ao que estava fazendo. O app fica numa janela própria; o som que muda é o do dispositivo de saída padrão do Windows.

## Capabilities and Constraints

- Seis marchas. 1ª = o volume que o PC tinha ao abrir o app; 6ª = 100%; as do meio dividem o caminho em 5 passos iguais (decisão do usuário, 2026-12-04).
- O Windows não passa de 100%. Boost acima disso (os 600% do documento de escopo da extensão) exigiria driver de áudio virtual e está fora desta versão.
- O jogo só sobe a marcha; descer é sempre ação do usuário (tecla Q, botão ou modo direto). Batida, pausa ou fechar a janela não mexem no volume.
- Trocas de volume em rampa (~300 ms), nunca em salto.
- Aviso de proteção auditiva ao entrar na 4ª marcha, uma vez por sessão.
- Botão "Parar" devolve o volume original do PC.
- Modo direto: chegar a qualquer marcha sem jogar.
- Física e pontuação seguem o documento de escopo DriftBoost (grip 0,80 / 0,96 com freio de mão; drift acima de 15° e 40% da velocidade máxima; combo 1×–5×; marcha n→n+1 custa 1.000 × n pontos).
- Só Windows nesta versão; macOS/Linux não testados.

## Evidence on Hand

Documento de escopo "DriftBoost — Aumentador de Volume com Minigame de Drift" (Claude Doc, 2026-12-04). Não há logo, marca registrada, depoimentos nem números de uso; nada disso deve ser inventado.

## Product Principles

1. O volume real do PC é a recompensa; tudo no jogo serve para deixar isso claro.
2. Segurança auditiva antes de diversão: rampa, aviso e descer a marcha sempre ao alcance.
3. Quem não quer jogar chega ao volume que quer sem jogar.
4. Leve: abre rápido e não pesa no PC enquanto outro programa toca.

## Accessibility & Inclusion

Jogável só com teclado (documento de escopo, RNF05). Modo direto como alternativa ao jogo. Interface em português do Brasil.
