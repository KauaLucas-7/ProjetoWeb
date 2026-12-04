# DriftBoost Desktop

Minigame de drift que controla o **volume do Windows**. Cada marcha conquistada na pista acende uma lâmpada da árvore de largada e sobe o volume master do PC.

## Rodar

```bash
npm install
npm start          # controla o volume real do Windows
npm run start:dry  # simulação: o jogo roda, o volume do PC não muda
npm test           # física, pontuação, marchas e controle de volume
```

Requer Windows e Node 20+.

## Como joga

| Ação | Tecla |
| --- | --- |
| Acelerar / ré | `W` / `S` ou setas |
| Esterçar | `A` / `D` ou setas |
| Freio de mão (inicia o drift) | `Espaço` |
| Descer uma marcha | `Q` |
| Modo direto (escolher a marcha sem jogar) | `Esc` |
| Recolocar o carro na largada | `R` |

Na curva, puxe o freio de mão e segure o acelerador: o carro escorrega de lado e marca pontos (velocidade × seno do ângulo × combo). Os pontos enchem o nitro; nitro cheio acende a próxima lâmpada.

## Marchas e volume

- **1ª** = o volume que o PC tinha ao abrir o app; **6ª** = 100%; as do meio dividem o caminho em passos iguais.
- Se o PC já estiver em 95% ou mais, o app oferece "Começar de 30%" (só muda se você clicar).
- O jogo só **sobe** a marcha. Descer é sempre você (`Q`, botão ou modo direto). Bater não tira marcha, só 30% do nitro.
- Toda troca de volume é em rampa de 300 ms.
- Na 4ª marcha aparece um aviso de proteção auditiva (uma vez por sessão).
- **Parar e devolver volume** volta ao volume e ao mudo originais. Fechar a janela mantém o volume onde está.
- O Windows não passa de 100%: boost acima disso exigiria um driver de áudio virtual e está fora desta versão.

## Estrutura

```
app/
├── main.js                 # processo principal: janela + único dono do volume
├── preload.js              # ponte mínima: init, setGear, setBase, restore
├── volume/
│   ├── windows-volume.ps1  # helper Core Audio (IAudioEndpointVolume)
│   ├── system-volume.js    # backend Windows (processo PowerShell persistente) e backend em memória
│   └── controller.js       # marcha → nível, rampa, volume original
└── renderer/
    ├── index.html, style.css, fonts/
    └── js/
        ├── core.js         # física, pista em 8, pontuação, marchas (sem DOM, testável no Node)
        ├── render.js       # canvas: pista, marcas de pneu, fumaça, carro
        └── game.js         # loop, teclado, árvore de lâmpadas, timeslip, avisos
tests/                      # node --test
```

## Segurança

- A página roda com `contextIsolation`, `sandbox` e sem `nodeIntegration`; só enxerga quatro funções do preload.
- O processo principal confere que o pedido veio da página do app e valida cada valor (marcha inteira 1–6, ponto de partida 5–100%) antes de calcular o nível.
- O helper PowerShell só aceita `get`, `set <0..1>` e `mute <0|1>`; nada do que chega é executado.
- CSP sem rede (`connect-src 'none'`), sem navegação externa, sem janelas novas e todas as permissões do navegador negadas.

## Ajustes em relação ao documento de escopo

- **Drift sustentado:** com o carro já de lado (> 18°) e no acelerador, a aderência cai para 0,94; sem isso o drift durava 0,4 s.
- **Pontuação × 4:** com a fórmula pura, a 6ª marcha levava ~12 min de drift perfeito; com o fator, 2 a 3 min. A tabela 1.000 × n continua igual.

Fonte de exibição: Barlow Condensed (SIL Open Font License, `app/renderer/fonts/OFL-barlow-condensed.txt`).
