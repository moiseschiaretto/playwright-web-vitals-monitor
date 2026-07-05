# Playwright Web Vitals Monitor

Monitor de **Core Web Vitals** (LCP, CLS, INP) e tempo de carregamento em páginas públicas, usando Playwright.

![Testes](https://img.shields.io/badge/páginas-5%20monitoradas-brightgreen)
![Playwright](https://img.shields.io/badge/Playwright-Web%20Vitals-2EAD33)
![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue)

## 🚀 Como Começar

```bash
# 1. Clone o repositório
git clone https://github.com/moiseschiaretto/playwright-web-vitals-monitor.git
cd playwright-web-vitals-monitor

# 2. Instale as dependências
npm install
npx playwright install --with-deps chromium

# 3. Rode a suite e gere o relatório
npm run test:report

# Ou execute separadamente:
npm test           # roda as medições, gera perf-results/performance-results.json
npm run report      # gera perf-results/relatorio-performance.html a partir do JSON
```

Depois de rodar, abra `perf-results/relatorio-performance.html` no navegador (funciona direto, sem servidor — diferente do Allure, este relatório não depende de requisições JS externas).

> ℹ️ Este projeto **não usa Allure** — o relatório é um HTML autocontido, gerado pelo próprio script `generate-performance-report.js`, sem necessidade de subir servidor local nem de `allure:open`.

---

## 📸 Resultados de execução

**Terminal (VSCode) — medição das 5 páginas, mediana de 3 execuções cada:**

![Execução da suite no terminal](docs/screenshots/execucao-testes-terminal.png)

**Relatório HTML — Web Vitals (5 OK, 0 lento, 0 erro):**

![Relatório de performance Web Vitals](docs/screenshots/relatorio-performance.png)

**Relatório HTML — exemplo com página lenta (4 OK, 1 lento, 0 erro):**

![Relatório de performance com página lenta](docs/screenshots/relatorio-performance-lento.png)

O status "Lento" é atribuído automaticamente quando alguma métrica ultrapassa o threshold "Good" do Google — nesse exemplo, o Full Load da Home ficou em 7.13s, acima do esperado, mesmo com LCP/CLS/INP ainda dentro do "Bom".

---

## O que este projeto mede

- **LCP (Largest Contentful Paint)** — tempo até o maior elemento visível carregar
- **CLS (Cumulative Layout Shift)** — o quanto a página "pula" enquanto carrega
- **INP (Interaction to Next Paint)** — tempo de resposta a interações do usuário
- **Full Load** — tempo total até a página + todas as chamadas de API relevantes terminarem

Os limites usados são os **thresholds oficiais do Google** para "Good" em Core Web Vitals ([web.dev/articles/vitals](https://web.dev/articles/vitals)).

## Como funciona a medição

Cada página é carregada **3 vezes**; a primeira execução é descartada (warm-up, afetada por cache frio/DNS), e o resultado final é a **mediana** das outras duas — isso evita que uma execução isolada e ruidosa distorça o resultado.

A métrica de LCP usa `PerformanceObserver` nativo do navegador, com filtros para ignorar elementos-esqueleto (skeleton loaders) e elementos minúsculos que não representam o conteúdo real da página.

## Estrutura

```
tests/
  performance.spec.js     # orquestra a suite: navega, mede, classifica, salva JSON
  perf/
    config.js               # lista de páginas monitoradas + limites
    metrics.js               # motor de medição (LCP/CLS/INP via PerformanceObserver)
    utils.js                  # cálculo de mediana
scripts/
  generate-performance-report.js   # gera o relatório HTML a partir do JSON
perf-results/              # saída (JSON + HTML), gerado a cada execução — não versionado
docs/
  screenshots/              # capturas de tela da execução e do relatório
```

## Alvo de teste

O projeto testa [automationexercise.com](https://automationexercise.com) por padrão — um site público feito especificamente para prática de automação, estável e sem restrição de uso automatizado. Para trocar o alvo, edite a lista `URLS` em `tests/perf/config.js`.

## CI/CD

O workflow (`.github/workflows/web-vitals.yml`) roda a cada push na `main` e também toda segunda-feira, permitindo acompanhar a evolução da performance ao longo do tempo — útil pra detectar regressões antes que virem problema em produção.
