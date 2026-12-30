'use strict';
/* BingX Monthly Dividend Intelligence — dashboard (vanilla JS + Chart.js)
   Todos los números salen de data/*.json generados por el pipeline Python.
   Si falta un dato se muestra "—": no se imputan valores. */

/* =================== service worker (app instalable, offline) =================== */
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register("sw.js");
}

/* =================== i18n (ES default + EN + PT) =================== */
const I18N = {
  es: {
    title: 'Crypto Lunaticos · Inteligencia de Dividendos',
    sub: 'Inteligencia de Dividendos · ',
    footer: 'Crypto Lunaticos · Inteligencia de Dividendos · Datos: Yahoo Finance (precios/dividendos/fundamentales) + verificación HTTP de BingX Stocks (24/12/2026).',
    offline: 'Sin conexión — mostrando último corte guardado',
    tabs: { panel: '◈ Panel', rankings: '▤ Rankings', carteras: '◫ Carteras A–E', calendario: '▦ Calendario', simulador: '∑ Simulador', fiscal: '§ Fiscalidad AR', optimizacion: '∿ Optimización & MC', backtest: '↺ Backtest', comparar: '⇄ Comparar', alertas: '⚑ Alertas', intelligence: '◇ Institutional Intelligence' }
  },
  en: {
    title: 'Crypto Lunaticos · Dividend Intelligence',
    sub: 'Dividend Intelligence · ',
    footer: 'Crypto Lunaticos · Dividend Intelligence · Data: Yahoo Finance (prices/dividends/fundamentals) + BingX Stocks HTTP verification (24/12/2026).',
    offline: 'Offline — showing last saved snapshot',
    tabs: { panel: '◈ Panel', rankings: '▤ Rankings', carteras: '◫ Portfolios A–E', calendario: '▦ Calendar', simulador: '∑ Simulator', fiscal: '§ Tax AR', optimizacion: '∿ Optimization & MC', backtest: '↺ Backtest', comparar: '⇄ Compare', alertas: '⚑ Alerts', intelligence: '◇ Institutional Intelligence' }
  },
  pt: {
    title: 'Crypto Lunaticos · Inteligência de Dividendos',
    sub: 'Inteligência de Dividendos · ',
    footer: 'Crypto Lunaticos · Inteligência de Dividendos · Dados: Yahoo Finance (preços/dividendos/fundamentais) + verificação HTTP de BingX Stocks (24/12/2026).',
    offline: 'Sem conexão — mostrando último corte salvo',
    tabs: { panel: '◈ Painel', rankings: '▤ Rankings', carteras: '◫ Carteiras A–E', calendario: '▦ Calendário', simulador: '∑ Simulador', fiscal: '§ Fiscalidade AR', optimizacion: '∿ Otimização & MC', backtest: '↺ Backtest', comparar: '⇄ Comparar', alertas: '⚑ Alertas', intelligence: '◇ Inteligência Institucional' }
  }
};
const I18N_SEC = {
  news: { es: 'Global News Radar', en: 'Global News Radar', pt: 'Global News Radar' },
  narratives: { es: 'Narrative Radar', en: 'Narrative Radar', pt: 'Narrative Radar' },
  fundamental: { es: 'Fundamental Intelligence', en: 'Fundamental Intelligence', pt: 'Fundamental Intelligence' },
  events: { es: 'Catalizadores de Eventos', en: 'Event Catalysts', pt: 'Catalisadores de Eventos' },
  sectors: { es: 'Rotación Sectorial', en: 'Sector Rotation', pt: 'Rotação Setorial' },
  supply: { es: 'Supply Chain Intelligence', en: 'Supply Chain Intelligence', pt: 'Supply Chain Intelligence' },
  commodities: { es: 'Commodities Intelligence', en: 'Commodities Intelligence', pt: 'Commodities Intelligence' },
  projects: { es: 'Global Investment Tracker', en: 'Global Investment Tracker', pt: 'Global Investment Tracker' },
  disruption: { es: 'Radar de Disrupción', en: 'Disruption Radar', pt: 'Radar de Disrupção' },
  impact: { es: 'Laboratorio de Impacto', en: 'Impact Lab', pt: 'Laboratório de Impacto' },
  altdata: { es: 'Datos Alternativos', en: 'Alternative Data', pt: 'Dados Alternativos' },
  agents: { es: 'Agent Activity', en: 'Agent Activity', pt: 'Agent Activity' },
  graph: { es: 'Grafo de Conocimiento', en: 'Knowledge Graph', pt: 'Grafo de Conhecimento' },
  learning: { es: 'Ciclo de Aprendizaje', en: 'Learning Cycle', pt: 'Ciclo de Aprendizado' },
  hunter: { es: 'Cazador de Oportunidades', en: 'Opportunity Hunter', pt: 'Caçador de Oportunidades' }
};
let LANG = localStorage.getItem('cl-lang') || 'es';
function secTitle(sec) { const m = I18N_SEC[sec.id]; return (m && (m[LANG] || m.es)) || sec.nombre; }
function applyLang(l) {
  LANG = l;
  localStorage.setItem('cl-lang', l);
  document.title = I18N[l].title;
  const sub = $('#brandSub');
  if (sub) sub.innerHTML = I18N[l].sub + '<span id="hdrDate">—</span>';
  const ft = $('#footLine1');
  if (ft) ft.textContent = I18N[l].footer;
  document.querySelectorAll('.tab-btn').forEach(b => { const k = b.dataset.tab; if (I18N[l].tabs[k]) b.textContent = I18N[l].tabs[k]; });
  const lb = $('#langBtn');
  if (lb) lb.textContent = '🌐 ' + l.toUpperCase();
  setOffline(!navigator.onLine || clFromCache);
}

/* =================== banner offline (PWA) =================== */
function setOffline(b) {
  const el = $('#offlineBanner');
  if (!el) return;
  el.classList.toggle('hidden', !b);
  if (b) {
    const corte = state.raw.instruments?.generated_at || state.intel?.data?.meta?.generated_at;
    el.textContent = I18N[LANG].offline +
      (corte ? ' (corte ' + String(corte).slice(0, 10) + ')' : '');
  }
}
window.addEventListener("offline", () => setOffline(true));
window.addEventListener("online", () => setOffline(false));
let clFromCache = false;
const LANG_ORDER = ['es', 'en', 'pt'];
const langBtnEl = $('#langBtn');
if (langBtnEl) langBtnEl.addEventListener('click', () => applyLang(LANG_ORDER[(LANG_ORDER.indexOf(LANG) + 1) % LANG_ORDER.length]));

/* =================== utilidades =================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isNum = v => v !== null && v !== undefined && v !== '' && !Number.isNaN(Number(v));
const fmt = (v, nd = 2) => isNum(v) ? Number(v).toLocaleString('en-US', { minimumFractionDigits: nd, maximumFractionDigits: nd }) : '—';
const pct = (v, nd = 2) => isNum(v) ? fmt(v, nd) + '%' : '—';
const n0 = v => isNum(v) ? Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 }) : '—';
const usd = (v, nd = 0) => isNum(v) ? 'US$ ' + Number(v).toLocaleString('en-US', { minimumFractionDigits: nd, maximumFractionDigits: nd }) : '—';
const signedPct = (v, nd = 2) => !isNum(v) ? '—' : `<span class="${Number(v) >= 0 ? 'up' : 'down'}">${Number(v) >= 0 ? '+' : ''}${fmt(v, nd)}%</span>`;
const signedUsd = (v, nd = 0) => !isNum(v) ? '—' : `<span class="${Number(v) >= 0 ? 'up' : 'down'}">${Number(v) >= 0 ? '+' : '−'}${usd(Math.abs(Number(v)), nd)}</span>`;
const parseDate = s => s ? new Date(String(s).slice(0, 10) + 'T00:00:00') : null;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysFromToday = s => { const d = parseDate(s); return d ? Math.round((d - today0()) / 86400000) : null; };
const fechaCorta = s => { const d = parseDate(s); return d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—'; };
const lsGet = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* almacenamiento no disponible */ } };
const sum = arr => arr.reduce((a, b) => a + (isNum(b) ? Number(b) : 0), 0);
const uniq = arr => Array.from(new Set(arr)).filter(Boolean);

