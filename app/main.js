// 家庭预算网站 · 主逻辑：hash 路由 + 状态 + 交互。
// 数据保存在 localStorage（key 见下），可恢复示例数据；零网络请求。
import { defaultData, TODAY, MONTHS, fmt } from './data.js';
import * as V from './views.js';

const LS_KEY = 'household-budget-v1';
const app = document.getElementById('app');
const modalBox = document.getElementById('modal');

let data;
try {
  const raw = localStorage.getItem(LS_KEY);
  data = raw ? JSON.parse(raw) : defaultData();
  if (!data || !Array.isArray(data.transactions) || !Array.isArray(data.bills) || !Array.isArray(data.goals)) data = defaultData();
} catch {
  data = defaultData();
}
let month = '2026-11';
let editCat = null;
let filter = { type: 'all', cat: 'all' };

function save() { localStorage.setItem(LS_KEY, JSON.stringify(data)); }
function uid(p) { return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function ctx() { return { data, month, editCat, filter }; }

function route() {
  const h = location.hash || '#/';
  const m = h.match(/^#\/goals\/([^/?]+)/);
  if (m) return { page: 'goal-detail', id: decodeURIComponent(m[1]) };
  if (h.startsWith('#/transactions')) return { page: 'transactions' };
  if (h.startsWith('#/plan')) return { page: 'plan' };
  if (h.startsWith('#/goals')) return { page: 'goals' };
  return { page: 'overview' };
}

function render() {
  window.__shotReady = false;
  const r = route();
  const C = ctx();
  let html = '';
  if (r.page === 'transactions') html = V.transactionsView(C);
  else if (r.page === 'plan') html = V.planView(C);
  else if (r.page === 'goals') html = V.goalsView(C);
  else if (r.page === 'goal-detail') html = V.goalDetailView(C, r.id);
  else html = V.overviewView(C);
  app.innerHTML = html;
  document.querySelectorAll('.nav-link').forEach((a) => {
    const on = (r.page === 'overview' && a.dataset.page === 'overview')
      || (r.page === 'transactions' && a.dataset.page === 'transactions')
      || (r.page === 'plan' && a.dataset.page === 'plan')
      || ((r.page === 'goals' || r.page === 'goal-detail') && a.dataset.page === 'goals');
    a.classList.toggle('active', !!on);
  });
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function openModal(html) { modalBox.innerHTML = html; modalBox.hidden = false; }
function closeModal() { modalBox.innerHTML = ''; modalBox.hidden = true; }

// ---------- 账单支付 ----------
function payBill(id) {
  const b = data.bills.find((x) => x.id === id);
  if (!b || b.paidMonths.includes(month)) return;
  b.paidMonths.push(month);
  const day = String(b.day).padStart(2, '0');
  data.transactions.push({ id: uid('tx'), date: `${month}-${day}`, type: 'expense', category: b.category, amount: b.amount, note: b.name, billId: b.id });
  save(); render();
}
function unpayBill(id) {
  const b = data.bills.find((x) => x.id === id);
  if (!b) return;
  b.paidMonths = b.paidMonths.filter((m) => m !== month);
  data.transactions = data.transactions.filter((t) => !(t.billId === id && t.date.slice(0, 7) === month));
  save(); render();
}

// ---------- CSV 导出 ----------
function exportCSV() {
  let list = V.txInMonth(data, month);
  if (filter.type !== 'all') list = list.filter((t) => t.type === filter.type);
  if (filter.cat !== 'all') list = list.filter((t) => t.category === filter.cat);
  const rows = [['日期', '类型', '分类', '备注', '金额（元）']];
  for (const t of [...list].sort((a, b) => (a.date < b.date ? -1 : 1))) {
    rows.push([t.date, t.type === 'income' ? '收入' : '支出', t.type === 'income' ? '' : V.catName(data, t.category), t.note, t.amount]);
  }
  const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `流水-${month}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- 点击委托 ----------
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'month-set') { month = el.dataset.month; editCat = null; render(); }
  else if (act === 'chart-month') { month = el.dataset.month; render(); }
  else if (act === 'add-tx') openModal(V.txModal(ctx(), null));
  else if (act === 'edit-tx') { const t = data.transactions.find((x) => x.id === el.dataset.id); if (t) openModal(V.txModal(ctx(), t)); }
  else if (act === 'del-tx') {
    const t = data.transactions.find((x) => x.id === el.dataset.id);
    if (t && confirm(`确定删除这笔「${t.note} ${fmt(t.amount)}」吗？`)) {
      data.transactions = data.transactions.filter((x) => x.id !== t.id);
      save(); render();
    }
  }
  else if (act === 'edit-budget') { editCat = el.dataset.cat; render(); const inp = document.querySelector('.budget-edit input'); if (inp) inp.focus(); }
  else if (act === 'cancel-edit') { editCat = null; render(); }
  else if (act === 'pay-bill') payBill(el.dataset.id);
  else if (act === 'unpay-bill') { if (confirm('撤销支付会删掉本月由这笔账单生成的支出流水，确定吗？')) unpayBill(el.dataset.id); }
  else if (act === 'add-bill') openModal(V.billModal(ctx(), null));
  else if (act === 'edit-bill') { const b = data.bills.find((x) => x.id === el.dataset.id); if (b) openModal(V.billModal(ctx(), b)); }
  else if (act === 'del-bill') {
    const b = data.bills.find((x) => x.id === el.dataset.id);
    if (b && confirm(`确定删除账单「${b.name}」吗？已生成的关联支出不会自动删除。`)) {
      data.bills = data.bills.filter((x) => x.id !== b.id);
      save(); render();
    }
  }
  else if (act === 'add-goal') openModal(V.goalModal(ctx(), null));
  else if (act === 'edit-goal') { const g = data.goals.find((x) => x.id === el.dataset.id); if (g) openModal(V.goalModal(ctx(), g)); }
  else if (act === 'goal-in') openModal(V.goalMoveModal(ctx(), el.dataset.id, 'in'));
  else if (act === 'goal-out') openModal(V.goalMoveModal(ctx(), el.dataset.id, 'out'));
  else if (act === 'reset-data') {
    if (confirm('确定恢复示例数据吗？你在本站做的所有修改都会被清除。')) {
      data = defaultData(); month = '2026-11'; editCat = null; save(); render();
    }
  }
  else if (act === 'export-csv') exportCSV();
  else if (act === 'close-modal') closeModal();
});

// 月份下拉与筛选下拉（change 事件）
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'month-select') { month = el.value; editCat = null; render(); }
  else if (el.id === 'f-type') { filter.type = el.value; render(); }
  else if (el.id === 'f-cat') { filter.cat = el.value; render(); }
});

// ---------- 表单提交 ----------
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f.dataset || !f.dataset.form) return;
  e.preventDefault();
  const fd = new FormData(f);
  if (f.dataset.form === 'tx') {
    const amount = Number(fd.get('amount'));
    const date = String(fd.get('date') || '');
    const category = String(fd.get('category') || '');
    const type = String(fd.get('type'));
    if (!(amount > 0)) { alert('金额必须大于 0。'); return; }
    if (!date) { alert('请选择日期。'); return; }
    if (type === 'expense' && !category) { alert('请选择分类。'); return; }
    if (!MONTHS.includes(date.slice(0, 7))) { alert('日期须在 2026 年 6—11 月之间。'); return; }
    const note = String(fd.get('note') || '').trim() || (type === 'income' ? '收入' : '支出');
    if (f.dataset.id) {
      const t = data.transactions.find((x) => x.id === f.dataset.id);
      if (t) { t.type = type; t.amount = amount; t.category = type === 'income' ? null : category; t.date = date; t.note = note; }
    } else {
      data.transactions.push({ id: uid('tx'), date, type, category: type === 'income' ? null : category, amount, note });
    }
    month = date.slice(0, 7);
  } else if (f.dataset.form === 'budget') {
    const amount = Number(fd.get('amount'));
    if (!(amount >= 0)) { alert('预算金额不能为负数。'); return; }
    data.budgets[f.dataset.cat] = amount;
    editCat = null;
  } else if (f.dataset.form === 'bill') {
    const name = String(fd.get('name') || '').trim();
    const amount = Number(fd.get('amount'));
    const day = Number(fd.get('day'));
    const category = String(fd.get('category') || '');
    if (!name) { alert('请填写账单名称。'); return; }
    if (!(amount > 0)) { alert('金额必须大于 0。'); return; }
    if (!(day >= 1 && day <= 28)) { alert('到期日须在 1—28 日之间。'); return; }
    if (f.dataset.id) {
      const b = data.bills.find((x) => x.id === f.dataset.id);
      if (b) { b.name = name; b.amount = amount; b.day = day; b.category = category; }
    } else {
      data.bills.push({ id: uid('b'), name, amount, day, category, paidMonths: [] });
    }
  } else if (f.dataset.form === 'goal') {
    const name = String(fd.get('name') || '').trim();
    const target = Number(fd.get('target'));
    const deadline = String(fd.get('deadline') || '');
    const note = String(fd.get('note') || '').trim();
    if (!name) { alert('请填写目标名称。'); return; }
    if (!(target > 0)) { alert('目标金额必须大于 0。'); return; }
    if (f.dataset.id) {
      const g = data.goals.find((x) => x.id === f.dataset.id);
      if (g) { g.name = name; g.target = target; g.deadline = deadline; g.note = note; }
    } else {
      data.goals.push({ id: uid('g'), name, target, saved: 0, deadline, note, history: [] });
    }
  } else if (f.dataset.form === 'goal-move') {
    const g = data.goals.find((x) => x.id === f.dataset.id);
    if (!g) return;
    const amount = Number(fd.get('amount'));
    const kind = f.dataset.kind;
    const note = String(fd.get('note') || '').trim();
    if (!(amount > 0)) { alert('金额必须大于 0。'); return; }
    if (kind === 'out' && amount > g.saved) { alert(`取出不能超过已存金额 ${g.saved} 元。`); return; }
    g.saved += kind === 'in' ? amount : -amount;
    g.history.push({ date: TODAY, type: kind, amount, note });
  }
  save(); closeModal(); render();
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
window.addEventListener('hashchange', () => { editCat = null; render(); });
render();
