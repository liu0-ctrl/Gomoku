(function () {
  'use strict';

  const KEY = 'gmx_shop_v1';

  const CATEGORIES = [
    { id: 'set', label: '套装' },
    { id: 'board', label: '棋盘' },
    { id: 'frame', label: '头像框' },
    { id: 'stone', label: '棋子' },
    { id: 'drop', label: '落子' },
    { id: 'win', label: '五连' }
  ];

  // 色系配套套装：棋盘 + 棋子 + 头像框 + 落子特效 + 五连特效一键穿戴
  const SETS = [
    { id: 'hetang', name: '荷塘月色', desc: '青蓝 · 玉莲 · 听雨', board: 'hetang', stone: 'heyu', frame: 'qingyan', drop: 'lianbo', win: 'lotus' },
    { id: 'huaying', name: '花影轻语', desc: '粉彩 · 落梅 · 暗香', board: 'huaying', stone: 'luomei', frame: 'suinuan', drop: 'meihua', win: 'petal' },
    { id: 'hongmu', name: '红木墨韵', desc: '朱漆 · 青铜 · 瑞兽', board: 'hongmu', stone: 'tongxiang', frame: 'ruishou', drop: 'ruishou', win: 'ink' },
    { id: 'zhuying', name: '竹影清风', desc: '竹青 · 宣纸 · 垂苏', board: 'zhuying', stone: 'zhuye', frame: 'zhuying', drop: 'zhuye', win: 'default' },
    { id: 'xinghe', name: '灯渡星河', desc: '夜蓝 · 星河 · 暖灯', board: 'xinghe', stone: 'xinghan', frame: 'dengxing', drop: 'dengxing', win: 'lantern' },
    { id: 'fengyi', name: '凤仪宫阙', desc: '宫红 · 琉璃 · 凤羽', board: 'fengyi', stone: 'fengyin', frame: 'fengyi', drop: 'fengming', win: 'dragon' },
    { id: 'boyue', name: '铂光映月', desc: '铂银 · 月相 · 霜辉', board: 'boyue', stone: 'yueyin', frame: 'boyue', drop: 'yuehua', win: 'moon' },
    { id: 'yanbo', name: '烟波钓影', desc: '墨青 · 青檐 · 烟雨', board: 'yanbo', stone: 'classic', frame: 'qingyan', drop: 'yanyu', win: 'fish' }
  ];

  const LEVELS = [
    { name: '童生', exp: 0 },
    { name: '硕士', exp: 100 },
    { name: '学士', exp: 260 },
    { name: '举人', exp: 480 },
    { name: '进士', exp: 760 },
    { name: '翰林', exp: 1100 },
    { name: '状元', exp: 1500 }
  ];

  // 段位：积分门槛（赢一局 +10，输一局 -10）
  const RANKS = [
    { name: '小学初级', min: 0 },
    { name: '小学中级', min: 15 },
    { name: '小学巅峰', min: 35 },
    { name: '初中初级', min: 60 },
    { name: '初中中级', min: 90 },
    { name: '初中巅峰', min: 125 },
    { name: '高中初级', min: 165 },
    { name: '高中中级', min: 210 },
    { name: '高中巅峰', min: 260 },
    { name: '大专初级', min: 315 },
    { name: '大专高级', min: 375 },
    { name: '大专巅峰', min: 440 },
    { name: '专升本初级', min: 510 },
    { name: '专升本高级', min: 585 },
    { name: '专升本巅峰', min: 665 },
    { name: '本科圣人', min: 750 }
  ];
  const RANK_WIN = 10;
  const RANK_LOSE = -10;

  const ITEMS = {
    board: [
      {
        id: 'hetang', name: '荷塘月色', price: 0, owned: true, badge: 'S',
        board: {
          fill: '#d8efee', fill2: '#bfe2e5', frame: '#f3e0cf',
          line: '#2f5a66', star: '#22454f', glow: 'rgba(26,120,150,0.45)',
          grain: 'hetang', style: 'hetang', padRatio: 0.045
        }
      },
      {
        id: 'huaying', name: '花影轻语', price: 0, owned: true, badge: 'S',
        board: {
          fill: '#eaf6f6', fill2: '#d2e9ec', frame: '#f4e4c8',
          line: '#607a84', star: '#58707a', glow: 'rgba(180,150,200,0.45)',
          grain: 'huaying', style: 'huaying', padRatio: 0.045
        }
      },
      {
        id: 'hongmu', name: '红木墨韵', price: 0, owned: true, badge: 'A',
        board: {
          fill: '#7c322d', fill2: '#5c2221', frame: '#b48d55',
          line: '#eccaa6', star: '#f2d9b2', glow: 'rgba(110,40,30,0.5)',
          grain: 'hongmu', style: 'hongmu', padRatio: 0.045
        }
      },
      {
        id: 'zhuying', name: '竹影清风', price: 0, owned: true, badge: 'A',
        board: {
          fill: '#f6f2e4', fill2: '#e9e2cf', frame: '#366250',
          line: '#8b8578', star: '#2c5444', glow: 'rgba(40,80,60,0.45)',
          grain: 'zhuying', style: 'zhuying', padRatio: 0.045
        }
      },
      {
        id: 'xinghe', name: '星河灯渡', price: 0, owned: true, badge: 'S', tag: '配套',
        board: {
          fill: '#1c2a6e', fill2: '#101745', frame: '#f4d292',
          line: '#c8daff', star: '#ffe6a8', glow: 'rgba(60, 90, 200, 0.55)',
          grain: 'xinghe', style: 'xinghe', padRatio: 0.045
        }
      },
      {
        id: 'fengyi', name: '凤仪宫阙', price: 0, owned: true, badge: 'S', tag: '配套',
        board: {
          fill: '#8c2430', fill2: '#56101a', frame: '#d9a441',
          line: '#ffdea8', star: '#ffe2a6', glow: 'rgba(200, 60, 60, 0.55)',
          grain: 'fengyi', style: 'fengyi', padRatio: 0.045
        }
      },
      {
        id: 'boyue', name: '铂光映月', price: 0, owned: true, badge: 'S', tag: '配套',
        board: {
          fill: '#fbfdff', fill2: '#cdd7e6', frame: '#8f9fb8',
          line: '#465c80', star: '#4a6088', glow: 'rgba(150, 175, 215, 0.55)',
          grain: 'boyue', style: 'boyue', padRatio: 0.045
        }
      },
      {
        id: 'wood', name: '木质棋盘', price: 0, owned: true,
        board: {
          fill: '#c99b62', fill2: '#b2824a', frame: '#7c4b20',
          line: '#4c2e15', star: '#3c230e', glow: 'rgba(120,74,32,0.35)',
          grain: 'wood'
        }
      },
      {
        id: 'yanbo', name: '烟波钓影', price: 0, owned: true, badge: 'A',
        board: {
          fill: '#dfeae5', fill2: '#b6cdc8', frame: '#31514f',
          line: '#2f4a48', star: '#365b57', glow: 'rgba(60,100,96,0.45)',
          grain: 'yanbo', style: 'yanbo', padRatio: 0.045
        }
      },
      {
        id: 'poplar', name: '简约杨木', price: 0, owned: true,
        board: {
          fill: '#f2dcb4', fill2: '#e6c997', frame: '#b98d56',
          line: '#7d5a36', star: '#6b4a28', glow: 'rgba(185,141,86,0.35)',
          grain: 'poplar'
        }
      },
      {
        id: 'peach', name: '典雅桃木', price: 2000,
        board: {
          fill: '#b9805a', fill2: '#966241', frame: '#6d3f24',
          line: '#4b2b18', star: '#3b2112', glow: 'rgba(90,48,24,0.4)',
          grain: 'peach'
        }
      },
      {
        id: 'gold', name: '流金岁月', price: 0, owned: true, badge: 'A',
        board: {
          fill: '#e6c887', fill2: '#cfaa5f', frame: '#a67a2e',
          line: '#6b4e1f', star: '#9c6d1f', glow: 'rgba(220,175,70,0.45)',
          grain: 'gold'
        }
      },
      {
        id: 'dragon', name: '金龙连珠', price: 8000, badge: 'S',
        board: {
          fill: '#e9d2a0', fill2: '#d4b475', frame: '#b07b32',
          line: '#6d4a1d', star: '#d39b28', glow: 'rgba(245,200,80,0.55)',
          grain: 'dragon'
        }
      },
      {
        id: 'ink', name: '墨染连珠', price: 0, owned: true, badge: 'A',
        board: {
          fill: '#e7dfcb', fill2: '#d3c8ad', frame: '#7b7261',
          line: '#4b463c', star: '#8f5a3c', glow: 'rgba(110,100,80,0.4)',
          grain: 'ink'
        }
      }
    ],
    frame: [
      {
        id: 'lotus', name: '金荷映心', price: 0,
        frame: { main: '#d8a24a', light: '#f7df9b', deep: '#9a6424', style: 'lotus' }
      },
      {
        id: 'bamboo', name: '青竹雅韵', price: 2000,
        frame: { main: '#5e9c5a', light: '#a8d59a', deep: '#356b34', style: 'bamboo' }
      },
      {
        id: 'cloud', name: '金云缀玉', price: 0, owned: true,
        frame: { main: '#c8913e', light: '#f5d98e', deep: '#8c5a20', style: 'cloud' }
      },
      {
        id: 'red', name: '赤锦回纹', price: 1500, badge: 'B',
        frame: { main: '#b84337', light: '#f0a27b', deep: '#7d241c', style: 'red' }
      },
      {
        id: 'ruishou', name: '瑞兽呈祥', price: 0, owned: true, badge: 'A', tag: '复刻',
        frame: { main: '#2b1a13', light: '#f6d898', deep: '#d9a64a', style: 'ruishou' }
      },
      {
        id: 'zhuying', name: '竹影垂苏', price: 0, owned: true, badge: 'B', tag: '复刻',
        frame: { main: '#5a3b22', light: '#cfe2b8', deep: '#3f8058', style: 'zhuying' }
      },
      {
        id: 'dengxing', name: '灯渡星河', price: 0, owned: true, badge: 'A', tag: '复刻',
        frame: { main: '#22336d', light: '#cfe0ff', deep: '#8ea6e8', style: 'dengxing' }
      },
      {
        id: 'fengyi', name: '凤仪宫阙', price: 0, owned: true, badge: 'A', tag: '复刻',
        frame: { main: '#a8303a', light: '#ffe9d2', deep: '#f0c67a', style: 'fengyi' }
      },
      {
        id: 'qingyan', name: '青檐听雨', price: 0, owned: true, badge: 'A', tag: '复刻',
        frame: { main: '#2e7280', light: '#bfe8ee', deep: '#e8c07a', style: 'qingyan' }
      },
      {
        id: 'boyue', name: '铂光映月', price: 0, owned: true, badge: 'B', tag: '复刻',
        frame: { main: '#cfd9e6', light: '#f6f9ff', deep: '#8fa1b8', style: 'boyue' }
      },
      {
        id: 'suinuan', name: '岁暖梅香', price: 0, owned: true, badge: 'A', tag: '复刻',
        frame: { main: '#a53a34', light: '#f8dcc0', deep: '#f0c67a', style: 'suinuan' }
      }
    ],
    stone: [
      {
        id: 'classic', name: '黑白棋子', price: 0, owned: true,
        pieces: {
          0: { core: '#121212', hi: '#404040', edge: '#000000', glow: 'rgba(0,0,0,0.35)', motif: '' },
          1: { core: '#ffffff', hi: '#ffffff', edge: '#9a8f7c', glow: 'rgba(255,255,255,0.45)', motif: '' }
        }
      },
      {
        id: 'frost', name: '星霜对弈', price: 0, owned: true, badge: 'A',
        pieces: {
          0: { core: '#232a4a', hi: '#616fa8', edge: '#151a30', glow: 'rgba(90,130,220,0.55)', motif: 'star' },
          1: { core: '#e8f2ff', hi: '#ffffff', edge: '#9ab8dd', glow: 'rgba(160,210,255,0.7)', motif: 'star' }
        }
      },
      {
        id: 'sheep', name: '绵羊献瑞', price: 4000, badge: 'A',
        pieces: {
          0: { core: '#2b1f1c', hi: '#6b4b3e', edge: '#160f0d', glow: 'rgba(140,100,70,0.45)', motif: 'cloud' },
          1: { core: '#fffaf0', hi: '#ffffff', edge: '#d8b484', glow: 'rgba(255,220,160,0.75)', motif: 'cloud' }
        }
      },
      {
        id: 'crystal', name: '黑晶白珀', price: 0, owned: true, badge: 'B',
        pieces: {
          0: { core: '#12161b', hi: '#4c5b6b', edge: '#05080b', glow: 'rgba(120,170,200,0.5)', motif: 'diamond' },
          1: { core: '#f8ecd2', hi: '#fffaf0', edge: '#c8a76a', glow: 'rgba(240,200,120,0.7)', motif: 'diamond' }
        }
      },
      {
        id: 'luomei', name: '落梅', price: 0, owned: true, badge: 'A', tag: '复刻',
        pieces: {
          0: { core: '#1c1416', hi: '#52383e', edge: '#0a0607', glow: 'rgba(190,70,96,0.5)', motif: 'plum' },
          1: { core: '#fff5f1', hi: '#ffffff', edge: '#dcb9b6', glow: 'rgba(255,150,172,0.65)', motif: 'plum' }
        }
      },
      {
        id: 'heyu', name: '青玉莲子', price: 0, owned: true, badge: 'S', tag: '配套',
        pieces: {
          0: { core: '#154650', hi: '#3f8f96', edge: '#061a20', glow: 'rgba(60,190,190,0.55)', motif: 'lotus' },
          1: { core: '#e2f6f3', hi: '#ffffff', edge: '#a4cfc8', glow: 'rgba(190,255,245,0.7)', motif: 'lotus' }
        }
      },
      {
        id: 'tongxiang', name: '青铜瑞兽', price: 0, owned: true, badge: 'A', tag: '配套',
        pieces: {
          0: { core: '#432c14', hi: '#8a6634', edge: '#190f06', glow: 'rgba(200,150,70,0.5)', motif: 'bronze' },
          1: { core: '#f1dfb2', hi: '#fffaf0', edge: '#bd9c5c', glow: 'rgba(255,220,150,0.7)', motif: 'bronze' }
        }
      },
      {
        id: 'zhuye', name: '竹叶青', price: 0, owned: true, badge: 'A', tag: '配套',
        pieces: {
          0: { core: '#173a25', hi: '#3f7a52', edge: '#07170d', glow: 'rgba(90,180,110,0.5)', motif: 'bamboo' },
          1: { core: '#e6f4dc', hi: '#ffffff', edge: '#a9cc9c', glow: 'rgba(210,255,210,0.7)', motif: 'bamboo' }
        }
      },
      {
        id: 'xinghan', name: '星河寒玉', price: 0, owned: true, badge: 'S', tag: '配套',
        pieces: {
          0: { core: '#152058', hi: '#3650b0', edge: '#050818', glow: 'rgba(90,120,230,0.55)', motif: 'galaxy' },
          1: { core: '#e4ecff', hi: '#ffffff', edge: '#a6b6e2', glow: 'rgba(190,210,255,0.7)', motif: 'galaxy' }
        }
      },
      {
        id: 'fengyin', name: '凤羽金印', price: 0, owned: true, badge: 'S', tag: '配套',
        pieces: {
          0: { core: '#58121c', hi: '#a32c3a', edge: '#1e0408', glow: 'rgba(230,90,60,0.55)', motif: 'phoenix' },
          1: { core: '#fbe9c2', hi: '#fffdf4', edge: '#d8ae6c', glow: 'rgba(255,220,150,0.7)', motif: 'phoenix' }
        }
      },
      {
        id: 'yueyin', name: '月华银辉', price: 0, owned: true, badge: 'S', tag: '配套',
        pieces: {
          0: { core: '#222c44', hi: '#5a6c92', edge: '#090c16', glow: 'rgba(150,175,220,0.55)', motif: 'moon' },
          1: { core: '#eef2f9', hi: '#ffffff', edge: '#b4c0d4', glow: 'rgba(220,235,255,0.75)', motif: 'moon' }
        }
      }
    ],
    drop: [
      { id: 'default', name: '默认落子', price: 0, owned: true, fx: 'default', color: '#d8a54e' },
      { id: 'cloudmist', name: '云开雾散', price: 0, owned: true, tag: '新人礼解锁', fx: 'cloudmist', color: '#63cf88' },
      { id: 'maxiao', name: '马啸烟云', price: 0, owned: true, tag: '新人礼解锁', fx: 'maxiao', color: '#3fc3de' },
      { id: 'inkwave', name: '墨落云开', price: 0, owned: true, badge: 'A', fx: 'inkwave', color: '#3c4c53' },
      { id: 'starportal', name: '紫曜星门', price: 0, owned: true, badge: 'S', fx: 'starportal', color: '#b04cf0' },
      { id: 'shuimo', name: '水墨丹青', price: 0, owned: true, badge: 'A', fx: 'shuimo', color: '#4aa8cf' },
      { id: 'goldflash', name: '金芒电闪', price: 0, owned: true, badge: 'A', fx: 'goldflash', color: '#f2a52c' },
      { id: 'qingbo', name: '清波荡漾', price: 0, owned: true, badge: 'A', fx: 'qingbo', color: '#55bcd8' },
      { id: 'cuimo', name: '翠墨涟漪', price: 0, owned: true, badge: 'A', fx: 'cuimo', color: '#4fc98a' },
      { id: 'hetang', name: '荷塘月色', price: 0, owned: true, badge: 'S', fx: 'hetang', color: '#18b6cc' },
      { id: 'lotus', name: '青莲绽放', price: 0, owned: true, fx: 'lotus', color: '#3fb97a' },
      { id: 'gold', name: '金龙落子', price: 0, owned: true, badge: 'S', fx: 'gold', color: '#e3a93c' },
      { id: 'sakura', name: '樱落缤纷', price: 4800, badge: 'A', fx: 'sakura', color: '#ff9bc0' },
      { id: 'fire', name: '赤焰流星', price: 6800, badge: 'A', fx: 'fire', color: '#ff7a2f' },
      { id: 'meihua', name: '落梅随风', price: 0, owned: true, badge: 'A', fx: 'meihua', color: '#d63a6a' },
      { id: 'dengxing', name: '星河灯渡', price: 0, owned: true, badge: 'S', fx: 'dengxing', color: '#2a4cc0' },
      { id: 'yanyu', name: '青檐烟雨', price: 0, owned: true, badge: 'A', fx: 'yanyu', color: '#3f9bb5' },
      { id: 'ruishou', name: '瑞兽金辉', price: 0, owned: true, badge: 'A', fx: 'ruishou', color: '#f0b63c' },
      { id: 'lianbo', name: '莲波清漾', price: 0, owned: true, badge: 'S', fx: 'lianbo', color: '#0e8f9a' },
      { id: 'zhuye', name: '竹叶翩跹', price: 0, owned: true, badge: 'A', fx: 'zhuye', color: '#3d8f52' },
      { id: 'fengming', name: '凤鸣朝阳', price: 0, owned: true, badge: 'S', fx: 'fengming', color: '#d63c1e' },
      { id: 'yuehua', name: '月华流转', price: 0, owned: true, badge: 'S', fx: 'yuehua', color: '#3f63c8' }
    ],
    win: [
      { id: 'default', name: '默认五连', price: 0, owned: true, fx: 'default', color: '#d9a441' },
      { id: 'dragon', name: '金龙连珠', price: 6000, badge: 'S', fx: 'dragon', color: '#f2b83b' },
      { id: 'fish', name: '鱼跃连珠', price: 5000, badge: 'S', fx: 'fish', color: '#58b7c9' },
      { id: 'ink', name: '墨染连珠', price: 4000, badge: 'A', fx: 'ink', color: '#5d4b3c' },
      { id: 'petal', name: '花雨连珠', price: 0, badge: 'A', fx: 'petal', color: '#ff9bc0' },
      { id: 'lotus', name: '莲华连珠', price: 0, badge: 'S', fx: 'lotus', color: '#7fe3c6' },
      { id: 'lantern', name: '灯火连珠', price: 0, badge: 'S', fx: 'lantern', color: '#ffbf5e' },
      { id: 'moon', name: '月华连珠', price: 0, badge: 'S', fx: 'moon', color: '#bfe0ff' }
    ]
  };

  // ---------------- 价格体系与默认配置 ----------------
  // S 20000 / A 5000 / B 3000；无徽章的基础款单独定价；
  // 「竹影清风」整套（棋盘 + 棋子 + 头像框 + 落子）是默认基础配置，打开网页即穿戴，免费。
  const PRICE_BY_BADGE = { S: 20000, A: 5000, B: 3000 };
  const BASE_PRICE = {
    'board:wood': 1200, 'board:poplar': 1200, 'board:peach': 1500,
    'frame:lotus': 1500, 'frame:bamboo': 1500, 'frame:cloud': 1200,
    'stone:classic': 1000,
    'drop:default': 800, 'drop:cloudmist': 1500, 'drop:maxiao': 1500, 'drop:lotus': 1800
  };
  const FREE_IDS = {
    board: ['zhuying'],
    frame: ['zhuying'],
    stone: ['zhuye'],
    drop: ['zhuye'],
    win: ['default']
  };
  Object.keys(ITEMS).forEach(function (cat) {
    (ITEMS[cat] || []).forEach(function (it) {
      if (FREE_IDS[cat].indexOf(it.id) >= 0) {
        it.price = 0;
        it.owned = true;
        return;
      }
      it.owned = false;
      it.price = PRICE_BY_BADGE[it.badge] || BASE_PRICE[cat + ':' + it.id] || 1500;
      if (cat === 'drop' && it.tag === '新人礼解锁') it.tag = '';
    });
  });

  // 存档版本：改动此值会让旧存档全部作废（全量初始化，道具需重新购买）
  const SAVE_VER = 5;

  function defaults() {
    return {
      ver: SAVE_VER,
      name: 'Vitality',
      coins: 0,
      gems: 30,
      exp: 0,
      rankPoints: 0,
      stats: { games: 0, wins: 0, losses: 0, draws: 0 },
      avatar: { type: 'preset', id: 'shusheng', index: 0 },
      customAvatars: [],
      checkinDate: '',
      praise: { date: '', count: 0 },
      owned: {
        board: ['zhuying'],
        frame: ['zhuying'],
        stone: ['zhuye'],
        drop: ['zhuye'],
        win: ['default']
      },
      equipped: { board: 'zhuying', frame: 'zhuying', stone: 'zhuye', drop: 'zhuye', win: 'default' }
    };
  }

  let state = defaults();
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || 'null');
    // 版本不一致的旧存档直接废弃：金元宝归零、所有道具需重新购买，只保留默认「竹影清风」整套
    if (saved && typeof saved === 'object' && saved.ver === SAVE_VER) {
      const d = defaults();
      state = Object.assign({}, d, saved);
      state.stats = Object.assign({}, d.stats, saved.stats || {});
      state.avatar = saved.avatar && typeof saved.avatar === 'object' ? saved.avatar : d.avatar;
      state.customAvatars = Array.isArray(saved.customAvatars) ? saved.customAvatars : [];
      state.praise = saved.praise && typeof saved.praise === 'object' ? saved.praise : d.praise;
      state.owned = {};
      state.equipped = {};
      ['board', 'frame', 'stone', 'drop', 'win'].forEach(function (cat) {
        const ids = (ITEMS[cat] || []).map(function (x) { return x.id; });
        const own = (d.owned[cat] || []).slice();
        const savedOwn = saved.owned && Array.isArray(saved.owned[cat]) ? saved.owned[cat] : [];
        savedOwn.forEach(function (id) {
          if (ids.indexOf(id) >= 0 && own.indexOf(id) < 0) own.push(id);
        });
        state.owned[cat] = own;
        const eq = saved.equipped ? saved.equipped[cat] : '';
        state.equipped[cat] = own.indexOf(eq) >= 0 ? eq : d.equipped[cat];
      });
      if (typeof state.name !== 'string' || !state.name.trim()) state.name = d.name;
      state.coins = isFinite(state.coins) ? Math.max(0, Math.round(state.coins)) : 0;
      state.gems = isFinite(state.gems) ? Math.max(0, Math.round(state.gems)) : d.gems;
      state.exp = isFinite(state.exp) ? Math.max(0, Math.round(state.exp)) : 0;
      state.rankPoints = isFinite(state.rankPoints) ? Math.max(0, Math.round(state.rankPoints)) : 0;
      if (typeof state.stats.losses !== 'number') state.stats.losses = Math.max(0, (state.stats.games || 0) - (state.stats.wins || 0) - (state.stats.draws || 0));
      if (typeof state.stats.draws !== 'number') state.stats.draws = 0;
      if (state.avatar.type === 'custom' && !state.customAvatars[state.avatar.index]) state.avatar = d.avatar;
    }
  } catch (e) { /* ignore */ }
  state.ver = SAVE_VER;

  function save() {
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  save();

  function levelInfo() {
    let lv = 1;
    for (let i = 0; i < LEVELS.length; i++) {
      if (state.exp >= LEVELS[i].exp) lv = i + 1;
    }
    const cur = LEVELS[lv - 1];
    const next = LEVELS[lv] || null;
    const pct = next ? Math.min(100, Math.round((state.exp - cur.exp) / (next.exp - cur.exp) * 100)) : 100;
    return { level: lv, name: cur.name, label: lv + '级' + cur.name, next: next, exp: state.exp, pct: pct };
  }

  function rankInfo() {
    const pts = Math.max(0, state.rankPoints || 0);
    let idx = 0;
    for (let i = 0; i < RANKS.length; i++) {
      if (pts >= RANKS[i].min) idx = i;
    }
    const cur = RANKS[idx];
    const next = RANKS[idx + 1] || null;
    const pct = next
      ? Math.min(100, Math.max(0, Math.round((pts - cur.min) / (next.min - cur.min) * 100)))
      : 100;
    return {
      index: idx,
      name: cur.name,
      points: pts,
      min: cur.min,
      next: next,
      pct: pct,
      top: !next,
      label: cur.name
    };
  }

  // 结算一局：赢 +10 分，输 -10 分（最低 0 分），返回升降段信息
  function applyRank(win) {
    const before = rankInfo();
    const want = win ? RANK_WIN : RANK_LOSE;
    state.rankPoints = Math.max(0, before.points + want);
    save();
    const after = rankInfo();
    return {
      win: !!win,
      delta: want,
      applied: after.points - before.points,
      before: before,
      after: after,
      promoted: after.index > before.index,
      demoted: after.index < before.index
    };
  }

  function addExp(amount) {
    const before = levelInfo().level;
    state.exp += amount;
    save();
    const after = levelInfo();
    return after.level > before ? after : null;
  }

  function addCoins(amount) {
    state.coins += amount;
    save();
  }

  // 修改昵称（最多 10 个字），立即写入存档并同步全站显示
  function setName(raw) {
    var n = String(raw == null ? '' : raw).replace(/[\r\n\t]+/g, ' ').trim();
    if (!n) return false;
    if (n.length > 10) n = n.slice(0, 10);
    state.name = n;
    save();
    refresh();
    return true;
  }

  function recordResult(result) {
    const r = result === true || result === 'win' ? 'win' : (result === 'draw' ? 'draw' : 'lose');
    state.stats = state.stats || { games: 0, wins: 0, losses: 0, draws: 0 };
    if (typeof state.stats.losses !== 'number') state.stats.losses = 0;
    if (typeof state.stats.draws !== 'number') state.stats.draws = 0;
    state.stats.games += 1;
    if (r === 'win') state.stats.wins += 1;
    else if (r === 'draw') state.stats.draws += 1;
    else state.stats.losses += 1;
    save();
  }

  function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function checkedInToday() {
    return state.checkinDate === todayKey();
  }

  function checkin() {
    if (checkedInToday()) return false;
    state.checkinDate = todayKey();
    state.coins += 200;
    save();
    refresh();
    return true;
  }

  // ---------------- 打字领金元宝 ----------------
  // 照着这句话完整输入一遍，立得 5000 金元宝；不限次数。
  var PRAISE = {
    text: '作者真的太厉害了，简直是我的偶像。',
    reward: 5000
  };

  function praiseState() {
    if (!state.praise || typeof state.praise !== 'object') state.praise = { date: '', count: 0 };
    var p = state.praise;
    if (typeof p.count !== 'number' || !isFinite(p.count)) p.count = 0;
    p.count = Math.max(0, Math.round(p.count));
    if (p.date !== todayKey()) {
      p.date = todayKey();
      p.count = 0;
    }
    return p;
  }

  function praiseLeft() {
    return Infinity;
  }

  function praiseInfo() {
    return {
      text: PRAISE.text,
      reward: PRAISE.reward,
      count: praiseState().count,
      left: Infinity,
      unlimited: true
    };
  }

  // 比对时忽略空格与中英文标点差异，句末句号可省略
  function praiseKey(s) {
    return String(s == null ? '' : s)
      .replace(/[\s\u3000\u200b-\u200d\ufeff]/g, '')
      .replace(/[,，、]/g, '，')
      .replace(/[.。!！]/g, '。')
      .replace(/[;；:：~～"“”'‘’()（）《》]/g, '')
      .replace(/[。，]+$/, '');
  }

  function checkPraise(input) {
    return praiseKey(input) === praiseKey(PRAISE.text);
  }

  function submitPraise(input) {
    if (!checkPraise(input)) return { ok: false, reason: 'wrong' };
    var p = praiseState();
    p.count += 1;
    state.coins += PRAISE.reward;
    save();
    refresh();
    return { ok: true, reward: PRAISE.reward, left: Infinity };
  }

  function getItem(cat, id) {
    const list = ITEMS[cat] || [];
    return list.find(function (x) { return x.id === id; }) || list[0];
  }

  function equipped(cat) {
    return getItem(cat, state.equipped[cat]);
  }

  function isOwned(cat, id) {
    return (state.owned[cat] || []).indexOf(id) >= 0;
  }

  function use(cat, id) {
    if (!isOwned(cat, id)) return false;
    state.equipped[cat] = id;
    save();
    return true;
  }

  function setOf(id) {
    return SETS.find(function (x) { return x.id === id; }) || null;
  }

  function isSetActive(st) {
    return !!st && state.equipped.board === st.board && state.equipped.stone === st.stone &&
      state.equipped.frame === st.frame && state.equipped.drop === st.drop &&
      state.equipped.win === st.win;
  }

  function activeSet() {
    return SETS.find(function (st) { return isSetActive(st); }) || null;
  }

  // 整套还差多少金元宝（已拥有的部分不再计费）
  function setCost(st) {
    let sum = 0;
    ['board', 'stone', 'frame', 'drop', 'win'].forEach(function (cat) {
      const id = st[cat];
      if (id && !isOwned(cat, id)) sum += getItem(cat, id).price;
    });
    return sum;
  }

  // 一键穿戴整套配色（棋盘 + 棋子 + 头像框 + 落子特效），未拥有的部分自动用金元宝兑换
  function useSet(id) {
    var st = setOf(id);
    if (!st) return false;
    if (setCost(st) > state.coins) return false;
    ['board', 'stone', 'frame', 'drop', 'win'].forEach(function (cat) {
      const itemId = st[cat];
      if (!itemId) return;
      if (!isOwned(cat, itemId)) {
        state.owned[cat].push(itemId);
        state.coins -= getItem(cat, itemId).price;
      }
      state.equipped[cat] = itemId;
    });
    save();
    return true;
  }

  function buy(cat, id) {
    const item = getItem(cat, id);
    if (!item || isOwned(cat, id)) return false;
    if (state.coins < item.price) return false;
    state.coins -= item.price;
    state.owned[cat].push(id);
    state.equipped[cat] = id;
    save();
    return true;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // 头像框 SVG：四角卷云、竹节、莲瓣、回纹；复刻框交给 FramePaint
  function frameSvg(style, size) {
    if (window.FramePaint && window.FramePaint.has(style)) return window.FramePaint.svg(style, size);
    const s = size || 64;
    const defs = {
      cloud: {
        main: '#c8913e', light: '#f5d98e', deep: '#8c5a20',
        corner: '<path d="M6 22 Q6 6 22 6 L28 6 Q30 12 24 13 Q16 13 14 22 Z" fill="VAR"/><path d="M58 22 Q58 6 42 6 L36 6 Q34 12 40 13 Q48 13 50 22 Z" fill="VAR"/><path d="M6 42 Q6 58 22 58 L28 58 Q30 52 24 51 Q16 51 14 42 Z" fill="VAR"/><path d="M58 42 Q58 58 42 58 L36 58 Q34 52 40 51 Q48 51 50 42 Z" fill="VAR"/>'
      },
      lotus: {
        main: '#d8a24a', light: '#f7df9b', deep: '#9a6424',
        corner: '<path d="M32 62 Q18 56 20 48 Q26 52 32 48 Q38 52 44 48 Q46 56 32 62 Z" fill="VAR"/><circle cx="32" cy="7" r="3" fill="VAR"/>'
      },
      bamboo: {
        main: '#5e9c5a', light: '#a8d59a', deep: '#356b34',
        corner: '<path d="M8 8 L18 8 M8 8 L8 18 M56 8 L46 8 M56 8 L56 18 M8 56 L18 56 M8 56 L8 46 M56 56 L46 56 M56 56 L56 46" stroke="VAR" stroke-width="5" stroke-linecap="round" fill="none"/>'
      },
      red: {
        main: '#b84337', light: '#f0a27b', deep: '#7d241c',
        corner: '<path d="M7 20 V7 H20 V13 H13 V20 Z M57 20 V7 H44 V13 H51 V20 Z M7 44 V57 H20 V51 H13 V44 Z M57 44 V57 H44 V51 H51 V44 Z" fill="VAR"/>'
      }
    };
    const base = defs[style] || defs.cloud;
    const skin = document.body.dataset.skin;
    const palette = skin === 'christmas'
      ? { main: '#4aa66a', light: '#d2f6d8', deep: '#1b5633' }
      : skin === 'inknight'
        ? { main: '#c9a35a', light: '#f4dfa8', deep: '#6d4f26' }
        : null;
    const c = palette ? Object.assign({}, base, palette) : base;
    const corner = c.corner.replace(/VAR/g, c.light);
    return '<svg class="frame-svg" viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="' + c.deep + '" stroke-width="3"/>' +
      '<rect x="6" y="6" width="52" height="52" rx="11" fill="none" stroke="' + c.main + '" stroke-width="3.2"/>' +
      '<rect x="10" y="10" width="44" height="44" rx="8" fill="none" stroke="' + c.light + '" stroke-width="1.2" opacity="0.9"/>' +
      corner +
      '</svg>';
  }

  function coinIcon(size) {
    const s = size || 22;
    return '<svg viewBox="0 0 28 24" width="' + s + '" height="' + s + '" class="coin-icon" aria-hidden="true">' +
      '<path d="M2 11 Q4 4 9 6 L14 8.5 L19 6 Q24 4 26 11 L23 18 Q14 22 5 18 Z" fill="#e9a729" stroke="#9c5d12" stroke-width="1.3"/>' +
      '<path d="M5 11 Q14 15 23 11 L21 16.5 Q14 19.5 7 16.5 Z" fill="#ffd972" opacity="0.95"/>' +
      '<path d="M8 6 Q14 1.5 20 6 Q14 10 8 6 Z" fill="#fff0b3" stroke="#c9861e" stroke-width="1"/>' +
      '<ellipse cx="14" cy="6" rx="3.4" ry="1.5" fill="#d89424" opacity="0.65"/>' +
      '</svg>';
  }

  function gemIcon(size) {
    const s = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" class="gem-icon" aria-hidden="true">' +
      '<path d="M12 1.5 L21 9.5 L12 22.5 L3 9.5 Z" fill="#a72048" stroke="#f2c0cc" stroke-width="1.1"/>' +
      '<path d="M12 2 L17 9.5 L12 21 L7 9.5 Z" fill="#e04370"/>' +
      '<path d="M12 2 L14.5 9.5 L12 21 L9.5 9.5 Z" fill="#ff8ea9" opacity="0.8"/>' +
      '<path d="M3 9.5 H21" stroke="#ffd0dc" stroke-width="0.8" opacity="0.7"/>' +
      '</svg>';
  }

  function avatarInner() {
    if (window.Avatar && window.Avatar.inner) return window.Avatar.inner();
    return '<svg viewBox="0 0 64 64" class="avatar-art" aria-hidden="true">' +
      '<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e6c6"/><stop offset="1" stop-color="#dcb78a"/></linearGradient></defs>' +
      '<rect x="0" y="0" width="64" height="64" rx="10" fill="url(#ag)"/>' +
      '<circle cx="32" cy="25" r="11" fill="#fbe3c2"/>' +
      '<path d="M20 24 Q20 11 32 11 Q44 11 44 24 Q39 18 32 18 Q25 18 20 24 Z" fill="#c98a3c"/>' +
      '<path d="M12 62 Q14 42 32 42 Q50 42 52 62 Z" fill="#3f6f7d"/>' +
      '<path d="M24 44 L32 53 L40 44" fill="none" stroke="#e9d18e" stroke-width="2"/>' +
      '</svg>';
  }

  function avatarHtml(size, frameId) {
    const item = getItem('frame', frameId || state.equipped.frame);
    return '<div class="avatar-box" style="width:' + size + 'px;height:' + size + 'px">' +
      avatarInner() + frameSvg(item.frame.style, size) + '</div>';
  }

  function previewHtml(cat, item) {
    if (cat === 'board') {
      const b = item.board;
      if (window.BoardPaint && b.style) {
        return '<canvas class="pv-board-canvas" data-board="' + b.style + '" style="width:118px;height:118px"></canvas>';
      }
      const pieces = '<span class="pv-stone black"></span><span class="pv-stone black"></span><span class="pv-stone black"></span><span class="pv-stone black"></span><span class="pv-stone black"></span>';
      return '<div class="pv-board" style="background:linear-gradient(135deg,' + b.fill + ',' + b.fill2 + ');border-color:' + b.frame + ';box-shadow:0 0 12px ' + b.glow + '">' +
        '<div class="pv-grid" style="background-image:linear-gradient(' + b.line + ' 1px,transparent 1px),linear-gradient(90deg,' + b.line + ' 1px,transparent 1px)"></div>' + pieces + '</div>';
    }
    if (cat === 'frame') {
      return '<div class="pv-frame">' + avatarInner() + frameSvg(item.frame.style, 76) + '</div>';
    }
    if (cat === 'stone') {
      return '<div class="pv-stones">' +
        '<canvas class="pv-stone-canvas" data-motif="' + (item.pieces[0].motif || '') + '"></canvas>' +
        '</div>';
    }
    if (cat === 'drop') {
      // 落子：棋盘缩略图 + 实时循环动画（与对局落子特效同一套绘制）
      return '<div class="pv-fx">' +
        '<div class="pv-fx-board"></div>' +
        '<canvas class="pv-fx-canvas" data-fx="' + item.fx + '"></canvas>' +
        '</div>';
    }
    // win：棋盘缩略图 + 五连特效实时循环预览（与对局同一套绘制）
    return '<div class="pv-fx">' +
      '<div class="pv-fx-board"></div>' +
      '<canvas class="pv-fx-canvas pv-win-canvas" data-win="' + item.fx + '"></canvas>' +
      '</div>';
  }

  function fxBloomSvg(fx, color) {
    const pal = (window.InkFX && window.InkFX.PALETTES[fx]) || { main: color, light: '#fff3d4', deep: '#8a5b24' };
    const c = pal.main, l = pal.light, d = pal.deep;
    const gid = 'fxg_' + fx;
    let shape = '';
    if (fx === 'lotus') {
      let petals = '';
      for (let i = 0; i < 8; i++) {
        petals += '<ellipse cx="50" cy="27" rx="8.5" ry="19" transform="rotate(' + (i * 45) + ' 50 50)" fill="' + c + '" fill-opacity="0.52" stroke="' + l + '" stroke-width="1.3" stroke-opacity="0.9"/>';
      }
      shape = petals +
        '<circle cx="50" cy="50" r="18" fill="none" stroke="' + l + '" stroke-width="2" opacity="0.92"/>' +
        '<circle cx="50" cy="50" r="26" fill="none" stroke="' + d + '" stroke-width="1.2" stroke-dasharray="3 4" opacity="0.55"/>' +
        '<circle cx="50" cy="50" r="9" fill="' + l + '" opacity="0.5"/>';
    } else if (fx === 'wave') {
      shape =
        '<path d="M50 12 C66 10 82 21 87 36 C93 52 86 72 70 83 C54 94 32 91 19 77 C6 63 8 39 22 24 C30 16 40 13 50 12 Z" fill="' + c + '" fill-opacity="0.34"/>' +
        '<path d="M50 20 C68 18 82 31 83 48 C85 66 72 80 54 83 C36 86 20 75 17 57 C14 39 28 23 50 20 Z" fill="none" stroke="' + l + '" stroke-width="2.6" opacity="0.92"/>' +
        '<path d="M50 29 C63 28 74 38 75 51 C76 64 65 74 52 75 C39 76 28 67 27 54 C26 41 37 30 50 29 Z" fill="' + c + '" fill-opacity="0.3" stroke="' + c + '" stroke-width="2"/>' +
        '<circle cx="33" cy="36" r="2.5" fill="' + l + '"/><circle cx="72" cy="62" r="2.2" fill="' + l + '"/><circle cx="64" cy="28" r="1.8" fill="' + l + '"/>';
    } else if (fx === 'ink') {
      shape =
        '<path d="M50 14 C68 13 86 28 86 47 C87 68 70 86 50 86 C29 86 13 70 14 50 C14 31 31 15 50 14 Z" fill="' + c + '" fill-opacity="0.4"/>' +
        '<path d="M34 32 C46 22 65 26 72 39 C80 53 74 71 58 76 C42 81 25 71 24 55 C23 44 27 37 34 32 Z" fill="' + d + '" fill-opacity="0.32"/>' +
        '<path d="M30 42 Q42 30 58 36 M64 48 Q72 60 58 70 M38 68 Q28 58 34 46" fill="none" stroke="' + d + '" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>' +
        '<path d="M34 24 A26 26 0 0 1 68 26" fill="none" stroke="' + l + '" stroke-width="1.8" opacity="0.8"/>';
    } else if (fx === 'mist') {
      shape =
        '<g fill="' + c + '" fill-opacity="0.36" stroke="' + l + '" stroke-width="1.2" stroke-opacity="0.65">' +
        '<circle cx="36" cy="44" r="16"/><circle cx="58" cy="35" r="15"/><circle cx="70" cy="54" r="14"/><circle cx="48" cy="66" r="16"/><circle cx="30" cy="60" r="11"/>' +
        '</g>' +
        '<path d="M34 49 A13 13 0 1 1 47 62" fill="none" stroke="' + l + '" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M62 48 A10 10 0 1 0 52 38" fill="none" stroke="' + l + '" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="50" cy="50" r="34" fill="none" stroke="' + c + '" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.7"/>';
    } else if (fx === 'gold') {
      let rays = '';
      for (let i = 0; i < 12; i++) {
        const a = (i * 30) * Math.PI / 180;
        const r1 = 16, r2 = i % 2 === 0 ? 42 : 31;
        rays += '<line x1="' + (50 + Math.cos(a) * r1).toFixed(1) + '" y1="' + (50 + Math.sin(a) * r1).toFixed(1) +
          '" x2="' + (50 + Math.cos(a) * r2).toFixed(1) + '" y2="' + (50 + Math.sin(a) * r2).toFixed(1) +
          '" stroke="' + (i % 2 === 0 ? l : c) + '" stroke-width="' + (i % 2 === 0 ? 2.4 : 1.6) + '" stroke-linecap="round"/>';
      }
      shape = rays + '<circle cx="50" cy="50" r="25" fill="none" stroke="' + l + '" stroke-width="2.2"/>' +
        '<circle cx="50" cy="50" r="35" fill="none" stroke="' + d + '" stroke-width="1.3" stroke-dasharray="3 5" opacity="0.7"/>';
    } else {
      shape =
        '<circle cx="50" cy="50" r="34" fill="none" stroke="' + c + '" stroke-width="2.6" opacity="0.8"/>' +
        '<circle cx="50" cy="50" r="24" fill="none" stroke="' + l + '" stroke-width="1.8" opacity="0.85"/>' +
        '<circle cx="50" cy="50" r="40" fill="none" stroke="' + c + '" stroke-width="1.2" stroke-dasharray="3 5" opacity="0.5"/>';
    }
    if (fx === 'dragon' || fx === 'fish') {
      const deco = fx === 'dragon' ? '龙' : '跃';
      shape += '<text x="50" y="58" text-anchor="middle" font-size="23" font-weight="700" fill="' + c + '" opacity="0.85">' + deco + '</text>';
    }
    return '<svg class="pv-fx-svg" viewBox="0 0 100 100" aria-hidden="true">' +
      '<defs><radialGradient id="' + gid + '"><stop offset="0" stop-color="' + l + '" stop-opacity="0.1"/>' +
      '<stop offset="0.55" stop-color="' + c + '" stop-opacity="0.34"/>' +
      '<stop offset="0.85" stop-color="' + c + '" stop-opacity="0.46"/>' +
      '<stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="44" fill="url(#' + gid + ')"/>' +
      '<g class="pv-fx-bloom">' + shape + '</g></svg>';
  }

  let shopRoot = null;
  let currentCat = 'set';
  let onChange = function () {};

  // 套装卡片：棋盘底 + 头像框头像 + 棋子 + 落子特效 实时预览
  function renderSetCards() {
    const wrap = shopRoot.querySelector('#shopCards');
    wrap.innerHTML = SETS.map(function (st) {
      const act = isSetActive(st);
      const boardItem = getItem('board', st.board);
      const stoneItem = getItem('stone', st.stone);
      const dropItem = getItem('drop', st.drop);
      const winItem = st.win ? getItem('win', st.win) : null;
      const bHtml = (window.BoardPaint && boardItem.board.style)
        ? '<canvas class="pv-board-canvas" data-board="' + boardItem.board.style + '"></canvas>'
        : '<div class="pv-board" style="background:linear-gradient(135deg,' + boardItem.board.fill + ',' + boardItem.board.fill2 + ');border-color:' + boardItem.board.frame + '"></div>';
      const cost = setCost(st);
      let btn;
      if (act) btn = '<span class="card-btn using">使用中</span>';
      else if (cost === 0) btn = '<span class="card-btn go" data-act="set" data-id="' + st.id + '">' + (st.id === 'zhuying' ? '默认配置' : '一键配套') + '</span>';
      else btn = '<span class="card-btn buy" data-act="set" data-id="' + st.id + '">' + coinIcon(15) + ' ' + cost + '</span>';
      const defTag = st.id === 'zhuying' ? '<span class="card-tag">默认</span>' : '';
      return '<div class="skin-card set-card' + (act ? ' active' : '') + '">' +
        defTag +
        '<div class="card-title">' + esc(st.name) + '</div>' +
        '<div class="set-desc">' + esc(st.desc) + (winItem ? ' · 五连「' + esc(winItem.name) + '」' : '') + '</div>' +
        '<div class="card-preview pv-set">' +
          '<div class="pv-set-bg">' + bHtml + '</div>' +
          '<div class="pv-set-av">' + avatarHtml(50, st.frame) + '</div>' +
          '<div class="pv-set-stone"><canvas class="pv-stone-canvas" data-bare="1" data-motif="' + (stoneItem.pieces[0].motif || '') + '"></canvas></div>' +
          '<div class="pv-set-fx"><canvas class="pv-fx-canvas" data-fx="' + dropItem.fx + '"></canvas></div>' +
        '</div>' +
        btn + '</div>';
    }).join('');
    shopRoot.querySelectorAll('.shop-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.cat === currentCat);
    });
    shopRoot.querySelector('#shopCoins').textContent = state.coins;
    shopRoot.querySelector('#shopGems').textContent = state.gems;
    if (window.BoardPaint && window.BoardPaint.has) {
      wrap.querySelectorAll('.pv-board-canvas').forEach(function (cv) {
        window.BoardPaint.paintPreview(cv, { style: cv.dataset.board });
      });
    }
    if (window.StonePaint) {
      wrap.querySelectorAll('.pv-stone-canvas').forEach(function (cv) {
        window.StonePaint.paintPreview(cv);
      });
    }
    if (window.InkFX && window.InkFX.paintPreview) {
      wrap.querySelectorAll('.pv-fx-canvas').forEach(function (cv) {
        if (cv.dataset.fx) window.InkFX.paintPreview(cv, cv.dataset.fx, '');
      });
    }
    if (window.WinFX && window.WinFX.paintPreview) {
      wrap.querySelectorAll('.pv-win-canvas').forEach(function (cv) {
        window.WinFX.paintPreview(cv, cv.dataset.win);
      });
    }
  }

  function renderCards() {
    if (!shopRoot) return;
    if (currentCat === 'set') {
      renderSetCards();
      return;
    }
    const list = ITEMS[currentCat] || [];
    const wrap = shopRoot.querySelector('#shopCards');
    wrap.innerHTML = list.map(function (item) {
      const owned = isOwned(currentCat, item.id);
      const active = state.equipped[currentCat] === item.id;
      const isDropGift = currentCat === 'drop' && item.tag && !active && !item.price;
      let btn = '';
      if (active) btn = '<span class="card-btn using">使用中</span>';
      else if (isDropGift) btn = '<span class="card-btn gift" data-act="' + (owned ? 'use' : 'buy') + '" data-id="' + item.id + '" title="' + (owned ? '点击装备' : '解锁需 ' + item.price + ' 金币') + '">' + item.tag + '</span>';
      else if (owned) btn = '<span class="card-btn go" data-act="use" data-id="' + item.id + '">去使用</span>';
      else btn = '<span class="card-btn buy" data-act="buy" data-id="' + item.id + '">' + coinIcon(15) + ' ' + item.price + '</span>';
      const badge = item.badge ? '<span class="card-badge badge-' + item.badge.toLowerCase() + '">' + item.badge + '</span>' : '';
      const tag = (!isDropGift && item.tag) ? '<span class="card-tag">' + item.tag + '</span>' : '';
      return '<div class="skin-card' + (active ? ' active' : '') + '">' +
        badge + tag +
        '<div class="card-title">' + esc(item.name) + '</div>' +
        '<div class="card-preview">' + previewHtml(currentCat, item) + '</div>' +
        btn + '</div>';
    }).join('');

    shopRoot.querySelectorAll('.shop-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.cat === currentCat);
    });
    shopRoot.querySelector('#shopCoins').textContent = state.coins;
    shopRoot.querySelector('#shopGems').textContent = state.gems;
    if (window.BoardPaint && window.BoardPaint.has) {
      wrap.querySelectorAll('.pv-board-canvas').forEach(function (cv) {
        window.BoardPaint.paintPreview(cv, { style: cv.dataset.board });
      });
    }
    if (window.StonePaint) {
      wrap.querySelectorAll('.pv-stone-canvas').forEach(function (cv) {
        window.StonePaint.paintPreview(cv);
      });
    }
    if (window.InkFX && window.InkFX.paintPreview) {
      wrap.querySelectorAll('.pv-fx-canvas').forEach(function (cv) {
        if (cv.dataset.fx) window.InkFX.paintPreview(cv, cv.dataset.fx, '');
      });
    }
    if (window.WinFX && window.WinFX.paintPreview) {
      wrap.querySelectorAll('.pv-win-canvas').forEach(function (cv) {
        window.WinFX.paintPreview(cv, cv.dataset.win);
      });
    }
  }

  function open(cat) {
    if (cat && (cat === 'set' || ITEMS[cat])) currentCat = cat;
    shopRoot.classList.remove('hidden');
    renderCards();
    if (window.SFX) window.SFX.click();
  }

  function close() {
    shopRoot.classList.add('hidden');
    if (window.SFX) window.SFX.click();
  }

  function init(opts) {
    shopRoot = document.getElementById('shopPanel');
    onChange = (opts && opts.onChange) || function () {};
    if (!shopRoot) return;

    const tabs = shopRoot.querySelector('#shopTabs');
    tabs.innerHTML = CATEGORIES.map(function (c, i) {
      return '<button class="shop-tab' + (i === 0 ? ' active' : '') + '" data-cat="' + c.id + '"><span>' + c.label + '</span></button>';
    }).join('');

    tabs.addEventListener('click', function (e) {
      const tab = e.target.closest('.shop-tab');
      if (!tab) return;
      currentCat = tab.dataset.cat;
      renderCards();
      if (window.SFX) window.SFX.click();
    });

    shopRoot.querySelector('#shopCards').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const cat = currentCat;
      const id = btn.dataset.id;
      let ok = false;
      if (btn.dataset.act === 'set') ok = useSet(id);
      else if (btn.dataset.act === 'use') ok = use(cat, id);
      else if (btn.dataset.act === 'buy') ok = buy(cat, id);
      if (ok) {
        if (window.SFX) window.SFX.click();
        renderCards();
        onChange();
      } else if (btn.dataset.act === 'buy' || btn.dataset.act === 'set') {
        const tip = document.getElementById('shopTip');
        if (tip) {
          tip.textContent = '金元宝不足，完成对局或打字领金可获得';
          tip.classList.remove('hidden');
          setTimeout(function () { tip.classList.add('hidden'); }, 1800);
        }
      }
    });

    shopRoot.querySelector('#btnShopClose').addEventListener('click', close);
    refresh();
  }

  function injectCurrencyIcons() {
    document.querySelectorAll('.coin-wrap, .gem-wrap').forEach(function (el) {
      if (el.querySelector('svg')) return;
      el.insertAdjacentHTML('afterbegin', el.classList.contains('coin-wrap') ? coinIcon(18) : gemIcon(17));
    });
  }

  function refresh() {
    injectCurrencyIcons();
    const nameEl = document.getElementById('playerName');
    const lvEl = document.getElementById('playerLevel');
    const coinsEl = document.getElementById('playerCoins');
    const gemsEl = document.getElementById('playerGems');
    const avEl = document.getElementById('playerAvatar');
    const rk = rankInfo();
    const rkFull = rk.name + ' · ' + rk.points + '分';
    if (nameEl) nameEl.textContent = state.name;
    if (lvEl) lvEl.textContent = rk.name;
    const rankPts = document.getElementById('rankPoints');
    if (rankPts) rankPts.textContent = rk.points + '分';
    if (coinsEl) coinsEl.textContent = state.coins;
    if (gemsEl) gemsEl.textContent = state.gems;
    if (avEl) avEl.innerHTML = avatarHtml(54, state.equipped.frame);
    const shopAv = document.getElementById('shopAvatar');
    if (shopAv) shopAv.innerHTML = avatarHtml(54, state.equipped.frame);
    const shopLv = document.getElementById('shopLevel');
    if (shopLv) shopLv.textContent = rkFull;
    const shopName = document.getElementById('shopName');
    if (shopName) shopName.textContent = state.name;
    const levelFill = document.getElementById('levelFill');
    if (levelFill) levelFill.style.width = rk.pct + '%';
    const hudAvatar = document.getElementById('hudAvatar');
    if (hudAvatar) hudAvatar.innerHTML = avatarHtml(36, state.equipped.frame);
    const hudLevel = document.getElementById('hudLevel');
    if (hudLevel) hudLevel.textContent = rkFull;
    const hudName = document.getElementById('hudName');
    if (hudName) hudName.textContent = state.name;
    const shopAvCoins = document.getElementById('shopCoins');
    const shopAvGems = document.getElementById('shopGems');
    if (shopAvCoins) shopAvCoins.textContent = state.coins;
    if (shopAvGems) shopAvGems.textContent = state.gems;
    if (shopRoot && !shopRoot.classList.contains('hidden')) renderCards();
  }

  window.Shop = {
    CATEGORIES: CATEGORIES,
    ITEMS: ITEMS,
    RANKS: RANKS,
    RANK_WIN: RANK_WIN,
    RANK_LOSE: RANK_LOSE,
    state: state,
    init: init,
    open: open,
    close: close,
    refresh: refresh,
    equipped: equipped,
    getItem: getItem,
    isOwned: isOwned,
    use: use,
    buy: buy,
    levelInfo: levelInfo,
    SETS: SETS,
    setOf: setOf,
    isSetActive: isSetActive,
    activeSet: activeSet,
    useSet: useSet,
    setCost: setCost,
    rankInfo: rankInfo,
    applyRank: applyRank,
    addExp: addExp,
    addCoins: addCoins,
    setName: setName,
    recordResult: recordResult,
    checkedInToday: checkedInToday,
    checkin: checkin,
    PRAISE: PRAISE,
    praiseInfo: praiseInfo,
    praiseLeft: praiseLeft,
    checkPraise: checkPraise,
    submitPraise: submitPraise,
    avatarHtml: avatarHtml,
    avatarInner: avatarInner,
    save: save,
    coinIcon: coinIcon,
    gemIcon: gemIcon,
    frameSvg: frameSvg
  };
})();