function downloadCSV(name, headers, rows) {
  const c = v => { const s = String(v ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = '\ufeff' + [headers.map(c).join(','), ...rows.map(r => r.map(c).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast('CSV exportado: ' + name);
}
let toastTimer = null;
function toast(msg) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}
function badgeBingx(ok) { return ok ? '<span class="badge g" title="Disponible en BingX Stocks">BingX ✓</span>' : '<span class="badge r" title="No listado en BingX al 24/12/2026">sin BingX</span>'; }
function badgeRiesgo(n) { if (!n) return '—'; const c = n === 'Alto' ? 'r' : n === 'Medio' ? 'a' : 'g'; return `<span class="badge ${c}">${esc(n)}</span>`; }
function scoreClass(v) { return v >= 65 ? '' : v >= 45 ? 'mid' : 'low'; }
function scoreBadge(v) { return isNum(v) ? `<span class="badge score ${scoreClass(Number(v))}">${fmt(v, 1)}</span>` : '—'; }

/* =================== estado =================== */
const DATA_FILES = ['instruments', 'rankings', 'carteras', 'optimization', 'backtest', 'capital_scenarios', 'benchmarks', 'fetch_log'];
const state = {
  raw: {}, inst: [], byTk: {},
  activeTab: 'panel', rendered: {},
  charts: {},
  rank: { view: 'top50', q: '', bingx: false, freq: '', sector: '', sort: 'mdqs', dir: -1, top20: 'sostenibilidad', top10: 'global' },
  cal: { days: 30, bingx: true },
  sim: { cartera: 'C', cap: 10000, apm: 250, h: 10, mcPaths: 2000, mcSeed: 42, mc: null },
  bt: { win: '5a', strat: 'cartera_C' },
  opt: { strat: 'markowitz_max_sharpe' },
  cmp: ['JEPQ', 'O', 'SCHD'],
  builder: { sel: ['JEPQ', 'O', 'ADC'], mode: 'equal', custom: {} },
  alerts: lsGet('bxi_alerts_v1', []),
  calData: null,
  intel: { data: null, loading: false, error: null, section: 'news', src: '', narr: '', kind: '', q: '', limit: 60 },
};

/* =================== gráficos =================== */
const C = { neon: '#42f58d', neonDim: '#1cc46b', blue: '#44c6ff', red: '#ff5366', amber: '#fbbf24', purple: '#a78bfa', muted: '#83939c', grid: 'rgba(255,255,255,.06)' };
function mkChart(id, type, data, options = {}) {
  const el = document.getElementById(id); if (!el || !window.Chart) return null;
  if (state.charts[id]) { try { state.charts[id].destroy(); } catch (e) { /* noop */ } delete state.charts[id]; }
  const def = {
    responsive: true, maintainAspectRatio: false, animation: { duration: 300 },
    plugins: {
      legend: { labels: { color: '#9fb3c2', boxWidth: 10, font: { size: 11 }, usePointStyle: true } },
      tooltip: { backgroundColor: '#0a1015', borderColor: 'rgba(66,245,141,.35)', borderWidth: 1, titleColor: '#e9f5ef', bodyColor: '#cfe2da' }
    },
    scales: {
      x: { ticks: { color: C.muted, font: { size: 10 }, maxRotation: 45, autoSkip: true }, grid: { color: C.grid } },
      y: { ticks: { color: C.muted, font: { size: 10 } }, grid: { color: C.grid }, beginAtZero: true }
    }
  };
  const scales = options.scales === false ? undefined : Object.assign({}, def.scales, options.scales || {});
  const o = Object.assign({}, def, options, {
    plugins: Object.assign({}, def.plugins, options.plugins || {}),
    scales
  });
  try { state.charts[id] = new Chart(el, { type, data, options: o }); } catch (e) { console.warn('chart error', id, e); return null; }
  return state.charts[id];
}

/* =================== arranque =================== */
async function boot() {
  try {
    const entries = await Promise.all(DATA_FILES.map(async f => {
      const r = await fetch('data/' + f + '.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status + ' en data/' + f + '.json');
      if ((r.headers?.get('x-cl-from-cache') || '') === '1') clFromCache = true;
      return [f, await r.json()];
    }));
    entries.forEach(([k, v]) => { state.raw[k] = v; });
    state.inst = state.raw.instruments.instruments || [];
    state.inst.forEach(i => { state.byTk[i.ticker] = i; });
    state.cmp = state.cmp.filter(t => state.byTk[t]);
    const main = $('#app');
    main.innerHTML = ['panel', 'rankings', 'carteras', 'calendario', 'simulador', 'fiscal', 'optimizacion', 'backtest', 'comparar', 'alertas', 'intelligence']
      .map(t => `<section class="tab" id="tab-${t}"></section>`).join('');
    initHeader();
    showTab('panel');
  applyLang(LANG);
    if (clFromCache) setOffline(true);
  } catch (e) {
    console.error(e);
    $('#app').innerHTML = `<div class="notice risk"><b>No se pudieron cargar los datos.</b> ${esc(e.message)}<br><br>
      Serví esta carpeta por HTTP (no abras index.html con file://):<br>
      <code>cd C:\\BingX_Dividend_Intelligence\\dashboard\\public</code><br><code>python -m http.server 8787</code><br>
      y entrá a <code>http://localhost:8787</code>. Si faltan JSON en <code>data/</code>, corré <code>python src\\run_all.py</code>.</div>`;
  }
}

function initHeader() {
  const inst = state.inst;
  const mensual = inst.filter(i => i.frecuencia === 'mensual').length;
  const bingx = inst.filter(i => i.disponibilidad_bingx === 'confirmed').length;
  const fecha = (state.raw.instruments.generated_at || '').slice(0, 10);
  const hd = $('#hdrDate'); if (hd) hd.textContent = 'corte ' + (fecha || '—');
  setOffline(!navigator.onLine || clFromCache);
  const hc = $('#hdrChips');
  if (hc) hc.innerHTML = `<span class="chip"><b>${inst.length}</b> instrumentos</span>
    <span class="chip g"><b>${bingx}</b> en BingX</span>
    <span class="chip b"><b>${mensual}</b> mensuales</span>
    <span class="chip"><b>${inst.length - bingx}</b> sin BingX</span>`;
  const tabs = $('#mainTabs');
  if (tabs && !tabs.dataset.bound) {
    tabs.dataset.bound = '1';
    tabs.addEventListener('click', e => { const b = e.target.closest('.tab-btn'); if (b) showTab(b.dataset.tab); });
  }
  const bell = $('#btnBell');
  if (bell) bell.addEventListener('click', () => showTab('alertas'));
  updateBell();
}
function updateBell() {
  const n = state.alerts.filter(a => evalAlert(a).triggered).length;
  const el = $('#alertCount'); if (el) el.textContent = String(n);
}
function showTab(name) {
  if (!document.getElementById('tab-' + name)) return;
  state.activeTab = name;
  $$('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  $$('.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + name));
  renderTab(name);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}
function renderTab(name, keepFocus = true) {
  const el = document.getElementById('tab-' + name); if (!el) return;
  const ae = document.activeElement; const aid = ae && ae.id && keepFocus ? ae.id : null;
  const R = { panel: renderPanel, rankings: renderRankings, carteras: renderCarteras, calendario: renderCalendario, simulador: renderSimulador, fiscal: renderFiscal, optimizacion: renderOptimizacion, backtest: renderBacktest, comparar: renderComparar, alertas: renderAlertas, intelligence: renderIntelligence };
  if (!R[name]) return;
  R[name](el);
  state.rendered[name] = true;
  if (aid) {
    const f = document.getElementById(aid);
    if (f) { f.focus(); if (f.setSelectionRange && (f.type === 'search' || f.type === 'text')) { try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* noop */ } } }
  }
}

/* =================== drawer (detalle por instrumento) =================== */
function openDrawer(ticker) {
  const i = state.byTk[ticker]; if (!i) { toast('Ticker no encontrado: ' + ticker); return; }
  $('#drawerTitle').textContent = i.ticker;
  $('#drawerSub').textContent = `${i.nombre || ''} · ${i.tipo || '—'} · ${i.sector || '—'}`;
  const body = $('#drawerBody');
  const md = i.mdqs_detalle || {};
  const comps = md.components || {};
  const compLabels = [
    ['sostenibilidad', 'Sostenibilidad', '25%'], ['estabilidad', 'Estabilidad de pagos', '20%'],
    ['retorno_total', 'Retorno total', '15%'], ['consistencia', 'Consistencia (sin cortes)', '15%'],
    ['rendimiento_neto', 'Rendimiento neto', '10%'], ['volatilidad_drawdown', 'Volatilidad / drawdown', '10%'],
    ['liquidez_costos', 'Liquidez / costos', '5%']
  ];
  const compBars = compLabels.map(([k, lab, w]) => {
    const v = comps[k]; const wv = isNum(v) ? Math.max(0, Math.min(100, Number(v))) : 0;
    return `<div class="bar-line"><span>${lab} <em class="muted">${w}</em></span><div class="bl-track"><div class="bl-fill" style="width:${wv}%"></div></div><span class="bl-val">${isNum(v) ? fmt(v, 1) : '—'}</span></div>`;
  }).join('');
  const years = Object.keys(i.dividendos_por_anio || {}).sort().slice(-16);
  const lastD = i.ultimo_dividendo || {};
  const ex = i.proximo_ex_dividendo || {};
  const exDias = daysFromToday(ex.fecha);
  const kv = (a, b) => `<div><span>${esc(a)}</span><span>${b}</span></div>`;
  const fin = i.fiscalidad || {}; const net = i.rendimiento_neto_detalle || {};
  const bingxUrl = (i.bingx && i.bingx.url) || ('https://bingx.com/en/stocks/' + i.ticker);
  body.innerHTML = `
    <div class="grid g2" style="gap:8px">
      <div class="card kpi neon"><div class="k-label">MDQS</div><div class="k-val neon">${fmt(i.mdqs, 1)}</div><div class="k-sub">${md.complete ? 'Score completo' : 'Incompleto: ' + esc((md.missing || []).join(', '))}</div></div>
      <div class="card kpi"><div class="k-label">Yield bruto / neto US</div><div class="k-val">${pct(i.dividend_yield_anual)} <span class="muted" style="font-size:15px">/ ${pct(i.rendimiento_neto)}</span></div><div class="k-sub">Neto = bruto × (1 − ${fmt(fin.retencion_eeuu_pct ?? 30, 0)}%)</div></div>
    </div>
    <div class="row" style="margin:10px 0">
      ${badgeBingx(i.disponibilidad_bingx === 'confirmed')} <span class="badge ${i.frecuencia === 'mensual' ? 'g' : i.frecuencia === 'semanal' ? 'a' : 'b'}">${esc(i.frecuencia || '—')}</span> ${badgeRiesgo(i.riesgo_nivel)}
      ${i.bingx && i.bingx.simbolo_bingx ? `<span class="badge b mono">${esc(i.bingx.simbolo_bingx)}</span>` : ''}
    </div>
    ${i.requiere_confirmacion_bingx ? '<div class="notice warn">Verificar en BingX si el instrumento es acción/ETF real o producto sintético antes de operar.</div>' : ''}
    <h4 style="margin:14px 0 6px">Componentes MDQS</h4>
    ${compBars}
    <div class="kv" style="margin-top:10px">
      ${kv('Precio', usd(i.precio, 2))}
      ${kv('Precio fecha', esc(i.precio_fecha || '—'))}
      ${kv('Rango 52s', i.rango_52s ? usd(i.rango_52s.min, 2) + ' – ' + usd(i.rango_52s.max, 2) : '—')}
      ${kv('Último dividendo', lastD.fecha ? `${fechaCorta(lastD.fecha)} · ${usd(lastD.monto, 4)}` : '—')}
      ${kv('Acumulado 12m', usd(i.acumulados_12m, 3))}
      ${kv('Pagos 12m', i.pagos_12m ?? '—')}
      ${kv('Próximo ex-dividendo', ex.fecha ? `${fechaCorta(ex.fecha)}${exDias !== null ? ' (en ' + exDias + 'd)' : ''} ${ex.estimada ? '<span class="badge a">estimada</span>' : ''}` : '—')}
      ${kv('Próximo pago', i.proximo_pago && i.proximo_pago.fecha ? fechaCorta(i.proximo_pago.fecha) : '—')}
      ${kv('Volatilidad anual', pct(i.volatilidad))}
      ${kv('Vol 3a / 5a', `${pct(i.volatilidad_3a)} / ${pct(i.volatilidad_5a)}`)}
      ${kv('Max drawdown', pct(i.max_drawdown))}
      ${kv('Max DD 5a / 10a', `${pct(i.max_drawdown_5a)} / ${pct(i.max_drawdown_10a)}`)}
      ${kv('Retorno total 1a', signedPct(i.retornos && i.retornos['1a']))}
      ${kv('Retorno total 3a (anualiz.)', signedPct(i.retornos && i.retornos['3a']))}
      ${kv('Retorno total 5a (anualiz.)', signedPct(i.retornos && i.retornos['5a']))}
      ${kv('Retorno total 10a (anualiz.)', signedPct(i.retornos && i.retornos['10a']))}
      ${kv('Retorno período usado', `${pct(i.retorno_total)} (${esc(i.retorno_total_periodo || '—')})`)}
      ${kv('Sharpe / Sortino', `${fmt(i.sharpe, 2)} / ${fmt(i.sortino, 2)}`)}
      ${kv('Crecimiento dividendo 3a / 5a', `${pct(i.crecimiento_dividendo_3a)} / ${pct(i.crecimiento_dividendo_5a)}`)}
      ${kv('Cortes anuales 5a', i.cortes_anuales_5a ?? '—')}
      ${kv('Meses con pago (últ. 60)', `${i.meses_con_pago_ultimos_60 ?? '—'} / 60`)}
      ${kv('Expense ratio', pct(i.expense_ratio))}
      ${kv('ADV (USD MM)', isNum(i.adv_usd_millones) ? fmt(i.adv_usd_millones, 1) : '—')}
      ${kv('Payout ratio', isNum(i.payout_ratio) ? fmt(i.payout_ratio, 2) : '—')}
      ${kv('Deuda / Patrimonio', isNum(i.deuda_patrimonio) ? fmt(i.deuda_patrimonio, 1) : '—')}
      ${kv('Beta', fmt(i.beta, 2))}
      ${kv('ROC', i.roc == null ? '<span class="warn">no verificado</span>' : pct(i.roc))}
      ${kv('Retención EEUU', pct(fin.retencion_eeuu_pct ?? 30, 0))}
      ${kv('Expense ratio en neto', net.expense_ratio_pct == null ? 'no disponible' : pct(net.expense_ratio_pct))}
      ${kv('Capitalización', i.capitalizacion && isNum(i.capitalizacion.valor) ? usd(i.capitalizacion.valor / 1e9, 2) + ' MM' : '—')}
    </div>
    <h4 style="margin:16px 0 6px">Dividendo anual pagado (USD por acción)</h4>
    <div class="chart-box short"><canvas id="drawerDivChart"></canvas></div>
    <div class="row" style="margin-top:12px">
      <a class="btn blue sm" target="_blank" rel="noopener" href="${esc(bingxUrl)}">Abrir en BingX ↗</a>
      <a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.tradingview.com/chart/?symbol=${encodeURIComponent((i.bolsa === 'NYQ' ? 'NYSE:' : i.bolsa === 'NMS' || i.bolsa === 'NGM' ? 'NASDAQ:' : '') + i.ticker)}">TradingView ↗</a>
      <a class="btn ghost sm" target="_blank" rel="noopener" href="https://finance.yahoo.com/quote/${encodeURIComponent(i.ticker)}">Yahoo Finance ↗</a>
      <button class="btn sm" onclick="addAlertFromDrawer('${esc(i.ticker)}')">+ Crear alerta</button>
    </div>
    <p class="legend" style="margin-top:10px">Datos: Yahoo Finance (precios, dividendos, fundamentales) + verificación HTTP de BingX (${fechaCorta((i.bingx && i.bingx.verificado_fecha) || '2026-12-24')}). ROC y expense ratio pueden no estar disponibles; ver Fiscalidad AR.</p>`;
  $('#overlay').classList.remove('hidden');
  $('#drawer').classList.add('open');
  if (years.length) {
    mkChart('drawerDivChart', 'bar', { labels: years, datasets: [{ label: 'Dividendo anual/acción (USD)', data: years.map(y => i.dividendos_por_anio[y]), backgroundColor: 'rgba(66,245,141,.55)', borderColor: C.neon, borderWidth: 1, borderRadius: 3 }] }, { plugins: { legend: { display: false } } });
  }
}
function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#overlay').classList.add('hidden');
}

/* =================== TAB 1: PANEL =================== */
function renderPanel(el) {
  const inst = state.inst, rk = state.raw.rankings, car = state.raw.carteras;
  const bingx = inst.filter(i => i.disponibilidad_bingx === 'confirmed');
  const mensual = inst.filter(i => i.frecuencia === 'mensual');
  const mensualBingx = mensual.filter(i => i.disponibilidad_bingx === 'confirmed');
  const scored = inst.filter(i => isNum(i.mdqs));
  const top = scored.slice().sort((a, b) => b.mdqs - a.mdqs).slice(0, 10);
  const topBingx = (rk.top50_bingx || []).slice(0, 10);
  const yieldMedio = sum(mensualBingx.map(i => i.dividend_yield_anual)) / (mensualBingx.length || 1);
  const alertsOn = state.alerts.filter(a => evalAlert(a).triggered).length;
  const cards = top.map((i, idx) => `<div class="top-card" data-action="open" data-ticker="${esc(i.ticker)}" onclick="openDrawer('${esc(i.ticker)}')">
      <div class="ring" style="--p:${Math.max(0, Math.min(100, Number(i.mdqs)))}"><b>${fmt(i.mdqs, 0)}</b></div>
      <div class="tc-body">
        <div class="tc-tk">#${idx + 1} ${esc(i.ticker)} ${badgeBingx(i.disponibilidad_bingx === 'confirmed')}</div>
        <div class="tc-name" title="${esc(i.nombre)}">${esc(i.nombre)}</div>
        <div class="tc-stats"><span>Bruto <b>${pct(i.dividend_yield_anual)}</b></span><span>Neto <b>${pct(i.rendimiento_neto)}</b></span><span>Vol <b>${pct(i.volatilidad)}</b></span><span>${esc(i.frecuencia)}</span></div>
      </div></div>`).join('');
  const carRows = ['A', 'B', 'C', 'D', 'E'].map(k => { const c = car[k]; if (!c) return ''; const m = c.metricas_esperadas || {};
    return `<div class="row" style="justify-content:space-between; padding:6px 0; border-bottom:1px dashed rgba(255,255,255,.07)">
      <span><span class="badge ${k === 'A' ? 'b' : k === 'E' ? 'r' : k === 'D' ? 'a' : 'g'}">${k}</span> <b>${esc(c.nombre)}</b> <span class="muted small">${esc(c.objetivo_rentabilidad)}</span></span>
      <span class="mono small">bruto <b class="up">${pct(m.yield_bruto_ponderado_pct)}</b> · neto <b>${pct(m.yield_neto_ponderado_pct)}</b></span></div>`; }).join('');
  const upcoming = nextExDivs(30, true).slice(0, 6).map(r => `<div class="row" style="justify-content:space-between; padding:4px 0; border-bottom:1px dashed rgba(255,255,255,.06)">
      <span class="mono"><b>${fechaCorta(r.fecha)}</b> <span class="muted">(${r.dias === 0 ? 'hoy' : 'en ' + r.dias + 'd'})</span> <b class="up">${esc(r.ticker)}</b></span>
      <span class="mono small">${pct(r.yield_bruto_pct)} · ${usd(r.ultimo_monto, 3)}</span></div>`).join('');
  el.innerHTML = `
    <div class="page-head"><div><h2>Panel general</h2><p>Universo de instrumentos con pago mensual (o más frecuente) accesibles desde BingX Stocks. Datos reales al ${esc((state.raw.instruments.generated_at || '').slice(0, 10))}; ver notas metodológicas al pie.</p></div>
      <div class="row"><button class="btn primary" onclick="showTab('rankings')">Ver rankings →</button><button class="btn blue" onclick="showTab('simulador')">Simular capital</button></div></div>
    <div class="grid g5">
      <div class="card kpi neon"><div class="k-label">Instrumentos analizados</div><div class="k-val neon">${inst.length}</div><div class="k-sub">${state.raw.instruments.seed_size || 48} seed + ${state.raw.instruments.extras_size || '—'} extra</div></div>
      <div class="card kpi"><div class="k-label">Disponibles en BingX</div><div class="k-val">${bingx.length}</div><div class="k-sub">verificación HTTP por ticker</div></div>
      <div class="card kpi"><div class="k-label">Pago mensual (universo)</div><div class="k-val">${mensual.length}</div><div class="k-sub">${mensualBingx.length} mensuales en BingX</div></div>
      <div class="card kpi"><div class="k-label">Yield bruto medio mensual BingX</div><div class="k-val blue">${pct(yieldMedio)}</div><div class="k-sub">media simple, sin ponderar</div></div>
      <div class="card kpi"><div class="k-label">Alertas disparadas</div><div class="k-val ${alertsOn ? 'amber' : ''}">${alertsOn}</div><div class="k-sub">${state.alerts.length} configuradas · se evalúan al abrir</div></div>
    </div>
    ${state.raw.instruments.bingx_available_count && inst.length - bingx.length !== state.raw.instruments.bingx_not_available_count ? '<div class="notice warn">Discrepancia en conteo BingX.</div>' : ''}
    <div class="grid g2" style="margin-top:14px; grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)">
      <div class="card neon">
        <h3>Top 10 MDQS — universo completo</h3>
        <div class="grid g2" style="gap:8px">${cards}</div>
        <div class="legend" style="margin-top:8px">MDQS 0–100: sostenibilidad 25%, estabilidad 20%, retorno total 15%, consistencia 15%, rendimiento neto 10%, volatilidad/drawdown 10%, liquidez/costos 5%, menos penalidades. Clic en una tarjeta para ver el detalle.</div>
      </div>
      <div class="stack">
        <div class="card neon">
          <h3>Carteras modelo A–E</h3>
          ${carRows}
          <div class="row" style="margin-top:8px"><button class="btn sm" onclick="showTab('carteras')">Abrir carteras</button><span class="legend">D y E requieren confirmación humana.</span></div>
        </div>
        <div class="card">
          <h3>Próximos ex-dividendos (BingX, 30 días)</h3>
          ${upcoming || '<div class="muted small">Sin fechas próximas cargadas.</div>'}
          <div class="row" style="margin-top:8px"><button class="btn sm blue" onclick="showTab('calendario')">Calendario completo</button></div>
        </div>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card neon"><h3>Top 10 MDQS disponibles en BingX</h3>
        <div class="table-wrap"><table class="tbl compact"><thead><tr><th>#</th><th>Ticker</th><th>Nombre</th><th class="num">Yield bruto</th><th class="num">Yield neto</th><th class="num">MDQS</th><th>Frec.</th></tr></thead><tbody>
        ${topBingx.map((r, k) => `<tr onclick="openDrawer('${esc(r.ticker)}')"><td class="mono">${k + 1}</td><td class="tk">${esc(r.ticker)}</td><td class="name">${esc(r.nombre)}</td><td class="num up">${pct(r.yield_bruto_pct)}</td><td class="num">${pct(r.yield_neto_pct)}</td><td class="num">${scoreBadge(r.mdqs)}</td><td>${esc(r.frecuencia)}</td></tr>`).join('')}
        </tbody></table></div>
      </div>
      <div class="card"><h3>Notas y límites de los datos</h3>
        <ul class="legend" style="margin:0; padding-left:16px; line-height:1.65">
          <li><b>Precios y dividendos:</b> Yahoo Finance (series ajustadas). El yield es el dividendo anual acumulado / precio actual; en covered-call puede incluir ROC.</li>
          <li><b>BingX:</b> disponibilidad verificada por sondeo HTTP de <code>bingx.com/en/stocks/{ticker}</code> el 24/12/2026. Confirmar si la custodia es real o sintética antes de operar.</li>
          <li><b>Fiscalidad:</b> retención EEUU 30% asumida sobre dividendos ordinarios; ROC no verificable por instrumento. No incluye Ganancias AR ni Bienes Personales.</li>
          <li><b>Inflación:</b> CPI no disponible (fuente FRED caída); el proxy libre de riesgo es el yield 12m de SGOV (${pct(state.raw.instruments.rf_proxy_pct)}).</li>
          <li><b>Backtests y Monte Carlo:</b> sin costos de transacción ni impuestos. Rendimientos pasados no garantizan resultados futuros.</li>
        </ul>
      </div>
    </div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>Top 20 MDQS (estático)</h3><img src="charts/01_top20_mdqs.png" alt="Top 20 MDQS" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
      <div class="card"><h3>Universo BingX (estático)</h3><img src="charts/03_universo_bingx.png" alt="Universo BingX" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
      <div class="card"><h3>Placa para redes (1080×1350)</h3><img src="charts/10_placa_telegram_x.png" alt="Placa Telegram/X" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
    </div>`;
}

/* =================== TAB 2: RANKINGS =================== */
function instRow(i) {
  return {
    ticker: i.ticker, nombre: i.nombre, tipo: i.tipo, sector: i.sector, frecuencia: i.frecuencia,
    disponibilidad_bingx: i.disponibilidad_bingx === 'confirmed', precio: i.precio,
    yield_bruto_pct: i.dividend_yield_anual, yield_neto_pct: i.rendimiento_neto, mdqs: i.mdqs,
    mdqs_completo: i.mdqs_detalle ? i.mdqs_detalle.complete : null, riesgo_nivel: i.riesgo_nivel,
    volatilidad_pct: i.volatilidad, max_drawdown_pct: i.max_drawdown,
    retorno_total_1a_pct: i.retornos ? i.retornos['1a'] : null, retorno_total_3a_pct: i.retornos ? i.retornos['3a'] : null,
    retorno_total_5a_pct: i.retornos ? i.retornos['5a'] : null, retorno_total_10a_pct: i.retornos ? i.retornos['10a'] : null,
    retorno_total_anual_pct: i.retorno_total, retorno_periodo: i.retorno_total_periodo,
    sharpe: i.sharpe, sortino: i.sortino, crecimiento_dividendo_5a_pct: i.crecimiento_dividendo_5a,
    crecimiento_dividendo_3a_pct: i.crecimiento_dividendo_3a, cortes_anuales_5a: i.cortes_anuales_5a,
    expense_ratio_pct: i.expense_ratio, adv_usd_millones: i.adv_usd_millones,
    proximo_ex_dividendo: i.proximo_ex_dividendo ? i.proximo_ex_dividendo.fecha : null
  };
}
function rankSourceRows() {
  const v = state.rank.view;
  if (v === 'top50b') return state.raw.rankings.top50_bingx || [];
  if (v === 'all') return state.inst.map(instRow);
  return state.raw.rankings.top50 || [];
}
function setRankView(v) { state.rank.view = v; renderTab('rankings'); }
function setRankFilter(k, v) { state.rank[k] = v; applyRankFilter(); }
function setRankQ(v) { state.rank.q = v; applyRankFilter(); }
function sortRank(col) {
  if (state.rank.sort === col) state.rank.dir *= -1; else { state.rank.sort = col; state.rank.dir = (col === 'ticker' || col === 'nombre' || col === 'sector' || col === 'frecuencia' || col === 'proximo_ex_dividendo') ? 1 : -1; }
  applyRankFilter();
}
function rankRowsFiltered() {
  const r = state.rank; const q = r.q.trim().toLowerCase();
  let rows = rankSourceRows().filter(x => {
    if (r.bingx && !x.disponibilidad_bingx) return false;
    if (r.freq && x.frecuencia !== r.freq) return false;
    if (r.sector && x.sector !== r.sector) return false;
    if (q && !((x.ticker || '') + ' ' + (x.nombre || '') + ' ' + (x.sector || '')).toLowerCase().includes(q)) return false;
    return true;
  });
  const col = r.sort, dir = r.dir;
  rows = rows.slice().sort((a, b) => {
    let va = a[col], vb = b[col];
    if (col === 'disponibilidad_bingx') { va = va ? 1 : 0; vb = vb ? 1 : 0; }
    const na = va === null || va === undefined || va === '', nb = vb === null || vb === undefined || vb === '';
    if (na && nb) return 0; if (na) return 1; if (nb) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va).localeCompare(String(vb), 'es') * dir;
  });
  return rows;
}
const RANK_COLS = [['ticker', 'Ticker'], ['nombre', 'Nombre'], ['sector', 'Sector'], ['frecuencia', 'Frec.'], ['disponibilidad_bingx', 'BingX'], ['precio', 'Precio'], ['yield_bruto_pct', 'Bruto %'], ['yield_neto_pct', 'Neto %'], ['mdqs', 'MDQS'], ['volatilidad_pct', 'Vol %'], ['max_drawdown_pct', 'MaxDD %'], ['retorno_total_anual_pct', 'Ret anual %'], ['sharpe', 'Sharpe'], ['proximo_ex_dividendo', 'Ex-div']];
function rankHeadHtml() {
  return RANK_COLS.map(([k, lab]) => `<th class="sortable ${['precio', 'yield_bruto_pct', 'yield_neto_pct', 'mdqs', 'volatilidad_pct', 'max_drawdown_pct', 'retorno_total_anual_pct', 'sharpe'].includes(k) ? 'num' : ''}" onclick="sortRank('${k}')" title="Ordenar por ${lab}">${lab} <span id="sarr-${k}">${state.rank.sort === k ? (state.rank.dir > 0 ? '▲' : '▼') : ''}</span></th>`).join('');
}
function applyRankFilter() {
  const rows = rankRowsFiltered();
  RANK_COLS.forEach(([k]) => { const s = document.getElementById('sarr-' + k); if (s) s.textContent = state.rank.sort === k ? (state.rank.dir > 0 ? '▲' : '▼') : ''; });
  const tb = document.getElementById('rankTbody'); if (!tb) return;
  tb.innerHTML = rows.length ? rows.map((r, k) => `<tr onclick="openDrawer('${esc(r.ticker)}')">
    <td class="mono muted">${k + 1}</td><td class="tk">${esc(r.ticker)}</td><td class="name" title="${esc(r.nombre)}">${esc(r.nombre)}</td>
    <td class="small">${esc(r.sector || '—')}</td><td class="small">${esc(String(r.frecuencia || '—').slice(0, 3))}</td>
    <td>${r.disponibilidad_bingx ? '<span class="badge g">✓</span>' : '<span class="badge r">—</span>'}</td>
    <td class="num">${fmt(r.precio, 2)}</td><td class="num up">${pct(r.yield_bruto_pct)}</td><td class="num">${pct(r.yield_neto_pct)}</td>
    <td class="num">${scoreBadge(r.mdqs)}${r.mdqs_completo === false ? '<span class="badge a" title="MDQS incompleto">!</span>' : ''}</td>
    <td class="num">${pct(r.volatilidad_pct, 1)}</td><td class="num down">${pct(r.max_drawdown_pct, 1)}</td>
    <td class="num">${signedPct(r.retorno_total_anual_pct, 1)}</td><td class="num">${fmt(r.sharpe, 2)}</td>
    <td class="mono small">${r.proximo_ex_dividendo ? fechaCorta(r.proximo_ex_dividendo) : '—'}</td></tr>`).join('')
    : '<tr><td colspan="15" class="center muted" style="padding:18px">Sin resultados con los filtros actuales.</td></tr>';
  const cnt = document.getElementById('rankCount'); if (cnt) cnt.textContent = `${rows.length} instrumentos · ordenados por ${state.rank.sort} ${state.rank.dir > 0 ? '↑' : '↓'}`;
}
function exportRankCSV() {
  const rows = rankRowsFiltered();
  downloadCSV('rankings_filtrado.csv', ['ticker', 'nombre', 'tipo', 'sector', 'frecuencia', 'bingx', 'precio', 'yield_bruto_pct', 'yield_neto_pct', 'mdqs', 'volatilidad_pct', 'max_drawdown_pct', 'retorno_total_anual_pct', 'sharpe', 'proximo_ex_dividendo'],
    rows.map(r => [r.ticker, r.nombre, r.tipo || '', r.sector || '', r.frecuencia || '', r.disponibilidad_bingx ? 'si' : 'no', r.precio, r.yield_bruto_pct, r.yield_neto_pct, r.mdqs, r.volatilidad_pct, r.max_drawdown_pct, r.retorno_total_anual_pct, r.sharpe, r.proximo_ex_dividendo || '']));
}
function renderRankings(el) {
  const r = state.rank, rk = state.raw.rankings;
  const sectores = uniq(state.inst.map(i => i.sector)).sort();
  const freqs = ['mensual', 'semanal', 'trimestral'];
  el.innerHTML = `
    <div class="page-head"><div><h2>Rankings</h2><p>TOP 50 MDQS del universo, TOP 50 disponibles en BingX, TOP 20 por dimensión y TOP 10 por tipo de cartera / global / BingX. Clic en cualquier fila para ver el detalle del instrumento.</p></div>
      <div class="row"><button class="btn sm" onclick="exportRankCSV()">⇩ Exportar CSV filtrado</button></div></div>
    <div class="card neon">
      <div class="row" style="justify-content:space-between">
        <div class="pill-row">
          <span class="pill ${r.view === 'top50' ? 'active' : ''}" onclick="setRankView('top50')">TOP 50 universo</span>
          <span class="pill ${r.view === 'top50b' ? 'active' : ''}" onclick="setRankView('top50b')">TOP 50 BingX</span>
          <span class="pill ${r.view === 'all' ? 'active' : ''}" onclick="setRankView('all')">Universo completo (${state.inst.length})</span>
        </div>
        <div class="controls">
          <div class="field"><label>Buscar</label><input id="rankQ" type="search" placeholder="ticker, nombre, sector…" value="${esc(r.q)}" oninput="setRankQ(this.value)" style="min-width:200px"></div>
          <div class="field"><label>Frecuencia</label><select id="rankFreq" onchange="setRankFilter('freq', this.value)"><option value="">Todas</option>${freqs.map(f => `<option value="${f}" ${r.freq === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
          <div class="field"><label>Sector</label><select id="rankSector" onchange="setRankFilter('sector', this.value)"><option value="">Todos</option>${sectores.map(s => `<option value="${esc(s)}" ${r.sector === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
          <div class="field"><label>BingX</label><label class="row small" style="height:33px"><input id="rankBingx" type="checkbox" ${r.bingx ? 'checked' : ''} onchange="setRankFilter('bingx', this.checked)"> Solo disponibles</label></div>
        </div>
      </div>
      <div class="tbl-footer"><span id="rankCount" class="legend"></span><span class="legend">MDQS incompleto = <span class="badge a">!</span> (sin imputación)</span></div>
      <div class="table-wrap" style="max-height:620px"><table class="tbl compact"><thead><tr><th>#</th>${rankHeadHtml()}</tr></thead><tbody id="rankTbody"></tbody></table></div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card neon">
        <h3>TOP 20 por dimensión</h3>
        <div class="pill-row" id="top20Pills">${Object.keys(rk.top20 || {}).map(k => `<span class="pill ${r.top20 === k ? 'active' : ''}" onclick="state.rank.top20='${k}';renderTab('rankings')">${esc(rk.top20[k].titulo)}</span>`).join('')}</div>
        <p class="legend" id="top20Meta" style="margin:8px 0"></p>
        <div class="chart-box"><canvas id="top20Chart"></canvas></div>
        <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>#</th><th>Ticker</th><th>Nombre</th><th class="num" id="top20Col">Valor</th><th class="num">Neto %</th><th class="num">MDQS</th><th class="num">Vol %</th></tr></thead><tbody id="top20Tbody"></tbody></table></div>
      </div>
      <div class="card neon">
        <h3>TOP 10 por cartera / criterio</h3>
        <div class="pill-row" id="top10Pills">${['A', 'B', 'C', 'D', 'E', 'global', 'bingx'].map(k => `<span class="pill ${r.top10 === k ? 'active' : ''}" onclick="state.rank.top10='${k}';renderTab('rankings')">${k === 'global' ? 'Global' : k === 'bingx' ? 'BingX' : 'Cartera ' + k}</span>`).join('')}</div>
        <p class="legend" id="top10Meta" style="margin:8px 0"></p>
        <div class="table-wrap"><table class="tbl compact"><thead><tr><th>#</th><th>Ticker</th><th>Nombre</th><th class="num">Bruto %</th><th class="num">Neto %</th><th class="num">MDQS</th><th class="num">Ret anual %</th><th class="num">Vol %</th><th class="num">MaxDD %</th></tr></thead><tbody id="top10Tbody"></tbody></table></div>
      </div>
    </div>`;
  applyRankFilter();
  renderTop20Section();
  renderTop10Section();
}
function renderTop20Section() {
  const rk = state.raw.rankings.top20 || {}; const k = state.rank.top20; const grp = rk[k]; if (!grp) return;
  const metricKey = grp.metrica; const items = grp.items || [];
  const meta = document.getElementById('top20Meta'); if (meta) meta.textContent = `${grp.titulo} — métrica: ${metricKey}. Promedio del TOP 20: ${fmt(sum(items.map(i => i[metricKey])) / (items.length || 1), 2)}.`;
  const col = document.getElementById('top20Col'); if (col) col.textContent = metricKey;
  const tb = document.getElementById('top20Tbody');
  if (tb) tb.innerHTML = items.map((i, idx) => `<tr onclick="openDrawer('${esc(i.ticker)}')"><td class="mono muted">${idx + 1}</td><td class="tk">${esc(i.ticker)} ${i.mdqs_completo === false ? '<span class="badge a">!</span>' : ''}</td><td class="name" title="${esc(i.nombre)}">${esc(i.nombre)}</td><td class="num up">${fmt(i[metricKey], 2)}</td><td class="num">${pct(i.yield_neto_pct)}</td><td class="num">${fmt(i.mdqs, 1)}</td><td class="num">${pct(i.volatilidad_pct, 1)}</td></tr>`).join('');
  const top10 = items.slice(0, 10);
  mkChart('top20Chart', 'bar', { labels: top10.map(i => i.ticker), datasets: [{ label: metricKey, data: top10.map(i => i[metricKey]), backgroundColor: top10.map((_, n) => n < 3 ? 'rgba(66,245,141,.85)' : 'rgba(66,245,141,.4)'), borderColor: C.neon, borderWidth: 1, borderRadius: 4 }] },
    { indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { ticks: { color: C.muted, font: { size: 10 } }, grid: { color: C.grid } }, y: { ticks: { color: '#d9ece3', font: { family: 'monospace', size: 11 } }, grid: { display: false } } } });
}
function renderTop10Section() {
  const g = state.raw.rankings.top10 || {}; const k = state.rank.top10; const grp = g[k] || {}; const items = grp.items || [];
  const meta = document.getElementById('top10Meta'); if (meta) meta.textContent = `${grp.titulo || ''}${grp.criterio ? ' — ' + grp.criterio : ''}`;
  const tb = document.getElementById('top10Tbody');
  if (tb) tb.innerHTML = items.map((i, idx) => `<tr onclick="openDrawer('${esc(i.ticker)}')"><td class="mono muted">${idx + 1}</td><td class="tk">${esc(i.ticker)}</td><td class="name" title="${esc(i.nombre)}">${esc(i.nombre)}</td><td class="num up">${pct(i.yield_bruto_pct)}</td><td class="num">${pct(i.yield_neto_pct)}</td><td class="num">${scoreBadge(i.mdqs)}</td><td class="num">${signedPct(i.retorno_total_anual_pct, 1)}</td><td class="num">${pct(i.volatilidad_pct, 1)}</td><td class="num down">${pct(i.max_drawdown_pct, 1)}</td></tr>`).join('');
}

/* =================== TAB 3: CARTERAS =================== */
const SECTOR_COLORS = ['#42f58d', '#44c6ff', '#fbbf24', '#a78bfa', '#ff5366', '#fb923c', '#2dd4bf', '#f472b6'];
function renderCarteras(el) {
  const car = state.raw.carteras;
  const cards = ['A', 'B', 'C', 'D', 'E'].map(k => {
    const c = car[k]; if (!c) return '';
    const m = c.metricas_esperadas || {};
    const secs = Object.entries(c.sectores_pct || {}).sort((a, b) => b[1] - a[1]);
    const bar = secs.map(([s, v], n) => `<span title="${esc(s)}: ${fmt(v, 1)}%" style="width:${v}%; background:${SECTOR_COLORS[n % SECTOR_COLORS.length]}"></span>`).join('');
    const rows = (c.posiciones || []).map(p => `<tr onclick="openDrawer('${esc(p.ticker)}')"><td class="tk">${esc(p.ticker)}</td><td class="name small" title="${esc(p.nombre)}">${esc(p.nombre)}</td><td class="num"><b>${fmt(p.peso_pct, 2)}%</b></td><td class="num up">${pct(p.yield_bruto_pct)}</td><td class="num">${pct(p.yield_neto_pct)}</td><td class="num">${fmt(p.mdqs, 1)}</td><td class="num">${pct(p.volatilidad_pct, 1)}</td><td class="small">${p.proximo_ex_dividendo ? fechaCorta(p.proximo_ex_dividendo) : '—'}</td></tr>`).join('');
    return `<div class="card neon cartera ${k}">
      <div class="c-head"><div class="c-letter">${k}</div><div style="flex:1"><div class="c-title">${esc(c.nombre)}</div><div class="c-obj">Objetivo ${esc(c.objetivo_rentabilidad)} · ${c.num_posiciones} posiciones · invertido ${fmt(c.peso_invertido_pct, 1)}% · caja ${fmt(c.efectivo_pct, 1)}%</div></div><span class="badge ${c.requiere_confirmacion_humana ? 'r' : 'g'}">${c.requiere_confirmacion_humana ? 'requiere confirmación' : 'ok'}</span></div>
      <div class="metric-strip">
        <div><div class="ms-l">Yield bruto</div><div class="ms-v up">${pct(m.yield_bruto_ponderado_pct)}</div></div>
        <div><div class="ms-l">Yield neto US</div><div class="ms-v">${pct(m.yield_neto_ponderado_pct)}</div></div>
        <div><div class="ms-l">MDQS ponderado</div><div class="ms-v">${fmt(m.mdqs_cartera_con_efectivo ?? m.mdqs_ponderado_invertido, 1)}</div></div>
        <div><div class="ms-l">Vol media pond.</div><div class="ms-v">${pct(m.volatilidad_media_ponderada_pct, 1)}</div></div>
      </div>
      <div class="weight-bar">${bar}</div>
      <div class="legend-row">${secs.map(([s, v], n) => `<span><i style="background:${SECTOR_COLORS[n % SECTOR_COLORS.length]}"></i>${esc(s)} ${fmt(v, 1)}%</span>`).join('')}</div>
      ${c.advertencia ? `<div class="notice ${c.requiere_confirmacion_humana ? 'warn' : ''}" style="margin:8px 0"><b>Advertencia:</b> ${esc(c.advertencia)}</div>` : ''}
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Ticker</th><th>Nombre</th><th class="num">Peso</th><th class="num">Bruto %</th><th class="num">Neto %</th><th class="num">MDQS</th><th class="num">Vol %</th><th>Ex-div</th></tr></thead><tbody>${rows}</tbody></table></div>
      <details class="acc"><summary>Metodología, reglas y exclusiones (${(c.exclusiones || []).length})</summary>
        <p class="legend" style="margin-top:8px">${esc(c.metodo || '')}</p>
        <div class="mono xsmall muted" style="margin:6px 0">Reglas: ${esc(JSON.stringify(c.reglas || {}))}</div>
        <div class="mono xsmall muted">Exclusiones: ${(c.exclusiones || []).slice(0, 14).map(x => `${esc(x.ticker)} (${esc(x.motivo)})`).join(' · ')}${(c.exclusiones || []).length > 14 ? ' …' : ''}</div>
        <div class="legend" style="margin-top:6px">${esc(m.nota || '')}</div>
      </details>
    </div>`;
  }).join('');
  const b = state.builder;
  const selRows = b.sel.map(t => state.byTk[t]).filter(Boolean);
  el.innerHTML = `
    <div class="page-head"><div><h2>Carteras modelo A–E</h2><p>Construcción por reglas explícitas: elegibilidad (disponible BingX, frecuencia mensual o más, yield y MDQS mínimos, volatilidad máxima), pesos proporcionales a MDQS² con topes por instrumento y sector; el remanente queda en efectivo. Son carteras modelo, no recomendaciones personalizadas.</p></div>
      <div class="row"><button class="btn sm" onclick="showTab('simulador')">Simular estas carteras →</button></div></div>
    <div class="grid g2">${cards}</div>
    <div class="card neon" style="margin-top:16px">
      <h3>Constructor de cartera propia</h3>
      <p class="legend">Elegí instrumentos disponibles en BingX y mirá el yield ponderado resultante. La volatilidad mostrada es la media ponderada de los componentes (no es la volatilidad conjunta de la cartera: no incorpora correlaciones).</p>
      <div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.1fr); gap:14px; margin-top:10px">
        <div>
          <div class="row" style="justify-content:space-between"><input id="bSearch" type="search" placeholder="Buscar instrumento disponible en BingX…" oninput="renderBuilderList(this.value)" style="flex:1"></div>
          <div id="bList" class="table-wrap" style="max-height:360px; margin-top:8px"></div>
          <div class="row" style="margin-top:8px">
            <div class="field"><label>Ponderación</label><select id="bMode" onchange="builderSetMode(this.value)"><option value="equal" ${b.mode === 'equal' ? 'selected' : ''}>Equiponderada</option><option value="mdqs2" ${b.mode === 'mdqs2' ? 'selected' : ''}>Proporcional a MDQS²</option><option value="yield" ${b.mode === 'yield' ? 'selected' : ''}>Proporcional a yield bruto</option></select></div>
            <button class="btn sm ghost" onclick="builderClear()">Limpiar</button>
            <button class="btn sm" onclick="builderExport()">⇩ Exportar cartera CSV</button>
          </div>
        </div>
        <div>
          <div id="bResult"></div>
          <div class="chart-box short" style="margin-top:8px"><canvas id="bChart"></canvas></div>
        </div>
      </div>
    </div>`;
  renderBuilderList('');
  renderBuilderResult();
}
function builderAvailable() { return state.inst.filter(i => i.disponibilidad_bingx === 'confirmed' && (i.frecuencia === 'mensual' || i.frecuencia === 'semanal' || i.frecuencia === 'trimestral')).sort((a, b) => (b.mdqs ?? -1) - (a.mdqs ?? -1)); }
function renderBuilderList(q) {
  const box = document.getElementById('bList'); if (!box) return;
  q = (q || '').trim().toLowerCase();
  const rows = builderAvailable().filter(i => !q || (i.ticker + ' ' + i.nombre).toLowerCase().includes(q));
  box.innerHTML = `<table class="tbl compact"><thead><tr><th></th><th>Ticker</th><th>Nombre</th><th class="num">Bruto %</th><th class="num">MDQS</th></tr></thead><tbody>${rows.map(i => {
    const on = state.builder.sel.includes(i.ticker);
    return `<tr><td><input type="checkbox" ${on ? 'checked' : ''} onchange="builderToggle('${esc(i.ticker)}', this.checked)" style="cursor:pointer"></td><td class="tk">${esc(i.ticker)}</td><td class="name small" title="${esc(i.nombre)}">${esc(i.nombre)}</td><td class="num up">${pct(i.dividend_yield_anual)}</td><td class="num">${fmt(i.mdqs, 1)}</td></tr>`;
  }).join('')}</tbody></table>`;
}
function builderToggle(tk, on) {
  const s = state.builder.sel;
  if (on) { if (!s.includes(tk)) { if (s.length >= 12) { toast('Máximo 12 posiciones en el constructor'); renderBuilderList(document.getElementById('bSearch') ? document.getElementById('bSearch').value : ''); return; } s.push(tk); } } else { state.builder.sel = s.filter(x => x !== tk); delete state.builder.custom[tk]; }
  renderBuilderList(document.getElementById('bSearch') ? document.getElementById('bSearch').value : '');
  renderBuilderResult();
}
function builderSetMode(m) { state.builder.mode = m; state.builder.custom = {}; renderBuilderResult(); }
function builderClear() { state.builder.sel = []; state.builder.custom = {}; renderBuilderList(''); renderBuilderResult(); }
function builderWeights() {
  const b = state.builder; const items = b.sel.map(t => state.byTk[t]).filter(Boolean); if (!items.length) return [];
  const raw = items.map(i => {
    if (isNum(b.custom[i.ticker])) return Math.max(0, Number(b.custom[i.ticker]));
    if (b.mode === 'mdqs2') return Math.pow(Math.max(1, i.mdqs ?? 1), 2);
    if (b.mode === 'yield') return Math.max(0.01, i.dividend_yield_anual ?? 0.01);
    return 1;
  });
  const tot = sum(raw) || 1;
  return items.map((i, k) => ({ i, peso_pct: raw[k] / tot * 100 }));
}
function builderSetWeight(tk, v) { state.builder.custom[tk] = Math.max(0, Number(v) || 0); renderBuilderResult(); }
function builderMetrics() {
  const w = builderWeights(); if (!w.length) return null;
  const m = {
    yb: sum(w.map(x => x.peso_pct * (x.i.dividend_yield_anual || 0))) / 100,
    yn: sum(w.map(x => x.peso_pct * (x.i.rendimiento_neto || 0))) / 100,
    mdqs: sum(w.map(x => x.peso_pct * (x.i.mdqs || 0))) / 100,
    vol: sum(w.map(x => x.peso_pct * (x.i.volatilidad || 0))) / 100,
    dd: sum(w.map(x => x.peso_pct * (x.i.max_drawdown || 0))) / 100,
    n: w.length
  };
  const hhi = sum(w.map(x => Math.pow(x.peso_pct / 100, 2)));
  m.efectivo = hhi > 0 ? 1 / hhi : 0;
  return m;
}
function renderBuilderResult() {
  const box = document.getElementById('bResult'); if (!box) return;
  const w = builderWeights(); const m = builderMetrics();
  if (!w.length) { box.innerHTML = '<div class="notice">Todavía no elegiste instrumentos. Marcá al menos dos para ver la cartera.</div>'; const c = state.charts['bChart']; if (c) { c.destroy(); delete state.charts['bChart']; } return; }
  const car = state.raw.carteras;
  const ref = ['A', 'B', 'C', 'D', 'E'].map(k => { const c = car[k]; const mm = c.metricas_esperadas || {}; return { n: 'Cartera ' + k + ' (' + c.nombre + ')', yb: mm.yield_bruto_ponderado_pct, yn: mm.yield_neto_ponderado_pct, mdqs: mm.mdqs_cartera_con_efectivo ?? mm.mdqs_ponderado_invertido, vol: mm.volatilidad_media_ponderada_pct }; });
  box.innerHTML = `
    <div class="metric-strip">
      <div><div class="ms-l">Yield bruto pond.</div><div class="ms-v up">${pct(m.yb)}</div></div>
      <div><div class="ms-l">Yield neto pond.</div><div class="ms-v">${pct(m.yn)}</div></div>
      <div><div class="ms-l">MDQS ponderado</div><div class="ms-v">${fmt(m.mdqs, 1)}</div></div>
      <div><div class="ms-l">Vol media pond.</div><div class="ms-v">${pct(m.vol, 1)}</div></div>
    </div>
    <div class="legend">Posiciones: ${m.n} · N efectivo (1/HHI): ${fmt(m.efectivo, 2)} · MaxDD medio ponderado: ${pct(m.dd, 1)} · ${m.n === 1 ? '<span class="warn">Un solo activo: sin diversificación.</span>' : ''}</div>
    <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Ticker</th><th class="num">Peso calculado</th><th class="num">Ajustar %</th><th class="num">Bruto %</th><th class="num">Neto %</th><th class="num">MDQS</th><th></th></tr></thead><tbody>
    ${w.map(x => `<tr><td class="tk">${esc(x.i.ticker)}</td><td class="num"><b>${fmt(x.peso_pct, 2)}%</b></td><td class="num"><input type="number" min="0" step="1" value="${fmt(x.peso_pct, 2)}" onchange="builderSetWeight('${esc(x.i.ticker)}', this.value)" style="width:76px; padding:3px 5px"></td><td class="num up">${pct(x.i.dividend_yield_anual)}</td><td class="num">${pct(x.i.rendimiento_neto)}</td><td class="num">${fmt(x.i.mdqs, 1)}</td><td><button class="btn sm ghost" title="Quitar" onclick="builderToggle('${esc(x.i.ticker)}', false)">✕</button></td></tr>`).join('')}
    </tbody></table></div>
    ${state.builder.custom && Object.keys(state.builder.custom).length ? `<div class="legend warn" style="margin-top:4px">Pesos personalizados activos: se renormalizan a 100%. <span class="pill" onclick="builderSetMode(state.builder.mode)">Restablecer</span></div>` : ''}
    <details class="acc" open><summary>Comparación con carteras modelo</summary>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Cartera</th><th class="num">Bruto %</th><th class="num">Neto %</th><th class="num">MDQS</th><th class="num">Vol media %</th></tr></thead><tbody>
        <tr style="background:rgba(68,198,255,.08)"><td><b>Tu cartera</b></td><td class="num up"><b>${pct(m.yb)}</b></td><td class="num"><b>${pct(m.yn)}</b></td><td class="num"><b>${fmt(m.mdqs, 1)}</b></td><td class="num">${pct(m.vol, 1)}</td></tr>
        ${ref.map(r => `<tr><td>${esc(r.n)}</td><td class="num">${pct(r.yb)}</td><td class="num">${pct(r.yn)}</td><td class="num">${fmt(r.mdqs, 1)}</td><td class="num">${pct(r.vol, 1)}</td></tr>`).join('')}
      </tbody></table></div>
    </details>`;
  mkChart('bChart', 'doughnut', { labels: w.map(x => x.i.ticker), datasets: [{ data: w.map(x => x.peso_pct), backgroundColor: w.map((_, k) => SECTOR_COLORS[k % SECTOR_COLORS.length]), borderColor: '#0a1015', borderWidth: 2 }] },
    { cutout: '58%', scales: false, plugins: { legend: { position: 'right', labels: { color: '#cfd8e3', boxWidth: 10, font: { size: 10 } } }, tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${fmt(ctx.parsed, 2)}%` } } } });
}
function builderExport() {
  const w = builderWeights(); if (!w.length) { toast('Elegí instrumentos primero'); return; }
  downloadCSV('mi_cartera.csv', ['ticker', 'nombre', 'peso_pct', 'yield_bruto_pct', 'yield_neto_pct', 'mdqs', 'volatilidad_pct', 'precio'], w.map(x => [x.i.ticker, x.i.nombre, fmt(x.peso_pct, 2), x.i.dividend_yield_anual, x.i.rendimiento_neto, x.i.mdqs, x.i.volatilidad, x.i.precio]));
}

/* =================== TAB 4: CALENDARIO =================== */
function nextExDivs(days, bingxOnly) {
  const out = [];
  state.inst.forEach(i => {
    const ex = i.proximo_ex_dividendo; if (!ex || !ex.fecha) return;
    if (bingxOnly && i.disponibilidad_bingx !== 'confirmed') return;
    const d = daysFromToday(ex.fecha); if (d === null || d < 0 || d > days) return;
    out.push({ ticker: i.ticker, nombre: i.nombre, fecha: ex.fecha, dias: d, estimada: !!ex.estimada, fuente: ex.fuente || '', frecuencia: i.frecuencia, disponible: i.disponibilidad_bingx === 'confirmed', precio: i.precio, yield_bruto_pct: i.dividend_yield_anual, yield_neto_pct: i.rendimiento_neto, ultimo_monto: i.ultimo_dividendo ? i.ultimo_dividendo.monto : null, prox_pago: i.proximo_pago ? i.proximo_pago.fecha : null });
  });
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.ticker.localeCompare(b.ticker));
}
function setCal(days) { state.cal.days = days; renderTab('calendario'); }
function setCalBingx(on) { state.cal.bingx = on; renderTab('calendario'); }
function exportCalCSV() {
  const rows = nextExDivs(state.cal.days, state.cal.bingx);
  downloadCSV('calendario_ex_dividendos.csv', ['fecha', 'dias_desde_hoy', 'ticker', 'nombre', 'frecuencia', 'bingx', 'precio', 'yield_bruto_pct', 'yield_neto_pct', 'ultimo_dividendo_usd', 'proximo_pago', 'estimada'], rows.map(r => [r.fecha, r.dias, r.ticker, r.nombre, r.frecuencia, r.disponible ? 'si' : 'no', r.precio, r.yield_bruto_pct, r.yield_neto_pct, r.ultimo_monto, r.prox_pago || '', r.estimada ? 'si' : 'no']));
}
function renderCalendario(el) {
  const c = state.cal; const rows = nextExDivs(c.days, c.bingx);
  const allB = nextExDivs(c.days, false);
  const sinFecha = state.inst.filter(i => !(i.proximo_ex_dividendo && i.proximo_ex_dividendo.fecha)).length;
  el.innerHTML = `
    <div class="page-head"><div><h2>Calendario de dividendos</h2><p>Próximas fechas ex-dividendo informadas por Yahoo Finance (quoteSummary calendarEvents / summaryDetail). Las fechas marcadas como estimadas provienen de la proyección de la frecuencia; verificalas en el broker antes de operar. Hoy: ${today0().toLocaleDateString('es-AR')}.</p></div>
      <div class="row"><button class="btn sm" onclick="exportCalCSV()">⇩ Exportar calendario CSV</button></div></div>
    <div class="grid g4">
      <div class="card kpi neon"><div class="k-label">Próximos 7 días</div><div class="k-val neon">${nextExDivs(7, c.bingx).length}</div><div class="k-sub">${nextExDivs(7, true).length} en BingX</div></div>
      <div class="card kpi"><div class="k-label">Próximos 30 días</div><div class="k-val">${allB.filter(r => r.dias <= 30).length}</div><div class="k-sub">${nextExDivs(30, true).length} en BingX</div></div>
      <div class="card kpi"><div class="k-label">En ventana (${c.days} días)</div><div class="k-val blue">${rows.length}</div><div class="k-sub">${c.bingx ? 'solo BingX' : 'universo completo'}</div></div>
      <div class="card kpi"><div class="k-label">Sin fecha próxima informada</div><div class="k-val amber">${sinFecha}</div><div class="k-sub">revisar en Yahoo / emisor</div></div>
    </div>
    <div class="card neon" style="margin-top:14px">
      <div class="row" style="justify-content:space-between">
        <div class="pill-row">${[7, 14, 30, 60, 90].map(d => `<span class="pill ${c.days === d ? 'active' : ''}" onclick="setCal(${d})">${d} días</span>`).join('')}</div>
        <label class="row small"><input type="checkbox" ${c.bingx ? 'checked' : ''} onchange="setCalBingx(this.checked)"> Solo disponibles en BingX</label>
      </div>
      <div class="table-wrap" style="max-height:560px; margin-top:10px"><table class="tbl compact"><thead><tr><th>Fecha ex</th><th class="num">Días</th><th>Ticker</th><th>Nombre</th><th>Frec.</th><th>BingX</th><th class="num">Precio</th><th class="num">Yield bruto</th><th class="num">Yield neto</th><th class="num">Último div.</th><th>Próximo pago</th><th>Fuente</th></tr></thead><tbody>
      ${rows.length ? rows.map(r => `<tr onclick="openDrawer('${esc(r.ticker)}')"><td class="mono"><b>${fechaCorta(r.fecha)}</b> ${r.estimada ? '<span class="badge a">est.</span>' : ''}</td><td class="num">${r.dias === 0 ? 'hoy' : r.dias}</td><td class="tk">${esc(r.ticker)}</td><td class="name" title="${esc(r.nombre)}">${esc(r.nombre)}</td><td class="small">${esc(String(r.frecuencia || '').slice(0, 3))}</td><td>${badgeBingx(r.disponible)}</td><td class="num">${fmt(r.precio, 2)}</td><td class="num up">${pct(r.yield_bruto_pct)}</td><td class="num">${pct(r.yield_neto_pct)}</td><td class="num">${usd(r.ultimo_monto, 3)}</td><td class="mono small">${r.prox_pago ? fechaCorta(r.prox_pago) : '—'}</td><td class="xsmall muted">${r.estimada ? 'estimada por frecuencia' : 'Yahoo Finance'}</td></tr>`).join('') : '<tr><td colspan="12" class="center muted" style="padding:18px">No hay fechas ex-dividendo en la ventana seleccionada con estos filtros.</td></tr>'}
      </tbody></table></div>
      <p class="legend" style="margin-top:8px">Nota: los pagos mensuales muestran solo la próxima fecha informada por Yahoo; para planificar meses siguientes usá la frecuencia y la sección Simulador. Los importes son el último dividendo declarado, no una estimación del próximo.</p>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card neon"><h3>Distribución por semana (${c.days} días, ${c.bingx ? 'BingX' : 'universo'})</h3><div class="chart-box"><canvas id="calChart"></canvas></div></div>
      <div class="card"><h3>Por frecuencia</h3><div class="chart-box"><canvas id="calFreqChart"></canvas></div></div>
    </div>`;
  const buckets = [[0, 6, 'Semana 1 (0–6d)'], [7, 13, 'Semana 2 (7–13d)'], [14, 20, 'Semana 3 (14–20d)'], [21, 27, 'Semana 4 (21–27d)'], [28, 34, 'Semana 5 (28–34d)'], [35, 45, 'Semanas 6–7'], [46, 60, 'Semanas 8–9'], [61, 999, 'Resto']];
  const counts = buckets.map(b => rows.filter(r => r.dias >= b[0] && r.dias <= b[1]).length);
  mkChart('calChart', 'bar', { labels: buckets.map(b => b[2]), datasets: [{ label: 'Instrumentos con ex-dividendo', data: counts, backgroundColor: 'rgba(66,245,141,.55)', borderColor: C.neon, borderWidth: 1, borderRadius: 4 }] }, { plugins: { legend: { display: false } }, scales: { x: { ticks: { color: C.muted, font: { size: 9 }, maxRotation: 30 }, grid: { color: C.grid } }, y: { beginAtZero: true, ticks: { precision: 0, color: C.muted }, grid: { color: C.grid } } } });
  const byFreq = uniq(rows.map(r => r.frecuencia));
  mkChart('calFreqChart', 'doughnut', { labels: byFreq, datasets: [{ data: byFreq.map(f => rows.filter(r => r.frecuencia === f).length), backgroundColor: byFreq.map((_, k) => SECTOR_COLORS[k % SECTOR_COLORS.length]), borderColor: '#0a1015', borderWidth: 2 }] }, { cutout: '55%', plugins: { legend: { position: 'right' } } });
}

/* =================== TAB 5: SIMULADOR =================== */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(rand) { let u = 0, v = 0; while (u === 0) u = rand(); while (v === 0) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function runSimMC() {
  const s = state.sim; const cs = state.raw.capital_scenarios; const car = cs.carteras[s.cartera]; if (!car) { state.sim.mc = null; return null; }
  const inst = state.raw.carteras[s.cartera]; const pos = inst.posiciones || [];
  const cashPct = Math.max(0, 100 - (inst.peso_invertido_pct || 100));
  const retA = Number(car.retorno_total_anual_estimado_pct) || 0;
  const volA = (sum(pos.map(p => (p.peso_pct || 0) * (p.volatilidad_pct || 0))) / 100);
  const rf = Number(state.raw.instruments.rf_proxy_pct) || 0;
  const yieldB = Number(car.yield_bruto_ponderado_pct) || 0;
  const months = Math.round(s.h * 12), paths = Math.max(500, Math.min(5000, Number(s.mcPaths) || 2000));
  const muM = Math.pow(1 + retA / 100, 1 / 12) - 1; const sigM = (volA / 100) / Math.sqrt(12);
  const rand = mulberry32(Number(s.mcSeed) || 42);
  const finals = new Array(paths); const curveP = [[], [], []]; // p5,p50,p95
  const step = Math.max(1, Math.round(months / 24));
  const monthIdx = []; for (let m = 0; m <= months; m += step) monthIdx.push(m); if (monthIdx[monthIdx.length - 1] !== months) monthIdx.push(months);
  const keep = monthIdx.map((m, k) => ({ m, idx: k })); const valsByStep = keep.map(() => new Array(paths));
  let sumFinal = 0, lossCount = 0, totalContrib = s.cap + s.apm * months;
  for (let p = 0; p < paths; p++) {
    let v = s.cap; let nextKeep = 0;
    for (let m = 1; m <= months; m++) {
      const r = muM + sigM * gauss(rand); v = v * (1 + r) + s.apm;
      if (nextKeep < keep.length && keep[nextKeep].m === m) { valsByStep[nextKeep][p] = v; nextKeep++; }
      if (v <= 0) v = 0;
    }
    finals[p] = v; sumFinal += v; if (v < totalContrib) lossCount++;
  }
  const sorted = finals.slice().sort((a, b) => a - b);
  const q = p => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(p * (sorted.length - 1))))];
  for (let k = 0; k < keep.length; k++) { const arr = valsByStep[k].slice().sort((a, b) => a - b); const qq = p => arr[Math.min(arr.length - 1, Math.floor(p * (arr.length - 1)))]; curveP[0].push(qq(0.05)); curveP[1].push(qq(0.5)); curveP[2].push(qq(0.95)); }
  // histograma
  const mn = sorted[0], mx = sorted[sorted.length - 1], bins = 24, hist = new Array(bins).fill(0);
  for (const v of finals) { const b = Math.min(bins - 1, Math.floor((v - mn) / ((mx - mn) || 1) * bins)); hist[b]++; }
  const res = { retA, volA, yieldB, rf, cashPct, months, paths, seed: Number(s.mcSeed) || 42, key: [s.cartera, s.cap, s.apm, s.h, paths, s.mcSeed].join('|'), histCenters: hist.map((_, k) => mn + (k + 0.5) * ((mx - mn) || 1) / bins), p5: q(0.05), p25: q(0.25), p50: q(0.5), p75: q(0.75), p95: q(0.95), mean: sumFinal / paths, probLoss: lossCount / paths * 100, totalContrib, hist, histMin: mn, histMax: mx, labels: keep.map(x => 'M' + x.m), curveP };
  state.sim.mc = res; return res;
}
function setSim(k, v) { state.sim[k] = v; renderTab('simulador'); }
function rerunMC() { state.sim.mcPaths = Number(($('#simPaths') || {}).value) || 2000; state.sim.mcSeed = Number(($('#simSeed') || {}).value) || 42; runSimMC(); renderTab('simulador'); }
function renderSimulador(el) {
  const s = state.sim; const cs = state.raw.capital_scenarios; const g = cs.grilla; const car = cs.carteras[s.cartera];
  const hKey = String(s.h), capKey = String(s.cap), apmKey = String(s.apm);
  const resH = car && car.resultados ? car.resultados[hKey] : null;
  const row = resH && resH[capKey] ? resH[capKey][apmKey] : null;
  const horizonsDisponibles = car && car.resultados ? Object.keys(car.resultados).map(Number).sort((a, b) => a - b) : [];
  const opts = k => Object.keys(cs.carteras).map(x => `<option value="${x}" ${s.cartera === x ? 'selected' : ''}>${x} — ${esc(cs.carteras[x].nombre)}</option>`).join('');
  let body = '';
  if (!car) body = '<div class="notice risk">Cartera no disponible en capital_scenarios.json.</div>';
  else if (resH) {
    const capitalCards = g.capital_inicial.map(c => `<div class="card kpi"><div class="k-label">Capital ${n0(c)} USD</div><div class="k-val" style="font-size:19px">${usd(resH[String(c)] && resH[String(c)][apmKey] ? resH[String(c)][apmKey].valor_final : null)}</div><div class="k-sub">ingreso anual ${usd(resH[String(c)] && resH[String(c)][apmKey] ? resH[String(c)][apmKey].ingreso_anual_ultimo : null)}</div></div>`).join('');
    body = row ? `
      <div class="grid g5">
        <div class="card kpi neon"><div class="k-label">Valor final estimado</div><div class="k-val neon">${usd(row.valor_final)}</div><div class="k-sub">al mes ${hKey * 12} · ${esc(car.nombre)}</div></div>
        <div class="card kpi"><div class="k-label">Aportes totales</div><div class="k-val">${usd(row.aportes_totales)}</div><div class="k-sub">inicial ${n0(s.cap)} + ${n0(s.apm)} × ${hKey * 12} meses</div></div>
        <div class="card kpi"><div class="k-label">Ganancia de capital</div><div class="k-val up">${usd(row.ganancia_capital)}</div><div class="k-sub">valor final − aportes</div></div>
        <div class="card kpi"><div class="k-label">Ingreso anual (último año)</div><div class="k-val blue">${usd(row.ingreso_anual_ultimo)}</div><div class="k-sub">bruto estimado = valor × yield</div></div>
        <div class="card kpi"><div class="k-label">Ingreso acumulado</div><div class="k-val">${usd(row.ingreso_acumulado)}</div><div class="k-sub">suma de distribuciones estimadas</div></div>
      </div>
      <div class="card neon" style="margin-top:12px">
        <h3>Valor final según capital inicial — horizonte ${hKey} años, aporte ${usd(s.apm)}/mes</h3>
        <div class="chart-box"><canvas id="simGridChart"></canvas></div>
        <div class="legend">Retorno total anual estimado de la cartera: ${pct(car.retorno_total_anual_estimado_pct)} · yield bruto ponderado: ${pct(car.yield_bruto_ponderado_pct)} · yield neto US: ${pct(car.yield_neto_ponderado_pct)} · efectivo: ${pct(car.efectivo_pct)}. Proyección determinística con rendimiento y yield constantes; no es promesa ni escenario con impuestos/inflación.</div>
      </div>
      <div class="grid g2" style="margin-top:12px">
        <div class="card"><h3>Trayectoria por horizonte (capital ${usd(s.cap)}, aporte ${usd(s.apm)}/mes)</h3><div class="chart-box"><canvas id="simCurveChart"></canvas></div></div>
        <div class="card"><h3>Tabla completa de escenarios — cartera ${s.cartera}, capital ${usd(s.cap)}</h3>
          <div class="table-wrap" style="max-height:330px"><table class="tbl compact"><thead><tr><th>Aporte mensual</th>${g.horizontes_anios.map(h => `<th class="num">${h}a valor final</th>`).join('')}</tr></thead><tbody>
          ${g.aporte_mensual.map(a => `<tr><td class="mono"><b>${usd(a)}</b></td>${g.horizontes_anios.map(h => { const r = car.resultados[String(h)] && car.resultados[String(h)][capKey] ? car.resultados[String(h)][capKey][String(a)] : null; return `<td class="num">${r ? usd(r.valor_final) : '—'}</td>`; }).join('')}</tr>`).join('')}
          </tbody></table></div>
          <div class="legend" style="margin-top:6px">Horizontes disponibles para esta cartera: ${horizonsDisponibles.join(', ')} años${horizonsDisponibles.length < g.horizontes_anios.length ? ' (el resto no se proyecta por historia insuficiente de los componentes).' : ''}</div>
        </div>
      </div>
      <details class="acc"><summary>Detalle del retorno usado por instrumento</summary>
        <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Ticker</th><th class="num">Peso %</th><th class="num">Retorno total anualizado %</th><th>Período usado</th></tr></thead><tbody>
        ${(car.retorno_detalle || []).map(d => `<tr><td class="tk">${esc(d.ticker)}</td><td class="num">${fmt(d.peso_pct, 2)}</td><td class="num">${fmt(d.retorno_total_pct, 2)}</td><td>${esc(d.periodo)}</td></tr>`).join('')}</tbody></table></div>
      </details>` : `<div class="notice warn">No hay resultado para capital ${usd(s.cap)} y aporte ${usd(s.apm)}/mes en el horizonte ${s.h} años. Probá otra combinación.</div>`;
  } else {
    body = `<div class="notice warn"><b>Sin proyección para ${s.h} años en la cartera ${s.cartera}.</b> La cartera ${esc(car.nombre)} tiene historia suficiente solo para horizontes de ${horizonsDisponibles.join(', ')} años; los activos de mayor riesgo no tienen serie completa para simular plazos más largos. Elegí otro horizonte o cartera.</div>
      <div class="grid g5">${horizonsDisponibles.length ? '' : ''}</div>`;
  }
  const gridOpts = resH ? g.capital_inicial.map(c => resH[String(c)] && resH[String(c)][apmKey] ? resH[String(c)][apmKey].valor_final : null) : [];
  const mcKey = [s.cartera, s.cap, s.apm, s.h, Math.max(500, Math.min(5000, Number(s.mcPaths) || 2000)), Number(s.mcSeed) || 42].join('|');
  const mc = state.sim.mc && state.sim.mc.key === mcKey ? state.sim.mc : runSimMC();
  el.innerHTML = `
    <div class="page-head"><div><h2>Simulador de capital</h2><p>Proyecciones determinísticas del pipeline para 11 capitales iniciales × 6 aportes mensuales × 6 horizontes × 5 carteras (valores reales de <code>capital_scenarios.json</code>) y simulación Monte Carlo local complementaria. Valores en USD, sin impuestos ni inflación. Educación financiera, no recomendación.</p></div></div>
    <div class="card neon">
      <div class="controls">
        <div class="field"><label>Cartera</label><select id="simCartera" onchange="setSim('cartera', this.value)">${opts()}</select></div>
        <div class="field"><label>Capital inicial (USD)</label><select id="simCap" onchange="setSim('cap', Number(this.value))">${g.capital_inicial.map(c => `<option value="${c}" ${s.cap === c ? 'selected' : ''}>${n0(c)}</option>`).join('')}</select></div>
        <div class="field"><label>Aporte mensual (USD)</label><select id="simApm" onchange="setSim('apm', Number(this.value))">${g.aporte_mensual.map(a => `<option value="${a}" ${s.apm === a ? 'selected' : ''}>${n0(a)}</option>`).join('')}</select></div>
        <div class="field"><label>Horizonte (años)</label><select id="simH" onchange="setSim('h', Number(this.value))">${g.horizontes_anios.map(h => `<option value="${h}" ${s.h === h ? 'selected' : ''}>${h} años${horizonsDisponibles.includes(h) ? '' : ' (sin datos)'}</option>`).join('')}</select></div>
        <button class="btn sm ghost" onclick="setSim('h', 10);setSim('cartera','C')">Ejemplo: C · 10 años</button>
      </div>
      <div class="legend" style="margin-top:8px">Sin proyección para esta cartera/plazo cuando la serie histórica de sus componentes no cubre el horizonte: se informa como limitación, no se inventa.</div>
    </div>
    <div style="margin-top:14px">${body}</div>
    <div class="card neon" style="margin-top:14px">
      <div class="row" style="justify-content:space-between">
        <h3 style="margin:0">Monte Carlo local — cartera ${s.cartera} (${esc(car ? car.nombre : '')})</h3>
        <div class="controls">
          <div class="field"><label>Capital</label><input id="simPaths" type="number" min="500" max="5000" step="500" value="${s.mcPaths}" style="width:92px" title="Caminos"></div>
          <div class="field"><label>Semilla</label><input id="simSeed" type="number" value="${s.mcSeed}" style="width:92px"></div>
          <button class="btn sm primary" onclick="rerunMC()">↻ Recalcular MC</button>
        </div>
      </div>
      <div class="legend" style="margin-top:6px">Modelo educativo: retorno mensual normal i.i.d. con media derivada del retorno total anual estimado de la cartera (${pct(mc.retA)}) y volatilidad media ponderada (${pct(mc.volA)}) / √12; aportes al cierre de cada mes; sin correlaciones explícitas, sin impuestos, sin costos. Semilla ${mc.seed} (reproducible). No es una predicción.</div>
      ${mc ? `<div class="grid g5" style="margin-top:10px">
        <div class="card kpi"><div class="k-label">P5 (pesimista)</div><div class="k-val down">${usd(mc.p5)}</div><div class="k-sub">${mc.paths} caminos · ${mc.months} meses</div></div>
        <div class="card kpi"><div class="k-label">Mediana P50</div><div class="k-val">${usd(mc.p50)}</div><div class="k-sub">media ${usd(mc.mean)}</div></div>
        <div class="card kpi neon"><div class="k-label">P95 (optimista)</div><div class="k-val neon">${usd(mc.p95)}</div><div class="k-sub">P25 ${usd(mc.p25)} · P75 ${usd(mc.p75)}</div></div>
        <div class="card kpi"><div class="k-label">Prob. quedar bajo aportes</div><div class="k-val ${mc.probLoss > 25 ? 'red' : 'amber'}">${pct(mc.probLoss, 1)}</div><div class="k-sub">vs aportes totales ${usd(mc.totalContrib)}</div></div>
        <div class="card kpi"><div class="k-label">Ingreso bruto anual estimado</div><div class="k-val blue">${usd(mc.p50 * mc.yieldB / 100)}</div><div class="k-sub">mediana × yield ${pct(mc.yieldB)}</div></div>
      </div>
      <div class="grid g2" style="margin-top:10px">
        <div class="chart-box"><canvas id="mcFanChart"></canvas></div>
        <div class="chart-box"><canvas id="mcHistChart"></canvas></div>
      </div>` : '<div class="notice warn">Sin datos para Monte Carlo.</div>'}
    </div>`;
  if (resH && row) {
    mkChart('simGridChart', 'bar', { labels: g.capital_inicial.map(c => n0(c)), datasets: [{ label: 'Valor final (USD)', data: gridOpts, backgroundColor: 'rgba(66,245,141,.55)', borderColor: C.neon, borderWidth: 1, borderRadius: 4 }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ' Valor final: ' + usd(ctx.parsed.y) } } } });
    const hs = g.horizontes_anios; const curve = hs.map(h => { const r = car.resultados[String(h)] && car.resultados[String(h)][capKey] ? car.resultados[String(h)][capKey][apmKey] : null; return r ? r.valor_final : null; });
    mkChart('simCurveChart', 'line', { labels: hs.map(h => h + 'a'), datasets: [{ label: 'Valor final', data: curve, borderColor: C.neon, backgroundColor: 'rgba(66,245,141,.12)', fill: true, tension: .25, pointRadius: 4, spanGaps: false }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ' ' + (isNum(ctx.parsed.y) ? usd(ctx.parsed.y) : 'sin proyección') } } } });
  }
  if (mc) {
    mkChart('mcFanChart', 'line', { labels: mc.labels, datasets: [
      { label: 'P5', data: mc.curveP[0], borderColor: C.red, borderDash: [5, 4], pointRadius: 0, tension: .25 },
      { label: 'Mediana P50', data: mc.curveP[1], borderColor: C.neon, backgroundColor: 'rgba(66,245,141,.08)', fill: '+1', tension: .25, pointRadius: 0, borderWidth: 2 },
      { label: 'P95', data: mc.curveP[2], borderColor: C.blue, borderDash: [5, 4], pointRadius: 0, fill: '-1', backgroundColor: 'rgba(68,198,255,.07)', tension: .25 },
      { label: 'Aportes totales', data: mc.labels.map((_, k) => { const m = Number(String(mc.labels[k]).slice(1)) || 0; return state.sim.cap + state.sim.apm * m; }), borderColor: C.amber, borderDash: [2, 3], pointRadius: 0, borderWidth: 1.5 }
    ] }, { interaction: { mode: 'index', intersect: false }, plugins: { tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${usd(ctx.parsed.y)}` } } }, scales: { y: { ticks: { color: C.muted, font: { size: 10 }, callback: v => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) }, grid: { color: C.grid } } } });
    const labels = mc.histCenters.map(v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k' : Math.round(v));
    mkChart('mcHistChart', 'bar', { labels, datasets: [{ label: 'Frecuencia de caminos', data: mc.hist, backgroundColor: 'rgba(68,198,255,.55)', borderColor: C.blue, borderWidth: 1, borderRadius: 3 }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { title: ctx => 'Valor final ≈ ' + usd(mc.histCenters[ctx[0].dataIndex] || 0), label: ctx => ' ' + n0(ctx.parsed.y) + ' caminos' } } }, scales: { x: { ticks: { color: C.muted, font: { size: 9 }, maxRotation: 45 }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: C.muted, font: { size: 10 } }, grid: { color: C.grid } } } });
  }
}

