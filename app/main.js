// 禾间账本 · 主逻辑：账本状态、hash 路由、弹窗表单与帆布包插画。
// 零网络请求；数据保存在 localStorage，示例数据来自 data.js 的 HeJian。
const Store = (() => {
  const KEY = 'hejian-book-v2';
  let data;
  try {
    const raw = localStorage.getItem(KEY);
    data = raw ? JSON.parse(raw) : null;
    if (!data || !Array.isArray(data.rows) || !data.plan || !Array.isArray(data.plan.goals)) data = HeJian.sampleBook();
  } catch { data = HeJian.sampleBook(); }

  const save = () => localStorage.setItem(KEY, JSON.stringify(data));
  const uid = (p) => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const money = (fen, decimals) => {
    const yuan = Math.round(fen) / 100;
    const abs = Math.abs(yuan).toLocaleString('en-US', { minimumFractionDigits: decimals ?? (Math.round(fen) % 100 ? 2 : 0), maximumFractionDigits: 2 });
    return (yuan < 0 ? '−¥' : '¥') + abs;
  };

  function summary() {
    const rows = data.rows, caps = data.caps;
    const spent = {}; let income = 0, expense = 0;
    for (const id of Object.keys(caps)) spent[id] = 0;
    for (const r of rows) {
      if (r.category === 'income') income += r.amount;
      else { expense += r.amount; spent[r.category] = (spent[r.category] || 0) + r.amount; }
    }
    const cap = Object.values(caps).reduce((a, b) => a + b, 0);
    const due = data.bills.filter((b) => !b.paid).reduce((n, b) => n + b.amount, 0);
    return { income, expense, cap, remaining: cap - expense, spent, due };
  }

  // 某分类的“可用预算”：预算减去已花，再减去该分类里待付的账单。
  const freeBudget = (book, cat) => {
    const spent = book.rows.filter((r) => r.category === cat).reduce((n, r) => n + r.amount, 0);
    const planned = book.bills.filter((b) => !b.paid && b.category === cat).reduce((n, b) => n + b.amount, 0);
    return book.caps[cat] - spent - planned;
  };

  // 逐日现金：实际余额记到 11 月 28 日（记账截至日），之后按待付账单预测。
  function cashForecast() {
    const asOf = 28;
    const days = [{ day: 0, income: 0, expense: 0, saved: 0, pending: 0, cash: data.plan.opening, projected: data.plan.opening, items: [] }];
    for (let d = 1; d <= 30; d++) {
      const items = [];
      let income = 0, expense = 0, saved = 0;
      for (const r of data.rows.filter((r) => r.day === d)) {
        items.push({ name: r.name, type: HeJian.categories[r.category]?.[0] || '家庭收入', amount: r.category === 'income' ? r.amount : -r.amount });
        if (r.category === 'income') income += r.amount; else expense += r.amount;
      }
      for (const t of data.plan.transfers.filter((t) => t.day === d)) {
        saved += t.amount;
        items.push({ name: '转入 ' + (data.plan.goals.find((g) => g.id === t.goal)?.name || '储蓄目标'), type: '储蓄转入', amount: -t.amount });
      }
      const due = data.bills.filter((b) => !b.paid && b.day === d);
      const pending = due.reduce((n, b) => n + b.amount, 0);
      for (const b of due) items.push({ name: b.name, type: '待付账单', amount: -b.amount });
      const prev = days[d - 1];
      const cash = prev.cash + income - expense - saved - (d <= asOf ? pending : 0);
      const projected = d <= asOf ? cash : prev.projected + income - expense - saved - pending;
      days.push({ day: d, income, expense, saved, pending, cash, projected, items });
    }
    // 余下日程的最低预计：只看记账日及之后，避免月初付房租的低点误导。
    const low = days.slice(asOf).reduce((a, b) => (b.projected <= a.projected ? b : a));
    return { days, asOf, current: days[asOf].cash, end: days[30].projected, low };
  }

  function goalBalances() {
    return data.plan.goals.map((g) => {
      const added = data.plan.transfers.filter((t) => t.goal === g.id).reduce((n, t) => n + t.amount, 0);
      return { ...g, balance: g.opening + added, added };
    });
  }

  return { data, save, uid, money, summary, freeBudget, cashForecast, goalBalances };
})();

