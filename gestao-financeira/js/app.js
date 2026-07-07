'use strict';

/* ==========================================================================
   TM Finanças — gestão financeira para designers e estúdios
   Sem dependências. Dados em localStorage. Valores em centavos (inteiros).
   ========================================================================== */

/* ---------- constantes ---------- */

const STORAGE_KEY = 'tm-financas-v1';

const CATEGORIES = {
  receita: ['Projeto', 'Mensalidade / retainer', 'Consultoria', 'Licenciamento', 'Outros'],
  despesa: [
    'Software & assinaturas',
    'Equipamentos',
    'Freelancers & terceiros',
    'Impostos & taxas',
    'Marketing',
    'Escritório',
    'Educação',
    'Transporte',
    'Outros',
  ],
};

const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MONTH_LONG = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const SERIES = { receita: '#7d9c11', despesa: '#9085e9' };

/* ---------- utilidades ---------- */

const $ = (sel, root) => (root || document).querySelector(sel);

function h(tag, attrs, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'dataset') Object.assign(node.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (v === true) node.setAttribute(k, '');
      else node.setAttribute(k, String(v));
    }
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function svgEl(tag, attrs, ...children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      node.setAttribute(k, String(v));
    }
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

function uid() {
  return (crypto.randomUUID && crypto.randomUUID()) ||
    'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

/* dinheiro: centavos (int) <-> exibição pt-BR */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const brlCompact = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

function fmtMoney(cents) { return brl.format(cents / 100); }
function fmtMoneyCompact(cents) { return brlCompact.format(cents / 100); }

function fmtMoneyInput(cents) {
  return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* aceita "1.234,56", "1234,56", "1234.56", "1234" — devolve centavos ou null */
function parseMoney(str) {
  if (typeof str !== 'string') return null;
  let s = str.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '');
  if (!s) return null;
  const hasComma = s.includes(',');
  const hasDot = s.includes('.');
  if (hasComma && hasDot) {
    // formato pt-BR: pontos são milhar, vírgula é decimal
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (hasComma) {
    s = s.replace(',', '.');
  } else if (hasDot) {
    // um único ponto seguido de 1–2 dígitos no fim = decimal; senão, milhar
    if (!/^\d{1,3}(\.\d{3})+$/.test(s)) {
      const parts = s.split('.');
      if (parts.length !== 2 || parts[1].length > 2) return null;
    } else {
      s = s.replace(/\./g, '');
    }
  }
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const cents = Math.round(parseFloat(s) * 100);
  return Number.isFinite(cents) ? cents : null;
}

/* datas: strings 'YYYY-MM-DD', sem objetos Date para evitar fuso */

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function monthKey(dateStr) { return dateStr.slice(0, 7); }

function currentMonthKey() { return monthKey(todayStr()); }

/* desloca 'YYYY-MM' em n meses */
function shiftMonth(mk, n) {
  const [y, m] = mk.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = (total % 12 + 12) % 12;
  return `${ny}-${String(nm + 1).padStart(2, '0')}`;
}

function daysInMonth(mk) {
  const [y, m] = mk.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function monthRange(mk) {
  return { from: `${mk}-01`, to: `${mk}-${String(daysInMonth(mk)).padStart(2, '0')}` };
}

function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function fmtMonthShort(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTH_SHORT[m - 1]}/${String(y).slice(2)}`;
}

function fmtMonthLong(mk) {
  const [y, m] = mk.split('-').map(Number);
  return `${MONTH_LONG[m - 1]} de ${y}`;
}

/* ---------- armazenamento ---------- */

let state = null;

function defaultState() {
  return { clients: [], transactions: [], settings: {} };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.clients) || !Array.isArray(data.transactions)) return null;
    return { ...defaultState(), ...data };
  } catch {
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    toast('Não foi possível salvar (armazenamento cheio ou bloqueado).');
  }
}

/* ---------- dados de exemplo ---------- */

function seedState() {
  const s = defaultState();
  const mk = currentMonthKey();
  const M = (n) => shiftMonth(mk, -n); // n meses atrás

  const mkClient = (name, company, email, phone) =>
    ({ id: uid(), name, company, email, phone, notes: '', demo: true, createdAt: `${M(5)}-01` });

  const c1 = mkClient('Marina Duarte', 'Café Aurora', 'marina@cafeaurora.com.br', '(11) 98811-2233');
  const c2 = mkClient('Pedro Sales', 'TechNova', 'pedro@technova.io', '(11) 97744-5566');
  const c3 = mkClient('Luísa Braga', 'Studio Mar', 'luisa@studiomar.com', '(21) 99655-7788');
  const c4 = mkClient('Rafael Pinto', 'Bloom Cosméticos', 'rafael@bloom.com.br', '(31) 98533-1100');
  const c5 = mkClient('Ana Cardoso', 'Rota 21 Turismo', 'ana@rota21.tur.br', '(48) 99122-3344');
  s.clients.push(c1, c2, c3, c4, c5);

  const tx = (type, desc, cents, month, day, opts) => ({
    id: uid(),
    type,
    description: desc,
    amount: cents,
    date: `${month}-${String(day).padStart(2, '0')}`,
    category: opts.cat,
    clientId: opts.client ? opts.client.id : null,
    status: opts.status || 'pago',
    notes: '',
    demo: true,
  });

  const T = s.transactions;

  // mensalidade TechNova (retainer) — todos os meses
  for (let i = 5; i >= 0; i--) {
    T.push(tx('receita', 'Retainer mensal — design de produto', 350000, M(i), 5,
      { cat: 'Mensalidade / retainer', client: c2, status: i === 0 ? 'pendente' : 'pago' }));
  }

  // projetos
  T.push(tx('receita', 'Identidade visual completa', 780000, M(5), 18, { cat: 'Projeto', client: c1 }));
  T.push(tx('receita', 'Cardápio e materiais impressos', 240000, M(4), 9, { cat: 'Projeto', client: c1 }));
  T.push(tx('receita', 'Website institucional', 620000, M(4), 22, { cat: 'Projeto', client: c3 }));
  T.push(tx('receita', 'Consultoria de marca (4h)', 96000, M(3), 11, { cat: 'Consultoria', client: c4 }));
  T.push(tx('receita', 'Embalagens — linha primavera', 540000, M(3), 27, { cat: 'Projeto', client: c4 }));
  T.push(tx('receita', 'Social media kit', 180000, M(2), 8, { cat: 'Projeto', client: c5 }));
  T.push(tx('receita', 'Landing page campanha', 320000, M(2), 19, { cat: 'Projeto', client: c3 }));
  T.push(tx('receita', 'Rebranding — fase 1', 450000, M(1), 14, { cat: 'Projeto', client: c5 }));
  T.push(tx('receita', 'Licença de ilustrações', 85000, M(1), 25, { cat: 'Licenciamento', client: c1 }));
  T.push(tx('receita', 'Rebranding — fase 2', 450000, M(0), 10, { cat: 'Projeto', client: c5, status: 'pendente' }));
  T.push(tx('receita', 'Manual de marca', 210000, M(0), 3, { cat: 'Projeto', client: c4 }));

  // despesas recorrentes
  for (let i = 5; i >= 0; i--) {
    T.push(tx('despesa', 'Adobe Creative Cloud', 28000, M(i), 6, { cat: 'Software & assinaturas' }));
    T.push(tx('despesa', 'Figma Professional', 15500, M(i), 6, { cat: 'Software & assinaturas' }));
    T.push(tx('despesa', 'Contabilidade', 40000, M(i), 10, { cat: 'Impostos & taxas' }));
    T.push(tx('despesa', 'Coworking', 65000, M(i), 2, { cat: 'Escritório' }));
    T.push(tx('despesa', 'DAS — Simples Nacional', 55000 + i * 3000, M(i), 20, { cat: 'Impostos & taxas' }));
  }

  // despesas pontuais
  T.push(tx('despesa', 'Monitor 4K 27"', 265000, M(4), 15, { cat: 'Equipamentos' }));
  T.push(tx('despesa', 'Ilustrador freelancer — Bloom', 120000, M(3), 29, { cat: 'Freelancers & terceiros' }));
  T.push(tx('despesa', 'Curso de motion design', 89000, M(2), 4, { cat: 'Educação' }));
  T.push(tx('despesa', 'Anúncios Instagram', 30000, M(2), 16, { cat: 'Marketing' }));
  T.push(tx('despesa', 'Mesa digitalizadora', 145000, M(1), 8, { cat: 'Equipamentos' }));
  T.push(tx('despesa', 'Redator freelancer — Rota 21', 80000, M(0), 7, { cat: 'Freelancers & terceiros' }));
  T.push(tx('despesa', 'Uber — reuniões', 9800, M(0), 12, { cat: 'Transporte', status: 'pendente' }));

  return s;
}

/* ---------- consultas ---------- */

function clientById(id) {
  return state.clients.find((c) => c.id === id) || null;
}

function txInRange(range) {
  return state.transactions.filter((t) =>
    (!range.from || t.date >= range.from) && (!range.to || t.date <= range.to));
}

function sumBy(list, pred) {
  let acc = 0;
  for (const t of list) if (pred(t)) acc += t.amount;
  return acc;
}

/* períodos do dashboard */
function periodRange(period) {
  const mk = currentMonthKey();
  switch (period) {
    case 'este-mes': return monthRange(mk);
    case 'mes-passado': return monthRange(shiftMonth(mk, -1));
    case '3m': return { from: monthRange(shiftMonth(mk, -2)).from, to: monthRange(mk).to };
    case '6m': return { from: monthRange(shiftMonth(mk, -5)).from, to: monthRange(mk).to };
    case 'ano': return { from: `${mk.slice(0, 4)}-01-01`, to: `${mk.slice(0, 4)}-12-31` };
    default: return { from: null, to: null };
  }
}

/* período imediatamente anterior, de mesmo tamanho (em meses) */
function previousRange(period) {
  const mk = currentMonthKey();
  switch (period) {
    case 'este-mes': return monthRange(shiftMonth(mk, -1));
    case 'mes-passado': return monthRange(shiftMonth(mk, -2));
    case '3m': return { from: monthRange(shiftMonth(mk, -5)).from, to: monthRange(shiftMonth(mk, -3)).to };
    case '6m': return { from: monthRange(shiftMonth(mk, -11)).from, to: monthRange(shiftMonth(mk, -6)).to };
    case 'ano': {
      const y = Number(mk.slice(0, 4)) - 1;
      return { from: `${y}-01-01`, to: `${y}-12-31` };
    }
    default: return null;
  }
}

function monthsOfPeriod(period) {
  const mk = currentMonthKey();
  const back = (n) => {
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(mk, -i));
    return out;
  };
  switch (period) {
    case 'este-mes': return [mk];
    case 'mes-passado': return [shiftMonth(mk, -1)];
    case '3m': return back(3);
    case '6m': return back(6);
    case 'ano': {
      const y = mk.slice(0, 4);
      return Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
    }
    default: { // tudo: do primeiro lançamento até hoje, máx. 12 meses
      if (!state.transactions.length) return [mk];
      let first = state.transactions[0].date;
      for (const t of state.transactions) if (t.date < first) first = t.date;
      const months = [];
      let cur = monthKey(first);
      while (cur <= mk && months.length < 240) { months.push(cur); cur = shiftMonth(cur, 1); }
      return months.slice(-12);
    }
  }
}

/* ---------- toast ---------- */

let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------- roteador ---------- */

const routes = {
  dashboard: renderDashboard,
  clientes: renderClientes,
  lancamentos: renderLancamentos,
};

let uiState = {
  period: '6m',
  txFilters: { type: 'todos', status: 'todos', month: '', search: '' },
  clientSearch: '',
};

function currentRoute() {
  const hashRoute = location.hash.replace(/^#\//, '');
  return routes[hashRoute] ? hashRoute : 'dashboard';
}

function navigate() {
  const route = currentRoute();
  document.querySelectorAll('.main-nav a').forEach((a) => {
    const active = a.dataset.route === route;
    a.classList.toggle('active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  render();
}

function render() {
  const app = $('#app');
  app.replaceChildren();
  routes[currentRoute()](app);
  updateDemoButton();
}

/* ==========================================================================
   DASHBOARD
   ========================================================================== */

function renderDashboard(app) {
  const range = periodRange(uiState.period);
  const txs = txInRange(range);

  const receitas = sumBy(txs, (t) => t.type === 'receita' && t.status === 'pago');
  const despesas = sumBy(txs, (t) => t.type === 'despesa');
  const saldo = receitas - despesas;
  const aReceber = sumBy(txs, (t) => t.type === 'receita' && t.status === 'pendente');

  const prevRange = previousRange(uiState.period);
  let prev = null;
  if (prevRange) {
    const ptxs = txInRange(prevRange);
    prev = {
      receitas: sumBy(ptxs, (t) => t.type === 'receita' && t.status === 'pago'),
      despesas: sumBy(ptxs, (t) => t.type === 'despesa'),
    };
    prev.saldo = prev.receitas - prev.despesas;
  }

  app.append(
    h('div', { class: 'view-head' },
      h('div', null,
        h('h1', null, 'Dashboard'),
        h('p', { class: 'subtitle' }, 'Visão geral das finanças do estúdio')),
    ),
    h('div', { class: 'filter-row' },
      h('label', { class: 'filter-label', for: 'period-select' }, 'Período'),
      periodSelect(),
    ),
    kpiRow({ receitas, despesas, saldo, aReceber, prev }),
    h('div', { class: 'charts-grid' },
      fluxoCard(),
      categoriasCard(txs),
    ),
    recentesCard(txs),
  );
}

function periodSelect() {
  const sel = h('select', { id: 'period-select', 'aria-label': 'Período do dashboard' },
    h('option', { value: 'este-mes' }, 'Este mês'),
    h('option', { value: 'mes-passado' }, 'Mês passado'),
    h('option', { value: '3m' }, 'Últimos 3 meses'),
    h('option', { value: '6m' }, 'Últimos 6 meses'),
    h('option', { value: 'ano' }, 'Este ano'),
    h('option', { value: 'tudo' }, 'Tudo'),
  );
  sel.value = uiState.period;
  sel.addEventListener('change', () => {
    uiState.period = sel.value;
    render();
  });
  return sel;
}

function deltaEl(cur, prevVal, upIsGood) {
  if (prevVal === null || prevVal === undefined) return null;
  if (prevVal === 0) {
    return h('div', { class: 'stat-delta' }, cur === 0 ? 'sem movimento anterior' : '— vs período anterior');
  }
  const pct = ((cur - prevVal) / Math.abs(prevVal)) * 100;
  const up = pct >= 0;
  const cls = up ? (upIsGood ? 'up-good' : 'up-bad') : (upIsGood ? 'down-bad' : 'down-good');
  const arrow = up ? '▲' : '▼';
  return h('div', { class: `stat-delta ${cls}` },
    `${arrow} ${Math.abs(pct).toFixed(0)}% vs período anterior`);
}

function kpiRow({ receitas, despesas, saldo, aReceber, prev }) {
  const tile = (label, cents, delta, extraClass) =>
    h('div', { class: 'card stat-tile' },
      h('div', { class: 'stat-label' }, label),
      h('div', { class: `stat-value ${extraClass || ''}` }, fmtMoney(cents)),
      delta);

  return h('div', { class: 'kpi-row' },
    tile('Receitas recebidas', receitas, prev && deltaEl(receitas, prev.receitas, true)),
    tile('Despesas', despesas, prev && deltaEl(despesas, prev.despesas, false)),
    tile('Saldo', saldo, prev && deltaEl(saldo, prev.saldo, true)),
    tile('A receber (pendente)', aReceber,
      h('div', { class: 'stat-delta' }, 'receitas ainda não pagas')),
  );
}

/* ----- gráfico: fluxo de caixa (colunas agrupadas, 2 séries) ----- */

function fluxoCard() {
  const months = monthsOfPeriod(uiState.period);
  const buckets = months.map((mk) => {
    const range = monthRange(mk);
    const txs = txInRange(range);
    return {
      mk,
      receita: sumBy(txs, (t) => t.type === 'receita' && t.status === 'pago'),
      despesa: sumBy(txs, (t) => t.type === 'despesa'),
    };
  });

  const card = h('div', { class: 'card' },
    h('h2', { class: 'card-title' }, 'Fluxo de caixa'),
    h('p', { class: 'card-sub' }, 'Receitas recebidas × despesas, por mês (R$)'),
    h('div', { class: 'chart-legend' },
      h('span', { class: 'legend-item' },
        h('span', { class: 'legend-swatch', style: `background:${SERIES.receita}` }), 'Receitas'),
      h('span', { class: 'legend-item' },
        h('span', { class: 'legend-swatch', style: `background:${SERIES.despesa}` }), 'Despesas'),
    ),
  );

  const wrap = h('div', { class: 'chart-wrap' });
  card.append(wrap);

  const hasData = buckets.some((b) => b.receita > 0 || b.despesa > 0);
  if (!hasData) {
    wrap.append(h('div', { class: 'chart-empty' }, 'Sem lançamentos no período.'));
    return card;
  }

  // desenha após inserir no DOM (precisa da largura real)
  requestAnimationFrame(() => drawFluxoChart(wrap, buckets));

  // tabela de dados (acessibilidade — os valores nunca dependem só do hover)
  const table = h('table', { class: 'data-table' },
    h('thead', null, h('tr', null,
      h('th', null, 'Mês'), h('th', { class: 'num' }, 'Receitas'), h('th', { class: 'num' }, 'Despesas'))),
    h('tbody', null, buckets.map((b) => h('tr', null,
      h('td', null, fmtMonthShort(b.mk)),
      h('td', { class: 'num' }, fmtMoney(b.receita)),
      h('td', { class: 'num' }, fmtMoney(b.despesa))))),
  );
  card.append(h('div', { class: 'chart-data' },
    h('details', null, h('summary', null, 'Ver dados em tabela'), h('div', { class: 'table-wrap' }, table))));

  return card;
}

function niceTicks(maxValue, count) {
  if (maxValue <= 0) return { max: 1, ticks: [0, 1] };
  const rough = maxValue / count;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  let step = pow;
  for (const mult of [1, 2, 2.5, 5, 10]) {
    if (pow * mult >= rough) { step = pow * mult; break; }
  }
  const max = Math.ceil(maxValue / step) * step;
  const ticks = [];
  for (let v = 0; v <= max + step / 2; v += step) ticks.push(v);
  return { max, ticks };
}

function drawFluxoChart(wrap, buckets) {
  wrap.replaceChildren();
  const width = Math.max(wrap.clientWidth || 560, 280);
  const height = 240;
  const pad = { top: 10, right: 8, bottom: 26, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...buckets.map((b) => Math.max(b.receita, b.despesa)));
  const { max, ticks } = niceTicks(maxVal, 4);
  const y = (v) => pad.top + plotH - (v / max) * plotH;

  const svg = svgEl('svg', {
    class: 'chart-svg', width: '100%', height,
    viewBox: `0 0 ${width} ${height}`, role: 'img',
    'aria-label': 'Gráfico de colunas: receitas e despesas por mês',
  });

  // gridlines + rótulos do eixo Y
  for (const t of ticks) {
    const yy = y(t);
    svg.append(svgEl('line', { class: 'gridline', x1: pad.left, x2: width - pad.right, y1: yy, y2: yy }));
    svg.append(svgEl('text', {
      class: 'tick-label', x: pad.left - 8, y: yy + 4, 'text-anchor': 'end',
    }, fmtMoneyCompact(t)));
  }

  const band = plotW / buckets.length;
  const colW = Math.min(24, Math.max(8, band * 0.26));
  const gap = 2; // respiro entre colunas vizinhas

  const tooltip = h('div', { class: 'chart-tooltip' });

  buckets.forEach((b, i) => {
    const cx = pad.left + band * i + band / 2;
    const g = svgEl('g', { class: 'band', tabindex: 0, role: 'img',
      'aria-label': `${fmtMonthLong(b.mk)}: receitas ${fmtMoney(b.receita)}, despesas ${fmtMoney(b.despesa)}` });

    g.append(svgEl('rect', {
      class: 'band-bg', x: pad.left + band * i, y: pad.top,
      width: band, height: plotH, fill: 'transparent',
    }));

    const bars = [
      { x: cx - colW - gap / 2, v: b.receita, color: SERIES.receita },
      { x: cx + gap / 2, v: b.despesa, color: SERIES.despesa },
    ];
    for (const bar of bars) {
      if (bar.v <= 0) continue;
      const top = y(bar.v);
      const hgt = pad.top + plotH - top;
      const r = Math.min(4, hgt); // topo arredondado (extremidade do dado), base reta
      const d = [
        `M ${bar.x} ${pad.top + plotH}`,
        `V ${top + r}`,
        `Q ${bar.x} ${top} ${bar.x + r} ${top}`,
        `H ${bar.x + colW - r}`,
        `Q ${bar.x + colW} ${top} ${bar.x + colW} ${top + r}`,
        `V ${pad.top + plotH}`,
        'Z',
      ].join(' ');
      g.append(svgEl('path', { d, fill: bar.color }));
    }

    // rótulo do mês
    svg.append(svgEl('text', {
      class: 'tick-label', x: cx, y: height - 8, 'text-anchor': 'middle',
    }, fmtMonthShort(b.mk)));

    const show = (evt) => {
      tooltip.replaceChildren(
        h('div', { class: 'tt-title' }, fmtMonthLong(b.mk)),
        h('div', { class: 'tt-row' },
          h('span', { class: 'tt-key', style: `border-color:${SERIES.receita}` }),
          h('span', { class: 'tt-label' }, 'Receitas'),
          h('span', { class: 'tt-value' }, fmtMoney(b.receita))),
        h('div', { class: 'tt-row' },
          h('span', { class: 'tt-key', style: `border-color:${SERIES.despesa}` }),
          h('span', { class: 'tt-label' }, 'Despesas'),
          h('span', { class: 'tt-value' }, fmtMoney(b.despesa))),
      );
      tooltip.classList.add('visible');
      positionTooltip(wrap, tooltip, evt, cx / width);
      g.classList.add('hover-band');
    };
    const hide = () => { tooltip.classList.remove('visible'); g.classList.remove('hover-band'); };

    g.addEventListener('pointermove', show);
    g.addEventListener('pointerleave', hide);
    g.addEventListener('focus', show);
    g.addEventListener('blur', hide);

    svg.append(g);
  });

  // linha de base
  svg.append(svgEl('line', {
    class: 'baseline', x1: pad.left, x2: width - pad.right,
    y1: pad.top + plotH, y2: pad.top + plotH,
  }));

  wrap.append(svg, tooltip);
}

function positionTooltip(wrap, tooltip, evt, xRatio) {
  const rect = wrap.getBoundingClientRect();
  const ttW = tooltip.offsetWidth || 160;
  const ttH = tooltip.offsetHeight || 70;
  let x, yPos;
  if (evt && typeof evt.clientX === 'number' && evt.clientX > 0) {
    x = evt.clientX - rect.left + 14;
    yPos = evt.clientY - rect.top - ttH - 10;
  } else {
    x = xRatio * rect.width + 14;
    yPos = 10;
  }
  if (x + ttW > rect.width - 4) x = x - ttW - 28;
  if (x < 4) x = 4;
  if (yPos < 4) yPos = 4;
  if (yPos + ttH > rect.height - 4) yPos = rect.height - ttH - 4;
  tooltip.style.left = `${x}px`;
  tooltip.style.top = `${yPos}px`;
}

/* ----- gráfico: despesas por categoria (barras horizontais, 1 matiz) ----- */

function categoriasCard(txs) {
  const byCat = new Map();
  for (const t of txs) {
    if (t.type !== 'despesa') continue;
    byCat.set(t.category, (byCat.get(t.category) || 0) + t.amount);
  }
  const rows = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((acc, [, v]) => acc + v, 0);

  const card = h('div', { class: 'card' },
    h('h2', { class: 'card-title' }, 'Despesas por categoria'),
    h('p', { class: 'card-sub' }, 'No período selecionado (R$)'),
  );

  if (!rows.length) {
    card.append(h('div', { class: 'chart-empty' }, 'Sem despesas no período.'));
    return card;
  }

  const maxVal = rows[0][1];
  const list = h('div', { class: 'cat-rows' });
  for (const [cat, val] of rows) {
    const pct = total > 0 ? (val / total) * 100 : 0;
    const pctLabel = pct > 0 && pct < 1 ? '<1%' : `${pct.toFixed(0)}%`;
    list.append(h('div', { class: 'cat-row', title: `${cat}: ${fmtMoney(val)} (${pctLabel} do total)` },
      h('span', { class: 'cat-name' }, cat),
      h('span', { class: 'cat-track' },
        h('span', { class: 'cat-bar', style: `width:${Math.max((val / maxVal) * 100, 1.5)}%` })),
      h('span', { class: 'cat-value' }, fmtMoney(val), ' ',
        h('span', { class: 'cat-pct' }, pctLabel)),
    ));
  }
  card.append(list);
  return card;
}

/* ----- lançamentos recentes ----- */

function recentesCard(txs) {
  const recent = [...txs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  const card = h('div', { class: 'card' },
    h('h2', { class: 'card-title' }, 'Lançamentos recentes'),
    h('p', { class: 'card-sub' }, 'Os últimos movimentos do período'),
  );

  if (!recent.length) {
    card.append(h('div', { class: 'chart-empty' }, 'Nenhum lançamento no período. ',
      h('a', { href: '#/lancamentos', style: 'color:var(--accent)' }, 'Criar lançamento')));
    return card;
  }

  const tbody = h('tbody', null, recent.map((t) => {
    const client = t.clientId ? clientById(t.clientId) : null;
    return h('tr', null,
      h('td', null, fmtDate(t.date)),
      h('td', null,
        h('div', { class: 'td-main' }, t.description),
        client ? h('div', { class: 'td-sub' }, client.company || client.name) : null),
      h('td', null, typeChip(t.type)),
      h('td', null, statusBadge(t, true)),
      h('td', { class: `num ${t.type === 'receita' ? 'amount-pos' : 'amount-neg'}` },
        (t.type === 'receita' ? '+ ' : '− ') + fmtMoney(t.amount)),
    );
  }));

  card.append(h('div', { class: 'table-wrap' },
    h('table', { class: 'data-table' },
      h('thead', null, h('tr', null,
        h('th', null, 'Data'), h('th', null, 'Descrição'), h('th', null, 'Tipo'),
        h('th', null, 'Status'), h('th', { class: 'num' }, 'Valor'))),
      tbody)));
  return card;
}

function typeChip(type) {
  return h('span', { class: 'type-chip' },
    h('span', { class: 'swatch', style: `background:${SERIES[type]}` }),
    type === 'receita' ? 'Receita' : 'Despesa');
}

function statusBadge(t, staticBadge) {
  const isPago = t.status === 'pago';
  const label = isPago ? '✓ Pago' : '◷ Pendente';
  const cls = `badge ${isPago ? 'badge-pago' : 'badge-pendente'}`;
  if (staticBadge) return h('span', { class: `${cls} badge-static` }, label);
  return h('button', {
    type: 'button', class: cls,
    title: 'Clique para alternar entre pago e pendente',
    'aria-label': `Status: ${isPago ? 'pago' : 'pendente'}. Clique para alternar.`,
    onclick: () => {
      t.status = isPago ? 'pendente' : 'pago';
      saveState();
      render();
      toast(`Marcado como ${t.status}.`);
    },
  }, label);
}

/* ==========================================================================
   CLIENTES
   ========================================================================== */

function renderClientes(app) {
  const search = uiState.clientSearch.trim().toLowerCase();
  const clients = state.clients
    .filter((c) => !search ||
      c.name.toLowerCase().includes(search) ||
      (c.company || '').toLowerCase().includes(search) ||
      (c.email || '').toLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const searchInput = h('input', {
    type: 'text', placeholder: 'Buscar cliente…', value: uiState.clientSearch,
    'aria-label': 'Buscar cliente',
  });
  searchInput.addEventListener('input', () => {
    uiState.clientSearch = searchInput.value;
    render();
    const el = $('.filter-row input[type="text"]');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });

  app.append(
    h('div', { class: 'view-head' },
      h('div', null,
        h('h1', null, 'Clientes'),
        h('p', { class: 'subtitle' }, `${state.clients.length} cliente${state.clients.length === 1 ? '' : 's'} cadastrado${state.clients.length === 1 ? '' : 's'}`)),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openClientForm() }, '+ Novo cliente'),
    ),
    h('div', { class: 'filter-row' }, searchInput),
  );

  if (!clients.length) {
    app.append(h('div', { class: 'card empty-state' },
      h('h2', null, state.clients.length ? 'Nenhum cliente encontrado' : 'Nenhum cliente ainda'),
      h('p', null, state.clients.length
        ? 'Tente outro termo de busca.'
        : 'Cadastre seu primeiro cliente para vincular receitas a ele.'),
      !state.clients.length &&
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openClientForm() }, '+ Novo cliente'),
    ));
    return;
  }

  const rows = clients.map((c) => {
    const txs = state.transactions.filter((t) => t.clientId === c.id);
    const recebido = sumBy(txs, (t) => t.type === 'receita' && t.status === 'pago');
    const pendente = sumBy(txs, (t) => t.type === 'receita' && t.status === 'pendente');
    return h('tr', null,
      h('td', null,
        h('div', { class: 'td-main' }, c.name),
        c.company ? h('div', { class: 'td-sub' }, c.company) : null),
      h('td', null,
        c.email ? h('div', { class: 'td-sub' }, c.email) : null,
        c.phone ? h('div', { class: 'td-sub' }, c.phone) : null),
      h('td', { class: 'num' }, String(txs.length)),
      h('td', { class: 'num amount-pos' }, fmtMoney(recebido)),
      h('td', { class: 'num' }, pendente > 0 ? fmtMoney(pendente) : '—'),
      h('td', null, h('div', { class: 'row-actions' },
        h('button', {
          type: 'button', class: 'btn-icon', title: 'Editar cliente',
          'aria-label': `Editar ${c.name}`, onclick: () => openClientForm(c),
        }, '✎'),
        h('button', {
          type: 'button', class: 'btn-icon', title: 'Excluir cliente',
          'aria-label': `Excluir ${c.name}`, onclick: () => deleteClient(c),
        }, '🗑'),
      )),
    );
  });

  app.append(h('div', { class: 'card' },
    h('div', { class: 'table-wrap' },
      h('table', { class: 'data-table' },
        h('thead', null, h('tr', null,
          h('th', null, 'Cliente'), h('th', null, 'Contato'),
          h('th', { class: 'num' }, 'Lançamentos'),
          h('th', { class: 'num' }, 'Recebido'),
          h('th', { class: 'num' }, 'A receber'),
          h('th', null, ''))),
        h('tbody', null, rows)))));
}

function deleteClient(c) {
  const n = state.transactions.filter((t) => t.clientId === c.id).length;
  const msg = n > 0
    ? `Excluir o cliente "${c.name}"?\n\n${n} lançamento(s) vinculados serão mantidos, mas ficarão sem cliente.`
    : `Excluir o cliente "${c.name}"?`;
  if (!confirm(msg)) return;
  for (const t of state.transactions) if (t.clientId === c.id) t.clientId = null;
  state.clients = state.clients.filter((x) => x.id !== c.id);
  saveState();
  render();
  toast('Cliente excluído.');
}

function openClientForm(client) {
  const isEdit = Boolean(client);
  const modal = $('#modal');
  modal.replaceChildren();

  const errEl = h('div', { class: 'field-error', role: 'alert' });
  const nameIn = h('input', { type: 'text', id: 'f-name', required: true, maxlength: 120, value: client?.name || '' });
  const companyIn = h('input', { type: 'text', id: 'f-company', maxlength: 120, value: client?.company || '' });
  const emailIn = h('input', { type: 'email', id: 'f-email', maxlength: 160, value: client?.email || '' });
  const phoneIn = h('input', { type: 'tel', id: 'f-phone', maxlength: 40, value: client?.phone || '' });
  const notesIn = h('textarea', { id: 'f-notes', maxlength: 600 }, client?.notes || '');

  const form = h('form', { novalidate: true },
    h('div', { class: 'form-grid' },
      h('div', { class: 'field' }, h('label', { for: 'f-name' }, 'Nome *'), nameIn),
      h('div', { class: 'field' }, h('label', { for: 'f-company' }, 'Empresa / marca'), companyIn),
      h('div', { class: 'field' }, h('label', { for: 'f-email' }, 'E-mail'), emailIn),
      h('div', { class: 'field' }, h('label', { for: 'f-phone' }, 'Telefone'), phoneIn),
      h('div', { class: 'field full' }, h('label', { for: 'f-notes' }, 'Observações'), notesIn),
      h('div', { class: 'field full' }, errEl),
    ),
    h('div', { class: 'modal-actions' },
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => modal.close() }, 'Cancelar'),
      h('button', { type: 'submit', class: 'btn btn-primary' }, isEdit ? 'Salvar alterações' : 'Cadastrar cliente'),
    ),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameIn.value.trim();
    if (!name) { errEl.textContent = 'Informe o nome do cliente.'; nameIn.focus(); return; }
    const email = emailIn.value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errEl.textContent = 'E-mail inválido.'; emailIn.focus(); return;
    }
    const data = {
      name,
      company: companyIn.value.trim(),
      email,
      phone: phoneIn.value.trim(),
      notes: notesIn.value.trim(),
    };
    if (isEdit) {
      Object.assign(client, data);
      delete client.demo;
    } else {
      state.clients.push({ id: uid(), createdAt: todayStr(), ...data });
    }
    saveState();
    modal.close();
    render();
    toast(isEdit ? 'Cliente atualizado.' : 'Cliente cadastrado.');
  });

  modal.append(
    h('div', { class: 'modal-head' },
      h('h2', { id: 'modal-title' }, isEdit ? 'Editar cliente' : 'Novo cliente'),
      h('button', { type: 'button', class: 'btn-icon', 'aria-label': 'Fechar', onclick: () => modal.close() }, '✕')),
    h('div', { class: 'modal-body' }, form),
  );
  modal.showModal();
  nameIn.focus();
}

/* ==========================================================================
   LANÇAMENTOS
   ========================================================================== */

function renderLancamentos(app) {
  const f = uiState.txFilters;
  const search = f.search.trim().toLowerCase();

  const txs = state.transactions
    .filter((t) => f.type === 'todos' || t.type === f.type)
    .filter((t) => f.status === 'todos' || t.status === f.status)
    .filter((t) => !f.month || monthKey(t.date) === f.month)
    .filter((t) => {
      if (!search) return true;
      const client = t.clientId ? clientById(t.clientId) : null;
      return t.description.toLowerCase().includes(search) ||
        t.category.toLowerCase().includes(search) ||
        (client && (client.name.toLowerCase().includes(search) ||
          (client.company || '').toLowerCase().includes(search)));
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const totReceitas = sumBy(txs, (t) => t.type === 'receita');
  const totDespesas = sumBy(txs, (t) => t.type === 'despesa');

  const mkSelect = (aria, options, value, onchange) => {
    const sel = h('select', { 'aria-label': aria },
      options.map(([v, label]) => h('option', { value: v }, label)));
    sel.value = value;
    sel.addEventListener('change', () => onchange(sel.value));
    return sel;
  };

  const monthIn = h('input', { type: 'month', 'aria-label': 'Filtrar por mês', value: f.month });
  monthIn.addEventListener('change', () => { f.month = monthIn.value; render(); });

  const searchIn = h('input', { type: 'text', placeholder: 'Buscar…', value: f.search, 'aria-label': 'Buscar lançamento' });
  searchIn.addEventListener('input', () => {
    f.search = searchIn.value;
    render();
    const el = $('.filter-row input[type="text"]');
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  });

  app.append(
    h('div', { class: 'view-head' },
      h('div', null,
        h('h1', null, 'Lançamentos'),
        h('p', { class: 'subtitle' },
          `${txs.length} lançamento${txs.length === 1 ? '' : 's'} · Receitas ${fmtMoney(totReceitas)} · Despesas ${fmtMoney(totDespesas)}`)),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openTxForm() }, '+ Novo lançamento'),
    ),
    h('div', { class: 'filter-row' },
      mkSelect('Filtrar por tipo',
        [['todos', 'Todos os tipos'], ['receita', 'Receitas'], ['despesa', 'Despesas']],
        f.type, (v) => { f.type = v; render(); }),
      mkSelect('Filtrar por status',
        [['todos', 'Todos os status'], ['pago', 'Pagos'], ['pendente', 'Pendentes']],
        f.status, (v) => { f.status = v; render(); }),
      monthIn,
      searchIn,
    ),
  );

  if (!txs.length) {
    app.append(h('div', { class: 'card empty-state' },
      h('h2', null, state.transactions.length ? 'Nenhum lançamento encontrado' : 'Nenhum lançamento ainda'),
      h('p', null, state.transactions.length
        ? 'Ajuste os filtros ou a busca.'
        : 'Registre receitas e despesas para acompanhar o caixa do estúdio.'),
      !state.transactions.length &&
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => openTxForm() }, '+ Novo lançamento'),
    ));
    return;
  }

  const rows = txs.map((t) => {
    const client = t.clientId ? clientById(t.clientId) : null;
    return h('tr', null,
      h('td', null, fmtDate(t.date)),
      h('td', null,
        h('div', { class: 'td-main' }, t.description),
        client ? h('div', { class: 'td-sub' }, client.company || client.name) : null),
      h('td', null, h('span', { class: 'td-sub' }, t.category)),
      h('td', null, typeChip(t.type)),
      h('td', null, statusBadge(t)),
      h('td', { class: `num ${t.type === 'receita' ? 'amount-pos' : 'amount-neg'}` },
        (t.type === 'receita' ? '+ ' : '− ') + fmtMoney(t.amount)),
      h('td', null, h('div', { class: 'row-actions' },
        h('button', {
          type: 'button', class: 'btn-icon', title: 'Editar lançamento',
          'aria-label': `Editar ${t.description}`, onclick: () => openTxForm(t),
        }, '✎'),
        h('button', {
          type: 'button', class: 'btn-icon', title: 'Excluir lançamento',
          'aria-label': `Excluir ${t.description}`,
          onclick: () => {
            if (!confirm(`Excluir o lançamento "${t.description}" (${fmtMoney(t.amount)})?`)) return;
            state.transactions = state.transactions.filter((x) => x.id !== t.id);
            saveState();
            render();
            toast('Lançamento excluído.');
          },
        }, '🗑'),
      )),
    );
  });

  app.append(h('div', { class: 'card' },
    h('div', { class: 'table-wrap' },
      h('table', { class: 'data-table' },
        h('thead', null, h('tr', null,
          h('th', null, 'Data'), h('th', null, 'Descrição'), h('th', null, 'Categoria'),
          h('th', null, 'Tipo'), h('th', null, 'Status'),
          h('th', { class: 'num' }, 'Valor'), h('th', null, ''))),
        h('tbody', null, rows)))));
}

function openTxForm(tx) {
  const isEdit = Boolean(tx);
  const modal = $('#modal');
  modal.replaceChildren();

  let type = tx?.type || 'receita';

  const errEl = h('div', { class: 'field-error', role: 'alert' });
  const descIn = h('input', { type: 'text', id: 'f-desc', maxlength: 160, value: tx?.description || '' });
  const amountIn = h('input', {
    type: 'text', id: 'f-amount', inputmode: 'decimal', placeholder: '0,00',
    value: tx ? fmtMoneyInput(tx.amount) : '',
  });
  const dateIn = h('input', { type: 'date', id: 'f-date', value: tx?.date || todayStr() });
  const catSel = h('select', { id: 'f-cat' });
  const clientSel = h('select', { id: 'f-client' });
  const statusSel = h('select', { id: 'f-status' },
    h('option', { value: 'pago' }, 'Pago'),
    h('option', { value: 'pendente' }, 'Pendente'));
  statusSel.value = tx?.status || 'pago';

  function fillCategories() {
    catSel.replaceChildren(...CATEGORIES[type].map((c) => h('option', { value: c }, c)));
    if (tx && tx.type === type && CATEGORIES[type].includes(tx.category)) catSel.value = tx.category;
  }

  function fillClients() {
    clientSel.replaceChildren(
      h('option', { value: '' }, '— Sem cliente —'),
      ...[...state.clients]
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
        .map((c) => h('option', { value: c.id }, c.company ? `${c.name} (${c.company})` : c.name)),
    );
    clientSel.value = tx?.clientId || '';
  }

  fillCategories();
  fillClients();

  const segReceita = h('button', { type: 'button', 'aria-pressed': String(type === 'receita') }, 'Receita');
  const segDespesa = h('button', { type: 'button', 'aria-pressed': String(type === 'despesa') }, 'Despesa');
  const setType = (t2) => {
    type = t2;
    segReceita.setAttribute('aria-pressed', String(t2 === 'receita'));
    segDespesa.setAttribute('aria-pressed', String(t2 === 'despesa'));
    fillCategories();
  };
  segReceita.addEventListener('click', () => setType('receita'));
  segDespesa.addEventListener('click', () => setType('despesa'));

  const form = h('form', { novalidate: true },
    h('div', { class: 'form-grid' },
      h('div', { class: 'field full' },
        h('label', null, 'Tipo'),
        h('div', { class: 'seg', role: 'group', 'aria-label': 'Tipo de lançamento' }, segReceita, segDespesa)),
      h('div', { class: 'field full' }, h('label', { for: 'f-desc' }, 'Descrição *'), descIn),
      h('div', { class: 'field' }, h('label', { for: 'f-amount' }, 'Valor (R$) *'), amountIn,
        h('span', { class: 'hint' }, 'ex.: 1.250,00')),
      h('div', { class: 'field' }, h('label', { for: 'f-date' }, 'Data *'), dateIn),
      h('div', { class: 'field' }, h('label', { for: 'f-cat' }, 'Categoria'), catSel),
      h('div', { class: 'field' }, h('label', { for: 'f-status' }, 'Status'), statusSel),
      h('div', { class: 'field full' }, h('label', { for: 'f-client' }, 'Cliente'), clientSel),
      h('div', { class: 'field full' }, errEl),
    ),
    h('div', { class: 'modal-actions' },
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => modal.close() }, 'Cancelar'),
      h('button', { type: 'submit', class: 'btn btn-primary' }, isEdit ? 'Salvar alterações' : 'Adicionar lançamento'),
    ),
  );

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const description = descIn.value.trim();
    if (!description) { errEl.textContent = 'Informe a descrição.'; descIn.focus(); return; }
    const amount = parseMoney(amountIn.value);
    if (amount === null || amount <= 0) {
      errEl.textContent = 'Informe um valor válido, maior que zero (ex.: 1.250,00).';
      amountIn.focus();
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIn.value)) {
      errEl.textContent = 'Informe uma data válida.';
      dateIn.focus();
      return;
    }
    const data = {
      type,
      description,
      amount,
      date: dateIn.value,
      category: catSel.value,
      clientId: clientSel.value || null,
      status: statusSel.value,
    };
    if (isEdit) {
      Object.assign(tx, data);
      delete tx.demo;
    } else {
      state.transactions.push({ id: uid(), ...data });
    }
    saveState();
    modal.close();
    render();
    toast(isEdit ? 'Lançamento atualizado.' : 'Lançamento adicionado.');
  });

  modal.append(
    h('div', { class: 'modal-head' },
      h('h2', { id: 'modal-title' }, isEdit ? 'Editar lançamento' : 'Novo lançamento'),
      h('button', { type: 'button', class: 'btn-icon', 'aria-label': 'Fechar', onclick: () => modal.close() }, '✕')),
    h('div', { class: 'modal-body' }, form),
  );
  modal.showModal();
  descIn.focus();
}

/* ==========================================================================
   DADOS: exportar / importar / limpar
   ========================================================================== */

function updateDemoButton() {
  const hasDemo = state.clients.some((c) => c.demo) || state.transactions.some((t) => t.demo);
  $('#btn-demo-clear').hidden = !hasDemo;
}

function setupDataActions() {
  $('#btn-export').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `tm-financas-${todayStr()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast('Backup exportado.');
  });

  const fileInput = $('#import-file');
  $('#btn-import').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.clients) || !Array.isArray(data.transactions)) {
          throw new Error('estrutura inválida');
        }
        if (!confirm(`Importar ${data.clients.length} cliente(s) e ${data.transactions.length} lançamento(s)?\n\nIsso substituirá os dados atuais.`)) return;
        state = { ...defaultState(), ...data };
        saveState();
        render();
        toast('Dados importados.');
      } catch {
        toast('Arquivo inválido — use um backup exportado por este sistema.');
      }
    };
    reader.readAsText(file);
  });

  $('#btn-demo-clear').addEventListener('click', () => {
    const nc = state.clients.filter((c) => c.demo).length;
    const nt = state.transactions.filter((t) => t.demo).length;
    if (!confirm(`Remover os dados de exemplo (${nc} clientes e ${nt} lançamentos)?\n\nSeus próprios registros serão mantidos.`)) return;
    state.clients = state.clients.filter((c) => !c.demo);
    state.transactions = state.transactions.filter((t) => !t.demo);
    saveState();
    render();
    toast('Dados de exemplo removidos.');
  });

  $('#btn-wipe').addEventListener('click', () => {
    if (!confirm('Apagar TODOS os dados (clientes e lançamentos)?\n\nEssa ação não pode ser desfeita. Exporte um backup antes, se precisar.')) return;
    state = defaultState();
    saveState();
    render();
    toast('Todos os dados foram apagados.');
  });
}

/* ---------- inicialização ---------- */

function init() {
  state = loadState();
  if (!state) {
    state = seedState();
    saveState();
  }

  $('#btn-novo-lancamento').addEventListener('click', () => openTxForm());
  setupDataActions();

  window.addEventListener('hashchange', navigate);

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (currentRoute() === 'dashboard') render();
    }, 150);
  });

  if (!location.hash) location.replace('#/dashboard');
  navigate();
}

document.addEventListener('DOMContentLoaded', init);