/* =================== TAB 6: FISCALIDAD AR =================== */
function calcFiscal() {
  const cap = Number(($('#fisCap') || {}).value) || 0;
  const yb = Number(($('#fisBruto') || {}).value) || 0;
  const ret = Number(($('#fisRet') || {}).value) || 0;
  const ar = Number(($('#fisAr') || {}).value) || 0;
  const bruto = cap * yb / 100; const us = bruto * ret / 100; const netoUS = bruto - us; const arTax = netoUS * ar / 100; const netoFinal = netoUS - arTax;
  const o = $('#fisOut'); if (!o) return;
  const eff = bruto > 0 ? (bruto - netoFinal) / bruto * 100 : 0;
  o.innerHTML = `<div class="grid g5">
    <div class="card kpi"><div class="k-label">Dividendo bruto anual</div><div class="k-val">${usd(bruto)}</div><div class="k-sub">${pct(yb)} sobre ${usd(cap)}</div></div>
    <div class="card kpi"><div class="k-label">Retención EEUU (${fmt(ret, 0)}%)</div><div class="k-val down">−${usd(us)}</div><div class="k-sub">ordinarios · ROC no modelado</div></div>
    <div class="card kpi"><div class="k-label">Neto después de EEUU</div><div class="k-val neon">${usd(netoUS)}</div><div class="k-sub">lo que informa el yield neto</div></div>
    <div class="card kpi"><div class="k-label">Cargo AR estimado (${fmt(ar, 0)}%)</div><div class="k-val ${arTax > 0 ? 'amber' : ''}">−${usd(arTax)}</div><div class="k-sub">sobre neto, sin computar crédito</div></div>
    <div class="card kpi"><div class="k-label">Neto final estimado</div><div class="k-val blue">${usd(netoFinal)}</div><div class="k-sub">tasa efectiva total ${fmt(eff, 1)}%</div></div>
  </div>`;
}
function applyFisFilter() {
  const q = ((($('#fisQ') || {}).value) || '').trim().toLowerCase();
  $$('#fisTbody tr').forEach(tr => { tr.style.display = (!q || (tr.dataset.s || '').toLowerCase().includes(q)) ? '' : 'none'; });
}
function exportFiscalCSV() {
  downloadCSV('fiscalidad_estimada.csv', ['ticker', 'nombre', 'tipo', 'bingx', 'frecuencia', 'precio', 'yield_bruto_pct', 'retencion_eeuu_pct', 'yield_neto_us_pct', 'expense_ratio_pct', 'roc', 'nota'], state.inst.map(i => [i.ticker, i.nombre, i.tipo, i.disponibilidad_bingx, i.frecuencia, i.precio, i.dividend_yield_anual, (i.fiscalidad || {}).retencion_eeuu_pct ?? 30, i.rendimiento_neto, i.expense_ratio, i.roc == null ? 'no verificado' : i.roc, (i.rendimiento_neto_detalle || {}).nota || '']));
}
function renderFiscal(el) {
  const inst = state.inst;
  const top = inst.filter(i => isNum(i.dividend_yield_anual) && i.dividend_yield_anual <= 40 && i.disponibilidad_bingx === 'confirmed').sort((a, b) => (b.rendimiento_neto ?? 0) - (a.rendimiento_neto ?? 0)).slice(0, 15);
  el.innerHTML = `
    <div class="page-head"><div><h2>Fiscalidad para residentes en Argentina</h2><p>Separación explícita entre datos confirmados y supuestos. <b>No es asesoramiento fiscal</b>: verificá con un contador matriculado y con la documentación del broker (W-8BEN, 19a-19 del ETF, estructura del producto en BingX).</p></div>
      <div class="row"><a class="btn sm ghost" href="docs/TAX_AR.md" target="_blank">Leer docs/TAX_AR.md ↗</a><button class="btn sm" onclick="exportFiscalCSV()">⇩ Exportar CSV</button></div></div>
    <div class="grid g2">
      <div class="card neon"><h3>Retención EEUU y capas impositivas</h3>
        <div class="stat-list">
          <div class="li"><span>Dividendos ordinarios a no residentes (IRC §871)</span><span class="up">30% — confirmado</span></div>
          <div class="li"><span>Tratado fiscal Argentina–EEUU que reduzca retención</span><span class="down">No existe — confirmado</span></div>
          <div class="li"><span>W-8BEN</span><span>Obligatorio; evita backup withholding (24%) — confirmado</span></div>
          <div class="li"><span>Porción ROC (retorno de capital) en ETFs</span><span class="warn">No sujeta a retención al momento; verificar 19a-19</span></div>
          <div class="li"><span>Ganancias AR — dividendos de fuente extranjera</span><span class="warn">2ª categoría, escala progresiva; crédito por retención EEUU</span></div>
          <div class="li"><span>Bienes Personales — acciones/ETF del exterior</span><span class="warn">Declarar al cierre; mínimo y alícuotas a verificar 2026</span></div>
          <div class="li"><span>ARCA — bienes en el exterior</span><span class="warn">Informar en DDJJ anual</span></div>
          <div class="li"><span>BingX: acciones reales vs sintéticas/CFD</span><span class="down"> Pendiente crítico: si es sintético no hay derecho a dividendo</span></div>
        </div>
        <div class="notice warn" style="margin-top:10px">El ROC puede hacer que el yield bruto reportado por Yahoo sobreestime el dividendo ordinario gravado. Nuestro rendimiento neto asume 30% sobre <b>todo</b> el yield bruto (supuesto conservador), porque el ROC por instrumento no está verificado (dato <code>roc: null</code>).</div>
      </div>
      <div class="card neon"><h3>Calculadora ilustrativa de ingreso neto</h3>
        <div class="controls" style="margin-top:6px">
          <div class="field"><label>Capital (USD)</label><input id="fisCap" type="number" value="10000" min="0" step="500" oninput="calcFiscal()"></div>
          <div class="field"><label>Yield bruto %</label><input id="fisBruto" type="number" value="8" min="0" max="60" step="0.1" oninput="calcFiscal()"></div>
          <div class="field"><label>Retención EEUU %</label><input id="fisRet" type="number" value="30" min="0" max="40" step="1" oninput="calcFiscal()"></div>
          <div class="field"><label>Tasa marginal AR %</label><select id="fisAr" onchange="calcFiscal()"><option value="0">0% (sin Ganancias)</option><option value="5">5%</option><option value="10">10%</option><option value="15">15%</option><option value="20">20%</option><option value="25">25%</option><option value="30">30%</option><option value="35" selected>35%</option></select></div>
        </div>
        <div id="fisOut" style="margin-top:10px"></div>
        <p class="legend" style="margin-top:8px">Supuestos del cálculo: dividendo ordinario totalmente gravado en EEUU al tipo indicado; en Argentina se aplica la tasa marginal elegida sobre el neto percibido, <b>sin computar el crédito por retención extranjera</b> (escenario conservador para dimensionar el orden de magnitud). No incluye Bienes Personales, IIBB, conversión USD/USDC ni comisiones. Modificá los campos para ver tu escenario.</p>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card"><h3>Yield bruto vs neto (gráfico estático)</h3><img src="charts/09_yield_neto_vs_bruto.png" alt="Yield neto vs bruto" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
      <div class="card neon"><h3>Top 15 yield neto — disponibles BingX (bruto ≤ 40%, sin covered-call extremos)</h3><div class="chart-box"><canvas id="fiscalChart"></canvas></div></div>
    </div>
    <div class="card neon" style="margin-top:14px">
      <div class="row" style="justify-content:space-between"><h3 style="margin:0">Yield y retención asumida por instrumento (${inst.length})</h3><input id="fisQ" type="search" placeholder="Filtrar ticker / nombre / tipo…" oninput="applyFisFilter()" style="min-width:220px"></div>
      <div class="table-wrap" style="max-height:520px; margin-top:10px"><table class="tbl compact"><thead><tr><th>Ticker</th><th>Nombre</th><th>Tipo</th><th>Frec.</th><th>BingX</th><th class="num">Precio</th><th class="num">Bruto %</th><th class="num">Ret. EEUU %</th><th class="num">Neto US %</th><th class="num">Expense ratio %</th><th>ROC</th></tr></thead><tbody id="fisTbody">
      ${inst.slice().sort((a, b) => (b.rendimiento_neto ?? -1) - (a.rendimiento_neto ?? -1)).map(i => `<tr data-s="${esc((i.ticker + ' ' + i.nombre + ' ' + i.tipo + ' ' + i.sector).toLowerCase())}" onclick="openDrawer('${esc(i.ticker)}')"><td class="tk">${esc(i.ticker)}</td><td class="name small" title="${esc(i.nombre)}">${esc(i.nombre)}</td><td class="small">${esc(i.tipo || '—')}</td><td class="small">${esc(String(i.frecuencia || '').slice(0, 3))}</td><td>${badgeBingx(i.disponibilidad_bingx === 'confirmed')}</td><td class="num">${fmt(i.precio, 2)}</td><td class="num up">${pct(i.dividend_yield_anual)}</td><td class="num">${pct((i.fiscalidad || {}).retencion_eeuu_pct ?? 30, 0)}</td><td class="num">${pct(i.rendimiento_neto)}</td><td class="num">${pct(i.expense_ratio)}</td><td class="small ${i.roc == null ? 'warn' : ''}">${i.roc == null ? 'no verificado' : pct(i.roc)}</td></tr>`).join('')}
      </tbody></table></div>
    </div>`;
  calcFiscal();
  mkChart('fiscalChart', 'bar', { labels: top.map(i => i.ticker), datasets: [
    { label: 'Yield bruto %', data: top.map(i => i.dividend_yield_anual), backgroundColor: 'rgba(66,245,141,.28)', borderColor: C.neonDim, borderWidth: 1, borderRadius: 3 },
    { label: 'Yield neto US % (30% ret.)', data: top.map(i => i.rendimiento_neto), backgroundColor: 'rgba(68,198,255,.75)', borderColor: C.blue, borderWidth: 1, borderRadius: 3 }
  ] }, { scales: { x: { ticks: { color: C.muted, font: { size: 10 }, maxRotation: 45 }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: C.muted, font: { size: 10 }, callback: v => v + '%' }, grid: { color: C.grid } } } });
}

