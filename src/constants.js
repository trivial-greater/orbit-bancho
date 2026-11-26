window.OrbitBancho = window.OrbitBancho || {};

(function (OB) {
  OB.WIDTH = 480;
  OB.HEIGHT = 270;
  // 2.5D Beat 'em up walkable depth band (Z coordinate maps to screen Y of feet)
  OB.LANE_MIN_Z = 166;
  OB.LANE_MAX_Z = 250;
  OB.Z_HIT_TOLERANCE = 18;
  OB.GRAVITY = 0.54;
  OB.MAX_ENERGY = 100;

  OB.DIFFICULTIES = [
    { id: 'easy', name: '手残友好', hpMult: 0.78, dmgMult: 0.72, aggression: 0.38, maxAttackers: 1, reaction: 28 },
    { id: 'normal', name: '街头老手', hpMult: 1.0, dmgMult: 1.0, aggression: 0.62, maxAttackers: 2, reaction: 16 },
    { id: 'hard', name: '轨道霸王', hpMult: 1.25, dmgMult: 1.28, aggression: 0.85, maxAttackers: 3, reaction: 9 }
  ];

  OB.MODES = [
    { id: 'story', name: '1P 单人街头闯关', desc: '横跨 3 大太空街区，捡武器暴打不良团伙与关底 Boss！' },
    { id: 'coop', name: '2P 双人同屏合作', desc: '拉上朋友同键盘并肩清版，一起收拾宿管大妈！' },
    { id: 'endless', name: '无限巷战生存', desc: '霓虹街区无尽刷怪 + 随机掉落奇葩武器，挑战最高连击！' }
  ];

  // Playable Heroes (and also used as Stage Bosses!)
  OB.CHARACTERS = [
    {
      id: 'ringo',
      name: '铁头·阿吾',
      en: 'RINGO-99',
      title: '921 轨道高专头号不良',
      tagline: '发光飞机头就是我的激光雷达！',
      superName: '超频飞机头冲撞',
      superDesc: '喷气点火化身人肉导弹横扫全屏，撞完还要拍灭头发上的火',
      maxHp: 130,
      speedX: 2.35,
      speedZ: 1.45,
      jumpPower: -8.3,
      power: 1.05,
      stats: { power: 4, speed: 4, comedy: 5 },
      palette: {
        skin: '#ffd4a3',
        skinShadow: '#e0a572',
        hair: '#a855f7',
        hairGlow: '#f472b6',
        hairDark: '#581c87',
        jacket: '#1e1b2e',
        jacketTrim: '#facc15',
        shirt: '#f8fafc',
        pants: '#171525',
        accent: '#22d3ee',
        shoe: '#ef4444'
      },
      quotes: {
        intro: ['打完这群小崽子还得赶末班轨道电车！', '别碰我刚充好电的发光飞机头！'],
        hit: ['哎哟我的义眼！', '发型要歪了喂！', '二手机械臂又漏电了！'],
        super: ['飞机头超频——全功率撞翻他们！', '让开！轨道铁头导弹来啦！！'],
        taunt: ['梳一下头发，气死你们！', '就这点人？都不够热身的！'],
        pickup: ['好家伙，趁手！', '这玩意儿砸人肯定响！'],
        eat: ['真香！量子拉面回血啦！', '再来两根电烤肠！'],
        win: ['搞定！走，去全息拉面摊加个卤蛋。', '头发没乱，今天也是优雅的轨道不良。'],
        lose: ['可恶…机械臂没电了…']
      }
    },
    {
      id: 'goro',
      name: '卤蛋·吾郎',
      en: 'GORO-LED',
      title: '光头反光板 / 人形灯泡',
      tagline: '别盯着我脑门看，会触发过曝！',
      superName: '十万流明光头闪',
      superDesc: '擦亮脑门闪瞎全场敌人，原地风车大耳光清场',
      maxHp: 155,
      speedX: 2.0,
      speedZ: 1.3,
      jumpPower: -7.6,
      power: 1.22,
      stats: { power: 5, speed: 3, comedy: 5 },
      palette: {
        skin: '#ffcaa0',
        skinShadow: '#d99668',
        hair: '#fff7ed',
        hairGlow: '#fef08a',
        hairDark: '#c2410c',
        jacket: '#f97316',
        jacketTrim: '#0f172a',
        shirt: '#1e293b',
        pants: '#334155',
        accent: '#4ade80',
        shoe: '#eab308'
      },
      quotes: {
        intro: ['头顶天线满格，今天我要开远光灯了！', '排队上来挨太空王八拳！'],
        hit: ['嗷！天线打歪了！', '信号降成 2G 了！', '轻点，脑袋刚打过蜡！'],
        super: ['十万流明——太阳光头闪！！', '全员闭眼！大耳光风车伺候！'],
        taunt: ['擦擦脑门，亮瞎你们！', '这反光率，太空站省电全靠我！'],
        pickup: ['哈哈，这大宝贝归我了！', '拿来砸脑壳正好！'],
        eat: ['饱了饱了，头更亮了！', '热量满格，继续干！'],
        win: ['Wi-Fi 信号满格，收工！', '哈哈，免费帮街区照明一晚上！'],
        lose: ['哎呀…灯泡烧丝了…']
      }
    },
    {
      id: 'masaru',
      name: '宅男·小胜',
      en: 'MASARU-VR',
      title: '赛博网吧战神',
      tagline: '我头盔里的弹幕说你们打不过我！',
      superName: '蓝屏死机领域',
      superDesc: '全息蓝屏定身周围敌人，无人机空投老旧机箱狂砸',
      maxHp: 118,
      speedX: 2.65,
      speedZ: 1.6,
      jumpPower: -8.8,
      power: 0.98,
      stats: { power: 3, speed: 5, comedy: 5 },
      palette: {
        skin: '#fde2c4',
        skinShadow: '#d8b08c',
        hair: '#0f172a',
        hairGlow: '#38bdf8',
        hairDark: '#1e3a8a',
        jacket: '#0ea5e9',
        jacketTrim: '#e0f2fe',
        shirt: '#1e293b',
        pants: '#1e1b4b',
        accent: '#f43f5e',
        shoe: '#38bdf8'
      },
      quotes: {
        intro: ['显卡超频完毕，弹幕护体！', '这群杂兵 AI 看着像单线程写的！'],
        hit: ['警告：掉帧了！！', '系统报错 404！', '数据线缠脖子啦！'],
        super: ['全员喜提蓝屏死机大礼包！！', '无人机空投——祖传大机箱砸头！'],
        taunt: ['( ˘•ω•˘ ) 就这走位？', '已录屏发到 921 校园贴吧！'],
        pickup: ['物理外挂已装备！', '这武器伤害数值很高嘛！'],
        eat: ['蓝条血条双恢复！', '肥宅快乐拉面，爽！'],
        win: ['GG EZ，回去继续肝星际副本。', '技术性清场，建议升级内存条。'],
        lose: ['显卡冒烟了…蓝屏重启中…']
      }
    },
    {
      id: 'auntie',
      name: '宿管·阿芳',
      en: 'AUNTIE-BOT X',
      title: '921 空间站宿管战神',
      tagline: '十一点熄灯，不回宿舍的连拖把一起伺候！',
      superName: '宿舍断电大扫除',
      superDesc: '拉闸关灯只剩红光卷发筒，旋转等离子拖把龙卷风清场',
      maxHp: 145,
      speedX: 2.2,
      speedZ: 1.4,
      jumpPower: -8.0,
      power: 1.15,
      stats: { power: 5, speed: 4, comedy: 5 },
      palette: {
        skin: '#ffd6b0',
        skinShadow: '#dc9f74',
        hair: '#475569',
        hairGlow: '#fb7185',
        hairDark: '#1e293b',
        jacket: '#ec4899',
        jacketTrim: '#fef08a',
        shirt: '#fdf2f8',
        pants: '#4c1d95',
        accent: '#2dd4bf',
        shoe: '#f43f5e'
      },
      quotes: {
        intro: ['大晚上不睡觉全跑街上晃悠？！', '看阿姨用高压等离子拖把收拾你们！'],
        hit: ['反了天了敢打宿管！', '我新烫的火箭卷发筒！', '扣光你们太空学分！'],
        super: ['到点了——全站断电大扫除！！', '拖把龙卷风，全都扫出空间站！'],
        taunt: ['一个个站好挨训！', '你妈知道你在轨道上逃课吗？'],
        pickup: ['顺手没收违禁品！', '拿这个教育熊孩子正好！'],
        eat: ['吃饱才有力气查寝！', '味道不错，给拉面摊五星好评！'],
        win: ['地板擦亮了，不良少年也全老实了！', '全员回 921 宿舍写三千字检讨！'],
        lose: ['哼…拉面汤快烧干了，改天再查寝！']
      }
    }
  ];

  // Street Punk Mob Archetypes (Hilarious low-budget sci-fi thugs!)
  OB.MOBS = {
    punk: {
      id: 'punk',
      name: '歪天线混混',
      maxHp: 46,
      speedX: 1.38,
      speedZ: 0.92,
      power: 0.65,
      score: 150,
      palette: {
        skin: '#ffd6b0', skinShadow: '#d9a176',
        hair: '#22c55e', hairGlow: '#86efac', hairDark: '#14532d',
        jacket: '#334155', jacketTrim: '#22c55e', shirt: '#e2e8f0',
        pants: '#1e293b', accent: '#facc15', shoe: '#64748b'
      },
      quotes: ['站住！交出你的充电宝！', '哥几个上，给他显卡拔了！', '别打脸，明天拍证件照！', '哎呀我天线弯了！']
    },
    courier: {
      id: 'courier',
      name: '暴躁外卖仔',
      maxHp: 40,
      speedX: 1.85,
      speedZ: 1.12,
      power: 0.6,
      score: 180,
      palette: {
        skin: '#fde2c4', skinShadow: '#d8ab82',
        hair: '#facc15', hairGlow: '#fef08a', hairDark: '#a16207',
        jacket: '#eab308', jacketTrim: '#0f172a', shirt: '#1e293b',
        pants: '#1f2937', accent: '#38bdf8', shoe: '#f97316'
      },
      quotes: ['让让！我这单量子外卖要超时了！', '谁把我头盔打歪的？！', '差评警告！！', '快跑快跑这人太猛了！']
    },
    bruiser: {
      id: 'bruiser',
      name: '铁桶大壮',
      maxHp: 78,
      speedX: 1.05,
      speedZ: 0.76,
      power: 0.92,
      score: 260,
      scale: 1.15,
      palette: {
        skin: '#ffcaa0', skinShadow: '#cc8f63',
        hair: '#ef4444', hairGlow: '#fca5a5', hairDark: '#7f1d1d',
        jacket: '#7c2d12', jacketTrim: '#fb923c', shirt: '#fef3c7',
        pants: '#292524', accent: '#f43f5e', shoe: '#44403c'
      },
      quotes: ['哼，我这套报废机甲防弹！', '吃我一记生锈铁拳！', '哎哟螺丝震松了！', '好重的一脚…']
    },
    nerd: {
      id: 'nerd',
      name: '显卡小霸王',
      maxHp: 52,
      speedX: 1.55,
      speedZ: 1.02,
      power: 0.72,
      score: 210,
      palette: {
        skin: '#ffdfc4', skinShadow: '#d8aa86',
        hair: '#38bdf8', hairGlow: '#bae6fd', hairDark: '#0369a1',
        jacket: '#4338ca', jacketTrim: '#38bdf8', shirt: '#f8fafc',
        pants: '#1e1b4b', accent: '#a855f7', shoe: '#06b6d4'
      },
      quotes: ['尝尝过热散热器的威力！', '我写了个脚本专门打你！', 'CPU 温度 99 度啦！', '救命啊老大！']
    }
  };

  // Pickable Sci-Fi Comedy Weapons & Healing Items
  OB.ITEMS = {
    mop: {
      id: 'mop',
      kind: 'weapon',
      name: '等离子拖把',
      uses: 6,
      damage: 16,
      range: 54,
      knockback: 5.5,
      throwable: false,
      color: '#22d3ee',
      desc: '超长范围横扫，滋啦带电！'
    },
    wrench: {
      id: 'wrench',
      kind: 'weapon',
      name: '激光大扳手',
      uses: 5,
      damage: 21,
      range: 42,
      knockback: 6.8,
      throwable: false,
      color: '#facc15',
      desc: '一扳手拍飞并火星四溅！'
    },
    battery: {
      id: 'battery',
      kind: 'weapon',
      name: '鼓包充电宝',
      uses: 1,
      damage: 34,
      range: 36,
      knockback: 8.2,
      throwable: true,
      explosive: true,
      color: '#fb7185',
      desc: '危险！按 K 扔出去直接炸翻一片！'
    },
    bowl: {
      id: 'bowl',
      kind: 'weapon',
      name: '铁碗飞盘',
      uses: 2,
      damage: 22,
      range: 36,
      knockback: 6.2,
      throwable: true,
      explosive: false,
      color: '#fb923c',
      desc: '按 K 当飞盘甩出去连穿敌人！'
    },
    ramen: {
      id: 'ramen',
      kind: 'heal',
      name: '量子拉面',
      heal: 42,
      color: '#fde047'
    },
    sausage: {
      id: 'sausage',
      kind: 'heal',
      name: '电烤大肉肠',
      heal: 26,
      color: '#f97316'
    }
  };

  // 3 Scrolling Beat 'em up Stages (1560px wide each, 3 combat zones + Boss!)
  OB.STAGES = [
    {
      id: 'station',
      name: '第一关 · 霓虹雨夜轨道站台',
      shortName: '霓虹雨夜站台',
      en: 'STAGE 1 — ORBITAL STATION 09',
      worldWidth: 1520,
      accent: '#22d3ee',
      bossId: 'goro',
      props: [
        { type: 'vending', x: 340, z: 170, drop: 'sausage' },
        { type: 'trashcan', x: 760, z: 172, drop: 'battery' },
        { type: 'vending', x: 1180, z: 170, drop: 'ramen' }
      ],
      groundItems: [
        { type: 'wrench', x: 240, z: 215 },
        { type: 'mop', x: 960, z: 224 }
      ],
      zones: [
        {
          triggerX: 60,
          lockX: 0,
          waves: [
            [
              { mob: 'punk', side: 'right', z: 190 },
              { mob: 'punk', side: 'right', z: 230 },
              { mob: 'courier', side: 'left', z: 210 }
            ]
          ]
        },
        {
          triggerX: 520,
          lockX: 500,
          waves: [
            [
              { mob: 'punk', side: 'right', z: 185 },
              { mob: 'bruiser', side: 'right', z: 222 },
              { mob: 'courier', side: 'left', z: 205 }
            ],
            [
              { mob: 'nerd', side: 'right', z: 195 },
              { mob: 'punk', side: 'left', z: 232 }
            ]
          ]
        },
        {
          triggerX: 1020,
          lockX: 1040,
          isBossZone: true,
          waves: [
            [
              { boss: 'goro', side: 'right', z: 210 },
              { mob: 'punk', side: 'right', z: 182 },
              { mob: 'courier', side: 'left', z: 234 }
            ]
          ]
        }
      ]
    },
    {
      id: 'ramen',
      name: '第二关 · 全息拉面夜市巷',
      shortName: '全息拉面夜市',
      en: 'STAGE 2 — HOLO-RAMEN ALLEY',
      worldWidth: 1560,
      accent: '#facc15',
      bossId: 'masaru',
      props: [
        { type: 'trashcan', x: 310, z: 172, drop: 'bowl' },
        { type: 'vending', x: 780, z: 170, drop: 'ramen' },
        { type: 'trashcan', x: 1210, z: 172, drop: 'battery' }
      ],
      groundItems: [
        { type: 'bowl', x: 200, z: 225 },
        { type: 'mop', x: 640, z: 202 },
        { type: 'wrench', x: 1120, z: 230 }
      ],
      zones: [
        {
          triggerX: 60,
          lockX: 0,
          waves: [
            [
              { mob: 'courier', side: 'right', z: 185 },
              { mob: 'nerd', side: 'right', z: 225 },
              { mob: 'punk', side: 'left', z: 205 }
            ]
          ]
        },
        {
          triggerX: 540,
          lockX: 520,
          waves: [
            [
              { mob: 'bruiser', side: 'right', z: 215 },
              { mob: 'nerd', side: 'right', z: 182 },
              { mob: 'courier', side: 'left', z: 232 }
            ],
            [
              { mob: 'punk', side: 'right', z: 195 },
              { mob: 'bruiser', side: 'left', z: 215 }
            ]
          ]
        },
        {
          triggerX: 1050,
          lockX: 1080,
          isBossZone: true,
          waves: [
            [
              { boss: 'masaru', side: 'right', z: 208 },
              { mob: 'nerd', side: 'right', z: 180 },
              { mob: 'punk', side: 'left', z: 236 }
            ]
          ]
        }
      ]
    },
    {
      id: 'rooftop',
      name: '最终关 · 921 宇宙高专天台',
      shortName: '921高专天台',
      en: 'FINAL STAGE — 921 COSMIC ROOFTOP',
      worldWidth: 1580,
      accent: '#f472b6',
      bossId: 'auntie',
      props: [
        { type: 'vending', x: 350, z: 170, drop: 'ramen' },
        { type: 'trashcan', x: 820, z: 172, drop: 'battery' },
        { type: 'vending', x: 1220, z: 170, drop: 'ramen' }
      ],
      groundItems: [
        { type: 'mop', x: 250, z: 220 },
        { type: 'battery', x: 700, z: 210 },
        { type: 'wrench', x: 1160, z: 226 }
      ],
      zones: [
        {
          triggerX: 60,
          lockX: 0,
          waves: [
            [
              { mob: 'punk', side: 'right', z: 188 },
              { mob: 'bruiser', side: 'right', z: 228 },
              { mob: 'nerd', side: 'left', z: 205 }
            ]
          ]
        },
        {
          triggerX: 560,
          lockX: 540,
          waves: [
            [
              { mob: 'bruiser', side: 'right', z: 192 },
              { mob: 'bruiser', side: 'left', z: 226 },
              { mob: 'courier', side: 'right', z: 212 }
            ],
            [
              { mob: 'nerd', side: 'right', z: 184 },
              { mob: 'nerd', side: 'left', z: 234 },
              { mob: 'punk', side: 'right', z: 210 }
            ]
          ]
        },
        {
          triggerX: 1080,
          lockX: 1100,
          isBossZone: true,
          waves: [
            [
              { boss: 'auntie', side: 'right', z: 210 },
              { mob: 'bruiser', side: 'right', z: 184 },
              { mob: 'courier', side: 'left', z: 236 }
            ]
          ]
        }
      ]
    }
  ];

  OB.getCharById = function (id) {
    return OB.CHARACTERS.find(function (c) { return c.id === id; }) || OB.CHARACTERS[0];
  };
})(window.OrbitBancho);
