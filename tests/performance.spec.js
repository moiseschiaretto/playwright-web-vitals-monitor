import { test } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { URLS, LIMITES, EXECUCOES_POR_URL, TIMEOUT_NAVEGACAO, SETTLE_MS, TIMEOUT_SUITE } from './perf/config.js';
import { mediana, msParaSeg } from './perf/utils.js';
import { instalarObserverLcp, lerMetricasNavegacao } from './perf/metrics.js';

function classificarLcp(lcpMs) {
  if (lcpMs == null) return 'Sem dados';
  const lcpSeg = lcpMs / 1000;
  if (lcpSeg <= 2.5) return 'Bom';
  if (lcpSeg <= 4.0) return 'Precisa melhorar';
  return 'Ruim';
}

function classificarCls(cls) {
  if (cls == null) return 'Sem dados';
  if (cls <= 0.1) return 'Bom';
  if (cls <= 0.25) return 'Precisa melhorar';
  return 'Ruim';
}

function classificarInp(inpMs) {
  if (inpMs == null) return 'Sem dados';
  if (inpMs <= 200) return 'Bom';
  if (inpMs <= 500) return 'Precisa melhorar';
  return 'Ruim';
}

async function estimularInteracao(page) {
  await page.mouse.move(240, 260).catch(() => {});
  await page.mouse.wheel(0, 200).catch(() => {});
  await page.keyboard.press('Tab').catch(() => {});
  await page.waitForTimeout(250);
}

test.describe.serial('Performance — LCP + Full Load + CLS + INP', () => {
  test('mede todas as URLs e gera JSON', async ({ browser }) => {
    test.setTimeout(TIMEOUT_SUITE);

    const suiteStart = Date.now();
    const totalUrls = URLS.length;

    console.log('');
    console.log('Iniciando suite de performance');
    console.log(`Total de URLs: ${totalUrls}`);
    console.log(`Execuções por URL: ${EXECUCOES_POR_URL} (descarta a 1ª — warm-up)`);
    console.log('');

    const context = await browser.newContext();
    const results = [];
    let idx = 0;

    for (const item of URLS) {
      idx++;
      const { url, pagina } = item;
      const urlStart = Date.now();

      console.log(`[${idx}/${totalUrls}] Iniciando: ${pagina} (${url})`);

      const lcpRuns = [], fullLoadRuns = [], onLoadRuns = [], networkCompleteRuns = [], clsRuns = [], inpRuns = [];
      let finalUrl = url;
      let status = 'OK';
      let error = null;

      for (let i = 1; i <= EXECUCOES_POR_URL; i++) {
        const page = await context.newPage();
        try {
          await instalarObserverLcp(page);
          await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT_NAVEGACAO });
          finalUrl = page.url();
          await page.waitForTimeout(SETTLE_MS);
          await estimularInteracao(page);

          const metrics = await lerMetricasNavegacao(page);

          if (i > 1) { // descarta a primeira execução (warm-up)
            lcpRuns.push(metrics.lcp);
            fullLoadRuns.push(metrics.fullLoad);
            onLoadRuns.push(metrics.onLoadMs);
            networkCompleteRuns.push(metrics.networkCompleteMs);
            clsRuns.push(metrics.cls);
            inpRuns.push(metrics.inp);
          }

          console.log(`  Run ${i}/${EXECUCOES_POR_URL} ok | LCP=${msParaSeg(metrics.lcp)}s | CLS=${metrics.cls.toFixed(3)} | INP=${msParaSeg(metrics.inp)}s`);
        } catch (e) {
          status = 'Erro';
          error = String(e?.message || e);
          console.log(`  Run ${i} - erro: ${error}`);
        } finally {
          await page.close().catch(() => {});
        }
        if (status === 'Erro') break;
      }

      const lcpMed = mediana(lcpRuns);
      const fullLoadMed = mediana(fullLoadRuns);
      const clsMed = mediana(clsRuns);
      const inpMed = mediana(inpRuns);

      if (status !== 'Erro') {
        if ((lcpMed ?? 0) > LIMITES.LCP_MAX_MS || (fullLoadMed ?? 0) > LIMITES.FULL_LOAD_MAX_MS ||
            (clsMed ?? 0) > LIMITES.CLS_MAX || (inpMed ?? 0) > LIMITES.INP_MAX_MS) {
          status = 'Lento';
        }
      }

      results.push({
        url, urlFinal: finalUrl, pagina, status,
        lcpMs: lcpMed, fullLoadMs: fullLoadMed, cls: clsMed, inpMs: inpMed,
        classificacaoLCP: classificarLcp(lcpMed),
        classificacaoCLS: classificarCls(clsMed),
        classificacaoINP: classificarInp(inpMed),
        error,
        timestamp: new Date().toISOString(),
      });

      console.log(`[${idx}/${totalUrls}] Finalizado | status=${status} | LCP=${msParaSeg(lcpMed)}s | tempo=${msParaSeg(Date.now() - urlStart)}s`);
      console.log('');
    }

    await context.close().catch(() => {});

    const outDir = path.join(process.cwd(), 'perf-results');
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, 'performance-results.json');
    fs.writeFileSync(outPath, JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2), 'utf-8');

    console.log(`Suite finalizada em ${msParaSeg(Date.now() - suiteStart)}s`);
    console.log(`JSON gerado em: ${outPath}`);
  });
});