/* =================== TAB 7: OPTIMIZACIÓN =================== */
function setOptStrat(k) { state.opt.strat = k; renderTab('optimizacion'); }
const OPT_NAMES = { markowitz_max_sharpe: 'Max Sharpe', min_variance: 'Mínima varianza', risk_parity: 'Risk parity', cvar_95: 'Mín. CVaR 95%', equal_weight: 'Equiponderada', cartera_A: 'Cartera A', cartera_B: 'Cartera B', cartera_C: 'Cartera C', cartera_D: 'Cartera D', cartera_E: 'Cartera E', SPY: 'SPY (benchmark)' };
function renderOptimizacion(el) {
  const o = state.raw.optimization; const es = o.estrategias || {}; const keys = Object.keys(es); const sel = state.opt.strat;
  const est = es[sel] || {}; const pesos = (est.pesos || []).filter(p => p.peso_pct > 0).sort((a, b) => b.peso_pct - a.peso_pct);
  const mc = o.monte_carlo || {}; const mcr = mc.resultados || {}; const mcOk = Object.keys(mcr).filter(k => mcr[k] && mcr[k].status === 'ok');
  const wf = o.walk_forward || {}; const wfr = wf.resultados || {}; const wfKeys = Object.keys(wfr).filter(k => wfr[k] && wfr[k].status === 'ok');
  const corr = o.matriz_correlacion || { tickers: [], matriz: [] };
  const heat = (corr.tickers || []).map((t, r) => `<div class="heat-label">${esc(t)}</div>` + (corr.matriz[r] || []).map((v, c) => { const x = Number(v); const bg = x >= 0 ? `rgba(66,245,141,${Math.max(0.04, x * 0.42)})` : `rgba(255,59,92,${Math.max(0.04, Math.min(1, -x) * 0.42)})`; return `<div class="heat-cell" title="${esc(t)} vs ${esc(corr.tickers[c])}: ${fmt(x, 2)}" style="background:${bg}">${c === r ? '1' : fmt(x, 1).replace('0.', '.')}</div>`; }).join('')).join('');
  const corrCols = (corr.tickers || []).length + 1;
  el.innerHTML = `
    <div class="page-head"><div><h2>Optimización de cartera y Monte Carlo</h2><p>Universo de ${esc(o.metodologia.universo_optimizacion || '—')} activos disponibles en BingX. ${esc(o.metodologia.ventana_optimizacion || '')}. Retorno libre de riesgo: ${pct(o.rf_anual_pct)} (proxy SGOV). Herramientas cuantitativas educativas; los pesos son estimaciones in-sample y el walk-forward muestra su desempeño fuera de muestra.</p></div>
      <div class="row"><span class="badge b">rf ${pct(o.rf_anual_pct)}</span><span class="badge">máx. peso ${pct(o.metodologia.tope_por_instrumento_pct, 0)}</span></div></div>
    <div class="grid g2">
      <div class="card neon"><h3>Estrategias de optimización (${keys.length})</h3>
        <div class="table-wrap"><table class="tbl compact"><thead><tr><th>Estrategia</th><th class="num">N</th><th class="num">Ret. esperado %</th><th class="num">Vol %</th><th class="num">Sharpe</th><th class="num">CVaR 95% mens.</th><th class="num">HHI</th><th class="num">Máx. peso %</th></tr></thead><tbody>
        ${keys.map(k => { const e = es[k] || {}; return `<tr style="${k === sel ? 'background:rgba(68,198,255,.1)' : ''}" onclick="setOptStrat('${k}')" title="Ver pesos"><td><b>${esc(OPT_NAMES[k] || k)}</b></td><td class="num">${e.num_posiciones ?? '—'}</td><td class="num up">${fmt(e.retorno_esperado_anual_pct, 2)}</td><td class="num">${fmt(e.volatilidad_anual_pct, 2)}</td><td class="num">${fmt(e.sharpe_esperado, 2)}</td><td class="num down">${fmt(e.cvar_95_mensual_hist_pct, 2)}</td><td class="num">${fmt(e.concentracion_hhi, 3)}</td><td class="num">${fmt(e.max_peso_pct, 1)}</td></tr>`; }).join('')}
        </tbody></table></div>
        <p class="legend" style="margin-top:8px">Clic en una fila para ver sus pesos. Nota: volatilidades y retornos esperados son anualizados; el CVaR es mensual histórico. La frontera se calculó sobre la misma ventana de 36 meses.</p>
        <details class="acc"><summary>Limitaciones del modelo</summary><ul class="legend" style="margin:6px 0 0; padding-left:16px">${(o.metodologia.limitaciones || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
      </div>
      <div class="card neon"><h3>Pesos — ${esc(OPT_NAMES[sel] || sel)}</h3>
        <div class="chart-box"><canvas id="optWeightsChart"></canvas></div>
        <div class="legend">${pesos.map(p => `<span class="badge b" style="margin:2px">${esc(p.ticker)} ${fmt(p.peso_pct, 1)}%</span>`).join('')}</div>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card"><h3>Frontera eficiente</h3><div class="chart-box"><canvas id="optFrontierChart"></canvas></div><p class="legend">Eje X: volatilidad anualizada %; eje Y: retorno esperado anual %. Cada punto es una cartera de la frontera con tope de 15% por instrumento.</p></div>
      <div class="card"><h3>Monte Carlo bootstrap (${esc(mc.meta ? mc.meta.paths : '—')} caminos × ${esc(mc.meta ? mc.meta.meses_horizonte : '—')} meses sobre ${esc(mc.meta ? mc.meta.meses : '—')} meses históricos)</h3>
        <div class="chart-box"><canvas id="optMcChart"></canvas></div>
        <div class="table-wrap" style="margin-top:8px; max-height:240px"><table class="tbl compact"><thead><tr><th>Estrategia</th><th class="num">P5 USD</th><th class="num">P50 USD</th><th class="num">P95 USD</th><th class="num">CAGR P50 %</th><th class="num">Prob. pérdida</th><th class="num">Prob. agotada (4%)</th></tr></thead><tbody>
        ${Object.keys(mcr).map(k => { const r = mcr[k]; if (!r || r.status !== 'ok') return `<tr><td>${esc(OPT_NAMES[k] || k)}</td><td colspan="6" class="muted small">${esc(r ? 'Sin datos suficientes de historia para simular (no se imputa).' : '—')}</td></tr>`; const a = r.acumulacion_usd_10k || {}, c = r.cagr_anual_pct || {}, w = r.retiro_4pct_anual_usd_10k || {}; return `<tr><td>${esc(OPT_NAMES[k] || k)}</td><td class="num">${n0(a.p5)}</td><td class="num up">${n0(a.p50)}</td><td class="num">${n0(a.p95)}</td><td class="num">${fmt(c.p50, 2)}</td><td class="num">${pct((r.prob_pérdida_nominal ?? r['prob_pérdida_nominal'] ?? 0) * 100, 2)}</td><td class="num">${fmt(w.prob_agotada_pct, 2)}</td></tr>`; }).join('')}
        </tbody></table></div>
        <p class="legend" style="margin-top:6px">Acumulación de USD 10.000 a ${esc(mc.meta ? mc.meta.meses_horizonte : '—')} meses con bootstrap i.i.d. de retornos mensuales históricos; sin costos ni impuestos. Retiro 4% anual fijo sin ajuste por inflación.</p>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card neon"><h3>Walk-forward fuera de muestra (${esc(wf.rebalanceo || '—')}, ${esc(wf.meses_oos || (wf.fechas_oos || []).length)} meses OOS)</h3>
        <div class="chart-box"><canvas id="optWfChart"></canvas></div>
        <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Estrategia</th><th class="num">Meses</th><th class="num">Ret. acum. %</th><th class="num">Ret. anual. %</th><th class="num">Vol %</th><th class="num">Sharpe</th><th class="num">MaxDD %</th></tr></thead><tbody>
        ${wfKeys.map(k => { const r = wfr[k]; const bench = k === 'SPY'; return `<tr style="${bench ? 'background:rgba(68,198,255,.08)' : ''}"><td><b>${esc(OPT_NAMES[k] || k)}</b></td><td class="num">${r.meses_oos ?? '—'}</td><td class="num">${fmt(r.retorno_acumulado_pct, 2)}</td><td class="num ${bench ? 'info' : (r.retorno_anualizado_pct >= 0 ? 'up' : 'down')}">${fmt(r.retorno_anualizado_pct, 2)}</td><td class="num">${fmt(r.volatilidad_anual_pct, 2)}</td><td class="num">${fmt(r.sharpe, 2)}</td><td class="num down">${fmt(r.max_drawdown_pct, 2)}</td></tr>`; }).join('')}
        </tbody></table></div>
        <div class="notice warn" style="margin-top:10px"><b>Lectura honesta:</b> ${esc(wf.nota || '')} En esta muestra las estrategias optimizadas <b>no superaron a SPY</b>; el universo está sesgado a income/covered-call y la ventana incluye un mercado alcista de renta variable. No usar el Sharpe esperado in-sample como promesa.</div>
      </div>
      <div class="card"><h3>Últimos rebalanceos walk-forward</h3>
        <div class="table-wrap" style="max-height:280px"><table class="tbl compact"><thead><tr><th>Fecha</th><th class="num">Test (meses)</th><th>Pesos Max Sharpe</th></tr></thead><tbody>
        ${(wf.rebalances_recientes || []).map(r => `<tr><td class="mono small">${esc(r.fecha)}</td><td class="num">${r.test_meses ?? '—'}</td><td class="small">${(r.pesos_maxsharpe || []).map(p => `<span class="badge b" style="margin:1px">${esc(p.ticker)} ${fmt(p.peso_pct, 1)}%</span>`).join('')}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">—</td></tr>'}
        </tbody></table></div>
        <h3 style="margin-top:14px">Matriz de correlación (${(corr.tickers || []).length}×${(corr.tickers || []).length})</h3>
        <div class="heat-wrap" style="max-height:380px"><div class="heat-grid" style="grid-template-columns:auto repeat(${(corr.tickers || []).length}, 20px)">${heat}</div></div>
        <div class="heat-scale"><span class="down">−1</span><div class="heat-grad"></div><span class="up">+1</span><span class="muted">verde = correlación positiva · rojo = negativa (pasá el mouse para ver el valor)</span></div>
      </div>
    </div>
    <div class="grid g3" style="margin-top:14px">
      <div class="card"><h3>Frontera (estático)</h3><img src="charts/05_frontera_eficiente.png" alt="Frontera eficiente" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
      <div class="card"><h3>Correlaciones (estático)</h3><img src="charts/04_matriz_correlacion.png" alt="Matriz de correlación" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
      <div class="card"><h3>Monte Carlo (estático)</h3><img src="charts/11_monte_carlo.png" alt="Monte Carlo" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>
    </div>`;
  if (pesos.length) mkChart('optWeightsChart', 'bar', { labels: pesos.map(p => p.ticker), datasets: [{ label: 'Peso %', data: pesos.map(p => p.peso_pct), backgroundColor: pesos.map((_, k) => k < 3 ? 'rgba(66,245,141,.85)' : 'rgba(66,245,141,.4)'), borderColor: C.neon, borderWidth: 1, borderRadius: 3 }] }, { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ' ' + fmt(ctx.parsed.x, 2) + '%' } } }, scales: { x: { beginAtZero: true, ticks: { color: C.muted, font: { size: 10 }, callback: v => v + '%' }, grid: { color: C.grid } }, y: { ticks: { color: '#d9ece3', font: { family: 'monospace', size: 10 } }, grid: { display: false } } } });
  const fr = (o.frontera_eficiente || []).slice().sort((a, b) => a.volatilidad_pct - b.volatilidad_pct);
  mkChart('optFrontierChart', 'line', { labels: fr.map(p => fmt(p.volatilidad_pct, 2)), datasets: [{ label: 'Retorno objetivo %', data: fr.map(p => p.retorno_objetivo_pct), borderColor: C.neon, backgroundColor: 'rgba(66,245,141,.12)', fill: true, tension: .25, pointRadius: 3, pointBackgroundColor: C.neon, borderWidth: 2 }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { title: ctx => 'Volatilidad ' + ctx[0].label + '%', label: ctx => ' Retorno ' + fmt(ctx.parsed.y, 2) + '%' } } }, scales: { x: { title: { display: true, text: 'Volatilidad anual %', color: C.muted, font: { size: 10 } }, ticks: { color: C.muted, font: { size: 9 } }, grid: { color: C.grid } }, y: { title: { display: true, text: 'Retorno esperado anual %', color: C.muted, font: { size: 10 } }, ticks: { color: C.muted, font: { size: 10 }, callback: v => v + '%' }, grid: { color: C.grid } } } });
  mkChart('optMcChart', 'bar', { labels: mcOk.map(k => OPT_NAMES[k] || k), datasets: [
    { label: 'P5', data: mcOk.map(k => (mcr[k].acumulacion_usd_10k || {}).p5), backgroundColor: 'rgba(255,59,92,.55)', borderColor: C.red, borderWidth: 1 },
    { label: 'P50', data: mcOk.map(k => (mcr[k].acumulacion_usd_10k || {}).p50), backgroundColor: 'rgba(66,245,141,.75)', borderColor: C.neon, borderWidth: 1 },
    { label: 'P95', data: mcOk.map(k => (mcr[k].acumulacion_usd_10k || {}).p95), backgroundColor: 'rgba(68,198,255,.6)', borderColor: C.blue, borderWidth: 1 }
  ] }, { plugins: { tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${usd(ctx.parsed.y)}` } } }, scales: { x: { ticks: { color: C.muted, font: { size: 9 }, maxRotation: 40 }, grid: { display: false } }, y: { ticks: { color: C.muted, font: { size: 10 }, callback: v => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) }, grid: { color: C.grid } } } });
  mkChart('optWfChart', 'bar', { labels: wfKeys.map(k => OPT_NAMES[k] || k), datasets: [{ label: 'Retorno anualizado OOS %', data: wfKeys.map(k => wfr[k].retorno_anualizado_pct), backgroundColor: wfKeys.map(k => k === 'SPY' ? 'rgba(68,198,255,.75)' : 'rgba(66,245,141,.55)'), borderColor: wfKeys.map(k => k === 'SPY' ? C.blue : C.neon), borderWidth: 1, borderRadius: 4 }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ' ' + fmt(ctx.parsed.y, 2) + '% anualizado' } } }, scales: { x: { ticks: { color: C.muted, font: { size: 9 }, maxRotation: 30 }, grid: { display: false } }, y: { ticks: { color: C.muted, font: { size: 10 }, callback: v => v + '%' }, grid: { color: C.grid } } } });
}

