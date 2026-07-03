# Playwright Web Vitals Monitor

Monitor de **Core Web Vitals** (LCP, CLS, INP) e tempo de carregamento em páginas públicas, usando Playwright.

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
```

## Alvo de teste

O projeto testa [automationexercise.com](https://automationexercise.com) por padrão — um site público feito especificamente para prática de automação, estável e sem restrição de uso automatizado. Para trocar o alvo, edite a lista `URLS` em `tests/perf/config.js`.

## CI/CD

O workflow (`.github/workflows/web-vitals.yml`) roda a cada push na `main` e também toda segunda-feira, permitindo acompanhar a evolução da performance ao longo do tempo — útil pra detectar regressões antes que virem problema em produção.