// ---------- 弹窗表单 ----------
const Forms = (() => {
  const dialog = document.querySelector('#editor');
  const form = document.querySelector('#entry-form');
  const fields = document.querySelector('#fields');
  let onSave = null;

  function open(title, body, save, danger) {
    onSave = save;
    fields.innerHTML = '<div class="dialog-head"><h2 id="form-title">' + title + '</h2>' +
      '<button type="button" class="icon-btn" data-close aria-label="关闭">×</button></div>' +
      body + '<p id="form-error" role="alert"></p>' +
      '<div class="form-actions">' + (danger || '') + '<button type="button" class="quiet" data-close>取消</button><button class="primary">保存</button></div>';
    dialog.showModal();
    const first = fields.querySelector('input,select');
    if (first) first.focus();
  }

  const sel = (name, values, current) => '<select name="' + name + '">' +
    values.map(([v, n]) => '<option value="' + v + '"' + (v === current ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>';
  const field = (label, inner) => '<label class="field">' + label + inner + '</label>';
  const numField = (label, name, value, attrs) => field(label, '<input type="number" name="' + name + '" min="0.01" step="0.01" inputmode="decimal" required value="' + value + '"' + (attrs || '') + '>');
  const catOptions = (current) => [['income', HeJian.incomeLabel], ...Object.keys(HeJian.categories).map((c) => [c, HeJian.categories[c][0]])];
  const err = (msg) => { document.querySelector('#form-error').textContent = msg; return false; };

  function record(row) {
    const isNew = !row;
    const r = row || { day: 28, name: '', category: 'food', amount: 0, member: '林予' };
    open(isNew ? '记一笔' : '编辑收支',
      field('日期', '<input type="number" name="day" min="1" max="30" required value="' + r.day + '">') +
      field('名称', '<input type="text" name="name" required maxlength="40" value="' + Views.escape(r.name) + '">') +
      '<div class="pair">' + field('分类', sel('category', catOptions(), r.category)) +
      field('成员', sel('member', HeJian.members.map((m) => [m, m]), r.member)) + '</div>' +
      numField('金额（元）', 'amount', r.amount ? (r.amount / 100).toFixed(2) : ''),
      (f) => {
        const day = Number(f.day.value), amount = Math.round(Number(f.amount.value) * 100);
        if (!Number.isInteger(day) || day < 1 || day > 30) return err('日期填 1 到 30 之间的天数。');
        if (!f.name.value.trim()) return err('先写清楚这笔是什么。');
        if (!amount || amount <= 0) return err('金额要大于 0。');
        const rec = { id: r.id || Store.uid('row'), day, name: f.name.value.trim(), category: f.category.value, amount, member: f.member.value };
        if (isNew) Store.data.rows.push(rec);
        else Object.assign(row, rec);
        Store.save(); Router.render();
        return true;
      },
      isNew ? '' : '<button type="button" class="danger" data-delete>删除这笔</button>');
  }

  function bill(b) {
    const isNew = !b;
    const x = b || { day: 29, name: '', category: 'bills', amount: 0 };
    open(isNew ? '添加待付账单' : '编辑账单',
      field('名称', '<input type="text" name="name" required maxlength="40" value="' + Views.escape(x.name) + '">') +
      '<div class="pair">' + field('付款日期', '<input type="number" name="day" min="1" max="30" required value="' + x.day + '">') +
      field('分类', sel('category', Object.keys(HeJian.categories).map((c) => [c, HeJian.categories[c][0]]), x.category)) + '</div>' +
      numField('金额（元）', 'amount', x.amount ? (x.amount / 100).toFixed(2) : ''),
      (f) => {
        const day = Number(f.day.value), amount = Math.round(Number(f.amount.value) * 100);
        if (!Number.isInteger(day) || day < 1 || day > 30) return err('日期填 1 到 30 之间的天数。');
        if (!f.name.value.trim()) return err('先写清楚这笔账单是什么。');
        if (!amount || amount <= 0) return err('金额要大于 0。');
        const rec = { id: x.id || Store.uid('bill'), name: f.name.value.trim(), day, category: f.category.value, amount, paid: x.paid || null };
        if (isNew) Store.data.bills.push(rec); else Object.assign(b, rec);
        Store.save(); Router.render();
        return true;
      });
  }

  function payBill(b) {
    open('登记支付',
      '<p>把「' + Views.escape(b.name) + '」记为已付，账本会同步生成一笔 ' + Store.money(b.amount) + ' 的支出。</p>' +
      field('付款日期', '<input type="number" name="day" min="1" max="30" required value="' + b.day + '">'),
      (f) => {
        const day = Number(f.day.value);
        if (!Number.isInteger(day) || day < 1 || day > 30) return err('日期填 1 到 30 之间的天数。');
        const row = { id: Store.uid('row'), day, name: b.name, category: b.category, amount: b.amount, member: '全家' };
        Store.data.rows.push(row); b.paid = row.id;
        Store.save(); Router.render();
        return true;
      });
  }

  function undoBill(b) {
    open('撤销入账',
      '<p>撤销后，「' + Views.escape(b.name) + '」回到待付，关联的 ' + Store.money(b.amount) + ' 支出记录也会一并删除。</p>',
      () => {
        Store.data.rows = Store.data.rows.filter((r) => r.id !== b.paid);
        b.paid = null;
        Store.save(); Router.render();
        return true;
      });
  }

  function capEdit(cat) {
    const name = HeJian.categories[cat][0];
    open('调整' + name + '预算', numField('月预算（元）', 'amount', (Store.data.caps[cat] / 100).toFixed(2)),
      (f) => {
        const amount = Math.round(Number(f.amount.value) * 100);
        if (!amount || amount <= 0) return err('预算要大于 0。');
        Store.data.caps[cat] = amount;
        Store.save(); Router.render();
        return true;
      });
  }

  function opening() {
    open('设置月初现金', numField('月初可用现金（元）', 'amount', (Store.data.plan.opening / 100).toFixed(2)),
      (f) => {
        const amount = Math.round(Number(f.amount.value) * 100);
        if (Number.isNaN(amount) || amount < 0) return err('月初现金不能为负。');
        Store.data.plan.opening = amount;
        Store.save(); Router.render();
        return true;
      });
  }

  function deposit(goalId) {
    const goals = Store.goalBalances();
    const g = goals.find((x) => x.id === goalId) || goals[0];
    const cash = Store.cashForecast().current;
    open('转入' + g.name,
      '<p>当前可用现金 ' + Store.money(cash) + '。转入会减少可用现金。</p>' +
      field('目标', sel('goal', goals.map((x) => [x.id, x.name]), g.id)) +
      '<div class="pair">' + numField('转入金额（元）', 'amount', '') +
      field('日期', '<input type="number" name="day" min="1" max="30" required value="28">') + '</div>',
      (f) => {
        const amount = Math.round(Number(f.amount.value) * 100), day = Number(f.day.value);
        if (!amount || amount <= 0) return err('转入金额要大于 0。');
        if (amount > Store.cashForecast().current) return err('超过当前可用现金 ' + Store.money(Store.cashForecast().current) + '。');
        if (!Number.isInteger(day) || day < 1 || day > 30) return err('日期填 1 到 30 之间的天数。');
        Store.data.plan.transfers.push({ id: Store.uid('tr'), goal: f.goal.value, day, amount });
        Store.save(); Router.render();
        return true;
      });
  }

  function newGoal() {
    open('新建储蓄目标',
      field('目标名称', '<input type="text" name="name" required maxlength="20" value="">') +
      numField('目标金额（元）', 'amount', ''),
      (f) => {
        const amount = Math.round(Number(f.amount.value) * 100);
        if (!f.name.value.trim()) return err('先给目标起个名字。');
        if (!amount || amount <= 0) return err('目标金额要大于 0。');
        Store.data.plan.goals.push({ id: Store.uid('goal'), name: f.name.value.trim(), target: amount, opening: 0 });
        Store.save(); Router.render();
        return true;
      });
  }

  function reverseTransfer(id) {
    const t = Store.data.plan.transfers.find((x) => x.id === id);
    const g = Store.data.plan.goals.find((x) => x.id === t.goal);
    open('撤销转入', '<p>撤销 11/' + t.day + ' 转入「' + Views.escape(g.name) + '」的 ' + Store.money(t.amount) + '，这笔钱回到可用现金。</p>',
      () => {
        Store.data.plan.transfers = Store.data.plan.transfers.filter((x) => x.id !== id);
        Store.save(); Router.render();
        return true;
      });
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (onSave && onSave(form.elements)) dialog.close();
  });
  fields.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) dialog.close();
    if (e.target.closest('[data-delete]')) {
      const id = form.dataset.rowId;
      Store.data.rows = Store.data.rows.filter((r) => r.id !== id);
      Store.save(); dialog.close(); Router.render();
    }
  });

  return {
    record: (row) => { form.dataset.rowId = row ? row.id : ''; record(row); },
    bill, payBill, undoBill, capEdit, opening, deposit, newGoal, reverseTransfer
  };
})();