/* =================== TAB 8: BACKTEST =================== */
function setBtWin(w) { state.bt.win = w; renderTab('backtest'); }
function setBtStrat(k) { state.bt.strat = k; renderTab('backtest'); }
function renderBacktest(el) {
  const b = state.raw.backtest; const es = b.estrategias || {}; const bm = b.benchmarks || {}; const w = state.bt.win;
  const all = [...Object.keys(es).map(k => ({ key: k, ...es[k], bench: false })), ...Object.keys(bm).map(k => ({ key: k, ...bm[k], bench: true }))];
  const okRows = all.filter(r => r.ventanas && r.ventanas[w] && r.ventanas[w].status === 'ok');
  const sel = es[state.bt.strat] ? state.bt.strat : Object.keys(es)[0];
  const wins = ['1a', '3a', '5a', '10a'];
  const wr = (sel && es[sel] ? es[sel].ventanas : {}) || {};
  const wrOk = wins.filter(x => wr[x] && wr[x].status === 'ok');
  el.innerHTML = `
    <div class="page-head"><div><h2>Backtest histórico</h2><p>Retornos mensuales totales (precios ajustados por dividendos y splits; rebalanceo mensual a pesos objetivo) hasta ${esc(b.hasta || '—')}. Sin costos de transacción ni impuestos. ${esc((b.metodologia && b.metodologia.retiros) || '')}</p></div>
      <div class="pill-row">${wins.map(x => `<span class="pill ${w === x ? 'active' : ''}" onclick="setBtWin('${x}')">${x}</span>`).join('')}</div></div>
    <div class="card neon">
      <h3>Ventana ${w} — retorno anualizado (CAGR %) de carteras vs benchmarks</h3>
      <div class="chart-box"><canvas id="btChart"></canvas></div>
      <div class="table-wrap" style="max-height:460px; margin-top:10px"><table class="tbl compact"><thead><tr><th>Estrategia</th><th class="num">Meses</th><th class="num">Ret. total %</th><th class="num">CAGR %</th><th class="num">Vol %</th><th class="num">Sharpe</th><th class="num">Sortino</th><th class="num">MaxDD %</th><th class="num">Cobertura %</th><th>Tipo</th></tr></thead><tbody>
      ${all.map(r => { const v = (r.ventanas || {})[w]; if (!v) return ''; if (v.status !== 'ok') return `<tr><td><b>${esc(r.titulo || r.key)}</b></td><td colspan="9" class="muted small">Historia insuficiente (${esc(v.status)}; cobertura de pesos ${pct(v.cobertura_pesos_pct, 1)}, ${esc(v.desde || '')} → ${esc(v.hasta || '')}). No se reporta retorno.</td></tr>`; return `<tr style="${r.bench ? 'background:rgba(68,198,255,.08)' : ''}"><td><b>${esc(r.titulo || r.key)}</b></td><td class="num">${v.meses ?? '—'}</td><td class="num">${fmt(v.retorno_total_pct, 2)}</td><td class="num ${v.cagr_pct >= 0 ? 'up' : 'down'}">${fmt(v.cagr_pct, 2)}</td><td class="num">${fmt(v.volatilidad_anual_pct, 2)}</td><td class="num">${fmt(v.sharpe, 2)}</td><td class="num">${fmt(v.sortino, 2)}</td><td class="num down">${fmt(v.max_drawdown_pct, 2)}</td><td class="num">${fmt(v.cobertura_pesos_pct, 1)}</td><td>${r.bench ? '<span class="badge b">benchmark</span>' : '<span class="badge g">cartera</span>'}</td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="legend" style="margin-top:8px">${esc((b.metodologia && b.metodologia.cobertura) || '')} · ${esc((b.metodologia && b.metodologia.retornos) || '')}</p>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="card neon"><h3>Retiro 4% anual vs reinversión total — ${esc(es[sel] ? es[sel].titulo : sel)}</h3>
        <div class="controls"><div class="field"><label>Estrategia</label><select onchange="setBtStrat(this.value)">${Object.keys(es).map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(es[k].titulo || k)}</option>`).join('')}</select></div></div>
        <div class="chart-box" style="margin-top:8px"><canvas id="btRetiroChart"></canvas></div>
        <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Ventana</th><th class="num">Retiro mensual</th><th class="num">Ingreso pagado</th><th class="num">Terminal con retiro</th><th class="num">Terminal reinvirtiendo</th><th class="num">Mínimo con retiro</th><th>¿Agotado?</th></tr></thead><tbody>
        ${wrOk.map(x => { const v = wr[x], r = v.retiros || {}; return `<tr><td class="mono">${x}</td><td class="num">${usd(r.retiro_mensual_usd, 2)}</td><td class="num">${usd(r.ingreso_pagado_usd)}</td><td class="num">${usd(r.terminal_con_retiro_usd)}</td><td class="num up">${usd(r.terminal_reinvertido_usd)}</td><td class="num">${usd(r.minimo_con_retiro_usd)}</td><td>${r.agotado ? '<span class="badge r">sí</span>' : '<span class="badge g">no</span>'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="muted">Sin ventanas con datos completos.</td></tr>'}
        </tbody></table></div>
        <p class="legend" style="margin-top:6px">Sobre USD 10.000 iniciales; retiro fijo de 4% anual (USD 33,33/mes) sin ajuste por inflación ni impuestos. El "terminal reinvirtiendo" reinvierte las distribuciones (retorno total).</p>
      </div>
      <div class="card"><h3>Gráficos estáticos del backtest</h3>
        <div class="grid g2" style="gap:8px">
          <div><img src="charts/08_retiros_vs_reinversion.png" alt="Retiros vs reinversión" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"><div class="legend center">Retiros vs reinversión</div></div>
          <div><img src="charts/02_riesgo_rendimiento.png" alt="Riesgo vs rendimiento" style="width:100%; border-radius:8px; border:1px solid var(--line2)" loading="lazy"><div class="legend center">Riesgo vs rendimiento</div></div>
        </div>
        <div class="notice warn" style="margin-top:10px"><b>Límites:</b> los backtests asumen pesos actuales aplicados hacia atrás (look-back con la composición de hoy), rebalanceo mensual perfecto y cero costos. La cartera E y activos covered-call nuevos no tienen 5/10 años de serie: se muestran como historia insuficiente, no se rellenan.</div>
      </div>
    </div>`;
  mkChart('btChart', 'bar', { labels: okRows.map(r => r.titulo || r.key), datasets: [{ label: `CAGR ${w} %`, data: okRows.map(r => r.ventanas[w].cagr_pct), backgroundColor: okRows.map(r => r.bench ? 'rgba(68,198,255,.75)' : 'rgba(66,245,141,.55)'), borderColor: okRows.map(r => r.bench ? C.blue : C.neon), borderWidth: 1, borderRadius: 4 }] }, { plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ' CAGR: ' + fmt(ctx.parsed.y, 2) + '% · vol ' + fmt(okRows[ctx.dataIndex].ventanas[w].volatilidad_anual_pct, 2) + '%' } } }, scales: { x: { ticks: { color: C.muted, font: { size: 9 }, maxRotation: 35 }, grid: { display: false } }, y: { ticks: { color: C.muted, font: { size: 10 }, callback: v => v + '%' }, grid: { color: C.grid } } } });
  mkChart('btRetiroChart', 'bar', { labels: wrOk, datasets: [
    { label: 'Terminal con retiro 4%', data: wrOk.map(x => wr[x].retiros.terminal_con_retiro_usd), backgroundColor: 'rgba(255,59,92,.55)', borderColor: C.red, borderWidth: 1, borderRadius: 3 },
    { label: 'Terminal reinvirtiendo', data: wrOk.map(x => wr[x].retiros.terminal_reinvertido_usd), backgroundColor: 'rgba(66,245,141,.6)', borderColor: C.neon, borderWidth: 1, borderRadius: 3 }
  ] }, { plugins: { tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${usd(ctx.parsed.y)}` } } }, scales: { x: { ticks: { color: C.muted, font: { size: 10 } }, grid: { display: false } }, y: { ticks: { color: C.muted, font: { size: 10 }, callback: v => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v) }, grid: { color: C.grid } } } });
}

