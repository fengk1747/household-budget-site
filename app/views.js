// 禾间账本 · 视图层：六个页面全部由账本数据算出，不在别处写死数字。
// 依赖 data.js 的 HeJian 与 main.js 的 Store（调用时才解析，加载顺序不敏感）。
const Views = (() => {
  const cats = HeJian.categories;
  const money = (fen, decimals) => Store.money(fen, decimals);

  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const icons = {
    food: 'M4 11h16c-1 6-4 8-8 8s-7-2-8-8zm3 10h10M9 8l4-5m0 5 5-5',
    home: 'm3 11 9-7 9 7M6 10v10h12V10m-8 10v-6h4v6',
    child: 'M3 5q5-1 9 2 4-3 9-2v13q-5-1-9 2-4-3-9-2zm9 2v13',
    travel: 'M6 15V6q0-3 6-3t6 3v9q0 2-2 2H8q-2 0-2-2zm1-5h10M8 21l2-4m6 4-2-4M9 14h1m4 0h1',
    bills: 'm13 2-8 12h6l-1 8 9-13h-7z',
    play: 'M12 20 4 12C-1 5 7 1 12 7c5-6 13-2 8 5z',
    income: 'M4 9v10h16V9m-8 5V3m-4 6 4 5 4-5',
    calendar: 'M4 6h16v15H4zm0 5h16M8 3v6m8-6v6',
    edit: 'm4 20 5-1 11-11-4-4L5 15zm10-14 4 4',
    search: 'M16 11a5 5 0 1 1-10 0 5 5 0 0 1 10 0zm-1 4 5 5'
  };
  const icon = (id) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' + icons[id] + '"/></svg>';
  const accent = (id) => cats[id] ? cats[id][1] : '#46846c';
  const label = (id) => cats[id] ? cats[id][0] : HeJian.incomeLabel;
  const glyph = (id) => '<span class="glyph" style="--accent:' + accent(id) + '">' + icon(id) + '</span>';

  const heading = (title, aside) => '<section class="page-heading"><div><div class="period">' + icon('calendar') + '2026 年 11 月</div><h1>' + title + '</h1></div>' + (aside || '') + '</section>';
  const family = () => '<div class="family"><div class="avatars" aria-hidden="true"><i>林</i><i>陈</i><i>满</i></div><div><b>林家三口</b><small>林予、陈舟和小满</small></div></div>';
  const sectionTitle = (text, link, action) => '<div class="section-head"><h2>' + text + '</h2>' + (link ? '<a href="' + link + '">' + action + '</a>' : '') + '</div>';
  const amountStat = (name, value) => '<div><small>' + name + '</small><strong>' + money(value) + '</strong></div>';
  const options = (values, selected) => values.map(([v, n]) => '<option value="' + esc(v) + '"' + (v === selected ? ' selected' : '') + '>' + esc(n) + '</option>').join('');

  const sortedRows = () => [...Store.data.rows].reverse().sort((a, b) => b.day - a.day);

  function rowHtml(r) {
    const bill = Store.data.bills.find((b) => b.paid === r.id);
    const income = r.category === 'income';
    const open = bill ? 'href="#bills"' : 'data-edit="' + esc(r.id) + '"';
    const tag = bill ? 'a' : 'button';
    return '<' + tag + ' ' + open + ' class="row" aria-label="' + esc(r.name) + (bill ? '，查看对应账单' : '，编辑记录') + '">' +
      glyph(r.category) + '<span class="row-label"><b>' + esc(r.name) + '</b><small>' + label(r.category) + ' · ' + esc(r.member) + '</small></span>' +
      '<time>11/' + String(r.day).padStart(2, '0') + '</time><strong class="' + (income ? 'positive' : '') + '">' + (income ? '+' : '−') + money(r.amount) + '</strong></' + tag + '>';
  }

  function billRowHtml(b, withAction) {
    const paid = Boolean(b.paid);
    return '<div class="bill-row"><span class="date-tile"><small>11 月</small><b>' + b.day + '</b></span>' +
      '<span class="row-label"><b>' + esc(b.name) + '</b><small>' + label(b.category) + ' · ' + (paid ? '已入账' : '待支付') + '</small></span>' +
      '<strong>' + money(b.amount) + '</strong>' +
      (withAction ? '<button class="quiet" data-' + (paid ? 'undo' : 'pay') + '="' + esc(b.id) + '">' + (paid ? '撤销入账' : '登记支付') + '</button>' : '') + '</div>';
  }

  // ---------- 现金走势 SVG：实线为实际余额，虚线为待付预测 ----------
  function cashChart(flow, selectedDay) {
    const W = 500, H = 153, L = 49, R = 14, T = 13, B = 25;
    const vals = [...flow.days.map((d) => d.cash), ...flow.days.map((d) => d.projected)];
    const min = Math.min(0, ...vals), max = Math.max(100, ...vals);
    const rough = (max - min) / 3, order = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((n) => n * order).find((n) => n >= rough);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const x = (day) => L + (W - L - R) * day / 30;
    const y = (v) => T + (hi - v) * (H - T - B) / (hi - lo);
    const pt = (day, v) => x(day).toFixed(2) + ',' + y(v).toFixed(2);
    const actual = flow.days.slice(0, flow.asOf + 1).map((d) => pt(d.day, d.cash)).join(' ');
    const forecast = [pt(flow.asOf, flow.current), ...flow.days.slice(flow.asOf).map((d) => pt(d.day, d.projected))].join(' ');
    const ticks = [];
    for (let v = lo; v <= hi; v += step) {
      const text = Math.abs(v) >= 100000 ? Number((v / 1000000).toFixed(2)) + '万' : String(v / 100);
      ticks.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 7) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + text + '</text>');
    }
    const sel = flow.days[selectedDay ?? flow.asOf];
    const selVal = sel.day >= flow.asOf ? sel.projected : sel.cash;
    const peak = flow.days.slice(0, flow.asOf + 1).reduce((a, b) => (a.cash >= b.cash ? a : b));
    const tagX = Math.max(L + 4, Math.min(W - 112, x(peak.day) - 20));
    const tagY = Math.max(1, y(peak.cash) - 25);
    const tag = peak.day && peak.day !== sel.day
      ? '<g class="peak-tag"><circle cx="' + x(peak.day) + '" cy="' + y(peak.cash) + '" r="3.5"/><rect x="' + tagX + '" y="' + tagY + '" rx="4" width="95" height="18"/><text x="' + (tagX + 7) + '" y="' + (tagY + 13) + '">11/' + peak.day + ' · 月内高点</text></g>' : '';
    return '<svg class="cash-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="十一月每日可用现金走势，月底预计' + money(flow.end) + '"><g class="axes">' + ticks.join('') + '</g>' +
      '<polygon points="' + pt(0, lo) + ' ' + actual + ' ' + pt(flow.asOf, lo) + '" fill="#cce1d1" opacity=".73"/>' +
      '<polyline points="' + actual + '" fill="none" stroke="#317b65" stroke-width="3" stroke-linejoin="round"/>' +
      '<polyline points="' + forecast + '" fill="none" stroke="#bc6939" stroke-width="3" stroke-dasharray="4 3"/>' +
      '<path d="M' + x(sel.day) + ' ' + T + 'V' + y(selVal) + '" stroke="#9dac96" stroke-dasharray="3 4"/><circle cx="' + x(sel.day) + '" cy="' + y(selVal) + '" r="4.4" fill="#234d41" stroke="#fff" stroke-width="2"/>' +
      tag + [1, 7, 14, 21, 30].map((d) => '<text class="date-axis" x="' + x(d) + '" y="' + (H - 4) + '" text-anchor="middle">' + d + '日</text>').join('') + '</svg>';
  }
  const cashLegend = () => '<div class="chart-key"><span>实际余额</span><span>待付预测</span></div>';

  // ---------- 总览 ----------
  function overview() {
    const book = Store.data, s = Store.summary(), flow = Store.cashForecast();
    const free = s.remaining - s.due;
    const pending = book.bills.filter((b) => !b.paid).sort((a, b) => a.day - b.day);
    const goals = Store.goalBalances();
    const usedPct = Math.min(100, (s.expense / s.cap) * 100);
    const used = Object.keys(book.caps).sort((a, b) => s.spent[b] - s.spent[a]);
    const mix = used.map((id) => '<a aria-label="' + label(id) + '，查看支出" href="#ledger?cat=' + id + '" style="width:' + (s.expense ? 100 * s.spent[id] / s.expense : 0) + '%;background:' + accent(id) + '"></a>').join('');
    const meter = (id) => {
      const cap = book.caps[id], spent = s.spent[id], rate = spent / cap;
      return '<a class="meter-row" href="#ledger?cat=' + id + '"><span class="meter-name"><i style="background:' + accent(id) + '"></i>' + label(id) + '</span>' +
        '<span class="mini-bar"><i style="width:' + Math.min(100, rate * 100) + '%;background:' + accent(id) + '"></i></span>' +
        '<strong>' + money(spent) + '</strong><small class="' + (rate > 1 ? 'over' : '') + '">' + (rate > 1 ? '超 ' + money(spent - cap) : Math.round(rate * 100) + '%') + '</small></a>';
    };
    const mini = (g) => {
      const rate = Math.round((g.balance * 100) / g.target);
      return '<a class="saving-mini" href="#goals"><span><b>' + esc(g.name) + '</b><em>' + rate + '%</em></span>' +
        '<span class="goal-line"><i style="width:' + Math.min(100, rate) + '%"></i></span><small>' + money(g.balance) + ' / ' + money(g.target) + '</small></a>';
    };
    const stat = (name, val, link) => '<a href="' + link + '" class="overview-stat"><small>' + name + '</small><b>' + money(val) + '</b></a>';
    return heading('十一月家庭账本', '<div class="as-of">记账截至 <b>11 月 ' + flow.asOf + ' 日</b></div>') +
      '<section class="budget-ticket"><div class="available"><span class="ticket-label">付清账单后，本月预算可用</span><strong>' + money(free) + '</strong>' +
      '<small>预算 ' + money(s.cap) + ' 减去已花和待付</small><canvas id="market-art" aria-hidden="true"></canvas></div>' +
      '<div class="ticket-right"><div class="ticket-stats">' +
      stat('本月收入', s.income, '#ledger?cat=income') + stat('已记支出', s.expense, '#ledger?type=expense') + stat('待付账单', s.due, '#bills') + '</div>' +
      '<div class="ticket-bar"><i style="width:' + usedPct + '%"></i><i style="width:' + Math.min(100 - usedPct, (s.due / s.cap) * 100) + '%"></i></div>' +
      '<div class="ticket-caption"><span>已用预算 ' + Math.round((s.expense / s.cap) * 100) + '%</span><a href="#budgets">预算分配</a></div></div></section>' +
      '<div class="dashboard-grid">' +
      '<section class="panel"><div class="kicker">支出构成</div>' + sectionTitle('分类支出与预算', '#budgets', '调整预算') +
      '<div class="expense-mix">' + mix + '</div><div class="meter-labels"><span>分类</span><span>预算使用</span><span>已支出</span><span>进度</span></div><div class="meters">' + used.map(meter).join('') + '</div></section>' +
      '<section class="panel"><div class="kicker">现金</div>' + sectionTitle('十一月现金走势', '#cash', '逐日查看') +
      '<div class="chart-top"><div><small>当前可用现金</small><strong>' + money(flow.current) + '</strong></div>' + cashLegend() + '</div>' +
      cashChart(flow) + '<a class="forecast-note" href="#cash?day=' + flow.low.day + '">余下日程最低预计 <b>11/' + flow.low.day + ' · ' + money(flow.low.projected) + '</b></a></section>' +
      '<section class="panel task-card"><div class="kicker">付款</div>' + sectionTitle('接下来要付', '#bills', '全部账单') +
      (pending.length ? pending.slice(0, 2).map((b) => billRowHtml(b, true)).join('') : '<p>本月账单已结清。</p>') + '</section>' +
      '<section class="panel task-card"><div class="kicker">储蓄</div>' + sectionTitle('全家的储蓄目标', '#goals', '存入目标') +
      '<div class="goal-pair">' + goals.slice(0, 2).map(mini).join('') + '</div></section>' +
      '<section class="panel latest"><div class="kicker">流水</div>' + sectionTitle('最近收支', '#ledger', '全部 ' + book.rows.length + ' 笔') +
      sortedRows().slice(0, 2).map(rowHtml).join('') + '</section></div>';
  }

  // ---------- 收支明细 ----------
  function ledger(params) {
    const cat = params.get('cat') || (params.get('type') === 'expense' ? 'expenses' : '');
    return heading('收支明细', family()) + '<section class="panel all-ledger">' + sectionTitle('十一月流水', '', '') +
      '<div class="filters"><label class="search">' + icon('search') + '<input type="search" id="search-records" aria-label="搜索收支名称" placeholder="搜索收支名称"></label>' +
      '<label><span>分类</span><select id="filter-cat">' + options([['', '全部分类'], ['expenses', '全部支出'], ['income', HeJian.incomeLabel], ...Object.keys(cats).map((c) => [c, label(c)])], cat) + '</select></label>' +
      '<label><span>成员</span><select id="filter-member">' + options([['', '全部成员'], ...HeJian.members.map((m) => [m, m])], '') + '</select></label></div>' +
      '<p id="filter-total" class="filter-total" aria-live="polite"></p><div id="records-list"></div></section>';
  }
  function updateRecords() {
    const q = document.querySelector('#search-records').value.trim().toLowerCase();
    const c = document.querySelector('#filter-cat').value, m = document.querySelector('#filter-member').value;
    const rows = sortedRows().filter((r) =>
      (!c || (c === 'expenses' ? r.category !== 'income' : r.category === c)) &&
      (!m || r.member === m) && r.name.toLowerCase().includes(q));
    const sum = (isIncome) => rows.reduce((n, r) => n + ((r.category === 'income') === isIncome ? r.amount : 0), 0);
    document.querySelector('#filter-total').textContent = rows.length + ' 笔　·　收入 ' + money(sum(true)) + '　/　支出 ' + money(sum(false));
    document.querySelector('#records-list').innerHTML = rows.length
      ? rows.map(rowHtml).join('')
      : '<p class="empty">没有匹配的收支。可以更换分类、成员或搜索词。</p>';
  }

  // ---------- 分类预算 ----------
  function budgetTransferBox() {
    const book = Store.data, ids = Object.keys(book.caps);
    const ranked = ids.slice().sort((a, b) => Store.freeBudget(book, b) - Store.freeBudget(book, a));
    const from = ranked[0], to = ranked[ranked.length - 1];
    const need = Math.max(0, -Store.freeBudget(book, to));
    const amount = Math.min(need, Math.max(0, Store.freeBudget(book, from)));
    const planned = book.bills.filter((b) => !b.paid && b.category === to).reduce((n, b) => n + b.amount, 0);
    const context = need
      ? label(to) + (planned ? '预留 ' + money(planned) + ' 待付款后' : '当前') + '还差 ' + money(need) + '。'
      : '各分类都能覆盖已登记的支出与待付款。';
    const pick = (id) => options(ids.map((c) => [c, label(c)]), id);
    return '<section class="transfer-box"><div><h2>给分类挪一点预算</h2><p>' + context + ' 调配不改变总预算。</p></div>' +
      '<form id="transfer-form"><label>从<select name="from">' + pick(from) + '</select></label>' +
      '<label>转到<select name="to">' + pick(to) + '</select></label>' +
      '<label>金额（元）<input name="amount" type="number" min=".01" step=".01" required value="' + (amount ? (amount / 100).toFixed(2) : '') + '"></label>' +
      '<button class="primary">确认调配</button><output id="transfer-preview" aria-live="polite"></output></form></section>';
  }
  function previewTransfer(form) {
    if (!form) return;
    const f = form.elements, a = Math.round(Number(f.amount.value) * 100);
    const free = Store.freeBudget(Store.data, f.from.value);
    const dest = Store.freeBudget(Store.data, f.to.value);
    const capLeft = Store.data.caps[f.from.value] - 1;
    const ok = f.from.value !== f.to.value && a > 0 && a <= Math.min(free, capLeft);
    const out = form.querySelector('output');
    out.textContent = f.from.value === f.to.value ? '请选择两个不同的分类。'
      : !a ? '可调出 ' + money(Math.max(0, free)) + '，填写金额可试算。'
      : !ok ? '预留待付款后，最多可调出 ' + money(Math.max(0, Math.min(free, capLeft))) + '。'
      : '调配后，' + label(f.from.value) + ' 可用 ' + money(free - a) + '，' + label(f.to.value) + ' 可用 ' + money(dest + a) + '（均已预留账单）。';
    form.querySelector('button').disabled = !ok;
  }
  function budgets() {
    const s = Store.summary();
    const over = Object.keys(cats).filter((id) => s.spent[id] > Store.data.caps[id]);
    const cards = Object.keys(cats).map((id) => {
      const cap = Store.data.caps[id], spent = s.spent[id], left = cap - spent;
      const pct = Math.round((100 * spent) / cap);
      return '<article class="panel envelope" style="--accent:' + accent(id) + '"><header>' + glyph(id) + '<h2>' + label(id) + '</h2>' +
        '<button data-cap="' + id + '" class="icon-btn" aria-label="调整' + label(id) + '预算">' + icon('edit') + '</button></header>' +
        '<div class="budget-amount"><b>' + money(spent) + '</b><small> / ' + money(cap) + '</small></div>' +
        '<div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
        '<div class="envelope-foot"><span class="' + (left < 0 ? 'warn' : '') + '">' + (left < 0 ? '超出 ' : '可用 ') + money(Math.abs(left)) + '</span><a href="#ledger?cat=' + id + '">查看明细</a></div></article>';
    }).join('');
    return heading('分类预算', family()) +
      '<div class="summary-strip">' + amountStat('月度总预算', s.cap) + amountStat('已经使用', s.expense) + amountStat('预算余额', s.remaining) + '</div>' +
      budgetTransferBox() +
      '<div class="section-head"><h2>六个预算信封</h2><small>' + (over.length ? over.map(label).join('、') + ' 已超预算' : '各项均在预算内') + '</small></div>' +
      '<div class="envelopes">' + cards + '</div>';
  }

  // ---------- 家庭账单 ----------
  function bills() {
    const all = Store.data.bills;
    const pending = all.filter((b) => !b.paid).sort((a, b) => a.day - b.day);
    const paid = all.filter((b) => b.paid).sort((a, b) => b.day - a.day);
    const s = Store.summary();
    return heading('家庭账单', '<button data-new-bill class="secondary">＋ 添加待付</button>') +
      '<div class="summary-strip">' + amountStat('待付合计 · ' + pending.length + ' 笔', s.due) +
      amountStat('已付合计 · ' + paid.length + ' 笔', paid.reduce((n, b) => n + b.amount, 0)) +
      amountStat('预留后预算', s.remaining - s.due) + '</div>' +
      '<div class="bill-columns"><section class="panel">' + sectionTitle('待付日程', '', '') +
      (pending.map((b) => billRowHtml(b, true)).join('') || '<p>本月账单已结清。</p>') + '</section>' +
      '<section class="panel">' + sectionTitle('已付记录', '', '') +
      (paid.map((b) => billRowHtml(b, true)).join('') || '<p>还没有入账的账单。</p>') + '</section></div>';
  }

  // ---------- 现金日历 ----------
  function cashPage(params) {
    const book = Store.data, flow = Store.cashForecast();
    const n = Number(params.get('day'));
    const day = Number.isInteger(n) && n >= 1 && n <= 30 ? n : flow.asOf;
    const pick = flow.days[day];
    const cells = flow.days.slice(1).map((d) => {
      const net = d.income - d.expense - d.saved - d.pending;
      const text = !net ? '—' : (net > 0 ? '+' : '−') + money(Math.abs(net));
      const compact = Math.abs(net) >= 100000
        ? (net > 0 ? '+' : '−') + Number((Math.abs(net) / 100000).toFixed(1)) + '千'
        : text.replace('¥', '');
      return '<a href="#cash?day=' + d.day + '" class="cal-day ' + (d.pending ? 'due-day' : net > 0 ? 'in-day' : '') + '" ' +
        (day === d.day ? 'aria-current="date"' : '') + ' aria-label="11月' + d.day + '日，净额' + text + '"><b>' + d.day + '</b>' +
        '<small><span>' + text + '</span><em>' + compact + '</em></small></a>';
    }).join('');
    const entries = pick.items.map((i) => '<div class="day-entry"><span><b>' + esc(i.name) + '</b><small>' + i.type + '</small></span>' +
      '<strong class="' + (i.amount > 0 ? 'positive' : '') + '">' + (i.amount >= 0 ? '+' : '−') + money(Math.abs(i.amount)) + '</strong></div>').join('');
    return heading('现金日历', '<button class="secondary" data-opening>设置月初现金</button>') +
      '<div class="summary-strip">' + amountStat('月初可用现金', book.plan.opening) + amountStat('当前可用现金', flow.current) + amountStat('月底预计现金', flow.end) + '</div>' +
      '<div class="cash-layout"><section class="panel"><div class="section-head"><h2>11 月逐日收支</h2><small>点击日期查款项</small></div>' +
      '<div class="calendar">' + ['一', '二', '三', '四', '五', '六', '日'].map((d) => '<span class="weekday">' + d + '</span>').join('') +
      '<span class="blank-days" aria-hidden="true"></span>' + cells + '</div>' +
      '<p class="cal-key">绿底为净流入 · 杏色为含待付账单的日期</p></section>' +
      '<div class="cash-side"><section class="panel"><div class="kicker">' + (pick.pending || day > flow.asOf ? '预计日结' : '实际日结') + '</div><h2>11 月 ' + day + ' 日</h2>' +
      (entries || '<p class="empty">当天没有已登记的收支或账单。</p>') +
      '<div class="day-end"><span>日终可用现金</span><strong>' + money(day >= flow.asOf ? pick.projected : pick.cash) + '</strong></div></section>' +
      '<section class="panel"><div class="section-head"><h2>月底走向</h2></div>' + cashLegend() + cashChart(flow, day) +
      '<p class="form-note">含已登记的储蓄转入和待付账单。到期未付的款项按记账日预留。</p></section></div></div>';
  }

  // ---------- 储蓄目标 ----------
  function goalsPage() {
    const book = Store.data, goals = Store.goalBalances();
    const total = (k) => goals.reduce((n, g) => n + g[k], 0);
    const flow = Store.cashForecast();
    const cards = goals.map((g) => {
      const pct = Math.round((100 * g.balance) / g.target);
      return '<article class="panel savings-card"><div class="section-head"><h2>' + esc(g.name) + '</h2><strong>' + pct + '%</strong></div>' +
        '<div class="saved-value">' + money(g.balance) + ' <small>/ ' + money(g.target) + '</small></div>' +
        '<div class="goal-line"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
        '<div class="envelope-foot"><span>还差 ' + money(Math.max(0, g.target - g.balance)) + '</span><button data-deposit="' + esc(g.id) + '" class="quiet">转入储蓄</button></div></article>';
    }).join('');
    const records = [...book.plan.transfers].reverse().sort((a, b) => b.day - a.day).map((t) =>
      '<div class="day-entry"><time>11/' + t.day + '</time><b>' + esc(goals.find((g) => g.id === t.goal).name) + '</b>' +
      '<strong>' + money(t.amount) + '</strong><button class="quiet" data-reverse="' + esc(t.id) + '">撤销转入</button></div>').join('');
    return heading('家庭储蓄目标', '<button class="secondary" data-goal>＋ 新建目标</button>') +
      '<div class="summary-strip">' + amountStat('已存入目标', total('balance')) + amountStat('本月新存', total('added')) + amountStat('当前可用现金', flow.current) + '</div>' +
      '<div class="goal-cards">' + cards + '</div>' +
      '<section class="panel goal-records">' + sectionTitle('本月存入记录', '', '') +
      '<p class="table-key">转入会减少可用现金，日常支出和分类预算保持独立。</p>' +
      (records || '<p>尚无转入记录，可以从任一目标存入第一笔。</p>') + '</section>';
  }

  return { overview, ledger, updateRecords, budgets, bills, cashPage, goalsPage, previewTransfer, options, escape: esc, label, icon, heading, family, amountStat, billRow: billRowHtml };
})();
