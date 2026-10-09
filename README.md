# Playwright Web Vitals Monitor

Monitor de **Core Web Vitals** (LCP, CLS, INP) e do tempo total de carregamento (**Full Load**) em páginas públicas, usando Playwright com JavaScript (Node.js).

![Testes](https://img.shields.io/badge/páginas-5%20monitoradas-brightgreen)
![Playwright](https://img.shields.io/badge/Playwright-Web%20Vitals-2EAD33)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue)

## Sumário

1. [Como começar](#-como-começar)
2. [Resultados de execução](#-resultados-de-execução)
3. [O que este projeto mede](#-o-que-este-projeto-mede)
4. [Quem define os limites de performance e como eles foram definidos](#-quem-define-os-limites-de-performance-e-como-eles-foram-definidos)
5. [Onde os tempos e parâmetros estão definidos no projeto](#-onde-os-tempos-e-parâmetros-estão-definidos-no-projeto)
6. [Como funciona a medição, passo a passo](#-como-funciona-a-medição-passo-a-passo)
7. [Como cada métrica é calculada](#-como-cada-métrica-é-calculada)
8. [Como o status OK, Lento ou Erro é definido](#-como-o-status-ok-lento-ou-erro-é-definido)
9. [Laboratório x campo: limitações conhecidas](#-laboratório-x-campo-limitações-conhecidas)
10. [Estrutura do projeto](#-estrutura-do-projeto)
11. [Alvo de teste](#-alvo-de-teste)
12. [CI/CD](#-cicd)
13. [Perguntas frequentes em entrevista técnica](#-perguntas-frequentes-em-entrevista-técnica)
14. [Referências](#-referências)

---

## 🚀 Como começar

```bash
# 1. Clone o repositório
git clone https://github.com/moiseschiaretto/playwright-web-vitals-monitor.git
cd playwright-web-vitals-monitor

# 2. Instale as dependências
npm install
npx playwright install --with-deps chromium

# 3. Rode a suíte e gere o relatório
npm run test:report

# Ou execute separadamente:
npm test            # roda as medições e gera perf-results/performance-results.json
npm run report      # gera perf-results/relatorio-performance.html a partir do JSON
```

Depois da execução, abra `perf-results/relatorio-performance.html` no navegador. O arquivo funciona direto, sem servidor local.

> ℹ️ Este projeto **não usa Allure**. O relatório é um HTML autocontido, gerado pelo script `scripts/generate-performance-report.js`, sem dependência de requisições JavaScript externas.

---

## 📸 Resultados de execução

**Terminal (VS Code) — medição das 5 páginas, 3 execuções por página:**

![Execução da suíte no terminal](docs/screenshots/execucao-testes-terminal.png)

Como ler o terminal:

- `Run 1/3`, `Run 2/3` e `Run 3/3` mostram os valores brutos de cada execução. A `Run 1/3` é descartada (aquecimento).
- A linha `Finalizado` mostra o **status** e o **LCP final**, que é a mediana das execuções 2 e 3.
- O campo `tempo=` **não é o Full Load**. É o tempo gasto pela suíte naquela página, somando as 3 execuções e as esperas de estabilização.

Exemplo real, tirado da captura (página Carrinho): LCP de 0,53 s (descartado), 0,72 s e 0,52 s. Resultado final: (0,72 + 0,52) ÷ 2 = **0,62 s**.

**Relatório HTML — execução com página lenta (4 OK, 1 Lento, 0 Erro).** Esta é a mesma execução da captura do terminal, com os mesmos valores de LCP:

![Relatório de performance com página lenta](docs/screenshots/relatorio-performance-lento.png)

A Home ficou como **Lento** porque o Full Load foi de **7,13 s**, acima do limite de **5 s** definido pelo projeto. LCP, CLS e INP continuaram dentro da faixa "Bom" do Google. Esse caso mostra que basta **uma** métrica acima do limite para a página ser marcada como lenta.

**Relatório HTML — execução com todas as páginas dentro dos limites (5 OK, 0 Lento, 0 Erro):**

![Relatório de performance Web Vitals](docs/screenshots/relatorio-performance.png)

---

## 📏 O que este projeto mede

| Métrica | O que mede | Unidade | Pergunta que responde |
|---|---|---|---|
| **LCP** (Largest Contentful Paint) | Tempo até o **maior elemento visível** (imagem, vídeo ou bloco de texto) ser desenhado na tela | segundos | "Quando o usuário vê o conteúdo principal?" |
| **CLS** (Cumulative Layout Shift) | Quanto o layout **se desloca de forma inesperada** durante o carregamento | pontuação, sem unidade | "A página fica pulando enquanto carrega?" |
| **INP** (Interaction to Next Paint) | Tempo entre uma **interação** do usuário (clique, toque ou tecla) e a próxima atualização visual da tela | milissegundos | "A página responde rápido quando o usuário interage?" |
| **Full Load** | Tempo até o **fim do carregamento da página** e das **chamadas de API relevantes** (XHR/fetch) | segundos | "Quando a página terminou de carregar tudo o que importa?" |

**LCP, CLS e INP** formam o conjunto oficial de **Core Web Vitals** do Google.
**Full Load** é uma métrica **complementar, criada por este projeto**, e não faz parte dos Core Web Vitals.

---

## 🏛️ Quem define os limites de performance e como eles foram definidos

### Quem define

| Item | Quem define | Onde está documentado |
|---|---|---|
| Limites de **LCP, CLS e INP** | **Google**, pela equipe do Chrome, dentro do programa **Core Web Vitals** (lançado em 2020) | [web.dev/articles/vitals](https://web.dev/articles/vitals) e [web.dev/articles/defining-core-web-vitals-thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds) |
| **APIs do navegador** que medem os tempos (`PerformanceObserver`, Largest Contentful Paint API, Layout Instability API, Event Timing API) | Especificações de grupos do **W3C** (Web Performance Working Group e WICG) | Especificações W3C, implementadas no Chromium |
| Limite do **Full Load** (5 s) | **Este projeto**, por decisão de engenharia | `tests/perf/config.js` |

O Google também usa os Core Web Vitals como um dos sinais de ranqueamento na busca (Page Experience). Por isso esses limites viraram referência de mercado.

### Como o Google chegou aos números

O Google cruzou **dois critérios** para cada métrica:

1. **Qualidade da experiência.** O limite precisa refletir pesquisas sobre a percepção humana de tempo de resposta.
2. **Viabilidade.** O limite precisa ser alcançável por sites reais. Para isso, o Google analisou o **CrUX (Chrome User Experience Report)**, base com medições de usuários reais do Chrome. A faixa "Bom" precisava ser atingida por pelo menos 10% dos sites, e a faixa "Ruim" deveria concentrar algo entre 10% e 30% dos sites com pior desempenho.

Justificativa de cada limite:

| Métrica | Limite "Bom" | Base da decisão |
|---|---|---|
| **LCP** | até **2,5 s** | Pesquisas de Card e Miller indicam tolerância de espera entre 0,3 s e 3 s. Metas de 1 s eram atingidas por menos de 10% dos sites, e 1,5 s ou 2 s não eram alcançadas de forma consistente nem pelos melhores sites. **2,5 s** foi o menor valor consistentemente alcançável. |
| **CLS** | até **0,1** | Por ser uma métrica nova, não havia pesquisa prévia. Testes internos do Google mostraram que deslocamentos a partir de 0,15 eram percebidos como incômodos, enquanto até 0,1 eram perceptíveis, mas toleráveis. O valor 0,05 foi descartado porque conteúdos de terceiros (anúncios e embeds) dificilmente ficam abaixo dele. |
| **INP** | até **200 ms** | Pesquisas (Nielsen, Miller, Card, Michotte) indicam que respostas de até cerca de **100 ms** parecem instantâneas. O ideal seria 100 ms, mas **200 ms** foi escolhido por ser alcançável na maioria dos sites em celulares. |

### As três faixas de classificação

<p align="center">
  <img src="docs/screenshots/core-web-vitals-limites.png" alt="Limites oficiais dos Core Web Vitals: LCP Bom até 2,5 s e Ruim acima de 4,0 s; INP Bom até 200 ms e Ruim acima de 500 ms; CLS Bom até 0,1 e Ruim acima de 0,25" width="476">
</p>

<p align="center"><sub>Imagem: Google — <a href="https://web.dev/articles/vitals">web.dev/articles/vitals</a> (licença CC BY 4.0)</sub></p>

Leitura da imagem: **verde (Good)** = Bom, **laranja (Needs Improvement)** = Precisa melhorar e **vermelho (Poor)** = Ruim. Os marcadores abaixo de cada barra são os pontos de corte entre as faixas.

| Métrica | Bom | Precisa melhorar | Ruim |
|---|---|---|---|
| **LCP** | ≤ 2,5 s | > 2,5 s e ≤ 4,0 s | > 4,0 s |
| **CLS** | ≤ 0,1 | > 0,1 e ≤ 0,25 | > 0,25 |
| **INP** | ≤ 200 ms | > 200 ms e ≤ 500 ms | > 500 ms |

### Como o Google aplica esses limites: o percentil 75

O Google **não** avalia uma página por uma única medição. A regra oficial é:

- os dados vêm de **usuários reais** (dados de campo, coletados pelo CrUX);
- o valor considerado é o **percentil 75 (p75)** das visitas, separado entre **celular** e **desktop**;
- a página é "Boa" quando **pelo menos 75% das visitas** ficam dentro do limite.

O p75 foi escolhido por equilíbrio: garante que a maioria das visitas tenha boa experiência sem deixar que poucos casos extremos dominem o resultado. Com 100 visitas, o percentil 95 pode ser distorcido por apenas 5 visitas ruins; o percentil 75 exige 25.

> **Histórico:** o INP substituiu o **FID** (First Input Delay) como Core Web Vital em **março de 2024**. O FID media só o atraso da **primeira** interação; o INP considera **todas** as interações da visita.

### Por que o limite do Full Load é 5 segundos

O Google não define limite para "tempo total de carregamento". O valor de **5 s** foi definido por este projeto como **orçamento de performance (performance budget)**: ele é o dobro do limite "Bom" do LCP (2,5 s) e serve para identificar páginas em que o conteúdo principal aparece rápido, mas o carregamento completo, incluindo as chamadas de API, ainda demora. O valor pode ser ajustado em `tests/perf/config.js` conforme o acordo de nível de serviço (SLA) de cada produto.

---

## 🗂️ Onde os tempos e parâmetros estão definidos no projeto

### Limites de aprovação — `tests/perf/config.js`

| Constante | Valor | Origem | Uso |
|---|---|---|---|
| `LIMITES.LCP_MAX_MS` | `2500` (2,5 s) | Google — faixa "Bom" | Acima disso, a página fica **Lento** |
| `LIMITES.CLS_MAX` | `0.1` | Google — faixa "Bom" | Acima disso, a página fica **Lento** |
| `LIMITES.INP_MAX_MS` | `200` (200 ms) | Google — faixa "Bom" | Acima disso, a página fica **Lento** |
| `LIMITES.FULL_LOAD_MAX_MS` | `5000` (5 s) | **Este projeto** | Acima disso, a página fica **Lento** |

### Parâmetros de execução — `tests/perf/config.js`

| Constante | Valor | Função |
|---|---|---|
| `URLS` | 5 páginas | Lista de páginas monitoradas |
| `EXECUCOES_POR_URL` | `3` | Execuções por página (a 1ª é descartada) |
| `TIMEOUT_NAVEGACAO` | `60_000` (60 s) | Tempo máximo para a página disparar o evento `load` |
| `SETTLE_MS` | `1500` (1,5 s) | Espera de estabilização após o `load` |
| `TIMEOUT_SUITE` | 30 minutos | Tempo máximo da suíte inteira |

### Faixas de classificação — `tests/performance.spec.js`

As funções `classificarLcp`, `classificarCls` e `classificarInp` aplicam as **três faixas do Google** (Bom, Precisa melhorar e Ruim) e geram o rótulo exibido no relatório HTML abaixo de cada valor.

### Parâmetros de coleta — `tests/perf/metrics.js`

Todos têm valor padrão e podem ser alterados por **variável de ambiente**, sem mudar o código:

| Variável de ambiente | Padrão | Função |
|---|---|---|
| `PERF_API_IDLE_MAX_WAIT_MS` | `5000` | Tempo máximo de espera pelo fim das chamadas de API |
| `PERF_API_QUIET_WINDOW_MS` | `800` | Tempo sem nenhuma chamada de API ativa para considerar a rede ociosa |
| `PERF_API_IDLE_POLL_MS` | `100` | Intervalo entre verificações |
| `PERF_LCP_MIN_OBSERVE_MS` | `1200` | Tempo mínimo de observação do LCP |
| `PERF_LCP_QUIET_WINDOW_MS` | `700` | Tempo sem novo candidato a LCP para considerá-lo estável |
| `PERF_LCP_SETTLE_MAX_WAIT_MS` | `2500` | Tempo máximo de espera pela estabilização do LCP |
| `PERF_INP_EVENT_DURATION_THRESHOLD` | `16` | Duração mínima de evento observada pela Event Timing API (16 ms é o mínimo permitido pela API) |
| `PERF_INP_MIN_VALID_MS` | `16` | INP abaixo deste valor é tratado como zero (ruído) |
| `FULLLOAD_IGNORE_REGEX` | analytics e monitoramento* | URLs de API **ignoradas** no Full Load |
| `FULLLOAD_ALLOW_REGEX` | vazio | Se definida, **só** as URLs que combinarem entram no Full Load |

\* Padrão ignorado: `google-analytics`, `googletagmanager`, `doubleclick`, `hotjar`, `segment`, `amplitude`, `mixpanel`, `sentry`, `datadog`, `clarity` e `newrelic`. Essas chamadas são de terceiros, não representam o carregamento da aplicação e distorceriam o Full Load.

Exemplo de uso (PowerShell):

```powershell
$env:FULLLOAD_ALLOW_REGEX="api/"; npm test
```

### Ambiente de execução — `playwright.config.js`

| Configuração | Valor | Motivo |
|---|---|---|
| `workers` | `1` | Execução sequencial: páginas medidas em paralelo competiriam por CPU e rede e distorceriam os números |
| `retries` | `0` | Uma nova tentativa automática esconderia lentidão real |
| `headless` | `true` | Chromium sem interface gráfica, igual ao ambiente de CI |

---

## ⚙️ Como funciona a medição, passo a passo

Para cada página da lista `URLS`:

1. **Instalação dos observadores** (`instalarObserverLcp`). Antes da navegação, o script injeta na página três `PerformanceObserver` (LCP, CLS e INP) e passa a monitorar as chamadas XHR/fetch pelos eventos de rede do Playwright.
2. **Navegação** (`page.goto` com `waitUntil: 'load'`). O Playwright espera o evento `load` do navegador, com limite de 60 s.
3. **Estabilização.** Espera de 1,5 s (`SETTLE_MS`) para scripts e imagens tardias.
4. **Interação simulada** (`estimularInteracao`). Movimento do mouse, rolagem de 200 px e pressionamento da tecla **Tab**. Sem interação não existe INP.
5. **Espera da rede ociosa.** O script aguarda até não haver chamadas de API ativas por 800 ms, com limite de 5 s.
6. **Espera da estabilização do LCP.** O LCP precisa ter sido observado por pelo menos 1,2 s e ficar 700 ms sem novo candidato, com limite de 2,5 s.
7. **Leitura das métricas** (`lerMetricasNavegacao`). Os valores são lidos de dentro do navegador.
8. **Repetição.** Os passos 1 a 7 rodam **3 vezes**, sempre em uma aba nova e no mesmo contexto do navegador.
9. **Descarte do aquecimento.** A 1ª execução é descartada, porque sofre com cache vazio, resolução de DNS e abertura de conexões.
10. **Consolidação.** O resultado final de cada métrica é a **mediana** das execuções 2 e 3 (`tests/perf/utils.js`).
11. **Classificação e status.** Cada métrica recebe a faixa do Google e a página recebe o status OK, Lento ou Erro.
12. **Saída.** Os resultados vão para `perf-results/performance-results.json`, e `npm run report` gera o relatório HTML.

> **Importante:** as esperas dos passos 3, 5 e 6 **não aumentam** as métricas. Os tempos são calculados a partir dos **carimbos de tempo do próprio navegador**, contados desde o início da navegação. As esperas só garantem que a leitura aconteça depois que os valores pararam de mudar.

> **Sobre a mediana de 2 valores:** com duas execuções válidas, a mediana é igual à **média** das duas. A estrutura com mediana foi mantida para que, ao aumentar `EXECUCOES_POR_URL` (por exemplo, para 5 ou 7), o cálculo passe a descartar valores extremos sem nenhuma mudança no código.

---

## 🔬 Como cada métrica é calculada

### LCP — Largest Contentful Paint

- **Fonte:** `PerformanceObserver` do tipo `largest-contentful-paint`, com `buffered: true` para capturar também o que aconteceu antes de o observador ser registrado.
- **Elementos considerados pelo navegador:** imagens (`<img>` e `<image>` dentro de `<svg>`), vídeos (`<video>`), elementos com imagem de fundo via CSS `url()` e blocos de texto.
- **Valor:** o `startTime` do maior candidato válido, em milissegundos desde o início da navegação.
- **Filtros aplicados pelo projeto** (para medir o conteúdo real, e não um carregamento falso):
  - **Elementos-esqueleto (skeleton loaders):** são ignorados elementos com `aria-hidden="true"`, `role="presentation"`, classes contendo `skeleton`, `placeholder`, `shimmer`, `loading` ou `ghost`, além de elementos com `opacity: 0` ou `visibility: hidden`.
  - **Elementos minúsculos:** são ignorados elementos com área **menor que 1.200 px²** (por exemplo, 40 × 30 px), como ícones e marcadores.
- **Finalização:** o LCP é considerado final quando a aba fica oculta (`visibilitychange` ou `pagehide`) ou quando passa 700 ms sem novo candidato.
- **Diagnóstico:** o projeto registra qual elemento foi o LCP (tag, id, classe e dimensões), o que ajuda a identificar o que otimizar.

### CLS — Cumulative Layout Shift

- **Fonte:** `PerformanceObserver` do tipo `layout-shift`.
- **Pontuação de cada deslocamento (definida pelo navegador):** fração de impacto × fração de distância. A fração de impacto é a área da tela afetada pelo deslocamento; a fração de distância é o quanto o elemento se moveu, em relação à maior dimensão da tela.
- **Exclusão:** deslocamentos com `hadRecentInput = true` são ignorados, porque aconteceram logo após uma ação do usuário e, portanto, são esperados.
- **Valor no projeto:** a **soma de todos** os deslocamentos inesperados da página.

### INP — Interaction to Next Paint

- **Fonte:** `PerformanceObserver` do tipo `event` (Event Timing API), com `durationThreshold` de 16 ms.
- **O que conta como interação:** clique, toque e tecla. Rolagem, movimento do mouse e zoom **não** contam para o INP.
- **Agrupamento:** os eventos são agrupados por `interactionId`, porque uma única interação gera vários eventos (por exemplo, `keydown` e `keyup`). Para cada interação vale o evento de maior duração.
- **Valor:** a **pior interação** observada.
- **Plano B:** se o navegador não reportar eventos, o projeto mede o tempo entre a interação e o segundo quadro desenhado (`requestAnimationFrame` duplo), como aproximação.
- **Ruído:** valores abaixo de 16 ms (duração de um quadro a 60 Hz) são tratados como zero.
- **Na prática:** dos passos simulados (mouse, rolagem e Tab), **só a tecla Tab** gera interação válida para o INP.

### Full Load

Calculado pelo projeto como o **maior** entre dois valores:

1. **Fim do evento `load`:** `loadEventEnd` da Navigation Timing API, ou seja, o momento em que HTML, CSS, imagens e scripts síncronos terminaram de carregar.
2. **Fim da última chamada de API relevante:** o fim da resposta da última requisição **XHR ou fetch**, desconsiderando as URLs de analytics e monitoramento.

Assim, o Full Load cobre páginas que disparam o `load` rapidamente, mas continuam buscando dados por API depois disso, cenário comum em aplicações com React, Angular ou Vue.

---

## 🚦 Como o status OK, Lento ou Erro é definido

A regra está em `tests/performance.spec.js`:

| Status | Quando acontece |
|---|---|
| **OK** | As quatro medianas (LCP, CLS, INP e Full Load) estão dentro dos limites de `LIMITES` |
| **Lento** | **Pelo menos uma** mediana ultrapassa o seu limite |
| **Erro** | Alguma execução falhou (timeout de navegação, página fora do ar etc.). A página para de ser medida e a mensagem aparece na coluna "Erro" do relatório |

O status usa só a fronteira da faixa **"Bom"**. As faixas "Precisa melhorar" e "Ruim" aparecem no relatório como rótulo de cada métrica, para indicar a gravidade.

---

## 🧪 Laboratório x campo: limitações conhecidas

Este projeto faz **medição de laboratório (sintética)**: um navegador automatizado, num ambiente controlado. O Google avalia os Core Web Vitals com **dados de campo** (usuários reais, no percentil 75). As diferenças precisam ser conhecidas para interpretar os números corretamente:

| Ponto | Neste projeto | Na avaliação oficial do Google |
|---|---|---|
| Origem dos dados | Chromium automatizado | Usuários reais do Chrome (CrUX) |
| Valor considerado | Mediana de 2 execuções | Percentil 75 de 28 dias de visitas |
| Dispositivo | Desktop (janela padrão do Playwright, 1280 × 720) | Celular e desktop, separados |
| Rede e CPU | Sem limitação de velocidade | Redes e aparelhos reais, muitas vezes lentos |
| Cache | Execuções 2 e 3 com cache aquecido (visita recorrente) | Mistura de primeiras visitas e visitas recorrentes |
| CLS | Soma de **todos** os deslocamentos | Maior **janela de sessão** (deslocamentos com menos de 1 s entre si, janela de até 5 s) |
| INP | Uma interação simulada (tecla Tab) | Todas as interações reais da visita |

Consequências práticas:

- Os resultados tendem a ser **mais otimistas** que os de usuários reais em celular, porque não há limitação de rede nem de CPU.
- O CLS do projeto é **mais rigoroso** que o oficial: a soma de todos os deslocamentos é sempre maior ou igual à maior janela de sessão.
- O INP de laboratório serve como **indicador**, não como substituto do INP de campo.
- O valor do projeto está em **detectar regressões**: rodando sempre no mesmo ambiente, uma piora entre execuções indica mudança real na página.
- Em algumas execuções o site redireciona `/cart` para a Home. O JSON registra a URL final no campo `urlFinal`, o que permite identificar esse comportamento.

---

## 📁 Estrutura do projeto

```
tests/
  performance.spec.js       # orquestra a suíte: navega, mede, classifica e salva o JSON
  perf/
    config.js               # páginas monitoradas, limites de aprovação e parâmetros de execução
    metrics.js              # motor de medição (LCP, CLS e INP via PerformanceObserver; Full Load via rede)
    utils.js                # cálculo de mediana e conversão de ms para segundos
scripts/
  generate-performance-report.js   # gera o relatório HTML a partir do JSON
.github/
  workflows/
    web-vitals.yml          # pipeline de CI (push na main + execução semanal)
playwright.config.js        # execução sequencial, sem novas tentativas, headless
perf-results/               # saída (JSON + HTML), gerada a cada execução — não versionada
docs/
  screenshots/              # imagens da documentação: execução, relatório e limites dos Core Web Vitals
```

---

## 🎯 Alvo de teste

Por padrão, o projeto testa [automationexercise.com](https://automationexercise.com), um e-commerce público criado para prática de automação, estável e sem restrição de uso automatizado.

Páginas monitoradas: Home, Lista de Produtos, Login, Carrinho e Contato.

Para trocar o alvo, edite a lista `URLS` em `tests/perf/config.js`.

---

## 🔄 CI/CD

O workflow `.github/workflows/web-vitals.yml` roda no GitHub Actions:

- a cada **push na branch `main`**;
- toda **segunda-feira às 08:00 UTC** (05:00 no horário de Brasília), pelo agendamento `cron: '0 8 * * 1'`.

Etapas: checkout, Node.js 20, instalação das dependências e do Chromium, execução da suíte e geração do relatório. A pasta `perf-results/` é publicada como artefato **`relatorio-performance`**, com retenção de **30 dias**, mesmo quando alguma etapa falha.

A execução semanal permite acompanhar a evolução da performance ao longo do tempo e detectar regressões antes que cheguem ao usuário.

> O projeto foi desenhado como **monitor**: uma página "Lenta" aparece no relatório, mas não reprova o pipeline. Para usá-lo como **critério de bloqueio (quality gate)**, basta incluir uma asserção sobre o status de cada página em `tests/performance.spec.js`.

---

## 🎤 Perguntas frequentes em entrevista técnica

**Quem define os limites de performance usados no projeto?**
Para LCP, CLS e INP, o Google, pela equipe do Chrome, no programa Core Web Vitals, publicado no web.dev. As APIs que medem esses tempos são especificações do W3C. O limite do Full Load (5 s) foi definido pelo próprio projeto como orçamento de performance.

**Como o Google chegou a 2,5 s, 0,1 e 200 ms?**
Cruzando pesquisas de percepção humana com dados reais do CrUX. O limite precisava refletir boa experiência e ser alcançável por sites reais. Por exemplo, o ideal para INP seria 100 ms, mas 200 ms foi escolhido por ser viável em celulares.

**Como o Google avalia se uma página é "Boa"?**
Pelo percentil 75 de visitas reais, separado entre celular e desktop. Pelo menos 75% das visitas precisam ficar dentro do limite.

**Onde estão os limites no código?**
Em `tests/perf/config.js`, no objeto `LIMITES`. As três faixas de classificação ficam em `tests/performance.spec.js`.

**Por que descartar a primeira execução?**
Porque ela sofre com cache vazio, resolução de DNS e abertura de conexões, e não representa o comportamento estável da página.

**Por que mediana e não média?**
A mediana não é afetada por um valor extremo isolado. Com 2 execuções ela é igual à média, mas, ao aumentar o número de execuções, o código passa a descartar os extremos sem alteração.

**Qual a diferença entre medição de laboratório e de campo?**
Laboratório é controlado e repetível, ideal para detectar regressões. Campo reflete usuários reais com aparelhos e redes variados, e é o que o Google usa na avaliação oficial.

**Por que o Full Load é diferente do evento `load`?**
Porque muitas aplicações disparam o `load` e continuam carregando dados por API. O Full Load considera o fim da última chamada de API relevante, ignorando analytics e monitoramento.

**Por que o INP precisa de uma interação simulada?**
Porque o INP só existe quando há interação (clique, toque ou tecla). Sem interação, não há o que medir.

**Por que `workers: 1`?**
Para evitar que páginas medidas em paralelo disputem CPU e rede e distorçam os resultados.

---

## 📚 Referências

- [Web Vitals — web.dev (Google)](https://web.dev/articles/vitals)
- [Defining the Core Web Vitals metrics thresholds — web.dev (Google)](https://web.dev/articles/defining-core-web-vitals-thresholds)
- [Largest Contentful Paint (LCP) — web.dev](https://web.dev/articles/lcp)
- [Cumulative Layout Shift (CLS) — web.dev](https://web.dev/articles/cls)
- [Interaction to Next Paint (INP) — web.dev](https://web.dev/articles/inp)
- [PerformanceObserver — MDN Web Docs](https://developer.mozilla.org/docs/Web/API/PerformanceObserver)
