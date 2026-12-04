# Central de Volume · DriftBoost

> O pior controlador de volume que ainda funciona.

Projeto da disciplina **Programação para Web**. Controla um volume inteiro de **0 a 100** através de quatro mecânicas deliberadamente indiretas, todas ligadas ao mesmo estado. O volume vale para o **tom de teste do próprio app** (nível obrigatório, Web Audio API) e, na versão desktop, também para o **volume master do Windows** (nível avançado, Electron).

## Como executar

### Versão web (nível obrigatório)

Não precisa instalar nada. Abra a pasta no VS Code e rode com a extensão **Live Server** a partir do `index.html` da raiz, que redireciona para `app/renderer/index.html`. Funciona em Chrome, Edge e Firefox. Servir por HTTP evita que o navegador bloqueie os scripts abertos via `file://`.

### Versão desktop (nível avançado: volume do Windows)

Requer Windows 10/11 e Node.js 20+.

**Para usar o programa funcionando:** abra a pasta do projeto no VS Code, abra o terminal (menu **Terminal → Novo Terminal**, ou `` Ctrl+` ``) e digite:

```bash
npm start
```

Se o PowerShell recusar o comando com um erro de "execução de scripts desabilitada", use:

```bash
npm.cmd start
```

Na primeira vez, rode `npm install` (ou `npm.cmd install`) antes, para baixar o Electron. Os outros comandos disponíveis:

```bash
npm install          # instala o Electron (única dependência)
npm start            # app desktop: o volume também move o volume master do Windows
npm run start:dry    # simulação: tudo funciona, mas o Windows não muda
npm test             # 30 testes automáticos (node --test)
npm run test:e2e     # teste de ponta a ponta no Electron: 29 verificações com eventos reais
```

O volume do Windows é alterado por um helper PowerShell que usa a API Core Audio (`IAudioEndpointVolume`). Não há driver nem instalação extra. **Ao fechar o app, o volume e o mudo que o PC tinha ao abrir são devolvidos.**

## Como se usa (as regras)

O volume nunca muda direto. Você **arma** um valor (a variável intermediária) e só a **largada** o aplica ao volume real. As regras são fixas e não têm sorteio: depois de descobertas, funcionam sempre igual.

1. **Ligue o motor** (botão âmbar no topo). Ele inicia o tom de teste e destrava os controles. Sem motor, volante, embreagem e largada ficam bloqueados.
2. **Arme um valor** com o volante e/ou a embreagem.
3. **Dê a largada** para aplicar. Se o valor armado passar do teto da marcha, **derrape na pista** para subir a marcha.

| Mecânica | Família | Regra |
| --- | --- | --- |
| **M1 Volante** | Mouse | Arraste em círculo sobre o volante. Cada 30° no sentido horário soma 1 ao valor armado; anti-horário tira 1. A fração do giro não se perde entre arrastos. |
| **M2 Embreagem** | Teclado | Segure `C` (embreagem) e tecle um dígito `0`–`9`: ele vira a **dezena** do valor armado (47 + `2` = 27). Sem `C`, o dígito não engata. O 100 vem do volante (99 + 1). |
| **M3 Largada** | Tempo | `Enter` (ou o botão) arma a árvore: três âmbares de 0,5 s e depois o verde. Aperte de novo **até 0,6 s depois do verde** para aplicar. Antes do verde, a largada queima; depois da janela, ela perde. Nos dois casos o valor continua armado. |
| **M4 Drift** | Livre | A marcha conquistada na pista é o **limitador**: o valor armado não sobe além do teto da marcha. 1ª 25% · 2ª 40% · 3ª 55% · 4ª 70% · 5ª 90% · 6ª 100%. Descer o valor é sempre livre. |

**Pista:** `W`/`S` aceleram e dão ré, `A`/`D` esterçam, `Espaço` é o freio de mão (inicia o drift), `Q` desce uma marcha, `R` recoloca o carro e `Esc` pausa. Cada drift enche o nitro; nitro cheio acende a próxima marcha. Bater na parede tira 30% do nitro, nunca a marcha.

**Mudo:** `M` ou o botão "Mudo". Apertar de novo volta ao volume anterior. Aplicar um valor novo pela largada também encerra o mudo.

**Parar som:** corta o tom na hora (saída de segurança) e trava os controles até o motor ligar de novo.

**Reiniciar:** volta tudo ao começo sem recarregar a página (volume inicial, 1ª marcha, histórico e métricas zerados, motor desligado).

### Por que todo valor de 0 a 100 é alcançável

A embreagem põe qualquer dezena de 0 a 9 e o volante ajusta de 1 em 1 nos dois sentidos. O único limite é o teto da marcha, e a 6ª libera 100%. Para qualquer alvo existe uma sequência finita: subir a marcha até `teto ≥ alvo`, embreagem na dezena, volante na unidade e largada. O teste `RF02` percorre os 101 valores.

## Requisitos atendidos

| ID | Onde |
| --- | --- |
| RF01 volume inteiro 0–100 | `state.js` `validarVolume` (arredonda, limita e recusa lixo) |
| RF02 qualquer inteiro alcançável | regras acima + teste `RF02` |
| RF03 mudo e volta ao anterior | `state.js` `alternarMudo`, tecla `M` |
| RF04 áudio real | `audio.js`: oscilador + `GainNode` (Web Audio API) |
| RF05 quatro mecânicas | volante, embreagem, largada, drift |
| RF06 um estado global | `state.js` `aplicarVolume`: única porta de entrada do volume |
| RF07 feedback do volume | numeral grande, legenda de mudo, valor armado, etapa no topo |
| RF08 ações e tempo até o alvo | painel **Desafio**: tempo, ações e mecânicas usadas |
| RF09 histórico | papel térmico na coluna da direita (últimas 20 alterações, 8 visíveis) |
| RF10 reiniciar sem recarregar | botão **Reiniciar** |

Segurança do áudio: o volume começa em 30% na web (no desktop, o volume atual do PC, nunca acima de 50%). O ganho máximo do tom é 0,22, o tom é grave (92–196 Hz, onda triangular com passa-baixa) e as trocas de ganho são em rampa. Há aviso auditivo ao passar de 70%, e "Parar som" está sempre à mão. No desktop, o volume original é devolvido ao fechar.

## Roteiro de demonstração (avaliação cruzada)

Escolha o desafio no painel **Desafio** e clique em **Começar**. Tempo e ações passam a contar e param sozinhos quando a meta é cumprida.

| Desafio | Meta | Caminho mais curto |
| --- | --- | --- |
| A | exatamente 67% | Derrapar até a 4ª (teto 70%) → `C`+`6` → volante até 67 → largada |
| B | exatamente 23% | Na 1ª já dá (teto 25%): `C`+`2` → volante até 23 → largada |
| C | mudo e voltar | `M` → `M` |
| D | de 10% a 90% com 2+ mecânicas | Começar põe o volume em 10% → derrapar até a 5ª (teto 90%) → `C`+`9` (10 vira 90) → largada |

## Arquitetura

```
index.html                     → redireciona para a página do app (versão web)
app/
├── renderer/                  ← a aplicação web (HTML + CSS + JS, sem bundler)
│   ├── index.html             estrutura: header, main, seções das 4 mecânicas, status, histórico
│   ├── css/style.css          layout (Grid/Flex), estados, animações, responsividade
│   ├── fonts/                 Barlow Condensed (auto-hospedada)
│   └── js/
│       ├── state.js           ESTADO ÚNICO: aplicarVolume, mudo, histórico, desafios, reinício (sem DOM)
│       ├── mechanics.js       regras das mecânicas: limitador, volante, embreagem, largada (sem DOM)
│       ├── audio.js           tom de teste com Web Audio (oscilador → filtro → GainNode)
│       ├── core.js            física do carro e pontuação do drift (sem DOM)
│       ├── render.js          desenho da pista no canvas
│       ├── game.js            loop da pista, teclado do carro, árvore de marchas (M4)
│       └── app.js             liga tudo: eventos de mouse/teclado/tempo → estado → áudio/Windows/interface
├── main.js                    Electron: janela, IPC validado, devolve o volume ao sair
├── preload.js                 ponte mínima: init, apply, restore
└── volume/
    ├── controller.js          estado do app → volume do Windows (rampa de 300 ms, mudo, restaurar)
    ├── system-volume.js       backend Windows (PowerShell persistente) e backend em memória (dry-run/testes)
    └── windows-volume.ps1     helper Core Audio
tests/                         node --test: central (estado + mecânicas), core (drift), volume (Windows)
└── e2e/                       ponta a ponta no Electron (run.js + fluxo.js)
docs/
├── evidencias/                saídas dos testes e capturas do app
└── teste-com-usuarios.md      roteiro e registro do teste com quem não desenvolveu
```

Fluxo de dados:

```
 mouse ─► M1 volante ──┐
                       ├─► valor ARMADO ─(teto = M4 marcha da pista)
 teclado ─► M2 C+dígito┘          │
                                  ▼
 tempo ─► M3 largada (verde ≤ 0,6 s) ─► state.aplicarVolume()  ◄── mudo / desafio / reiniciar
                                          │
                       ┌──────────────────┼───────────────────┐
                       ▼                  ▼                   ▼
              audio.js (GainNode)   interface (status,   Electron: controller.apply()
                                    histórico, métricas)  → volume do Windows
```

`state.js` e `mechanics.js` não tocam no DOM, por isso são testados no Node. `app.js` é a única camada que conhece ao mesmo tempo eventos, estado e saídas.

## Segurança (versão desktop)

- A página roda com `contextIsolation`, `sandbox` e sem `nodeIntegration`; enxerga só três funções do preload.
- O processo principal confere que o pedido veio da página do app, e o controlador valida cada valor (inteiro 0–100, mudo booleano) antes de qualquer coisa ir ao Windows. O backend valida de novo (0..1).
- O helper PowerShell só aceita `get`, `set <0..1>` e `mute <0|1>`; nada do que chega é executado.
- CSP sem rede (`connect-src 'none'`), sem navegação externa, sem janelas novas e com todas as permissões do navegador negadas.

## Evidência de testes

`npm test` roda 30 testes. Entre eles: volume inteiro e validação; mudo e retorno; histórico; desafios A, C e D com tempo e ações; reinício; tetos do limitador; volante (entalhes, travessia de ±180°); embreagem; janela da largada (queimou / ok / atrasou); **os 101 valores de 0 a 100 alcançáveis**; física do drift; e o controlador do Windows (rampa, validação, mudo, restaurar).

`npm run test:e2e` abre a página no Electron e dispara eventos reais de mouse e teclado (29 verificações): começa em 30% com o motor desligado e o volante bloqueado → dígito sem `C` recusado → limitador da 4ª segura `C`+`9` em 70 → `C`+`6` → volante até 67 → largada queimada → largada no verde → **Desafio A concluído com M1·M2·M3·M4** → **Desafio B (23%)** → **Desafio D** parte de 10% e esbarra no limitador → **Desafio C** (mudo 0%, volta 67%) → histórico confere → "Parar som" trava os controles → reiniciar volta a 30%, 1ª marcha.

Também verificado: o ganho do tom acompanha o estado (30% → 0,066; mudo → 0; 10% → 0,022), e com o PC simulado em 80% o app abre em 50% e devolve 80% ao fechar.

Saídas dos testes e capturas (1280×800, 960×640 e navegador a 390 px): [docs/evidencias/](docs/evidencias/).

### Teste com usuários

O roteiro e a tabela de registro estão em [docs/teste-com-usuarios.md](docs/teste-com-usuarios.md). Eles devem ser preenchidos pela equipe com pessoas que não participaram do desenvolvimento.

## Recursos externos

- [Electron](https://www.electronjs.org/) (MIT): só na versão desktop.
- Fonte [Barlow Condensed](https://fonts.google.com/specimen/Barlow+Condensed) (SIL Open Font License, `app/renderer/fonts/OFL-barlow-condensed.txt`).
- API do Windows Core Audio (`IAudioEndpointVolume`), via PowerShell embutido no sistema.

Nenhuma imagem, som ou biblioteca de terceiros: a pista é desenhada em canvas e o tom é gerado pela Web Audio API.
