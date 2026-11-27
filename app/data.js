// 家庭预算网站 · 示例数据（虚构的三口之家，人民币）
// 时间固定在 2026 年 11 月 26 日；月份覆盖 2026 年 6—11 月。
// 所有汇总（月度收支、分类已花、预算剩余、图表）都由下面的流水算出，
// 不在别处写死数字，保证各处数字严格一致。

export const TODAY = '2026-11-26';
export const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];

export const CATEGORIES = [
  { id: 'housing', name: '住房', color: '#557A68' },
  { id: 'food', name: '餐饮买菜', color: '#7A9B6D' },
  { id: 'transport', name: '交通', color: '#5B7C99' },
  { id: 'kids', name: '孩子与教育', color: '#B85F3D' },
  { id: 'utilities', name: '水电通信', color: '#6D8A7A' },
  { id: 'health', name: '医疗健康', color: '#9B7CB8' },
  { id: 'daily', name: '日用购物', color: '#C08A3E' },
  { id: 'leisure', name: '休闲与其他', color: '#8A7D6B' },
];

export const DEFAULT_BUDGETS = {
  housing: 5000, food: 3000, transport: 1500, kids: 2000,
  utilities: 1000, health: 1000, daily: 2000, leisure: 1500,
};

// type: 'expense' | 'income'；income 的 category 为 null。
// 2026-11 支出合计 14,760；收入合计 20,800；结余 6,040；预算合计 17,000，剩余 2,240。
const TX = [
  // ---- 2026-06：支出 13,980，收入 20,400 ----
  { id: 't0601', date: '2026-06-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't0602', date: '2026-06-03', type: 'expense', category: 'food', amount: 2400, note: '超市采购' },
  { id: 't0603', date: '2026-06-08', type: 'expense', category: 'transport', amount: 1050, note: '地铁与打车' },
  { id: 't0604', date: '2026-06-12', type: 'expense', category: 'kids', amount: 1750, note: '课外班与午餐' },
  { id: 't0605', date: '2026-06-07', type: 'expense', category: 'utilities', amount: 680, note: '水电燃气' },
  { id: 't0606', date: '2026-06-15', type: 'expense', category: 'health', amount: 420, note: '药房买药' },
  { id: 't0607', date: '2026-06-10', type: 'expense', category: 'daily', amount: 1900, note: '日用品采购' },
  { id: 't0608', date: '2026-06-20', type: 'expense', category: 'leisure', amount: 1280, note: '家庭聚餐与电影' },
  { id: 't0609', date: '2026-06-10', type: 'income', category: null, amount: 17800, note: '工资' },
  { id: 't0610', date: '2026-06-18', type: 'income', category: null, amount: 1800, note: '兼职收入' },
  { id: 't0611', date: '2026-06-25', type: 'income', category: null, amount: 800, note: '理财收益' },
  // ---- 2026-07：支出 15,230，收入 20,600 ----
  { id: 't0701', date: '2026-07-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't0702', date: '2026-07-02', type: 'expense', category: 'food', amount: 2650, note: '超市采购' },
  { id: 't0703', date: '2026-07-09', type: 'expense', category: 'transport', amount: 1180, note: '地铁与打车' },
  { id: 't0704', date: '2026-07-14', type: 'expense', category: 'kids', amount: 1900, note: '课外班与午餐' },
  { id: 't0705', date: '2026-07-06', type: 'expense', category: 'utilities', amount: 720, note: '水电燃气' },
  { id: 't0706', date: '2026-07-16', type: 'expense', category: 'health', amount: 580, note: '体检与买药' },
  { id: 't0707', date: '2026-07-11', type: 'expense', category: 'daily', amount: 2050, note: '日用品采购' },
  { id: 't0708', date: '2026-07-22', type: 'expense', category: 'leisure', amount: 1650, note: '家庭聚餐与郊游' },
  { id: 't0709', date: '2026-07-10', type: 'income', category: null, amount: 18000, note: '工资' },
  { id: 't0710', date: '2026-07-19', type: 'income', category: null, amount: 1700, note: '兼职收入' },
  { id: 't0711', date: '2026-07-26', type: 'income', category: null, amount: 900, note: '理财收益' },
  // ---- 2026-08：支出 14,890，收入 20,800 ----
  { id: 't0801', date: '2026-08-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't0802', date: '2026-08-03', type: 'expense', category: 'food', amount: 2580, note: '超市采购' },
  { id: 't0803', date: '2026-08-08', type: 'expense', category: 'transport', amount: 1120, note: '地铁与打车' },
  { id: 't0804', date: '2026-08-13', type: 'expense', category: 'kids', amount: 1850, note: '课外班与午餐' },
  { id: 't0805', date: '2026-08-07', type: 'expense', category: 'utilities', amount: 690, note: '水电燃气' },
  { id: 't0806', date: '2026-08-17', type: 'expense', category: 'health', amount: 520, note: '药房买药' },
  { id: 't0807', date: '2026-08-12', type: 'expense', category: 'daily', amount: 1980, note: '日用品采购' },
  { id: 't0808', date: '2026-08-21', type: 'expense', category: 'leisure', amount: 1650, note: '家庭聚餐与电影' },
  { id: 't0809', date: '2026-08-10', type: 'income', category: null, amount: 18200, note: '工资' },
  { id: 't0810', date: '2026-08-18', type: 'income', category: null, amount: 1800, note: '兼职收入' },
  { id: 't0811', date: '2026-08-27', type: 'income', category: null, amount: 800, note: '理财收益' },
  // ---- 2026-09：支出 14,410，收入 20,500 ----
  { id: 't0901', date: '2026-09-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't0902', date: '2026-09-02', type: 'expense', category: 'food', amount: 2460, note: '超市采购' },
  { id: 't0903', date: '2026-09-09', type: 'expense', category: 'transport', amount: 1080, note: '地铁与打车' },
  { id: 't0904', date: '2026-09-14', type: 'expense', category: 'kids', amount: 1780, note: '课外班与午餐' },
  { id: 't0905', date: '2026-09-07', type: 'expense', category: 'utilities', amount: 660, note: '水电燃气' },
  { id: 't0906', date: '2026-09-16', type: 'expense', category: 'health', amount: 480, note: '药房买药' },
  { id: 't0907', date: '2026-09-11', type: 'expense', category: 'daily', amount: 1920, note: '日用品采购' },
  { id: 't0908', date: '2026-09-20', type: 'expense', category: 'leisure', amount: 1530, note: '家庭聚餐与郊游' },
  { id: 't0909', date: '2026-09-10', type: 'income', category: null, amount: 18000, note: '工资' },
  { id: 't0910', date: '2026-09-17', type: 'income', category: null, amount: 1700, note: '兼职收入' },
  { id: 't0911', date: '2026-09-24', type: 'income', category: null, amount: 800, note: '理财收益' },
  // ---- 2026-10：支出 15,120，收入 20,800 ----
  { id: 't1001', date: '2026-10-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't1002', date: '2026-10-03', type: 'expense', category: 'food', amount: 2620, note: '超市采购' },
  { id: 't1003', date: '2026-10-08', type: 'expense', category: 'transport', amount: 1150, note: '地铁与打车' },
  { id: 't1004', date: '2026-10-12', type: 'expense', category: 'kids', amount: 1880, note: '课外班与午餐' },
  { id: 't1005', date: '2026-10-07', type: 'expense', category: 'utilities', amount: 710, note: '水电燃气' },
  { id: 't1006', date: '2026-10-15', type: 'expense', category: 'health', amount: 610, note: '体检与买药' },
  { id: 't1007', date: '2026-10-11', type: 'expense', category: 'daily', amount: 2010, note: '日用品采购' },
  { id: 't1008', date: '2026-10-19', type: 'expense', category: 'leisure', amount: 1640, note: '家庭聚餐与电影' },
  { id: 't1009', date: '2026-10-10', type: 'income', category: null, amount: 18100, note: '工资' },
  { id: 't1010', date: '2026-10-18', type: 'income', category: null, amount: 1900, note: '兼职收入' },
  { id: 't1011', date: '2026-10-25', type: 'income', category: null, amount: 800, note: '理财收益' },
  // ---- 2026-11：支出 14,760，收入 20,800（分类：住房 4500；餐饮 2640；交通 1120；孩子 1800；水电 700；医疗 650；日用 1950；休闲 1400）----
  { id: 't1101', date: '2026-11-05', type: 'expense', category: 'housing', amount: 4500, note: '房租', billId: 'b1' },
  { id: 't1102', date: '2026-11-02', type: 'expense', category: 'food', amount: 820, note: '超市采购' },
  { id: 't1103', date: '2026-11-09', type: 'expense', category: 'food', amount: 640, note: '超市采购' },
  { id: 't1104', date: '2026-11-12', type: 'expense', category: 'food', amount: 310, note: '菜市场买菜' },
  { id: 't1105', date: '2026-11-18', type: 'expense', category: 'food', amount: 520, note: '超市采购' },
  { id: 't1106', date: '2026-11-22', type: 'expense', category: 'food', amount: 350, note: '早餐与外卖' },
  { id: 't1107', date: '2026-11-01', type: 'expense', category: 'transport', amount: 200, note: '地铁充值' },
  { id: 't1108', date: '2026-11-07', type: 'expense', category: 'transport', amount: 120, note: '打车' },
  { id: 't1109', date: '2026-11-14', type: 'expense', category: 'transport', amount: 200, note: '地铁充值' },
  { id: 't1110', date: '2026-11-20', type: 'expense', category: 'transport', amount: 480, note: '加油' },
  { id: 't1111', date: '2026-11-25', type: 'expense', category: 'transport', amount: 120, note: '停车费' },
  { id: 't1112', date: '2026-11-03', type: 'expense', category: 'kids', amount: 600, note: '学校午餐费' },
  { id: 't1113', date: '2026-11-10', type: 'expense', category: 'kids', amount: 800, note: '课外班学费' },
  { id: 't1114', date: '2026-11-15', type: 'expense', category: 'kids', amount: 240, note: '文具书本' },
  { id: 't1115', date: '2026-11-21', type: 'expense', category: 'kids', amount: 160, note: '学校活动费' },
  { id: 't1116', date: '2026-11-06', type: 'expense', category: 'utilities', amount: 150, note: '水费' },
  { id: 't1117', date: '2026-11-11', type: 'expense', category: 'utilities', amount: 320, note: '电费' },
  { id: 't1118', date: '2026-11-17', type: 'expense', category: 'utilities', amount: 230, note: '燃气费' },
  { id: 't1119', date: '2026-11-08', type: 'expense', category: 'health', amount: 180, note: '药房买药' },
  { id: 't1120', date: '2026-11-19', type: 'expense', category: 'health', amount: 470, note: '体检' },
  { id: 't1121', date: '2026-11-04', type: 'expense', category: 'daily', amount: 720, note: '日用品采购' },
  { id: 't1122', date: '2026-11-13', type: 'expense', category: 'daily', amount: 580, note: '衣服' },
  { id: 't1123', date: '2026-11-16', type: 'expense', category: 'daily', amount: 390, note: '家居用品' },
  { id: 't1124', date: '2026-11-24', type: 'expense', category: 'daily', amount: 260, note: '洗护用品' },
  { id: 't1125', date: '2026-11-07', type: 'expense', category: 'leisure', amount: 160, note: '电影票' },
  { id: 't1126', date: '2026-11-14', type: 'expense', category: 'leisure', amount: 540, note: '家庭聚餐' },
  { id: 't1127', date: '2026-11-21', type: 'expense', category: 'leisure', amount: 380, note: '郊游门票' },
  { id: 't1128', date: '2026-11-23', type: 'expense', category: 'leisure', amount: 320, note: '咖啡' },
  { id: 't1129', date: '2026-11-10', type: 'income', category: null, amount: 18000, note: '工资' },
  { id: 't1130', date: '2026-11-15', type: 'income', category: null, amount: 1600, note: '兼职收入' },
  { id: 't1131', date: '2026-11-20', type: 'income', category: null, amount: 700, note: '理财收益' },
  { id: 't1132', date: '2026-11-25', type: 'income', category: null, amount: 500, note: '退税' },
];

const BILLS = [
  { id: 'b1', name: '房租', amount: 4500, day: 5, category: 'housing', paidMonths: ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'] },
  { id: 'b2', name: '宽带', amount: 100, day: 28, category: 'utilities', paidMonths: [] },
  { id: 'b3', name: '手机话费', amount: 120, day: 30, category: 'utilities', paidMonths: [] },
];

const GOALS = [
  {
    id: 'g1', name: '家庭应急金', target: 60000, saved: 36000, deadline: '',
    note: '约 2.4 个月当前支出',
    history: [
      { date: '2026-06-15', type: 'in', amount: 6000, note: '每月定存' },
      { date: '2026-07-15', type: 'in', amount: 6000, note: '每月定存' },
      { date: '2026-08-15', type: 'in', amount: 6000, note: '每月定存' },
      { date: '2026-09-15', type: 'in', amount: 6000, note: '每月定存' },
      { date: '2026-10-15', type: 'in', amount: 6000, note: '每月定存' },
      { date: '2026-11-15', type: 'in', amount: 6000, note: '每月定存' },
    ],
  },
  {
    id: 'g2', name: '暑期旅行', target: 12000, saved: 7200, deadline: '2027-07',
    note: '全家暑期出游',
    history: [
      { date: '2026-08-10', type: 'in', amount: 2400, note: '旅行基金' },
      { date: '2026-09-10', type: 'in', amount: 2400, note: '旅行基金' },
      { date: '2026-10-10', type: 'in', amount: 2400, note: '旅行基金' },
    ],
  },
];

export function defaultData() {
  return {
    transactions: JSON.parse(JSON.stringify(TX)),
    bills: JSON.parse(JSON.stringify(BILLS)),
    goals: JSON.parse(JSON.stringify(GOALS)),
    budgets: { ...DEFAULT_BUDGETS },
  };
}

export const fmt = (n) => '¥' + Number(n).toLocaleString('en-US');
export const fmtSign = (n) => (n < 0 ? '-¥' : '¥') + Math.abs(Number(n)).toLocaleString('en-US');
export const monthLabel = (m) => m.slice(0, 4) + '年' + Number(m.slice(5, 7)) + '月';
export const monthShort = (m) => Number(m.slice(5, 7)) + '月';
export const dateLabel = (d) => d.slice(5, 7) + '月' + Number(d.slice(8, 10)) + '日';
