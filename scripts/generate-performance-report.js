const fs = require('fs');
const path = require('path');

const inFile = path.join(process.cwd(), 'perf-results', 'performance-results.json');
const outFile = path.join(process.cwd(), 'perf-results', 'relatorio-performance.html');

if (!fs.existsSync(inFile)) {
  console.error(`Arquivo não encontrado: ${inFile}. Rode "npm test" primeiro.`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(inFile, 'utf-8'));
const { results, generatedAt } = data;

const fmt = (v) => (v == null ? '-' : (v / 1000).toFixed(2) + 's');
const fmtCls = (v) => (v == null ? '-' : v.toFixed(3));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const statusClass = (s) => (s === 'OK' ? 'ok' : s === 'Lento' ? 'slow' : 'err');
const cwvClass = (s) => (s === 'Bom' ? 'good' : s === 'Precisa melhorar' ? 'mid' : s === 'Ruim' ? 'bad' : 'neutral');

const total = results.length;
const okCount = results.filter((r) => r.status === 'OK').length;
const slowCount = results.filter((r) => r.status === 'Lento').length;
const errCount = results.filter((r) => r.status === 'Erro').length;

const rows = results.map((r) => `
  <tr class="row-${statusClass(r.status)}">
    <td>${esc(r.pagina)}<br><span class="url">${esc(r.url)}</span></td>
    <td class="badge ${statusClass(r.status)}">${esc(r.status)}</td>
    <td class="metric ${cwvClass(r.classificacaoLCP)}">${fmt(r.lcpMs)}<br><span class="tag">${esc(r.classificacaoLCP)}</span></td>
    <td class="metric ${cwvClass(r.classificacaoCLS)}">${fmtCls(r.cls)}<br><span class="tag">${esc(r.classificacaoCLS)}</span></td>
    <td class="metric ${cwvClass(r.classificacaoINP)}">${fmt(r.inpMs)}<br><span class="tag">${esc(r.classificacaoINP)}</span></td>
    <td>${fmt(r.fullLoadMs)}</td>
    <td class="err-msg">${r.error ? esc(r.error) : '-'}</td>
  </tr>`).join('');

const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Relatório de Performance — Web Vitals</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; background: #0f1419; color: #e6e6e6; margin: 0; padding: 32px; }
  h1 { font-size: 22px; margin-bottom: 4px; }
  .subtitle { color: #8b96a5; font-size: 13px; margin-bottom: 24px; }
  .cards { display: flex; gap: 16px; margin-bottom: 28px; }
  .card { background: #1a2129; border-radius: 10px; padding: 16px 20px; flex: 1; border: 1px solid #2a323c; }
  .card .num { font-size: 28px; font-weight: 700; }
  .card .label { color: #8b96a5; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
  .card.ok .num { color: #3ecf8e; }
  .card.slow .num { color: #f5a623; }
  .card.err .num { color: #f45b69; }
  table { width: 100%; border-collapse: collapse; background: #1a2129; border-radius: 10px; overflow: hidden; }
  th { text-align: left; padding: 12px 14px; background: #232b34; color: #8b96a5; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
  td { padding: 12px 14px; border-top: 1px solid #232b34; font-size: 13px; vertical-align: top; }
  .url { color: #6b7684; font-size: 11px; }
  .badge { font-weight: 600; }
  .badge.ok { color: #3ecf8e; }
  .badge.slow { color: #f5a623; }
  .badge.err { color: #f45b69; }
  .metric.good { color: #3ecf8e; }
  .metric.mid { color: #f5a623; }
  .metric.bad { color: #f45b69; }
  .metric.neutral { color: #8b96a5; }
  .tag { font-size: 10px; opacity: 0.8; }
  .err-msg { color: #f45b69; font-size: 11px; max-width: 260px; }
  .row-err { background: rgba(244, 91, 105, 0.06); }
  .row-slow { background: rgba(245, 166, 35, 0.06); }
</style>
</head>
<body>
  <h1>📊 Relatório de Performance — Web Vitals</h1>
  <div class="subtitle">Gerado em ${new Date(generatedAt).toLocaleString('pt-BR')} · ${total} página(s) monitorada(s)</div>

  <div class="cards">
    <div class="card ok"><div class="num">${okCount}</div><div class="label">OK</div></div>
    <div class="card slow"><div class="num">${slowCount}</div><div class="label">Lento</div></div>
    <div class="card err"><div class="num">${errCount}</div><div class="label">Erro</div></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Página</th>
        <th>Status</th>
        <th>LCP</th>
        <th>CLS</th>
        <th>INP</th>
        <th>Full Load</th>
        <th>Erro</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</body>
</html>`;

fs.writeFileSync(outFile, html, 'utf-8');
console.log(`Relatório gerado em: ${outFile}`);
