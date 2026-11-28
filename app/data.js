// 禾间账本 · 示例数据：林家三口 2026 年 11 月。
// 金额在账本里一律按“分”记整数，展示时再换算成元，避免浮点误差。
const HeJian = (() => {
  const members = ['林予', '陈舟', '小满', '全家'];

  // 分类：[中文名， 配色， 月预算（元）, 单字标记]
  const categories = {
    food: ['餐饮食材', '#d7744b', 2800, '菜'],
    home: ['居家日用', '#35766a', 4600, '家'],
    child: ['孩子成长', '#dfb751', 1600, '学'],
    travel: ['交通出行', '#7694ab', 850, '行'],
    bills: ['水电通信', '#a18ba7', 750, '费'],
    play: ['休闲人情', '#9baf78', 700, '乐']
  };
  const incomeLabel = '家庭收入';

  // 流水示例：[日期， 名称， 分类， 金额（元）, 成员]，共 35 笔。
  // 收入 3 笔合计 ¥23,050；支出 32 笔合计 ¥9,811.90。
  const sampleRows = [
    [1, '桥西小区 · 十一月房租', 'home', 4200, '全家'],
    [1, '周日菜市场', 'food', 186.5, '陈舟'],
    [2, '林予 · 十一月工资', 'income', 12600, '林予'],
    [2, '地铁通勤充值', 'travel', 150, '林予'],
    [3, '幼儿园秋季材料包', 'child', 168, '小满'],
    [3, '米面和厨房调料', 'food', 228.6, '全家'],
    [4, '换季收纳用品', 'home', 126, '陈舟'],
    [5, '社区面包房', 'food', 64, '小满'],
    [6, '陈舟 · 十一月工资', 'income', 9600, '陈舟'],
    [6, '宽带月费', 'bills', 129, '全家'],
    [7, '带外婆看展', 'play', 186, '全家'],
    [7, '周末家庭晚餐', 'food', 238, '全家'],
    [8, '孩子游泳课', 'child', 680, '小满'],
    [9, '停车月卡', 'travel', 260, '陈舟'],
    [10, '水果和鲜奶', 'food', 136.8, '林予'],
    [11, '秋冬床品', 'home', 198, '全家'],
    [12, '邻里生鲜 · 一周食材', 'food', 213.2, '陈舟'],
    [13, '家人生日礼物', 'play', 328, '林予'],
    [14, '燃气费', 'bills', 86.4, '全家'],
    [14, '儿童绘本三册', 'child', 117.5, '小满'],
    [15, '周日小馆', 'food', 168, '全家'],
    [16, '地铁通勤充值', 'travel', 120, '陈舟'],
    [17, '日常洗护补货', 'home', 96, '林予'],
    [18, '项目稿费', 'income', 850, '林予'],
    [18, '校外自然观察课', 'child', 235, '小满'],
    [19, '粮油补货', 'food', 284.9, '全家'],
    [20, '全家电话套餐', 'bills', 118, '全家'],
    [21, '周末去植物园', 'play', 140, '全家'],
    [22, '鱼市和菜摊', 'food', 248.6, '陈舟'],
    [23, '轮胎补气和检修', 'travel', 92, '陈舟'],
    [24, '换季儿童运动鞋', 'child', 229, '小满'],
    [25, '朋友家做客伴手礼', 'play', 98, '全家'],
    [26, '小满的牛奶月订', 'food', 156, '小满'],
    [27, '回家打车', 'travel', 42.8, '林予'],
    [28, '巷口早市 · 蔬果', 'food', 87.6, '陈舟']
  ];

  // 固定账单：paid 指向流水里已入账的那一笔（宽带/燃气/电话已付）。
  const sampleBills = [
    { id: 'power', name: '十一月电费', day: 29, category: 'bills', yuan: 186.4 },
    { id: 'lunch', name: '幼儿园餐费尾款', day: 30, category: 'child', yuan: 260 },
    { id: 'net', name: '宽带月费', day: 6, category: 'bills', yuan: 129, paid: 'seed-9' },
    { id: 'gas', name: '燃气费', day: 14, category: 'bills', yuan: 86.4, paid: 'seed-18' },
    { id: 'phone', name: '全家电话套餐', day: 20, category: 'bills', yuan: 118, paid: 'seed-26' }
  ];

  // 现金与储蓄计划：月初可用现金 ¥6,800。
  // 应急金期初 ¥11,200 + 本月转入 ¥2,400 = ¥13,600 / ¥20,000；
  // 春节探亲车票期初 ¥1,950 + 本月转入 ¥650 = ¥2,600 / ¥4,500。
  // 本月新存合计 ¥3,050。
  function samplePlan() {
    return {
      opening: 680000,
      goals: [
        { id: 'reserve', name: '家庭应急金', target: 2000000, opening: 1120000 },
        { id: 'trip', name: '春节探亲车票', target: 450000, opening: 195000 }
      ],
      transfers: [
        { id: 'reserve-nov', goal: 'reserve', day: 7, amount: 240000 },
        { id: 'trip-nov', goal: 'trip', day: 22, amount: 65000 }
      ]
    };
  }

  function sampleBook() {
    const rows = sampleRows.map(([day, name, category, yuan, member], i) => ({
      id: 'seed-' + i, day, name, category, amount: Math.round(yuan * 100), member
    }));
    const caps = {};
    for (const [id, [, , cap]] of Object.entries(categories)) caps[id] = cap * 100;
    const bills = sampleBills.map(b => ({
      id: b.id, name: b.name, day: b.day, category: b.category,
      amount: Math.round(b.yuan * 100), paid: b.paid || null
    }));
    return { version: 1, rows, caps, bills, plan: samplePlan() };
  }

  return { members, categories, incomeLabel, sampleBook, samplePlan };
})();