// ---------- 帆布包插画：总览票据里的一只手绘购物袋 ----------
function paintMarketBag() {
  const c = document.querySelector('#market-art');
  if (!c || !c.getContext) return;
  const dpr = window.devicePixelRatio || 1, w = 118, h = 82;
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  g.strokeStyle = '#f2dc92'; g.fillStyle = '#f2dc92';
  g.lineWidth = 2.4; g.lineCap = 'round';
  // 提手
  g.beginPath(); g.arc(44, 34, 13, Math.PI, 0); g.stroke();
  g.beginPath(); g.arc(76, 34, 13, Math.PI, 0); g.stroke();
  // 袋身
  g.beginPath(); g.moveTo(24, 38); g.lineTo(96, 38); g.lineTo(90, 74); g.lineTo(30, 74); g.closePath();
  g.fillStyle = '#e8d7a1'; g.fill();
  g.strokeStyle = '#d7c37f'; g.lineWidth = 1.4; g.stroke();
  // 编织横纹
  g.strokeStyle = '#cbb271';
  for (const y of [48, 58, 68]) { g.beginPath(); g.moveTo(28, y); g.lineTo(92, y); g.stroke(); }
  // 袋口露出的一点菜蔬
  g.fillStyle = '#8fb08a'; g.beginPath(); g.ellipse(40, 36, 10, 5, -.4, 0, 7); g.fill();
  g.fillStyle = '#d7744b'; g.beginPath(); g.arc(58, 35, 5, 0, 7); g.fill();
  g.fillStyle = '#e5be72'; g.beginPath(); g.arc(74, 36, 4.5, 0, 7); g.fill();
}

