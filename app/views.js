// 家庭预算网站 · 视图层：所有页面都由流水、预算、账单、目标这四份数据算出。
import { CATEGORIES, MONTHS, TODAY, fmt, fmtSign, monthLabel, monthShort, dateLabel } from './data.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 计算（唯一事实来源：data.transactions / data.budgets / data.bills / data.goals） ----------
export function txInMonth(data, month) {
  return data.transactions.filter((t) => t.date.slice(0, 7) === month).sort((a, b) => (a.date < b.date ? 1 : -1));
}
export function monthTotals(data, month) {
  let income = 0, expense = 0;
  for (const t of data.transactions) {
    if (t.date.slice(0, 7) !== month) continue;
    if (t.type === 'income') income += t.amount; else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}
export function catSpent(data, month, catId) {
  let s = 0;
  for (const t of data.transactions) {
    if (t.type === 'expense' && t.category === catId && t.date.slice(0, 7) === month) s += t.amount;
  }
  return s;
}
export function budgetTotal(data) { return CATEGORIES.reduce((s, c) => s + (data.budgets[c.id] || 0), 0); }
export function budgetRemaining(data, month) { return budgetTotal(data) - monthTotals(data, month).expense; }
export function catName(data, id) { const c = CATEGORIES.find((x) => x.id === id); return c ? c.name : '未分类'; }
export function catColor(id) { const c = CATEGORIES.find((x) => x.id === id); return c ? c.color : '#8A7D6B'; }

function billStatus(bill, month) {
  const paid = bill.paidMonths.includes(month);
  const day = bill.day;
  let daysLeft = null;
  if (month === TODAY.slice(0, 7)) {
    const todayDay = Number(TODAY.slice(8, 10));
    daysLeft = day - todayDay;
  }
  return { paid, daysLeft };
}

// ---------- 通用小组件 ----------
export function monthSwitcher(month) {
  const i = MONTHS.indexOf(month);
  const prev = MONTHS[Math.max(0, i - 1)];
  const next = MONTHS[Math.min(MONTHS.length - 1, i + 1)];
  const opts = MONTHS.map((m) => `<option value="${m}"${m === month ? ' selected' : ''}>${monthLabel(m)}</option>`).join('');
  return `<div class="month-switch">
    <button class="btn ghost" data-act="month-set" data-month="${prev}" ${i === 0 ? 'disabled' : ''} aria-label="上个月">‹</button>
    <select id="month-select" aria-label="选择月份">${opts}</select>
    <button class="btn ghost" data-act="month-set" data-month="${next}" ${i === MONTHS.length - 1 ? 'disabled' : ''} aria-label="下个月">›</button>
  </div>`;
}

function catBar(cat, spent, budget) {
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const remain = budget - spent;
  const over = remain < 0;
  return `<div class="cat-row">
    <div class="cat-head"><span class="dot" style="background:${cat.color}"></span><span class="cat-name">${cat.name}</span>
      <span class="cat-nums">${fmt(spent)} / ${fmt(budget)}</span></div>
    <div class="bar"><div class="bar-fill${over ? ' over' : ''}" style="width:${pct}%;background:${cat.color}"></div></div>
    <div class="cat-foot"><span>${pct}%</span><span class="${over ? 'over-text' : ''}">${over ? `已超支 ${fmt(-remain)}` : `还剩 ${fmt(remain)}`}</span></div>
  </div>`;
}

function chartSVG(data, month) {
  const totals = MONTHS.map((m) => ({ m, ...monthTotals(data, m) }));
  const max = Math.max(...totals.map((t) => Math.max(t.income, t.expense)), 1);
  const W = 640, H = 230, base = 190, top = 34, gw = W / 6, bw = 26;
  let bars = '';
  totals.forEach((t, i) => {
    const cx = gw * i + gw / 2;
    const ih = Math.max(2, Math.round(((t.income / max) * (base - top))));
    const eh = Math.max(2, Math.round(((t.expense / max) * (base - top))));
    const sel = t.m === month;
    bars += `<g data-act="chart-month" data-month="${t.m}" class="chart-g${sel ? ' sel' : ''}">
      <rect x="${cx - bw - 4}" y="${base - ih}" width="${bw}" height="${ih}" rx="4" fill="#B7CDB0"><title>${monthLabel(t.m)}收入 ${fmt(t.income)}</title></rect>
      <rect x="${cx + 4}" y="${base - eh}" width="${bw}" height="${eh}" rx="4" fill="#557A68"><title>${monthLabel(t.m)}支出 ${fmt(t.expense)}</title></rect>
      <text x="${cx}" y="${base - Math.max(ih, eh) - 8}" text-anchor="middle" class="chart-val">${fmt(t.expense)}</text>
      <text x="${cx}" y="${base + 18}" text-anchor="middle" class="chart-mon${sel ? ' sel' : ''}">${monthShort(t.m)}</text>
      ${sel ? `<rect x="${cx - 34}" y="${base + 26}" width="68" height="3" rx="1.5" fill="#557A68"/>` : ''}
    </g>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="近 6 个月收支柱状图">
    <line x1="0" y1="${base}" x2="${W}" y2="${base}" stroke="#E3E0D5"/>
    <text x="8" y="18" class="chart-legend"><tspan fill="#7A9B6D">■</tspan> 收入　<tspan fill="#557A68">■</tspan> 支出（点某月可切换）</text>
    ${bars}</svg>`;
}

function txRow(t) {
  const isInc = t.type === 'income';
  return `<li class="tx-row">
    <span class="dot" style="background:${isInc ? '#7A9B6D' : catColor(t.category)}"></span>
    <span class="tx-main"><span class="tx-note">${esc(t.note)}</span>
      <span class="tx-sub">${dateLabel(t.date)} · ${isInc ? '收入' : catName(null, t.category)}</span></span>
    <span class="tx-amt ${isInc ? 'inc' : 'exp'}">${isInc ? '+' : '-'}${fmt(t.amount)}</span>
    <span class="tx-ops"><button class="mini" data-act="edit-tx" data-id="${t.id}">编辑</button>
    <button class="mini danger" data-act="del-tx" data-id="${t.id}">删除</button></span>
  </li>`;
}

// ---------- 总览 ----------
export function overviewView(C) {
  const { data, month } = C;
  const tot = monthTotals(data, month);
  const bTot = budgetTotal(data);
  const bRem = budgetRemaining(data, month);
  const txs = txInMonth(data, month);
  const tips = [];
  // 剩余最少的分类
  let tight = null;
  for (const c of CATEGORIES) {
    const rem = (data.budgets[c.id] || 0) - catSpent(data, month, c.id);
    if (!tight || rem < tight.rem) tight = { name: c.name, rem };
  }
  if (tight) tips.push(`${tight.name}本月还可用 ${fmt(tight.rem)}`);
  const unpaid = data.bills.filter((b) => !b.paidMonths.includes(month));
  const due = unpaid.map((b) => ({ b, ...billStatus(b, month) })).filter((x) => x.daysLeft !== null && x.daysLeft >= 0).sort((a, b) => a.daysLeft - b.daysLeft)[0];
  if (due) tips.push(`距${due.b.name}账单到期还有 ${due.daysLeft} 天`);
  const cats = CATEGORIES.map((c) => catBar(c, catSpent(data, month, c.id), data.budgets[c.id] || 0)).join('');
  const recent = txs.slice(0, 6).map(txRow).join('');
  const bills = data.bills.map((b) => {
    const st = billStatus(b, month);
    return `<li class="bill-row"><span class="bill-name">${esc(b.name)}</span>
      <span class="bill-sub">每月 ${b.day} 日 · ${fmt(b.amount)}</span>
      <span class="bill-state ${st.paid ? 'paid' : 'due'}">${st.paid ? '已付' : (st.daysLeft !== null && st.daysLeft >= 0 ? `${st.daysLeft} 天后到期` : '待付')}</span></li>`;
  }).join('');
  return `
  <section class="hero card">
    <div class="hero-top"><div><p class="hello">你好，这个家这个月的账本</p>
      <h1>${monthLabel(month)}总览</h1></div>${monthSwitcher(month)}</div>
    <div class="big-remain"><span class="big-label">本月预算还可花（预算剩余，不是银行余额）</span>
      <span class="big-num">${fmt(bRem)}</span></div>
    <div class="summary">
      <div class="sum"><span class="sum-label">本月收入</span><span class="sum-num inc">${fmt(tot.income)}</span></div>
      <div class="sum"><span class="sum-label">本月支出</span><span class="sum-num exp">${fmt(tot.expense)}</span></div>
      <div class="sum"><span class="sum-label">本月结余</span><span class="sum-num">${fmt(tot.balance)}</span></div>
      <div class="sum"><span class="sum-label">月支出预算</span><span class="sum-num">${fmt(bTot)}</span></div>
    </div>
    <button class="btn primary big" data-act="add-tx">＋ 记一笔</button>
  </section>
  <div class="grid-2">
    <section class="card"><h2>分类预算进度</h2><div class="cat-list">${cats}</div>
      <a class="card-link" href="#/plan">去调整预算与账单 →</a></section>
    <section class="card"><h2>近 6 个月收支</h2>${chartSVG(data, month)}
      <p class="hint">点柱子可切换到对应月份。</p></section>
  </div>
  <div class="grid-2">
    <section class="card"><h2>近期账单</h2><ul class="bill-list">${bills}</ul>
      <a class="card-link" href="#/plan">去管理账单 →</a></section>
    <section class="card"><h2>实用提示</h2><ul class="tip-list">${tips.map((t) => `<li>${t}</li>`).join('')}</ul>
      <h2 class="sub">最近流水</h2><ul class="tx-list">${recent || '<li class="empty">本月暂无流水</li>'}</ul>
      <a class="card-link" href="#/transactions">查看全部流水 →</a></section>
  </div>`;
}

// ---------- 收支明细 ----------
export function transactionsView(C) {
  const { data, month, filter } = C;
  let list = txInMonth(data, month);
  if (filter.type !== 'all') list = list.filter((t) => t.type === filter.type);
  if (filter.cat !== 'all') list = list.filter((t) => t.category === filter.cat);
  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const catOpts = CATEGORIES.map((c) => `<option value="${c.id}"${filter.cat === c.id ? ' selected' : ''}>${c.name}</option>`).join('');
  return `
  <section class="page-head card"><div><h1>收支明细</h1><p class="hello">${monthLabel(month)} · 共 ${list.length} 笔</p></div>
    <div class="head-ops">${monthSwitcher(month)}
    <button class="btn primary" data-act="add-tx">＋ 记一笔</button></div></section>
  <section class="card"><div class="filters">
    <label>类型 <select id="f-type"><option value="all"${filter.type === 'all' ? ' selected' : ''}>全部</option>
      <option value="income"${filter.type === 'income' ? ' selected' : ''}>收入</option>
      <option value="expense"${filter.type === 'expense' ? ' selected' : ''}>支出</option></select></label>
    <label>分类 <select id="f-cat"><option value="all">全部分类</option>${catOpts}</select></label>
    <span class="filter-sum">筛选结果：收入 ${fmt(inc)} · 支出 ${fmt(exp)}</span>
    <button class="btn ghost" data-act="export-csv">导出 CSV</button>
  </div>
  <ul class="tx-list">${list.map(txRow).join('') || '<li class="empty">没有符合条件的流水</li>'}</ul></section>`;
}

// ---------- 预算与账单 ----------
export function planView(C) {
  const { data, month, editCat } = C;
  const tot = monthTotals(data, month);
  const bTot = budgetTotal(data);
  const bRem = budgetRemaining(data, month);
  const cats = CATEGORIES.map((c) => {
    const spent = catSpent(data, month, c.id);
    const budget = data.budgets[c.id] || 0;
    const remain = budget - spent;
    const over = remain < 0;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const edit = editCat === c.id
      ? `<form class="budget-edit" data-form="budget" data-cat="${c.id}">
          <label>月预算 <input type="number" name="amount" min="0" step="10" value="${budget}" required> 元</label>
          <button class="btn primary small" type="submit">保存</button>
          <button class="btn ghost small" type="button" data-act="cancel-edit">取消</button></form>`
      : `<button class="mini" data-act="edit-budget" data-cat="${c.id}">编辑预算</button>`;
    return `<li class="plan-cat"><span class="dot" style="background:${c.color}"></span>
      <span class="plan-cat-name">${c.name}</span>
      <span class="plan-cat-nums">已花 ${fmt(spent)} / 预算 ${fmt(budget)}</span>
      <span class="plan-cat-rem ${over ? 'over-text' : ''}">${over ? `超支 ${fmt(-remain)}` : `剩余 ${fmt(remain)}`}</span>
      <span class="plan-cat-bar"><span class="bar"><span class="bar-fill${over ? ' over' : ''}" style="width:${pct}%;background:${c.color}"></span></span></span>
      ${edit}</li>`;
  }).join('');
  const bills = data.bills.map((b) => {
    const st = billStatus(b, month);
    return `<li class="bill-row big"><span class="bill-name">${esc(b.name)}</span>
      <span class="bill-sub">每月 ${b.day} 日 · ${fmt(b.amount)} · ${catName(data, b.category)}</span>
      <span class="bill-state ${st.paid ? 'paid' : 'due'}">${st.paid ? '已付' : (st.daysLeft !== null && st.daysLeft >= 0 ? `${st.daysLeft} 天后到期` : '待付')}</span>
      <span class="bill-ops">${st.paid
        ? `<button class="mini" data-act="unpay-bill" data-id="${b.id}">撤销支付</button>`
        : `<button class="mini primary-mini" data-act="pay-bill" data-id="${b.id}">标记已付</button>`}
      <button class="mini" data-act="edit-bill" data-id="${b.id}">编辑</button>
      <button class="mini danger" data-act="del-bill" data-id="${b.id}">删除</button></span></li>`;
  }).join('');
  return `
  <section class="page-head card"><div><h1>预算与账单</h1>
    <p class="hello">${monthLabel(month)} · 支出 ${fmt(tot.expense)} · 预算 ${fmt(bTot)} · 剩余 ${fmt(bRem)}</p></div>
    <div class="head-ops">${monthSwitcher(month)}</div></section>
  <section class="card"><h2>分类预算</h2><ul class="plan-list">${cats}</ul>
    <p class="hint">超支会直接写出超出多少，不只靠颜色提示。改完预算，总览与图表会同步更新。</p></section>
  <section class="card"><div class="card-head"><h2>固定账单</h2>
    <button class="btn primary small" data-act="add-bill">＋ 添加账单</button></div>
    <ul class="bill-list">${bills}</ul>
    <p class="hint">标记已付会自动生成一条关联支出；撤销支付会删掉对应的那条流水，避免重复记账。待付账单不提前算进已花金额。本站只做站内提醒，不发系统通知。</p></section>`;
}

// ---------- 储蓄目标 ----------
export function goalsView(C) {
  const { data } = C;
  const cards = data.goals.map((g) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
    return `<article class="card goal-card"><div class="card-head"><h2>${esc(g.name)}</h2>
      <span class="goal-pct">${pct}%</span></div>
      <div class="bar big"><div class="bar-fill" style="width:${pct}%"></div></div>
      <p class="goal-nums">已存 <strong>${fmt(g.saved)}</strong> · 目标 ${fmt(g.target)} · 还差 ${fmt(Math.max(0, g.target - g.saved))}</p>
      <p class="hint">${esc(g.note || '')}${g.deadline ? ` · 期限 ${g.deadline}` : ''}</p>
      <div class="goal-ops"><a class="btn ghost small" href="#/goals/${g.id}">查看详情</a>
        <button class="btn primary small" data-act="goal-in" data-id="${g.id}">存入</button>
        <button class="btn ghost small" data-act="goal-out" data-id="${g.id}">取出</button>
        <button class="mini" data-act="edit-goal" data-id="${g.id}">编辑</button></div></article>`;
  }).join('');
  return `
  <section class="page-head card"><div><h1>储蓄目标</h1>
    <p class="hello">存入与取出只是目标进度记录，转存不算消费，不会计入支出。</p></div>
    <div class="head-ops"><button class="btn primary" data-act="add-goal">＋ 新建目标</button></div></section>
  <div class="grid-2">${cards}</div>`;
}

export function goalDetailView(C, id) {
  const g = C.data.goals.find((x) => x.id === id);
  if (!g) return `<section class="card"><h1>目标不存在</h1><a href="#/goals">返回储蓄目标 →</a></section>`;
  const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
  const hist = [...g.history].sort((a, b) => (a.date < b.date ? 1 : -1)).map((h) => `<li class="tx-row">
      <span class="dot" style="background:${h.type === 'in' ? '#7A9B6D' : '#B85F3D'}"></span>
      <span class="tx-main"><span class="tx-note">${h.type === 'in' ? '存入' : '取出'}${h.note ? ' · ' + esc(h.note) : ''}</span>
      <span class="tx-sub">${dateLabel(h.date)}</span></span>
      <span class="tx-amt ${h.type === 'in' ? 'inc' : 'exp'}">${h.type === 'in' ? '+' : '-'}${fmt(h.amount)}</span></li>`).join('');
  return `
  <section class="card"><a class="card-link" href="#/goals">← 返回储蓄目标</a>
    <div class="card-head"><h1>${esc(g.name)}</h1><span class="goal-pct">${pct}%</span></div>
    <div class="bar big"><div class="bar-fill" style="width:${pct}%"></div></div>
    <p class="goal-nums">已存 <strong>${fmt(g.saved)}</strong> · 目标 ${fmt(g.target)} · 还差 ${fmt(Math.max(0, g.target - g.saved))}</p>
    <p class="hint">${esc(g.note || '')}${g.deadline ? ` · 期限 ${g.deadline}` : ''}</p>
    <div class="goal-ops"><button class="btn primary small" data-act="goal-in" data-id="${g.id}">存入</button>
      <button class="btn ghost small" data-act="goal-out" data-id="${g.id}">取出</button>
      <button class="mini" data-act="edit-goal" data-id="${g.id}">编辑目标</button></div></section>
  <section class="card"><h2>变动记录</h2><ul class="tx-list">${hist || '<li class="empty">暂无记录</li>'}</ul></section>`;
}

// ---------- 弹窗表单 ----------
export function txModal(C, tx) {
  const isEdit = !!tx;
  const t = tx || { type: 'expense', category: 'food', amount: '', date: TODAY, note: '' };
  const catOpts = CATEGORIES.map((c) => `<option value="${c.id}"${t.category === c.id ? ' selected' : ''}>${c.name}</option>`).join('');
  return `<div class="modal-back" data-act="close-modal"></div><div class="modal" role="dialog" aria-label="${isEdit ? '编辑流水' : '记一笔'}">
    <h2>${isEdit ? '编辑流水' : '记一笔'}</h2>
    <form data-form="tx" data-id="${tx ? tx.id : ''}">
      <label>类型 <select name="type"><option value="expense"${t.type === 'expense' ? ' selected' : ''}>支出</option>
        <option value="income"${t.type === 'income' ? ' selected' : ''}>收入</option></select></label>
      <label>金额（元） <input type="number" name="amount" min="0.01" step="0.01" value="${t.amount}" required></label>
      <label>分类 <select name="category">${catOpts}</select></label>
      <label>日期 <input type="date" name="date" value="${t.date}" required></label>
      <label>备注 <input type="text" name="note" value="${esc(t.note)}" maxlength="40" placeholder="如：超市采购"></label>
      <p class="hint">金额必须大于 0；日期和分类必填。保存后流水、总览数字、预算进度、图表立即更新。</p>
      <div class="form-ops"><button class="btn primary" type="submit">保存</button>
      <button class="btn ghost" type="button" data-act="close-modal">取消</button></div>
    </form></div>`;
}

export function billModal(C, bill) {
  const isEdit = !!bill;
  const b = bill || { name: '', amount: '', day: 1, category: 'utilities' };
  const catOpts = CATEGORIES.map((c) => `<option value="${c.id}"${b.category === c.id ? ' selected' : ''}>${c.name}</option>`).join('');
  return `<div class="modal-back" data-act="close-modal"></div><div class="modal" role="dialog" aria-label="${isEdit ? '编辑账单' : '添加账单'}">
    <h2>${isEdit ? '编辑账单' : '添加账单'}</h2>
    <form data-form="bill" data-id="${bill ? bill.id : ''}">
      <label>名称 <input type="text" name="name" value="${esc(b.name)}" maxlength="20" required placeholder="如：宽带"></label>
      <label>金额（元） <input type="number" name="amount" min="0.01" step="0.01" value="${b.amount}" required></label>
      <label>每月到期日 <input type="number" name="day" min="1" max="28" value="${b.day}" required></label>
      <label>分类 <select name="category">${catOpts}</select></label>
      <div class="form-ops"><button class="btn primary" type="submit">保存</button>
      <button class="btn ghost" type="button" data-act="close-modal">取消</button></div>
    </form></div>`;
}

export function goalModal(C, goal) {
  const isEdit = !!goal;
  const g = goal || { name: '', target: '', deadline: '', note: '' };
  return `<div class="modal-back" data-act="close-modal"></div><div class="modal" role="dialog" aria-label="${isEdit ? '编辑目标' : '新建目标'}">
    <h2>${isEdit ? '编辑目标' : '新建目标'}</h2>
    <form data-form="goal" data-id="${goal ? goal.id : ''}">
      <label>目标名称 <input type="text" name="name" value="${esc(g.name)}" maxlength="20" required placeholder="如：换新车"></label>
      <label>目标金额（元） <input type="number" name="target" min="1" step="1" value="${g.target}" required></label>
      <label>期限（可选，如 2027-07） <input type="month" name="deadline" value="${g.deadline || ''}"></label>
      <label>备注 <input type="text" name="note" value="${esc(g.note || '')}" maxlength="40"></label>
      <div class="form-ops"><button class="btn primary" type="submit">保存</button>
      <button class="btn ghost" type="button" data-act="close-modal">取消</button></div>
    </form></div>`;
}

export function goalMoveModal(C, goalId, kind) {
  const g = C.data.goals.find((x) => x.id === goalId);
  if (!g) return '';
  const isIn = kind === 'in';
  return `<div class="modal-back" data-act="close-modal"></div><div class="modal" role="dialog" aria-label="${isIn ? '存入' : '取出'}">
    <h2>${isIn ? '存入' : '取出'} · ${esc(g.name)}</h2>
    <p class="hint">已存 ${fmt(g.saved)}${isIn ? '' : `，取出不能超过已存金额`}。这只是目标进度记录，不算消费。</p>
    <form data-form="goal-move" data-id="${g.id}" data-kind="${kind}">
      <label>金额（元） <input type="number" name="amount" min="0.01" step="0.01" ${isIn ? '' : `max="${g.saved}"`} required></label>
      <label>备注 <input type="text" name="note" maxlength="40" placeholder="如：每月定存"></label>
      <div class="form-ops"><button class="btn primary" type="submit">确认${isIn ? '存入' : '取出'}</button>
      <button class="btn ghost" type="button" data-act="close-modal">取消</button></div>
    </form></div>`;
}
