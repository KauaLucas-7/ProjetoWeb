# Teste com usuários: Central de Volume

Objetivo do documento da disciplina: *testar o sistema com usuários que não participaram do desenvolvimento.* Este roteiro reproduz a avaliação cruzada (seção 16): a pessoa recebe só as metas, sem explicação de como as mecânicas funcionam.

## Como conduzir

1. Abra o app (`npm start` ou a versão web) e clique em **Reiniciar**.
2. Diga apenas: "Seu objetivo é controlar o volume. Use o painel Desafio, à direita." Não explique as teclas nem as regras.
3. Para cada desafio, a pessoa escolhe a meta e clica em **Começar**. O app mede tempo e ações sozinho; anote o resultado que aparece no painel.
4. Se a pessoa desistir depois de 5 minutos, marque "não concluiu" e anote onde travou.
5. No fim, pergunte: *"Qual regra foi mais difícil de descobrir? Em algum momento achou que o app estava com defeito?"*

A segunda pergunta separa a dificuldade de design (desejada) da impressão de bug (penalizada pelo documento).

## Registro

Preencha uma linha por pessoa e desafio. Não invente resultados: deixe em branco o que não foi testado.

| Pessoa (iniciais) | Data | Desafio | Concluiu? | Tempo (app) | Ações (app) | Onde travou | Achou que era defeito? |
| --- | --- | --- | --- | --- | --- | --- | --- |
|  |  | A · 67% |  |  |  |  |  |
|  |  | B · 23% |  |  |  |  |  |
|  |  | C · mudo e voltar |  |  |  |  |  |
|  |  | D · 10% → 90% |  |  |  |  |  |

## O que observar

- A pessoa descobriu que precisa **ligar o motor** antes de mexer nos controles?
- Entendeu que o número da embreagem e da largada é o valor **armado**, não o volume atual?
- Percebeu o **limitador** (lâmpadas da direita) ao esbarrar no teto?
- Conseguiu soltar a **largada** no verde depois de queimar uma ou duas vezes?
- Alguma regra pareceu aleatória? Se sim, qual? (o documento penaliza aleatoriedade)

## Conclusões e ajustes feitos

(preencher depois dos testes)