// ---------- 路由 ----------
const Router = (() => {
  const content = document.querySelector('#content');
  const routes = {
    overview: () => Views.overview(),
    ledger: (p) => Views.ledger(p),
    budgets: () => Views.budgets(),
    bills: () => Views.bills(),
    cash: (p) => Views.cashPage(p),
    goals: () => Views.goalsPage()
  };

  function render() {
    const [path, query] = (location.hash || '#overview').replace(/^#/, '').split('?');
    const page = routes[path] ? path : 'overview';
    content.innerHTML = routes[page](new URLSearchParams(query || ''));
    document.querySelectorAll('nav a').forEach((a) =>
      a.setAttribute('aria-current', a.getAttribute('href') === '#' + page ? 'page' : 'false'));
    document.querySelector('#storage').textContent =
      '数据保存在此浏览器 · ' + Store.data.rows.length + ' 笔收支、' + Store.data.plan.goals.length + ' 个储蓄目标';
    if (page === 'ledger') bindLedger();
    if (page === 'budgets') bindBudgets();
    paintMarketBag();
    window.__shotReady = true;
    document.title = '禾间账本 · ' + document.querySelector('h1').textContent;
  }

  function bindLedger() {
    for (const id of ['search-records', 'filter-cat', 'filter-member'])
      document.querySelector('#' + id).addEventListener('input', Views.updateRecords);
    const params = new URLSearchParams((location.hash.split('?')[1] || ''));
    const cat = params.get('cat') || (params.get('type') === 'expense' ? 'expenses' : '');
    if (cat) document.querySelector('#filter-cat').value = cat;
    Views.updateRecords();
  }

  function bindBudgets() {
    const form = document.querySelector('#transfer-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = form.elements, amount = Math.round(Number(f.amount.value) * 100);
      if (!amount || amount <= 0 || f.from.value === f.to.value) return;
      if (amount > Math.min(Store.freeBudget(Store.data, f.from.value), Store.data.caps[f.from.value] - 1)) return;
      Store.data.caps[f.from.value] -= amount;
      Store.data.caps[f.to.value] += amount;
      Store.save(); render();
    });
    form.addEventListener('input', () => Views.previewTransfer(form));
    Views.previewTransfer(form);
  }

  // 全站事件委托：弹窗触发与行内操作。
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-new],[data-edit],[data-pay],[data-undo],[data-cap],[data-deposit],[data-goal],[data-reverse],[data-new-bill],[data-opening]');
    if (!t) return;
    if (t.hasAttribute('data-new')) Forms.record();
    else if (t.hasAttribute('data-edit')) Forms.record(Store.data.rows.find((r) => r.id === t.dataset.edit));
    else if (t.hasAttribute('data-pay')) Forms.payBill(Store.data.bills.find((b) => b.id === t.dataset.pay));
    else if (t.hasAttribute('data-undo')) Forms.undoBill(Store.data.bills.find((b) => b.id === t.dataset.undo));
    else if (t.hasAttribute('data-cap')) Forms.capEdit(t.dataset.cap);
    else if (t.hasAttribute('data-deposit')) Forms.deposit(t.dataset.deposit);
    else if (t.hasAttribute('data-goal')) Forms.newGoal();
    else if (t.hasAttribute('data-reverse')) Forms.reverseTransfer(t.dataset.reverse);
    else if (t.hasAttribute('data-new-bill')) Forms.bill();
    else if (t.hasAttribute('data-opening')) Forms.opening();
  });

  window.addEventListener('hashchange', render);
  return { render };
})();

Router.render();