/* =================== TAB 9: COMPARAR =================== */
function cmpToggle(tk) {
  const c = state.cmp; if (c.includes(tk)) state.cmp = c.filter(x => x !== tk); else { if (c.length >= 4) { toast('Máximo 4 instrumentos para comparar'); return; } state.cmp.push(tk); }
  renderTab('comparar');
}
function cmpClear() { state.cmp = []; renderTab('comparar'); }
const CMP_METRICS = [
  ['Precio (USD)', i => i.precio, v => usd(v, 2)], ['Frecuencia', i => i.frecuencia, v => esc(v || '—')],
  ['BingX', i => i.disponibilidad_bingx === 'confirmed', v => v ? '<span class="badge g">disponible</span>' : '<span class="badge r">no listado</span>'],
  ['Yield bruto %', i => i.dividend_yield_anual, v => pct(v)], ['Yield neto US %', i => i.rendimiento_neto, v => pct(v)],
  ['MDQS', i => i.mdqs, v => scoreBadge(v)], ['Volatilidad anual %', i => i.volatilidad, v => pct(v, 1)],
  ['Max drawdown %', i => i.max_drawdown, v => pct(v, 1)], ['Retorno total 1a %', i => i.retornos && i.retornos['1a'], v => signedPct(v)],
  ['Retorno total 3a % anual.', i => i.retornos && i.retornos['3a'], v => signedPct(v)], ['Retorno total 5a % anual.', i => i.retornos && i.retornos['5a'], v => signedPct(v)],
  ['Retorno total 10a % anual.', i => i.retornos && i.retornos['10a'], v => signedPct(v)], ['Retorno anual usado %', i => i.retorno_total, v => `${pct(v)} · ${'—'}`],
  ['Sharpe', i => i.sharpe, v => fmt(v, 2)], ['Sortino', i => i.sortino, v => fmt(v, 2)],
  ['Crecimiento dividendo 3a %', i => i.crecimiento_dividendo_3a, v => pct(v)], ['Crecimiento dividendo 5a %', i => i.crecimiento_dividendo_5a, v => pct(v)],
  ['Cortes anuales 5a', i => i.cortes_anuales_5a, v => isNum(v) ? String(v) : '—'], ['Expense ratio %', i => i.expense_ratio, v => pct(v)],
  ['ADV (USD MM)', i => i.adv_usd_millones, v => isNum(v) ? fmt(v, 1) : '—'], ['Payout ratio', i => i.payout_ratio, v => fmt(v, 2)],
  ['Próximo ex-dividendo', i => i.proximo_ex_dividendo && i.proximo_ex_dividendo.fecha, v => v ? fechaCorta(v) : '—'],
  ['Último dividendo', i => i.ultimo_dividendo && i.ultimo_dividendo.monto, v => usd(v, 4)], ['Meses con pago (últ. 60)', i => i.meses_con_pago_ultimos_60, v => isNum(v) ? String(v) : '—']
];
const MDQ_LABELS = [['sostenibilidad', 'Sostenibilidad'], ['estabilidad', 'Estabilidad'], ['retorno_total', 'Retorno total'], ['consistencia', 'Consistencia'], ['rendimiento_neto', 'Rend. neto'], ['volatilidad_drawdown', 'Vol / DD'], ['liquidez_costos', 'Liquidez / costos']];
function renderComparar(el) {
  const sel = state.cmp.map(t => state.byTk[t]).filter(Boolean);
  const sorted = state.inst.slice().sort((a, b) => (b.mdqs ?? -1) - (a.mdqs ?? -1));
  const colors = [C.neon, C.blue, C.amber, C.purple];
  el.innerHTML = `
    <div class="page-head"><div><h2>Comparar instrumentos</h2><p>Elegí entre 2 y 4 instrumentos (clic en las fichas) para comparar métricas lado a lado. Los componentes MDQS sin dato se muestran como 0 solo a efectos gráficos del radar.</p></div>
      <div class="row"><button class="btn sm ghost" onclick="cmpClear()">Limpiar selección</button></div></div>
    <div class="card neon">
      <h3>Elegir instrumentos (${sel.length}/4 seleccionados)</h3>
      <div class="pill-row" style="max-height:150px; overflow:auto; margin-top:8px; padding:2px">${sorted.map(i => `<span class="pill ${state.cmp.includes(i.ticker) ? 'active' : ''}" onclick="cmpToggle('${esc(i.ticker)}')">${esc(i.ticker)} <span style="opacity:.7">${fmt(i.mdqs, 0)}</span></span>`).join('')}</div>
    </div>
    ${sel.length ? `
    <div class="card neon" style="margin-top:14px">
      <div class="table-wrap"><table class="tbl compact"><thead><tr><th>Métrica</th>${sel.map((i, k) => `<th class="num" style="color:${colors[k]}">${esc(i.ticker)} <button class="btn sm ghost" style="padding:1px 5px" onclick="cmpToggle('${esc(i.ticker)}')">✕</button></th>`).join('')}</tr></thead><tbody>
      ${CMP_METRICS.map(([lab, fn, fm]) => `<tr><td class="muted">${lab}</td>${sel.map(i => `<td class="num">${fm(fn(i))}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
      <div class="grid g2" style="margin-top:14px">
        <div><h4>Radar de componentes MDQS</h4><div class="chart-box"><canvas id="cmpRadar"></canvas></div></div>
        <div><h4>Yield bruto vs neto</h4><div class="chart-box"><canvas id="cmpYield"></canvas></div></div>
      </div>
      <div class="legend" style="margin-top:8px">${sel.map(i => `<b>${esc(i.ticker)}</b>: ${esc(i.nombre)} — ${esc(i.tipo)} · ${esc(i.sector)}`).join('<br>')}</div>
    </div>` : '<div class="notice" style="margin-top:14px">Seleccioná al menos un instrumento para comenzar la comparación. Con 2–4 se ve el radar y el gráfico de yields.</div>'}
    <div class="card" style="margin-top:14px"><h3>Gráfico estático riesgo vs rendimiento</h3><img src="charts/02_riesgo_rendimiento.png" alt="Riesgo vs rendimiento" style="width:100%; max-width:820px; border-radius:8px; border:1px solid var(--line2)" loading="lazy"></div>`;
  if (sel.length) {
    mkChart('cmpRadar', 'radar', { labels: MDQ_LABELS.map(x => x[1]), datasets: sel.map((i, k) => ({ label: i.ticker, data: MDQ_LABELS.map(([key]) => { const c = i.mdqs_detalle && i.mdqs_detalle.components ? i.mdqs_detalle.components[key] : null; return isNum(c) ? Number(c) : 0; }), borderColor: colors[k], backgroundColor: colors[k] + '22', borderWidth: 2, pointBackgroundColor: colors[k], pointRadius: 2 })) },
      { scales: { r: { min: 0, max: 100, angleLines: { color: 'rgba(255,255,255,.1)' }, grid: { color: 'rgba(255,255,255,.1)' }, pointLabels: { color: '#cfe2da', font: { size: 10 } }, ticks: { color: C.muted, backdropColor: 'transparent', stepSize: 25, font: { size: 8 } } } } });
    mkChart('cmpYield', 'bar', { labels: sel.map(i => i.ticker), datasets: [
      { label: 'Yield bruto %', data: sel.map(i => i.dividend_yield_anual), backgroundColor: 'rgba(66,245,141,.3)', borderColor: C.neon, borderWidth: 1, borderRadius: 3 },
      { label: 'Yield neto US %', data: sel.map(i => i.rendimiento_neto), backgroundColor: 'rgba(68,198,255,.75)', borderColor: C.blue, borderWidth: 1, borderRadius: 3 }
    ] }, { scales: { x: { ticks: { color: C.muted }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: C.muted, callback: v => v + '%' }, grid: { color: C.grid } } } });
  }
}

/* =================== TAB 10: ALERTAS =================== */
const ALERT_TYPES = {
  precio_ge: { label: 'Precio ≥', unit: 'USD', eval: (i, v) => ({ ok: isNum(i.precio) && i.precio >= v, cur: i.precio, txt: 'Precio actual ' + usd(i.precio, 2) + ' ≥ ' + usd(v, 2) }) },
  precio_le: { label: 'Precio ≤', unit: 'USD', eval: (i, v) => ({ ok: isNum(i.precio) && i.precio <= v, cur: i.precio, txt: 'Precio actual ' + usd(i.precio, 2) + ' ≤ ' + usd(v, 2) }) },
  mdqs_ge: { label: 'MDQS ≥', unit: 'pts', eval: (i, v) => ({ ok: isNum(i.mdqs) && i.mdqs >= v, cur: i.mdqs, txt: 'MDQS actual ' + fmt(i.mdqs, 1) + ' ≥ ' + fmt(v, 1) }) },
  yield_ge: { label: 'Yield bruto ≥', unit: '%', eval: (i, v) => ({ ok: isNum(i.dividend_yield_anual) && i.dividend_yield_anual >= v, cur: i.dividend_yield_anual, txt: 'Yield bruto actual ' + pct(i.dividend_yield_anual) + ' ≥ ' + pct(v) }) },
  exdiv_le: { label: 'Ex-dividendo en ≤', unit: 'días', eval: (i, v) => { const ex = i.proximo_ex_dividendo && i.proximo_ex_dividendo.fecha; const d = ex ? daysFromToday(ex) : null; return { ok: d !== null && d >= 0 && d <= v, cur: d, txt: ex ? ('Próximo ex-dividendo ' + fechaCorta(ex) + (d === null ? '' : ' (en ' + d + ' días)')) : 'Sin fecha ex-dividendo informada' }; } }
};
function evalAlert(a) {
  const i = state.byTk[a.ticker]; const t = ALERT_TYPES[a.type];
  if (!i || !t) return { triggered: false, txt: 'Instrumento o condición no encontrada' };
  const r = t.eval(i, Number(a.value));
  return { triggered: !!r.ok, txt: r.txt };
}
function addAlert() {
  const tk = ($('#alTicker') || {}).value; const type = ($('#alType') || {}).value; const val = Number(($('#alValue') || {}).value); const note = (($('#alNote') || {}).value || '').trim();
  if (!tk || !ALERT_TYPES[type] || !isFinite(val)) { toast('Completá instrumento, condición y umbral numérico'); return; }
  state.alerts.push({ id: Date.now() + '_' + Math.random().toString(36).slice(2, 7), ticker: tk, type, value: val, note, created: new Date().toISOString() });
  lsSet('bxi_alerts_v1', state.alerts); updateBell(); renderTab('alertas'); toast('Alerta guardada para ' + tk);
}
function addAlertFromDrawer(tk) {
  closeDrawer(); showTab('alertas');
  const sel = $('#alTicker'); if (sel) sel.value = tk;
  const v = $('#alValue'); if (v) v.focus();
}
function delAlert(id) { state.alerts = state.alerts.filter(a => a.id !== id); lsSet('bxi_alerts_v1', state.alerts); updateBell(); renderTab('alertas'); }
function clearAlerts() { if (!state.alerts.length) return; state.alerts = []; lsSet('bxi_alerts_v1', state.alerts); updateBell(); renderTab('alertas'); toast('Alertas eliminadas'); }
function exportAlertsCSV() {
  if (!state.alerts.length) { toast('No hay alertas para exportar'); return; }
  downloadCSV('alertas_bingx.csv', ['id', 'ticker', 'condicion', 'umbral', 'nota', 'creada', 'estado_actual', 'disparada'], state.alerts.map(a => { const ev = evalAlert(a); return [a.id, a.ticker, a.type, a.value, a.note || '', a.created, ev.txt, ev.triggered ? 'si' : 'no']; }));
}
function renderAlertas(el) {
  const opts = state.inst.slice().sort((a, b) => (b.mdqs ?? -1) - (a.mdqs ?? -1)).map(i => `<option value="${esc(i.ticker)}">${esc(i.ticker)} — ${esc(i.nombre)}</option>`).join('');
  const evals = state.alerts.map(a => ({ a, ev: evalAlert(a) }));
  const trig = evals.filter(x => x.ev.triggered).length;
  el.innerHTML = `
    <div class="page-head"><div><h2>Alertas locales</h2><p>Las alertas se guardan en <code>localStorage</code> de este navegador y se evalúan cada vez que abrís el dashboard o volvés a esta pestaña. No son notificaciones push en segundo plano: para automatización diaria real, ver <code>docs/AUTOMATION.md</code> y el script <code>scripts/daily_update.ps1</code>.</p></div>
      <div class="row"><span class="badge ${trig ? 'a' : ''}">${trig} disparadas</span><span class="badge">${state.alerts.length} activas</span></div></div>
    <div class="grid g2">
      <div class="card neon"><h3>Nueva alerta</h3>
        <div class="controls" style="margin-top:6px">
          <div class="field" style="min-width:240px; flex:1"><label>Instrumento</label><select id="alTicker">${opts}</select></div>
          <div class="field"><label>Condición</label><select id="alType">${Object.keys(ALERT_TYPES).map(k => `<option value="${k}">${esc(ALERT_TYPES[k].label)}</option>`).join('')}</select></div>
          <div class="field"><label>Umbral</label><input id="alValue" type="number" step="0.01" value="5" style="width:110px"></div>
          <div class="field" style="flex:1; min-width:150px"><label>Nota (opcional)</label><input id="alNote" type="text" placeholder="ej: revisar antes de comprar"></div>
          <button class="btn primary" onclick="addAlert()">+ Agregar alerta</button>
        </div>
        <p class="legend" style="margin-top:8px">Condiciones disponibles: precio ≥ umbral, precio ≤ umbral, MDQS ≥ umbral, yield bruto ≥ umbral (%) y ex-dividendo dentro de ≤ N días. El umbral para "Ex-dividendo en ≤" se expresa en días (el valor por defecto 5 = próximos 5 días). Se evalúan contra los datos del último pipeline (no son cotizaciones en vivo).</p>
        <div class="row" style="margin-top:10px"><button class="btn sm" onclick="exportAlertsCSV()">⇩ Exportar CSV</button><button class="btn sm ghost" onclick="clearAlerts()">Eliminar todas</button><button class="btn sm ghost" onclick="renderTab('alertas')">↻ Reevaluar ahora</button></div>
      </div>
      <div class="card"><h3>Estado de los datos usados</h3>
        <div class="stat-list">
          <div class="li"><span>Corte de datos</span><span>${esc((state.raw.instruments.generated_at || '').slice(0, 10))}</span></div>
          <div class="li"><span>Precios</span><span>Yahoo Finance (cierre)</span></div>
          <div class="li"><span>Próximo ex-dividendo</span><span>Yahoo quoteSummary (puede venir estimado)</span></div>
          <div class="li"><span>Frecuencia de actualización</span><span>manual / tarea programada local</span></div>
          <div class="li"><span>Persistencia</span><span>localStorage (solo este navegador)</span></div>
        </div>
        <div class="notice warn" style="margin-top:10px">Para alertas en Telegram o email con ejecución diaria, usá la sección de automatización documentada en <code>docs/AUTOMATION.md</code>; este dashboard no envía mensajes por sí solo.</div>
      </div>
    </div>
    <div class="card neon" style="margin-top:14px">
      <h3>Alertas configuradas (${state.alerts.length})</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Estado</th><th>Ticker</th><th>Condición</th><th class="num">Umbral</th><th>Evaluación actual</th><th>Nota</th><th>Creada</th><th></th></tr></thead><tbody>
      ${evals.length ? evals.map(({ a, ev }) => `<tr><td>${ev.triggered ? '<span class="badge g">DISPARADA</span>' : '<span class="badge">pendiente</span>'}</td><td class="tk" style="cursor:pointer" onclick="openDrawer('${esc(a.ticker)}')">${esc(a.ticker)}</td><td>${esc((ALERT_TYPES[a.type] || {}).label || a.type)}</td><td class="num">${fmt(a.value, 2)} ${esc((ALERT_TYPES[a.type] || {}).unit || '')}</td><td class="small">${esc(ev.txt)}</td><td class="small">${esc(a.note || '')}</td><td class="mono xsmall">${esc((a.created || '').slice(0, 10))}</td><td><button class="btn sm ghost" onclick="delAlert('${esc(a.id)}')">✕</button></td></tr>`).join('') : '<tr><td colspan="8" class="center muted" style="padding:18px">Todavía no configuraste alertas. Creá una arriba o desde el detalle de cualquier instrumento.</td></tr>'}
      </tbody></table></div>
    </div>`;
}

/* =================== Institutional Intelligence · CL-GIE (Módulo 32) =================== */
/* Todo sale de dashboard/public/data/cl_gie/intelligence.json generado por
   `python -m src.cl_gie.run`. Si una sección está pendiente se declara como tal:
   no se muestran valores simulados. */
const INTEL_STATUS = {
  ok: ['g', 'OK'], partial: ['a', 'parcial'], cache: ['b', 'caché'], rate_limited: ['a', 'rate limit 429'],
  error: ['r', 'error'], offline_sin_cache: ['a', 'sin caché'],
  activo: ['g', 'activo'], activo_parcial: ['b', 'activo parcial'], pendiente: ['a', 'pendiente'],
  operativo_parcial: ['b', 'operativo parcial'], implementada: ['g', 'implementada'],
  sin_datos: ['a', 'sin datos'], parcial: ['a', 'parcial'],
};
const INTEL_KIND = { filing: 'Filing SEC', preprint: 'Preprint', paper: 'Paper', news: 'Noticia' };

function intelBadge(st) { const x = INTEL_STATUS[st] || ['', st || '—']; return `<span class="badge ${x[0]}">${esc(x[1])}</span>`; }
function intelNarrName(d, id) { const n = (d.narratives || []).find(x => x.id === id); return n ? n.nombre : id; }
function fmtBig(v) {
  if (!isNum(v)) return '—';
  const n = Number(v), a = Math.abs(n);
  if (a >= 1e12) return 'US$ ' + (n / 1e12).toFixed(2) + ' billones';
  if (a >= 1e9) return 'US$ ' + (n / 1e9).toFixed(1) + ' mil M';
  return usd(n, 0);
}

function setIntelSection(id) {
  const d = state.intel.data; if (!d || !(d.sections || []).some(s => s.id === id)) return;
  state.intel.section = id; renderTab('intelligence');
}
function setIntelFilter(k, v) {
  if (!['src', 'narr', 'kind'].includes(k)) return;
  state.intel[k] = v; state.intel.limit = 60; renderTab('intelligence');
}
function intelSearch(v) { state.intel.q = String(v || '').trim(); state.intel.limit = 60; renderTab('intelligence'); }
function intelMore() { state.intel.limit += 60; renderTab('intelligence'); }
function intelRetry() { state.intel.data = null; state.intel.error = null; renderTab('intelligence'); }

async function renderIntelligence(el) {
  const st = state.intel; if (!st) return;
  if (!st.data && !st.error) {
    if (st.loading) return;
    st.loading = true;
    el.innerHTML = `<div class="loader"><div class="spinner"></div><div>CARGANDO CL-GIE · INSTITUTIONAL INTELLIGENCE…</div></div>`;
    try {
      const r = await fetch('data/cl_gie/intelligence.json', { cache: 'no-store' });
      if (!r.ok) throw new Error('HTTP ' + r.status + ' en data/cl_gie/intelligence.json');
      st.data = await r.json();
      st.error = null;
    } catch (e) {
      st.error = e && e.message ? e.message : String(e);
    } finally {
      st.loading = false;
    }
    if (state.activeTab !== 'intelligence') return;
  }
  if (st.error) {
    el.innerHTML = `<div class="page-head"><div><h2>◇ Institutional Intelligence · CL-GIE</h2><p>Módulo 32 — CL Global Intelligence Engine.</p></div></div>
      <div class="notice risk"><b>No se pudo cargar CL-GIE.</b> ${esc(st.error)}<br><br>
      Generá el export con <code>python -m src.cl_gie.run</code> desde la raíz del proyecto y serví el dashboard por HTTP
      (<code>python -m http.server 8787 --bind 127.0.0.1 --directory dashboard/public</code>).<br><br>
      <button class="btn sm" onclick="intelRetry()">↻ Reintentar</button></div>`;
    return;
  }
  intelPaint(el);
}

function intelPaint(el) {
  const d = state.intel.data, st = state.intel, m = d.meta || {}, s = d.stats || {};
  const cut = esc((m.generated_at || '').replace('T', ' ').replace(/\+00:00$/, ' UTC').slice(0, 19));
  const fc = s.fact_check || {};
  const prov = isNum(fc.provenance_ratio) ? fmt(Number(fc.provenance_ratio) * 100, 1) + '%' : '—';
  const secs = d.sections || [];
  const nPend = d.pending ? Object.keys(d.pending).length : 0;
  const kpis = [
    ['Ítems de inteligencia', n0(s.news_items), `${Object.keys(s.by_kind || {}).length} tipo(s) documental(es)`],
    ['Observaciones macro', n0(s.macro_observations), 'World Bank · FRED'],
    ['Fuentes con datos', `${n0(s.sources_with_data)}/${n0(s.sources_total)}`, `${n0(s.sources_network_ok)} ok en red`],
    ['Narrativas con señal', `${n0(s.narratives_with_signal)}/${n0(s.narratives_total)}`, 'coincidencia léxica'],
    ['Agentes con actividad', `${n0(s.agents_with_activity)}/${n0(s.agents_total)}`, 'sin LLM en Etapa 0–3a'],
    ['Emisores XBRL', n0(s.fundamental_companies), 'márgenes · FCF · deuda'],
    ['Eventos clasificados', n0(s.events_total), `${n0(s.events_with_dividend)} con mención de dividendo`],
    ['ETFs sectoriales', n0(s.sector_etfs), 'spread vs SPY · cierres cerrados'],
    ['Futuros + Pink Sheet', `${n0(s.commodities_futures)} + ${n0(s.commodities_wb_series)}`, 'Yahoo Finance · World Bank'],
    ['Procedencia verificada', prov, 'URL http(s) + fecha'],
  ];
  el.innerHTML = `
    <div class="page-head">
      <div>
        <h2>◇ Institutional Intelligence · CL-GIE</h2>
        <p>Módulo 32 — CL Global Intelligence Engine integrado al sistema. Corte ${cut} · presupuesto adicional <b>USD 0</b> · datos reales de fuentes públicas gratuitas o estado pendiente explícito.</p>
      </div>
      <div class="row"><span class="badge b">Etapa ${esc(m.etapa || '—')}</span><span class="badge ${m.llm_used ? 'g' : 'a'}">${m.llm_used ? 'LLM activo' : 'sin LLM: reglas + TF-IDF local'}</span></div>
    </div>
    <div class="clgie-kpis">${kpis.map(([k, v, sub]) => `<div class="clgie-kpi"><span class="k">${esc(k)}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`).join('')}</div>
    <div class="notice warn clgie-note"><b>Etapa 0–3a:</b> se muestran datos reales del corte. Fundamentales XBRL (SEC companyfacts), evidencia de suministro/proyectos (filings anuales), commodities (futuros Yahoo + Pink Sheet), eventos de filings SEC (categorías por ítems 8-K + mención léxica de dividendo) y retornos sectoriales SPDR vs SPY (días de trading 21/63/126/252 sobre cierres cerrados) están operativos de forma parcial; las ${nPend} secciones aún no implementadas aparecen como <b>pendientes</b>, sin valores simulados. Los retornos y eventos son descriptivos: no son señales de trading. Este módulo no ejecuta operaciones ni garantiza rendimientos. Fuentes que fallaron en este corte: ${(m.sources_failed || []).length ? (m.sources_failed || []).map(f => `<b>${esc(f.nombre)}</b> (${esc(f.status)})`).join(', ') : 'ninguna'}.</div>
    <div class="clgie-sections">${secs.map(sec => `<button class="clgie-sec ${sec.id === st.section ? 'active' : ''}" onclick="setIntelSection('${esc(sec.id)}')">
        <div class="clgie-sec-top"><span class="clgie-ico">${esc(sec.icono || '◇')}</span>${intelBadge(sec.status)}</div>
        <b>${esc(secTitle(sec))}</b>
        <small>${esc(sec.etapa || '')}${sec.resumen ? ' · ' + esc(sec.resumen) : esc(sec.descripcion || '')}</small>
      </button>`).join('')}</div>
    <div id="intelDetail" class="clgie-detail"></div>
    ${intelSourcesHtml(d)}
  `;
  renderIntelSection();
}

function renderIntelSection() {
  const d = state.intel.data, st = state.intel, box = $('#intelDetail');
  if (!d || !box) return;
  const secs = d.sections || [];
  const sec = secs.find(x => x.id === st.section) || secs[0];
  if (!sec) { box.innerHTML = ''; return; }
  if (sec.id === 'news') { box.innerHTML = intelNewsHtml(d, st); intelCharts(d, 'news'); }
  else if (sec.id === 'narratives') { box.innerHTML = intelNarrHtml(d); intelCharts(d, 'narratives'); }
  else if (sec.id === 'fundamental') { box.innerHTML = intelFundHtml(d); intelCharts(d, 'fundamental'); }
  else if (sec.id === 'supply') box.innerHTML = intelSupplyHtml(d);
  else if (sec.id === 'commodities') { box.innerHTML = intelCommoditiesHtml(d); intelCharts(d, 'commodities'); }
  else if (sec.id === 'events') box.innerHTML = intelEventsHtml(d);
  else if (sec.id === 'sectors') { box.innerHTML = intelSectorsHtml(d); intelCharts(d, 'sectors'); }
  else if (sec.id === 'projects') box.innerHTML = intelProjectsHtml(d);
  else if (sec.id === 'agents') box.innerHTML = intelAgentsHtml(d);
  else box.innerHTML = intelPendingHtml(d, sec);
}

function intelCharts(d, secId) {
  if (secId === 'news') {
    const bySrc = (d.stats || {}).by_source || {};
    const labels = Object.keys(bySrc).map(id => { const s = (d.sources || []).find(x => x.id === id); return s ? s.nombre : id; });
    mkChart('clgieSrcChart', 'doughnut', {
      labels,
      datasets: [{ data: Object.values(bySrc), backgroundColor: [C.neon, C.blue, C.amber, C.purple, C.red, '#5eead4'], borderColor: '#0a1015', borderWidth: 2 }],
    }, {
      cutout: '58%', scales: false,
      plugins: { legend: { position: 'right', labels: { color: '#9fb3c2', boxWidth: 10, font: { size: 11 }, usePointStyle: true } } },
    });
  } else if (secId === 'narratives') {
    const top = (d.narratives || []).filter(n => n.mentions > 0).slice(0, 15).reverse();
    mkChart('clgieNarrChart', 'bar', {
      labels: top.map(n => n.nombre),
      datasets: [{ label: 'Menciones (ítems)', data: top.map(n => n.mentions), backgroundColor: 'rgba(66,245,141,.55)', borderColor: C.neon, borderWidth: 1, borderRadius: 4 }],
    }, {
      indexAxis: 'y',
      scales: { x: { beginAtZero: true, ticks: { color: C.muted, precision: 0 }, grid: { color: C.grid } }, y: { ticks: { color: '#cfe2da', font: { size: 11 } }, grid: { display: false } } },
      plugins: { legend: { display: false } },
    });
  } else if (secId === 'fundamental') {
    const items = (d.fundamental || {}).items || [];
    mkChart('clgieFundChart', 'bar', {
      labels: items.map(it => it.ticker),
      datasets: [
        { label: 'Margen neto %', data: items.map(it => (it.derivados || {}).margen_neto_pct), backgroundColor: 'rgba(66,245,141,.55)', borderColor: C.neon, borderWidth: 1, borderRadius: 4 },
        { label: 'Margen operativo %', data: items.map(it => (it.derivados || {}).margen_operativo_pct), backgroundColor: 'rgba(68,198,255,.45)', borderColor: C.blue, borderWidth: 1, borderRadius: 4 },
      ],
    }, {
      scales: { x: { ticks: { color: C.muted }, grid: { display: false } }, y: { beginAtZero: true, ticks: { color: C.muted, callback: v => v + '%' }, grid: { color: C.grid } } },
      plugins: { legend: { position: 'bottom' } },
    });
  } else if (secId === 'commodities') {
    const fut = ((d.commodities || {}).items || []).filter(x => isNum(x.cambio_1y_pct)).slice().sort((a, b) => Number(b.cambio_1y_pct) - Number(a.cambio_1y_pct));
    if (fut.length) mkChart('clgieComChart', 'bar', {
      labels: fut.map(x => x.nombre || x.id),
      datasets: [{ label: 'Variación 1 año %', data: fut.map(x => x.cambio_1y_pct), backgroundColor: fut.map(x => Number(x.cambio_1y_pct) >= 0 ? 'rgba(66,245,141,.5)' : 'rgba(255,59,92,.5)'), borderColor: fut.map(x => Number(x.cambio_1y_pct) >= 0 ? C.neon : C.red), borderWidth: 1, borderRadius: 3 }],
    }, {
      indexAxis: 'y',
      scales: { x: { ticks: { color: C.muted, callback: v => v + '%' }, grid: { color: C.grid } }, y: { ticks: { color: '#cfe2da', font: { size: 10 } }, grid: { display: false } } },
      plugins: { legend: { display: false } },
    });
  } else if (secId === 'sectors') {
    const items = (d.sectors || {}).items || [];
    if (items.some(x => isNum(x.ret_12m_pct))) mkChart('clgieSecChart', 'bar', {
      labels: items.map(x => x.symbol),
      datasets: [{ label: 'Retorno 12m %', data: items.map(x => isNum(x.ret_12m_pct) ? x.ret_12m_pct : null), backgroundColor: items.map(x => Number(x.ret_12m_pct) >= 0 ? 'rgba(66,245,141,.5)' : 'rgba(255,59,92,.5)'), borderColor: items.map(x => Number(x.ret_12m_pct) >= 0 ? C.neon : C.red), borderWidth: 1, borderRadius: 3 }],
    }, {
      indexAxis: 'y',
      scales: { x: { ticks: { color: C.muted, callback: v => v + '%' }, grid: { color: C.grid } }, y: { ticks: { color: '#cfe2da', font: { size: 10 } }, grid: { display: false } } },
      plugins: { legend: { display: false } },
    });
  }
}

function intelEmptyCard(title, obj) {
  return `<div class="card"><h3>${esc(title)} ${intelBadge(obj.status || 'sin_datos')}</h3>
    <div class="notice warn" style="margin-top:10px">${esc(obj.nota || 'Sin datos en este corte. No se muestran valores simulados.')}</div></div>`;
}

function intelFundHtml(d) {
  const f = d.fundamental || {}, items = f.items || [], cov = f.cobertura || {};
  if (!items.length) return intelEmptyCard('Fundamental Intelligence · SEC XBRL', f);
  const rows = items.map(it => {
    const m = it.metricas || {}, v = it.valores || {}, dv = it.derivados || {}, lat = it.latest || {};
    return `<tr>
      <td><b>${esc(it.ticker)}</b><div class="xsmall muted">${esc(it.empresa)}</div><div class="xsmall muted mono">${esc(it.namespace)}</div></td>
      <td class="xsmall"><span class="mono">${esc(lat.fiscal_year_end || '—')}</span><div class="muted">FY ${esc(lat.fiscal_year ?? '—')} · ${esc(lat.form || '—')}</div><div class="muted">filed ${esc(lat.filed || '—')}</div></td>
      <td class="num">${fmtBig(v.ingresos)}</td>
      <td class="num">${pct(dv.margen_bruto_pct, 1)}</td>
      <td class="num">${pct(dv.margen_operativo_pct, 1)}</td>
      <td class="num"><b>${pct(dv.margen_neto_pct, 1)}</b></td>
      <td class="num">${signedPct(dv.crecimiento_ingresos_pct, 1)}</td>
      <td class="num">${fmtBig(v.ocf)}</td>
      <td class="num">${fmtBig(v.capex)}</td>
      <td class="num"><b>${fmtBig(dv.fcf)}</b><div class="xsmall muted">${pct(dv.margen_fcf_pct, 1)}</div></td>
      <td class="num">${fmtBig(dv.deuda_neta)}</td>
      <td class="num">${isNum(dv.deuda_patrimonio) ? fmt(dv.deuda_patrimonio, 2) + 'x' : '—'}</td>
      <td class="num">${pct(dv.roe_pct, 1)}</td>
      <td class="xsmall"><a href="${esc(it.fuente_url || '#')}" target="_blank" rel="noopener noreferrer">companyfacts ↗</a><div class="muted mono">${esc(lat.accession || '—')}</div></td>
    </tr>`;
  }).join('');
  return `
    <div class="notice ok clgie-note"><b>Cómo leer:</b> hechos anuales reportados ante la SEC (XBRL <code>companyfacts</code>, namespace us-gaap o ifrs-full) con procedencia por métrica. Campos sin tag presente = <b>—</b> (null, sin imputar). Márgenes, crecimiento, deuda neta, FCF y ROE son derivados directos solo cuando existen sus insumos. Valoración multimodelo y comparables: Etapa 5.</div>
    <div class="grid g2" style="margin-bottom:12px">
      <div class="card neon"><h3>Márgenes reportados por emisor (%)</h3>
        <div class="chart-box" style="height:220px"><canvas id="clgieFundChart"></canvas></div>
        <p class="legend">Márgenes sobre ingresos del último ejercicio anual reportado en XBRL. No es proyección ni valoración.</p>
      </div>
      <div class="card"><h3>Cobertura XBRL del corte</h3>
        <div class="stat-list">
          <div class="li"><span>Emisores con hechos anuales</span><span><b>${n0(cov.emisores)}</b></span></div>
          <div class="li"><span>Con ingresos</span><span>${n0(cov.con_ingresos)}</span></div>
          <div class="li"><span>Con margen neto calculable</span><span>${n0(cov.con_margen_neto)}</span></div>
          <div class="li"><span>Con FCF calculable (OCF − CAPEX)</span><span>${n0(cov.con_fcf)}</span></div>
        </div>
        <p class="legend" style="margin-top:8px">${esc(f.nota || '')}</p>
      </div>
    </div>
    <div class="card"><h3>Fundamentales anuales · ${items.length} emisores</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr>
        <th>Emisor</th><th>Último ejercicio</th><th class="num">Ingresos</th><th class="num">M. bruto</th><th class="num">M. operativo</th><th class="num">M. neto</th><th class="num">Crec. ingresos</th><th class="num">OCF</th><th class="num">CAPEX</th><th class="num">FCF</th><th class="num">Deuda neta</th><th class="num">D/Patrimonio</th><th class="num">ROE</th><th>Fuente</th>
      </tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend" style="margin-top:8px">Cifras en USD tal como fueron reportadas (XBRL). "Deuda neta" = deuda total − caja; D/Patrimonio y ROE solo se calculan con patrimonio positivo. Verificá el hecho exacto (tag, accession, filed) en SEC companyfacts.</p>
    </div>`;
}

function intelSupplyHtml(d) {
  const s = d.supply_chain || {}, items = s.items || [], emp = s.por_empresa || [], cps = s.contrapartes || [];
  if (!items.length) return intelEmptyCard('Supply Chain Intelligence · evidencia documental', s);
  const empChips = emp.map(x => `<span class="badge b" title="${esc((x.categorias ? Object.keys(x.categorias).join(', ') : ''))}">${esc(x.ticker)} · ${esc(x.evidencia)} cita(s)</span>`).join(' ');
  const cpChips = cps.length
    ? cps.map(c => `<span class="badge g" title="${esc((c.empresas || []).join(', '))}">${esc(c.nombre)} · ${n0(c.menciones)} mención(es)</span>`).join(' ')
    : '<span class="muted xsmall">Ninguna contraparte nombrada explícitamente en los extractos seleccionados.</span>';
  const rows = items.map(e => `<tr>
    <td><b>${esc(e.ticker)}</b><div class="xsmall muted">${esc(e.empresa || '')}</div></td>
    <td><span class="badge a">${esc(e.categoria || '—')}</span>${(e.categorias || []).length > 1 ? `<div class="xsmall muted">${esc(e.categorias.join(', '))}</div>` : ''}</td>
    <td>${(e.contrapartes || []).length ? e.contrapartes.map(c => `<span class="badge g">${esc(c)}</span>`).join(' ') : '<span class="muted xsmall">sin contraparte nombrada</span>'}</td>
    <td class="xsmall clgie-wrap" style="max-width:560px">“${esc(e.extracto)}”</td>
    <td class="xsmall nowrap">${esc(e.form || '—')} <span class="mono">${esc((e.filed || '—').slice(0, 10))}</span><div class="muted">reporte ${esc(e.report_date || '—')}</div><a href="${esc(e.url || '#')}" target="_blank" rel="noopener noreferrer">Ver filing ↗</a></td>
  </tr>`).join('');
  return `
    <div class="notice warn clgie-note"><b>Cómo leer:</b> cada fila es una oración textual de un filing anual (10-K/20-F/40-F) seleccionada por reglas de palabras clave de suministro. Las contrapartes son <b>menciones explícitas</b> dentro de esos extractos; no prueban contratos vigentes, relación económica ni dependencia cuantificada. Grafo tipado y validación contractual: Etapas 3–5.</div>
    <div class="grid g2" style="margin-bottom:12px">
      <div class="card"><h3>Cobertura por empresa</h3><div class="pill-row" style="margin-top:8px">${empChips}</div>
        <p class="legend" style="margin-top:8px">Máximo 5 extractos por empresa, ordenados por reglas determinísticas. Total: ${items.length} citas de ${n0((s.documentos || []).length)} documento(s) anual(es).</p></div>
      <div class="card"><h3>Contrapartes mencionadas explícitamente</h3><div class="pill-row" style="margin-top:8px">${cpChips}</div>
        <p class="legend" style="margin-top:8px">${esc(s.nota || '')}</p></div>
    </div>
    <div class="card neon"><h3>Evidencia textual de suministro · ${items.length} citas</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Empresa</th><th>Categoría</th><th>Contrapartes citadas</th><th>Extracto textual</th><th>Documento fuente</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
}

function intelCommoditiesHtml(d) {
  const c = d.commodities || {}, fut = c.items || [], wb = c.series_wb || [], pink = c.pink_sheet || {}, nd = c.no_disponibles || [];
  if (!fut.length && !wb.length) return intelEmptyCard('Commodities Intelligence · futuros y Pink Sheet', c);
  const futRows = fut.map(x => `<tr>
    <td><b>${esc(x.nombre || x.id)}</b><div class="xsmall muted mono">${esc(x.symbol || '')} · ${esc(x.id)}</div></td>
    <td><span class="badge b">${esc(x.categoria || '—')}</span></td>
    <td class="mono xsmall nowrap">${esc(x.fecha || '—')}</td>
    <td class="num"><b>${isNum(x.valor) ? fmt(x.valor, x.valor >= 1000 ? 1 : (x.valor >= 10 ? 2 : 4)) : '—'}</b><div class="xsmall muted">${esc(x.unidad || '')}</div>${x.moneda_original === 'USX' ? `<div class="xsmall muted">USX ${fmt(x.cotizacion_original, 2)} c/100</div>` : ''}</td>
    <td class="num">${signedPct(x.cambio_1d_pct, 2)}</td>
    <td class="num">${signedPct(x.cambio_1m_pct, 1)}</td>
    <td class="num">${signedPct(x.ytd_pct, 1)}</td>
    <td class="num">${signedPct(x.cambio_1y_pct, 1)}</td>
    <td class="num xsmall">${isNum(x.min_52s) ? fmt(x.min_52s, 2) + ' – ' + fmt(x.max_52s, 2) : '—'}</td>
    <td class="num">${n0(x.n_observaciones)}</td>
    <td class="xsmall clgie-wrap" style="max-width:220px">${x.nota ? `<span class="warn">${esc(x.nota)}</span>` : '<span class="muted">—</span>'}</td>
  </tr>`).join('');
  const wbRows = wb.map(x => `<tr>
    <td><b>${esc(x.nombre)}</b><div class="xsmall muted mono">${esc(x.id)}</div></td>
    <td class="xsmall">${esc(x.unidad || '—')}</td>
    <td class="mono xsmall">${esc(x.periodo || '—')}</td>
    <td class="num"><b>${fmt(x.valor, x.valor >= 1000 ? 1 : 2)}</b></td>
    <td class="num">${signedPct(x.yoy_pct, 1)}</td>
    <td class="num">${signedPct(x.cambio_5y_pct, 1)}</td>
    <td class="num xsmall">${isNum(x.min_5y) ? fmt(x.min_5y, 2) + ' – ' + fmt(x.max_5y, 2) : '—'}</td>
  </tr>`).join('');
  return `
    <div class="notice warn clgie-note"><b>Cómo leer:</b> futuros = último cierre diario disponible en Yahoo Finance (rango 1 año); las cotizaciones en centavos USX se normalizan a USD manteniendo el valor original. Pink Sheet = precios mensuales oficiales del World Bank con rezago de publicación (${esc(pink.publicacion || 'sin fecha')}; último período ${esc(pink.ultimo_periodo || '—')}). No son precios spot ni proyecciones. ${nd.length ? `Sin serie gratuita en este corte: <b>${esc(nd.join(', '))}</b>.` : ''}</div>
    <div class="grid g2" style="margin-bottom:12px">
      <div class="card neon"><h3>Futuros · variación 1 año (%)</h3>
        ${fut.some(x => isNum(x.cambio_1y_pct)) ? '<div class="chart-box" style="height:300px"><canvas id="clgieComChart"></canvas></div>' : '<div class="notice">Sin variaciones de 1 año calculables en este corte.</div>'}
        <p class="legend">Solo contratos con al menos 2 observaciones; uranio (UX=F) queda fuera del gráfico por tener 1 sola observación.</p>
      </div>
      <div class="card"><h3>Pink Sheet · resumen</h3>
        <div class="stat-list">
          <div class="li"><span>Último período publicado</span><span><b>${esc(pink.ultimo_periodo || '—')}</b></span></div>
          <div class="li"><span>Publicación del archivo</span><span class="xsmall">${esc(pink.publicacion || '—')}</span></div>
          <div class="li"><span>Series mensuales seleccionadas</span><span>${n0(wb.length)}</span></div>
          <div class="li"><span>Futuros con cierre</span><span>${n0(fut.length)}</span></div>
        </div>
        <p class="legend" style="margin-top:8px">${esc(c.nota || '')}</p>
      </div>
    </div>
    <div class="card" style="margin-bottom:12px"><h3>Futuros de energía, metales y granos · ${fut.length} contratos</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Contrato</th><th>Categoría</th><th>Último cierre</th><th class="num">Valor</th><th class="num">1D</th><th class="num">1M</th><th class="num">YTD</th><th class="num">1A</th><th class="num">Rango 52s</th><th class="num">Obs.</th><th>Nota</th></tr></thead><tbody>${futRows}</tbody></table></div>
      <p class="legend" style="margin-top:8px">Fuente: Yahoo Finance chart API pública (sin API key). La fecha mostrada es el último cierre disponible de cada contrato.</p>
    </div>
    <div class="card"><h3>World Bank Pink Sheet · ${wb.length} series mensuales (último período ${esc(pink.ultimo_periodo || '—')})</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Serie</th><th>Unidad</th><th>Período</th><th class="num">Valor</th><th class="num">Var. interanual</th><th class="num">Var. 5 años</th><th class="num">Rango 5 años</th></tr></thead><tbody>${wbRows}</tbody></table></div>
      <p class="legend" style="margin-top:8px">Fuente: World Bank Commodity Markets — Pink Sheet, hoja "Monthly Prices" (archivo oficial con rezago). Cada serie muestra su último período real disponible; sin imputación.</p>
    </div>`;
}

function intelEventsHtml(d) {
  const sec = d.events || {}, evs = sec.items || [];
  if (!evs.length) return intelEmptyCard('Event-Driven Catalysts — eventos de filings SEC', sec);
  const chips = Object.entries(sec.por_categoria || {}).sort((a, b) => Number(b[1]) - Number(a[1]))
    .map(([k, v]) => `<span class="badge a">${esc(k)}: ${n0(v)}</span>`).join(' ');
  const rows = evs.map(ev => `<tr>
    <td class="mono xsmall nowrap">${esc(ev.fecha || '-')}</td>
    <td><b>${esc(ev.ticker || '-')}</b></td>
    <td class="xsmall">${esc(ev.empresa || '-')}</td>
    <td><span class="badge b">${esc(ev.formulario || '-')}</span></td>
    <td class="xsmall">${esc(ev.categoria_principal || '-')}${(ev.categorias || []).length > 1 ? ` <span class="muted">+${(ev.categorias || []).length - 1}</span>` : ''}</td>
    <td class="xsmall clgie-wrap" style="max-width:140px">${esc((ev.items || []).join(', ') || '-')}</td>
    <td>${ev.dividendo_mencion === true ? '<span class="badge g">sí</span>' : (ev.dividendo_mencion === false ? '<span class="badge a">no</span>' : '<span class="badge b">n/d</span>')}</td>
    <td class="xsmall clgie-wrap" style="max-width:260px">${ev.evidencia_dividendo ? esc(ev.evidencia_dividendo) : '<span class="muted">—</span>'}</td>
  </tr>`).join('');
  return `
    <div class="notice warn clgie-note"><b>Cómo leer:</b> un evento por filing de SEC EDGAR (todos los formularios de las empresas del corte), clasificado por ítems 8-K (mapeo fijo) o por formulario (asamblea, reporte periódico, emisor extranjero). La mención de dividendo es una coincidencia léxica en el texto del 8-K: no implica reparto ni monto. Calendario de earnings y confluencias: Etapa 3b.</div>
    <div class="card" style="margin-bottom:12px"><h3>Eventos clasificados — ${evs.length} filings <span class="badge g">${n0(sec.con_dividendo)} con mención de dividendo</span></h3>
      <div style="margin:8px 0">${chips || '<span class="muted">sin categorías</span>'}</div>
      <div class="table-wrap"><table class="tbl compact"><thead><tr><th>Fecha</th><th>Ticker</th><th>Empresa</th><th>Formulario</th><th>Categoría</th><th>Ítems</th><th>Dividendo</th><th>Evidencia</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend" style="margin-top:8px">${esc(sec.nota || '')}</p>
    </div>`;
}

function intelSectorsHtml(d) {
  const sec = d.sectors || {}, items = sec.items || [];
  if (!items.length) return intelEmptyCard('Sector Rotation — ETFs SPDR vs SPY', sec);
  const bm = sec.benchmark, bySym = {};
  items.forEach(x => { bySym[x.symbol] = x; });
  const ordered = ((sec.ranking && sec.ranking.length ? sec.ranking : items.map(x => x.symbol)))
    .map(s => bySym[s]).filter(Boolean);
  const rows = ordered.map(x => `<tr>
    <td><b>${esc(x.symbol || '-')}</b></td>
    <td class="xsmall">${esc(x.sector || '-')}</td>
    <td class="num"><b>${isNum(x.valor) ? fmt(x.valor, 2) : '-'}</b></td>
    <td class="mono xsmall">${esc(x.fecha_cierre || '-')}</td>
    <td class="num">${signedPct(x.ret_1m_pct, 2)}</td>
    <td class="num">${signedPct(x.ret_3m_pct, 2)}</td>
    <td class="num">${signedPct(x.ret_6m_pct, 2)}</td>
    <td class="num">${signedPct(x.ret_12m_pct, 2)}</td>
    <td class="num">${signedPct(x.spread_12m_pct, 2)}</td>
  </tr>`).join('');
  return `
    <div class="notice warn clgie-note"><b>Cómo leer:</b> retornos de ETFs SPDR (Yahoo Finance, cierres cerrados, días de trading 21/63/126/252) y spread vs SPY; ranking por retorno 12m. Descriptivo: no es señal de trading ni proyección. Flujos de ETF: Etapa 3b.</div>
    ${bm ? `<div class="card neon" style="margin-bottom:12px"><h3>Benchmark — ${esc(bm.symbol || 'SPY')} · ${esc(bm.sector || '')}</h3>
      <div class="stat-list">
        <div class="li"><span>Precio (último cierre cerrado)</span><span><b>${isNum(bm.valor) ? fmt(bm.valor, 2) : '-'}</b> <span class="xsmall muted">${esc(bm.fecha_cierre || '')}</span></span></div>
        <div class="li"><span>Retorno 12m</span><span><b>${signedPct(bm.ret_12m_pct, 2)}</b></span></div>
      </div>
    </div>` : ''}
    <div class="card"><h3>ETFs sectoriales SPDR — ${items.length} fondos · orden por retorno 12m</h3>
      ${items.some(x => isNum(x.ret_12m_pct)) ? '<div class="chart-box" style="height:300px"><canvas id="clgieSecChart"></canvas></div>' : ''}
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Símbolo</th><th>Sector</th><th class="num">Precio</th><th>Cierre</th><th class="num">1m</th><th class="num">3m</th><th class="num">6m</th><th class="num">12m</th><th class="num">Spread 12m</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="legend" style="margin-top:8px">${esc(sec.nota || '')}</p>
    </div>`;
}

function intelProjectsHtml(d) {
  const p = d.projects || {}, capex = p.capex || [], items = p.items || [];
  if (!capex.length && !items.length) return intelEmptyCard('Global Investment Tracker · CAPEX y evidencia de proyectos', p);
  const capexRows = capex.map(x => `<tr>
    <td><b>${esc(x.ticker)}</b><div class="xsmall muted">${esc(x.empresa || '')}</div></td>
    <td class="mono xsmall nowrap">${esc(x.periodo || '—')}</td>
    <td class="num">${fmtBig(x.ingresos)}</td>
    <td class="num"><b>${fmtBig(x.capex)}</b></td>
    <td class="num">${pct(x.capex_ingresos_pct, 2)}</td>
    <td class="num">${fmtBig(x.ocf)}</td>
    <td class="num">${fmtBig(x.fcf)}</td>
    <td class="num">${pct(x.margen_fcf_pct, 1)}</td>
    <td class="xsmall">${esc(x.form || '—')} · filed ${esc((x.filed || '—').slice(0, 10))}<div class="muted mono">${esc(x.tag || '')}</div></td>
  </tr>`).join('');
  const rows = items.map(e => `<tr>
    <td><b>${esc(e.ticker)}</b><div class="xsmall muted">${esc(e.empresa || '')}</div></td>
    <td><span class="badge a">${esc(e.categoria || '—')}</span></td>
    <td class="xsmall clgie-wrap" style="max-width:640px">“${esc(e.extracto)}”</td>
    <td class="xsmall nowrap">${esc(e.form || '—')} <span class="mono">${esc((e.filed || '—').slice(0, 10))}</span><div class="muted">reporte ${esc(e.report_date || '—')}</div><a href="${esc(e.url || '#')}" target="_blank" rel="noopener noreferrer">Ver filing ↗</a></td>
  </tr>`).join('');
  return `
    <div class="notice warn clgie-note"><b>Cómo leer:</b> el tracker combina (1) CAPEX anual reportado en XBRL y (2) oraciones textuales de proyectos (data centers, manufactura, energía) citadas de filings anuales. No se infieren montos, ubicaciones, estados ni retrasos: el ciclo anunciado/financiado/en construcción/operativo/cancelado y su verificación son Etapa 5.</div>
    <div class="card neon" style="margin-bottom:12px"><h3>CAPEX anual reportado (XBRL) · ${capex.length} emisores</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Emisor</th><th>Ejercicio</th><th class="num">Ingresos</th><th class="num">CAPEX</th><th class="num">CAPEX / Ingresos</th><th class="num">OCF</th><th class="num">FCF</th><th class="num">M. FCF</th><th>Procedencia</th></tr></thead><tbody>${capexRows || '<tr><td colspan="9" class="center muted">Sin filas de CAPEX en este corte.</td></tr>'}</tbody></table></div>
      <p class="legend" style="margin-top:8px">CAPEX = pagos anuales por propiedades, planta y equipo (tag XBRL indicado); FCF = OCF − CAPEX. Solo insumos reportados.</p>
    </div>
    <div class="card"><h3>Evidencia textual de proyectos · ${items.length} citas</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Empresa</th><th>Categoría</th><th>Extracto textual</th><th>Documento fuente</th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="center muted">Sin citas de proyectos en este corte.</td></tr>'}</tbody></table></div>
      <p class="legend" style="margin-top:8px">${esc(p.nota || '')}</p>
    </div>`;
}

function intelMacroHtml(d) {
  const macro = d.macro || [];
  const latestBy = {};
  macro.filter(m => m.source === 'worldbank').forEach(m => {
    if (!latestBy[m.country_code] || String(m.period) > String(latestBy[m.country_code].period)) latestBy[m.country_code] = m;
  });
  const wbRows = Object.values(latestBy).sort((a, b) => b.value - a.value)
    .map(m => `<div class="li"><span>${esc(m.country)} <small class="muted">PIB nominal ${esc(m.period)}</small></span><span>${fmtBig(m.value)}</span></div>`).join('');
  const fr = macro.filter(m => m.source === 'fred').slice().sort((a, b) => String(a.period).localeCompare(String(b.period)));
  const last = fr[fr.length - 1];
  const frRow = last
    ? `<div class="li"><span>FRED ${esc(last.series)} <small class="muted">Treasury 10a · ${esc(last.period)}</small></span><span>${fmt(last.value, 2)}%</span></div>`
    : '<div class="li"><span>FRED DGS10</span><span>sin datos en este corte</span></div>';
  return `<div class="stat-list">${wbRows || '<div class="li"><span>World Bank</span><span>sin datos en este corte</span></div>'}${frRow}</div>
    <p class="legend" style="margin-top:8px">World Bank Open Data (PIB nominal, USD corrientes, último año disponible por país) y FRED (DGS10) cuando responden. Sin proyecciones ni imputaciones.</p>`;
}

function intelNewsHtml(d, st) {
  const all = d.news || [];
  const srcs = Array.from(new Set(all.map(it => it.source_id)));
  let items = all;
  if (st.src) items = items.filter(it => it.source_id === st.src);
  if (st.narr) items = items.filter(it => (it.narratives || []).includes(st.narr));
  if (st.kind) items = items.filter(it => it.kind === st.kind);
  if (st.q) { const q = st.q.toLowerCase(); items = items.filter(it => ((it.title || '') + ' ' + (it.summary || '')).toLowerCase().includes(q)); }
  const shown = items.slice(0, st.limit);
  const narrs = d.narratives || [];
  const kinds = Object.keys((d.stats || {}).by_kind || {});
  const srcPills = [`<span class="pill ${st.src === '' ? 'active' : ''}" onclick="setIntelFilter('src','')">Todas (${all.length})</span>`]
    .concat(srcs.map(id => {
      const s = (d.sources || []).find(x => x.id === id);
      const n = all.filter(it => it.source_id === id).length;
      return `<span class="pill ${st.src === id ? 'active' : ''}" onclick="setIntelFilter('src','${esc(id)}')">${esc(s ? s.nombre : id)} (${n})</span>`;
    })).join('');
  const rows = shown.map(it => `<tr>
      <td><span class="badge b">${esc(it.source_name || it.source_id)}</span><div class="xsmall muted">${esc(INTEL_KIND[it.kind] || it.kind || '')}</div></td>
      <td class="mono xsmall nowrap">${esc((it.published_at || '—').slice(0, 10))}</td>
      <td class="clgie-title-cell"><a href="${esc(it.url || '#')}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a>
        <div class="xsmall muted clgie-sum">${esc((it.summary || '').slice(0, 230))}${(it.summary || '').length > 230 ? '…' : ''}</div></td>
      <td>${(it.narratives || []).length ? it.narratives.map(id => `<span class="badge g" title="${esc(id)}">${esc(intelNarrName(d, id))}</span>`).join(' ') : '<span class="muted xsmall">—</span>'}</td>
      <td>${(it.entities || []).length ? it.entities.map(e => `<span class="badge" title="${esc(e.nombre)}">${esc(e.id)}</span>`).join(' ') : '<span class="muted xsmall">—</span>'}</td>
      <td class="xsmall">${esc(it.verification_label || it.verification || '—')}${(it.fact_check || {}).verificacion_de_procedencia ? '<div><span class="badge g">procedencia OK</span></div>' : ''}</td>
    </tr>`).join('');
  return `
    <div class="grid g2" style="margin-bottom:12px">
      <div class="card"><h3>Ítems por fuente</h3>
        <div class="chart-box" style="height:190px"><canvas id="clgieSrcChart"></canvas></div>
        <p class="legend">Solo fuentes con ítems en el corte. El detalle de salud de fuentes está al pie de la pestaña.</p>
      </div>
      <div class="card"><h3>Macro real del corte</h3>${intelMacroHtml(d)}</div>
    </div>
    <div class="card neon">
      <h3>Global News Radar · ${n0(items.length)} de ${n0(all.length)} ítems</h3>
      <div class="pill-row" style="margin-top:6px">${srcPills}</div>
      <div class="controls" style="margin-top:10px">
        <div class="field"><label>Narrativa</label><select id="intelNarrSel" onchange="setIntelFilter('narr', this.value)">
          <option value="">Todas</option>${narrs.map(n => `<option value="${esc(n.id)}" ${st.narr === n.id ? 'selected' : ''}>${esc(n.nombre)} (${n.mentions})</option>`).join('')}</select></div>
        <div class="field"><label>Tipo de documento</label><select id="intelKindSel" onchange="setIntelFilter('kind', this.value)">
          <option value="">Todos</option>${kinds.map(k => `<option value="${esc(k)}" ${st.kind === k ? 'selected' : ''}>${esc(INTEL_KIND[k] || k)}</option>`).join('')}</select></div>
        <div class="field" style="flex:1; min-width:220px"><label>Buscar en título y resumen</label>
          <input id="intelQ" type="search" value="${esc(st.q)}" placeholder="ej: data center, grid, nuclear, semiconductores" onkeydown="if(event.key==='Enter'){intelSearch(this.value)}"></div>
        <button class="btn sm primary" onclick="intelSearch(($('#intelQ') || {}).value || '')">Buscar</button>
        ${(st.src || st.narr || st.kind || st.q) ? '<button class="btn sm ghost" onclick="state.intel.src=\'\';state.intel.narr=\'\';state.intel.kind=\'\';state.intel.q=\'\';state.intel.limit=60;renderTab(\'intelligence\')">Limpiar filtros</button>' : ''}
      </div>
      <div class="table-wrap" style="margin-top:10px"><table class="tbl compact"><thead><tr>
        <th>Fuente</th><th>Fecha</th><th>Título y resumen</th><th>Narrativas</th><th>Entidades</th><th>Verificación</th>
      </tr></thead><tbody>
        ${rows || `<tr><td colspan="6" class="center muted" style="padding:18px">Sin ítems para los filtros actuales. ${all.length ? 'Probá limpiar los filtros.' : 'La ingesta no devolvió ítems en este corte.'}</td></tr>`}
      </tbody></table></div>
      <div class="row" style="margin-top:8px">
        <span class="legend">Mostrando ${shown.length} de ${items.length} ítems filtrados (total del corte: ${all.length}). Los ítems provienen de fuentes públicas; verificá cada afirmación en el documento original antes de usarla.</span>
        ${items.length > shown.length ? `<button class="btn sm" onclick="intelMore()">Mostrar 60 más (${items.length - shown.length} restantes)</button>` : ''}
      </div>
    </div>`;
}

function intelNarrHtml(d) {
  const narrs = d.narratives || [];
  const withSignal = narrs.filter(n => n.mentions > 0);
  const clusters = (d.clusters || {}).clusters || [];
  return `
    <div class="notice ok clgie-note"><b>Cómo leer:</b> "menciones" = cantidad de ítems del corte que contienen al menos una palabra clave de la narrativa (coincidencia léxica, sin distinción de mayúsculas, con límites de palabra). No mide inversión real, contratos ni ingresos. El <b>CL Narrative Score (0–100)</b> ponderado y el ciclo de vida de 11 fases se implementan en Etapa 5.</div>
    <div class="grid g2" style="margin-bottom:12px">
      <div class="card neon"><h3>Ranking de narrativas con señal (${withSignal.length}/${narrs.length})</h3>
        ${withSignal.length ? '<div class="chart-box" style="height:380px"><canvas id="clgieNarrChart"></canvas></div>' : '<div class="notice">Ninguna narrativa inicial tuvo menciones en este corte.</div>'}
      </div>
      <div class="card"><h3>Agrupamiento automático no supervisado</h3>
        <p class="xsmall muted">${esc((d.clusters || {}).method || '—')}</p>
        <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>#</th><th class="num">Ítems</th><th>Términos principales</th><th>Fuentes</th></tr></thead><tbody>
          ${clusters.map(c => `<tr><td class="mono">${esc(c.cluster)}</td><td class="num">${esc(c.size)}</td>
            <td class="xsmall">${esc((c.top_terms || []).slice(0, 6).join(', '))}<div class="muted">${esc((c.sample_title || '').slice(0, 90))}</div></td>
            <td class="xsmall">${esc((c.sources || []).join(', '))}</td></tr>`).join('') || '<tr><td colspan="4" class="center muted">Sin clústeres en este corte.</td></tr>'}
        </tbody></table></div>
        <p class="legend" style="margin-top:8px">Clústeres sin etiqueta: agrupan textos parecidos, no constituyen una narrativa validada. Detección semántica avanzada con embeddings/anomalías: pendiente (Etapa 5).</p>
      </div>
    </div>
    <div class="card"><h3>Las 25 narrativas iniciales</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th class="num">#</th><th>Narrativa</th><th class="num">Menciones</th><th class="num">Fuentes</th><th>Última señal</th><th>Ejemplo en el corte</th></tr></thead><tbody>
        ${narrs.map((n, i) => `<tr>
          <td class="mono muted">${i + 1}</td>
          <td><b>${esc(n.nombre)}</b><div class="xsmall muted mono">${esc(n.id)}</div></td>
          <td class="num">${n.mentions > 0 ? `<b class="up">${esc(n.mentions)}</b>` : '<span class="muted">0</span>'}</td>
          <td class="num">${esc(n.source_count || 0)}</td>
          <td class="mono xsmall">${esc(n.last_seen || '—')}</td>
          <td class="xsmall">${n.example ? `<a href="${esc(n.example.url)}" target="_blank" rel="noopener noreferrer">${esc((n.example.title || '').slice(0, 90))}</a> <span class="muted">· ${esc(n.example.source_id)}</span>` : '<span class="muted">sin menciones</span>'}</td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>`;
}

function intelAgentsHtml(d) {
  const agents = d.agents || [], road = d.roadmap || [];
  const active = agents.filter(a => a.items_processed > 0).length;
  return `
    <div class="card neon"><h3>Actividad de agentes (${active}/${agents.length} con datos en el corte)</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>ID</th><th>Agente</th><th>Rol</th><th>Estado</th><th class="num">Procesados</th><th>Última ejecución</th><th>Detalle real</th></tr></thead><tbody>
        ${agents.map(a => `<tr>
          <td class="mono">${esc(a.id)}</td>
          <td><b>${esc(a.nombre)}</b>${a.etapa_pendiente ? `<div class="xsmall muted">${esc(a.etapa_pendiente)}</div>` : ''}</td>
          <td class="xsmall clgie-wrap" style="max-width:260px">${esc(a.rol)}</td>
          <td>${intelBadge(a.status)}</td>
          <td class="num">${a.items_processed > 0 ? esc(a.items_processed) : '—'}</td>
          <td class="mono xsmall nowrap">${esc(String(a.last_run_at || '—').replace('T', ' ').slice(0, 19))}</td>
          <td class="xsmall clgie-wrap" style="max-width:420px">${esc(a.detalle || '—')}</td>
        </tr>`).join('')}
      </tbody></table></div>
      <p class="legend" style="margin-top:8px">Un agente "pendiente" no produjo datos: no se simula su actividad. En Etapa 0–3a no se usa LLM (reglas léxicas, XBRL, parser de filings/commodities, clasificación de eventos, retornos sectoriales y TF-IDF/KMeans local); los agentes con modelo local se incorporan en etapas posteriores.</p>
    </div>
    <div class="card" style="margin-top:12px"><h3>Roadmap de etapas</h3>
      <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Etapa</th><th>Estado</th><th>Título</th><th>Detalle</th></tr></thead><tbody>
        ${road.map(r => `<tr><td class="mono">${esc(r.etapa)}</td><td>${intelBadge(r.estado)}</td><td><b>${esc(r.titulo)}</b></td><td class="xsmall clgie-wrap">${esc(r.detalle)}</td></tr>`).join('')}
      </tbody></table></div>
    </div>`;
}

function intelDisruptionEvidence(d) {
  const tick = ['GLOB', 'EPAM', 'ACN'];
  const rows = (d.news || []).filter(it => it.kind === 'filing' && (it.entities || []).some(e => tick.includes(e.id)));
  if (!rows.length) return '';
  return `<h3 style="margin-top:14px">Evidencia primaria ya disponible (filings SEC)</h3>
    <p class="xsmall muted">Documentos reales de GLOB, EPAM y ACN ingeridos en el corte. Son la base documental; el análisis de disrupción (márgenes, headcount, guidance, clientes) corresponde a Etapa 4.</p>
    <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Fecha</th><th>Documento</th><th>Entidad</th><th></th></tr></thead><tbody>
      ${rows.map(it => `<tr><td class="mono xsmall nowrap">${esc((it.published_at || '—').slice(0, 10))}</td><td>${esc(it.title)}</td>
        <td>${(it.entities || []).map(e => `<span class="badge b">${esc(e.id)}</span>`).join(' ')}</td>
        <td class="nowrap"><a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">Abrir en SEC ↗</a></td></tr>`).join('')}
    </tbody></table></div>`;
}

function intelPendingHtml(d, sec) {
  const pend = (d.pending || {})[sec.id] || {};
  const extra = sec.id === 'disruption' ? intelDisruptionEvidence(d) : '';
  const falta = pend.que_falta || [];
  const fuentes = pend.fuentes_previstas || [];
  return `<div class="card"><div class="clgie-pending">
    <div><span class="clgie-ico big">${esc(sec.icono || '◇')}</span></div>
    <div style="flex:1; min-width:0">
      <h3 style="margin-bottom:4px">${esc(secTitle(sec))} ${intelBadge(sec.status || 'pendiente')} <span class="badge b">${esc(pend.etapa || sec.etapa || '—')}</span></h3>
      <p>${esc(pend.descripcion || sec.descripcion || '')}</p>
      ${falta.length ? `<h4 style="margin-top:10px">Qué falta para implementarla</h4><ul class="clgie-list">${falta.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${fuentes.length ? `<div class="pill-row" style="margin-top:10px">${fuentes.map(f => `<span class="pill">${esc(f)}</span>`).join('')}</div>` : ''}
      <div class="notice warn" style="margin-top:10px">Sección <b>pendiente</b> (${esc(pend.etapa || sec.etapa || 'etapa posterior')}). No se muestran datos simulados. Endpoint interno previsto: <code>${esc(pend.api_endpoint || ('/api/institutional/intelligence/' + sec.id))}</code> → estado <code>pendiente</code>.</div>
      ${extra}
    </div>
  </div></div>`;
}

function intelSourcesHtml(d) {
  const sources = d.sources || [];
  const okN = sources.filter(s => ['ok', 'partial', 'cache'].includes(s.status)).length;
  const notes = ((d.meta || {}).notes || []);
  return `<div class="card" style="margin-top:14px">
    <h3>Estado de fuentes gratuitas (${okN}/${sources.length} con datos o caché)</h3>
    <div class="table-wrap" style="margin-top:8px"><table class="tbl compact"><thead><tr><th>Fuente</th><th>Tipo</th><th>Estado</th><th class="num">HTTP</th><th class="num">Registros</th><th>Caché</th><th>Error / nota</th></tr></thead><tbody>
      ${sources.map(s => `<tr>
        <td><a href="${esc(s.url_base)}" target="_blank" rel="noopener noreferrer">${esc(s.nombre)}</a><div class="xsmall muted">${esc(s.id)}</div></td>
        <td class="xsmall clgie-wrap" style="max-width:200px">${esc(s.tipo || '—')}</td>
        <td>${intelBadge(s.status)}</td>
        <td class="num mono">${s.http_status ? esc(s.http_status) : '—'}</td>
        <td class="num">${esc(s.items ?? 0)}</td>
        <td class="xsmall">${s.from_cache ? 'sí' : 'no'}</td>
        <td class="xsmall clgie-wrap" style="max-width:380px">${s.error ? `<div class="warn">${esc(s.error)}</div>` : ''}<div class="muted">${esc(s.nota || '')}</div></td>
      </tr>`).join('')}
    </tbody></table></div>
    <p class="legend" style="margin-top:8px">Cada fuente se consultó con User-Agent identificable y sin reintentos agresivos. Un 429 o timeout se registra tal cual; si existe caché local se usa marcándola como caché. Sin APIs pagas ni credenciales.</p>
    ${notes.length ? `<h4 style="margin-top:12px">Decisiones y limitaciones de esta etapa</h4><ul class="clgie-list">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <p class="legend" style="margin-top:8px">${esc((d.meta || {}).disclaimer || '')}</p>
  </div>`;
}

/* =================== init =================== */
function initApp() {
  const ov = $('#overlay'); if (ov) ov.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  boot();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initApp); else initApp();
