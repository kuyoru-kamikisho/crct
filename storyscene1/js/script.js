// Polished Galgame Story Script, Cast Manifest, Stage Choreography & Manual Branches
// - Faithfully preserves every iconic moment & joke from the user's draft
// - Gives all 9 Kibos (including 浮云) charming spotlight moments
// - Smoothly aligns the "早知道我就不进化了" gag with evolved 幻蝶 interrupting in disbelief
// - 3 interactive choices appear in Manual Mode; Auto Mode flows seamlessly down the canonical route for recording

export const CHARACTERS = {
  fudie: {
    id: 'fudie',
    name: '浮蝶',
    title: '轻盈的信使奇波',
    color: '#7cd2ff',
    badgeBg: 'linear-gradient(135deg, rgba(58,142,208,0.92), rgba(105,196,245,0.92))',
    wrapWidth: 28,
    baseScale: 0.92,
    baseY: -34, // floating fairy
    floatAnim: true,
    sprites: {
      default: 'assets/characters/浮蝶.png',
      letter: 'assets/characters/浮蝶_letter.png',
      shocked: 'assets/characters/浮蝶_shocked.png',
      excited: 'assets/characters/浮蝶_excited.png'
    }
  },
  huandie: {
    id: 'huandie',
    name: '幻蝶',
    title: '华丽自负的蝶之女王',
    color: '#9fb8ff',
    badgeBg: 'linear-gradient(135deg, rgba(84,99,198,0.94), rgba(132,163,245,0.94))',
    wrapWidth: 54, // wide majestic wings so her body renders ~1.5x Fudie's size
    baseScale: 1.08,
    baseY: -26,
    floatAnim: true,
    sprites: {
      default: 'assets/characters/幻蝶.png',
      smug: 'assets/characters/幻蝶_smug.png',
      angry: 'assets/characters/幻蝶_angry.png',
      shocked: 'assets/characters/幻蝶_shocked.png',
      pout: 'assets/characters/幻蝶_pout.png'
    }
  },
  yingfu: {
    id: 'yingfu',
    name: '影蝠',
    title: '胆小怕生的小暗翼',
    color: '#ff7d8e',
    badgeBg: 'linear-gradient(135deg, rgba(145,42,64,0.94), rgba(206,74,98,0.94))',
    baseScale: 0.88,
    baseY: -22,
    floatAnim: true,
    sprites: {
      default: 'assets/characters/影蝠.png',
      drool: 'assets/characters/影蝠_drool.png',
      shy_happy: 'assets/characters/影蝠_shy_happy.png'
    }
  },
  mudoudou: {
    id: 'mudoudou',
    name: '木兜兜',
    title: '只会种地的迷你小可爱',
    color: '#96e67c',
    badgeBg: 'linear-gradient(135deg, rgba(72,150,62,0.94), rgba(127,204,96,0.94))',
    baseScale: 0.64, // intentionally smaller than 浮蝶!
    baseY: 42,
    floatAnim: false,
    sprites: {
      default: 'assets/characters/木兜兜.png',
      panting: 'assets/characters/木兜兜_panting.png',
      teary_blush: 'assets/characters/木兜兜_teary_blush.png'
    }
  },
  lanyinhua: {
    id: 'lanyinhua',
    name: '岚音花',
    title: '温柔随风的蒲公英歌者',
    color: '#ffd16b',
    badgeBg: 'linear-gradient(135deg, rgba(204,132,38,0.94), rgba(242,188,80,0.94))',
    baseScale: 1.02,
    baseY: -12,
    floatAnim: true,
    sprites: {
      default: 'assets/characters/岚音花.png',
      expectant: 'assets/characters/岚音花_expectant.png',
      gentle_blush: 'assets/characters/岚音花_gentle_blush.png'
    }
  },
  manyinhua: {
    id: 'manyinhua',
    name: '蔓音花',
    title: '静谧抚琴的森之乐师',
    color: '#b4e874',
    badgeBg: 'linear-gradient(135deg, rgba(96,154,54,0.94), rgba(154,209,94,0.94))',
    baseScale: 1.04,
    baseY: -14,
    floatAnim: true,
    sprites: {
      default: 'assets/characters/蔓音花.png',
      gentle_smile: 'assets/characters/蔓音花_gentle_smile.png',
      blush_shy: 'assets/characters/蔓音花_blush_shy.png'
    }
  },
  songyelu: {
    id: 'songyelu',
    name: '松野鹿',
    title: '元气蹦跳的森林小鹿',
    color: '#e6c587',
    badgeBg: 'linear-gradient(135deg, rgba(146,104,58,0.94), rgba(196,154,96,0.94))',
    baseScale: 0.9,
    baseY: 22,
    floatAnim: false,
    sprites: {
      default: 'assets/characters/松野鹿.png',
      excited: 'assets/characters/松野鹿_excited.png',
      curious: 'assets/characters/松野鹿_curious.png'
    }
  },
  ronger: {
    id: 'ronger',
    name: '绒耳',
    title: '幼年形态的小公主',
    color: '#9eeeff',
    badgeBg: 'linear-gradient(135deg, rgba(56,144,186,0.94), rgba(126,210,235,0.94))',
    baseScale: 0.88,
    baseY: 16,
    floatAnim: false,
    sprites: {
      default: 'assets/characters/绒耳.png',
      princess_smug: 'assets/characters/绒耳_princess_smug.png',
      happy_hug: 'assets/characters/绒耳_happy_hug.png'
    }
  },
  fuyun: {
    id: 'fuyun',
    name: '浮云',
    title: '毛茸茸的暖冬小绵羊',
    color: '#ffe8b8',
    badgeBg: 'linear-gradient(135deg, rgba(156,126,92,0.94), rgba(209,179,138,0.94))',
    baseScale: 0.84,
    baseY: -18,
    floatAnim: true,
    sprites: {
      default: 'assets/characters/浮云.png',
      excited: 'assets/characters/浮云_excited.png',
      sparkle: 'assets/characters/浮云_sparkle.png'
    }
  }
};

export const CHAPTERS = [
  { id: 'ch1', label: '序幕 · 雪谷圣诞夜', stepIndex: 0 },
  { id: 'ch2', label: '第一幕 · 谁才是第一名？', stepIndex: 7 },
  { id: 'ch3', label: '第二幕 · 幼年小公主与木兜兜', stepIndex: 17 },
  { id: 'ch4', label: '第三幕 · 问卷榜单大揭晓！', stepIndex: 26 },
  { id: 'ch5', label: '尾声 · 恶作剧宣言', stepIndex: 39 }
];

// Stage slots (horizontal percent 0..100):
// farLeft: 14, left: 26, centerLeft: 38, center: 50, centerRight: 62, right: 74, farRight: 86

export const STORY_SCRIPT = [
  // ======================== 序幕 · 雪谷圣诞夜 ========================
  {
    id: 's01',
    chapter: '序幕 · 雪谷圣诞夜',
    bg: 'assets/bg/bg_christmas_valley.svg',
    bgm: 'cozy',
    snow: 'normal',
    speaker: null,
    voice: 'narrator',
    text: '圣诞节的钟声轻轻回荡在银装素裹的山谷里，细碎的雪花从深蓝色的冬夜苍穹缓缓飘落。',
    stage: [],
    sfx: 'bell',
    pauseAfter: 1100
  },
  {
    id: 's02',
    speaker: null,
    voice: 'narrator',
    text: '挂满暖金色星灯的松树林间，原本静谧的雪谷此刻却热闹非凡——一大群毛茸茸、亮晶晶的奇波正围成一圈，叽叽喳喳地议论纷纷。',
    stage: [
      { id: 'fudie', expr: 'letter', slot: 48, scale: 0.96, anim: 'enterFade', z: 5 },
      { id: 'lanyinhua', expr: 'expectant', slot: 27, scale: 0.92, anim: 'enterLeft', z: 3 },
      { id: 'songyelu', expr: 'curious', slot: 84, scale: 0.90, anim: 'enterRight', z: 3 },
      { id: 'fuyun', expr: 'sparkle', slot: 12, scale: 0.84, anim: 'enterLeft', z: 2 },
      { id: 'yingfu', expr: 'default', slot: 67, scale: 0.84, anim: 'enterFade', z: 6 }
    ],
    sfx: 'sparkle',
    pauseAfter: 1000
  },
  {
    id: 's03',
    cg: 'assets/bg/cg_letter_opening.svg',
    speaker: null,
    voice: 'narrator',
    text: '只见站在正中央的浮蝶，正小心翼翼地捧着一封盖着金色星芒火漆印的圣诞信件，周围的奇波们全都踮起脚尖、竖起耳朵凑了过来。',
    sfx: 'letter',
    pauseAfter: 1200
  },
  {
    id: 's04',
    cg: null,
    speaker: 'lanyinhua',
    speakerName: '岚音花',
    voice: 'lanyinhua',
    text: '「浮蝶酱，听说星临者前几天填写了《最喜欢的奇波是哪几个》的问卷，现在……终于有结果了吗？」',
    stage: [
      { id: 'lanyinhua', expr: 'expectant', slot: 26, active: true, anim: 'leanIn', emote: 'sparkle', z: 6 },
      { id: 'fudie', expr: 'letter', slot: 52, active: false, z: 4 },
      { id: 'songyelu', expr: 'curious', slot: 76, active: false, z: 3 }
    ],
    sfx: 'harp',
    pauseAfter: 900
  },
  {
    id: 's05',
    speaker: 'songyelu',
    speakerName: '松野鹿',
    voice: 'songyelu',
    text: '「对啊对啊！浮蝶姐姐快拆开看看嘛，名单上有我吗？有我吗？我最近可是每天都有乖乖跟着星临者跑图哦！」',
    stage: [
      { id: 'lanyinhua', expr: 'expectant', slot: 24, active: false, z: 3 },
      { id: 'fudie', expr: 'letter', slot: 50, active: false, z: 4 },
      { id: 'songyelu', expr: 'excited', slot: 74, active: true, anim: 'bounceTwice', emote: 'sparkle', z: 6 }
    ],
    sfx: 'double_hop',
    pauseAfter: 900
  },
  {
    id: 's06',
    speaker: 'fuyun',
    speakerName: '浮云',
    voice: 'fuyun',
    text: '「咩呜～还有我还有我！圣诞节这么冷，我这身毛茸茸的大卷毛最暖和啦，星临者没准也把我写进名单里了呢！」',
    stage: [
      { id: 'fuyun', expr: 'excited', slot: 24, active: true, anim: 'bounce', emote: 'music', z: 6 },
      { id: 'fudie', expr: 'letter', slot: 52, active: false, z: 4 },
      { id: 'manyinhua', expr: 'gentle_smile', slot: 76, active: false, anim: 'enterRight', z: 3 }
    ],
    sfx: 'bell',
    pauseAfter: 850
  },
  {
    id: 's07',
    speaker: 'chorus',
    speakerName: '众奇波',
    voice: 'chorus',
    text: '「还有我还有我！快念吧浮蝶，没准我也上榜了呢！」',
    stage: [
      { id: 'fuyun', expr: 'sparkle', slot: 16, active: true, anim: 'wiggle', z: 4 },
      { id: 'lanyinhua', expr: 'expectant', slot: 34, active: true, anim: 'wiggle', z: 5 },
      { id: 'fudie', expr: 'letter', slot: 52, active: true, anim: 'hop', z: 6 },
      { id: 'songyelu', expr: 'excited', slot: 72, active: true, anim: 'bounce', z: 5 },
      { id: 'ronger', expr: 'default', slot: 86, active: true, anim: 'enterRight', z: 4 }
    ],
    sfx: 'sparkle',
    pauseAfter: 900
  },

  // ======================== 第一幕 · 谁才是第一名？ ========================
  {
    id: 's08',
    chapter: '第一幕 · 谁才是第一名？',
    bgm: 'comedy',
    speaker: null,
    voice: 'narrator',
    text: '就在大家七嘴八舌猜得热火朝天时，一阵优雅又带着几分傲慢的轻笑声，从一旁的冷杉枝头飘了下来。',
    stage: [
      { id: 'fudie', expr: 'letter', slot: 30, active: false, z: 3 },
      { id: 'huandie', expr: 'smug', slot: 66, active: true, anim: 'enterTopRight', emote: 'sparkle', z: 7 }
    ],
    sfx: 'smug',
    pauseAfter: 900
  },
  {
    id: 's09',
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    text: '「哈哈哈～瞧把你们一个个急得。诶呀呀，名单上的第一名肯定非我莫属吧？」',
    stage: [
      { id: 'fudie', expr: 'default', slot: 28, active: false, z: 3 },
      { id: 'huandie', expr: 'smug', slot: 64, active: true, anim: 'proudFloat', emote: 'sparkle', z: 7 }
    ],
    sfx: 'smug',
    pauseAfter: 850
  },
  {
    id: 's10',
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    text: '「毕竟星临者每天一上线，第一件事就是跑来找我呢～星临者心里早已经全是我了，哈哈哈——♪」',
    stage: [
      { id: 'fudie', expr: 'default', slot: 26, active: false, z: 3 },
      { id: 'huandie', expr: 'smug', slot: 64, active: true, anim: 'sway', emote: 'heart', z: 7 }
    ],
    pauseAfter: 950
  },

  // [手动模式交互选项 1：自动模式直接跳过进入主线]
  {
    id: 'choice_01',
    manualChoice: true,
    prompt: '听着幻蝶自信满满的发言，你（星临者的视角）在心里悄悄想的是……',
    options: [
      {
        label: '「其实……每天上线找你，只是因为你离传送点最近啦」',
        reply: {
          speaker: 'huandie',
          speakerName: '幻蝶',
          voice: 'huandie',
          text: '「哈？！怎么突然背后凉飕飕的……错觉吧！星临者才不会只是顺路呢，哼！」',
          stage: [
            { id: 'fudie', expr: 'default', slot: 26, active: false, z: 3 },
            { id: 'huandie', expr: 'angry', slot: 64, active: true, anim: 'shake', emote: 'sweat', z: 7 }
          ],
          sfx: 'angry'
        }
      },
      {
        label: '「哇，这么自信，等会儿可别被榜单打脸哦」',
        reply: {
          speaker: 'ronger',
          speakerName: '绒耳',
          voice: 'ronger',
          text: '「噗嗤～就是嘛！话别说太满哦幻蝶姐，待会儿雪谷的风可大着呢♪」',
          stage: [
            { id: 'ronger', expr: 'princess_smug', slot: 30, active: true, anim: 'hop', emote: 'music', z: 6 },
            { id: 'huandie', expr: 'smug', slot: 66, active: false, z: 4 }
          ],
          sfx: 'sparkle'
        }
      },
      {
        label: '「（安静听听其他奇波怎么说吧）」',
        reply: null
      }
    ]
  },

  {
    id: 's11',
    bgm: 'cozy',
    speaker: 'yingfu',
    speakerName: '影蝠',
    voice: 'yingfu',
    text: '「对……对呀……星临者大人每次找完蝴蝶，紧接着就会来找我……」',
    stage: [
      { id: 'fudie', expr: 'default', slot: 34, active: false, z: 4 },
      { id: 'yingfu', expr: 'default', slot: 52, active: true, anim: 'shyPeek', emote: 'blush', z: 6 },
      { id: 'huandie', expr: 'default', slot: 78, active: false, z: 3 }
    ],
    sfx: 'shy',
    pauseAfter: 950
  },
  {
    id: 's12',
    speaker: 'yingfu',
    speakerName: '影蝠',
    voice: 'yingfu',
    text: '「所以难道说……我也会得到星临者大人的宠爱吗……嘿嘿……诶嘿嘿嘿……」',
    stage: [
      { id: 'fudie', expr: 'default', slot: 34, active: false, z: 4 },
      { id: 'yingfu', expr: 'drool', slot: 52, active: true, anim: 'trembleSoft', emote: 'heart', z: 6 },
      { id: 'huandie', expr: 'default', slot: 78, active: false, z: 3 }
    ],
    sfx: 'drool',
    pauseAfter: 1050
  },
  {
    id: 's13',
    speaker: null,
    voice: 'narrator',
    text: '影蝠轻轻拍打着赤红小翅膀，整只奇波彻底沉浸在甜蜜的幻想里，口水都快要流了下来；可因为实在太怕生，她依旧紧紧贴着浮蝶身旁不敢往前迈一步。',
    stage: [
      { id: 'fudie', expr: 'default', slot: 36, active: false, z: 4 },
      { id: 'yingfu', expr: 'drool', slot: 50, active: true, anim: 'wiggle', emote: 'blush', z: 6 }
    ],
    pauseAfter: 1100
  },
  {
    id: 's14',
    speaker: 'lanyinhua',
    speakerName: '岚音花',
    voice: 'lanyinhua',
    text: '「呵呵，影蝠还是老样子呢。不过对我来说呀——不管名单上有没有我的名字，我都会一直喜欢星临者的。」',
    stage: [
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 32, active: true, anim: 'sway', emote: 'sparkle', z: 6 },
      { id: 'manyinhua', expr: 'gentle_smile', slot: 68, active: false, anim: 'enterRight', z: 4 }
    ],
    sfx: 'harp',
    pauseAfter: 950
  },
  {
    id: 's15',
    speaker: 'manyinhua',
    speakerName: '蔓音花',
    voice: 'manyinhua',
    text: '「是呀……星临者总是愿意停下脚步，静静聆听我拨动的每一段琴音。」',
    stage: [
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 30, active: false, z: 4 },
      { id: 'manyinhua', expr: 'gentle_smile', slot: 68, active: true, anim: 'leanIn', emote: 'music', z: 6 }
    ],
    sfx: 'harp',
    pauseAfter: 900
  },
  {
    id: 's16',
    speaker: 'manyinhua',
    speakerName: '蔓音花',
    voice: 'manyinhua',
    text: '「啊～虽然那样就已经很满足了，但偶尔……还是会忍不住贪心一下，想在星临者心里多占一点点位置呢……」',
    stage: [
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 30, active: false, z: 4 },
      { id: 'manyinhua', expr: 'blush_shy', slot: 68, active: true, anim: 'sway', emote: 'blush', z: 6 }
    ],
    sfx: 'shy',
    pauseAfter: 1000
  },

  // ======================== 第二幕 · 幼年小公主与木兜兜 ========================
  {
    id: 's17',
    chapter: '第二幕 · 幼年小公主与木兜兜',
    bgm: 'comedy',
    speaker: 'ronger',
    speakerName: '绒耳',
    voice: 'ronger',
    text: '「唉～真没想到大家全都这么喜欢星临者呀。不过呢，我可是打听到一个绝密情报哦♪」',
    stage: [
      { id: 'ronger', expr: 'princess_smug', slot: 32, active: true, anim: 'hop', emote: 'sparkle', z: 6 },
      { id: 'huandie', expr: 'default', slot: 70, active: false, anim: 'enterRight', z: 4 }
    ],
    sfx: 'smug',
    pauseAfter: 900
  },
  {
    id: 's18',
    speaker: 'ronger',
    speakerName: '绒耳',
    voice: 'ronger',
    text: '「听说星临者最偏爱小小只的奇波了！所以我特意保持着幼年形态去见的面呢，星临者还亲手抱抱我了哦～超暖的！」',
    stage: [
      { id: 'ronger', expr: 'happy_hug', slot: 32, active: true, anim: 'bounceTwice', emote: 'heart', z: 6 },
      { id: 'huandie', expr: 'default', slot: 70, active: false, z: 4 }
    ],
    sfx: 'sparkle',
    pauseAfter: 950
  },
  {
    id: 's19',
    speaker: 'ronger',
    speakerName: '绒耳',
    voice: 'ronger',
    text: '「嘿嘿～所以说嘛，幻蝶姐你已经进化得太老啦，我看名单上多半没你的份哦？倒是浮蝶小妹妹，很有希望嘛！」',
    stage: [
      { id: 'ronger', expr: 'princess_smug', slot: 28, active: true, anim: 'leanIn', emote: 'music', z: 6 },
      { id: 'fudie', expr: 'default', slot: 52, active: false, anim: 'enterFade', z: 4 },
      { id: 'huandie', expr: 'angry', slot: 76, active: false, anim: 'shake', emote: 'anger', z: 5 }
    ],
    sfx: 'angry',
    pauseAfter: 950
  },
  {
    id: 's20',
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    screenShake: true,
    flash: 'warm',
    text: '「什、什么叫太老了！！我哪里老了啊！我要是老的话，星临者怎么可能天天上线就跑来找我！！」',
    stage: [
      { id: 'ronger', expr: 'princess_smug', slot: 24, active: false, z: 4 },
      { id: 'huandie', expr: 'angry', slot: 66, active: true, anim: 'angryShake', emote: 'anger', z: 7 }
    ],
    sfx: 'angry',
    pauseAfter: 1000
  },

  // [手动模式交互选项 2]
  {
    id: 'choice_02',
    manualChoice: true,
    prompt: '眼看幻蝶涨红着脸就要和绒耳拌起嘴来，这时——',
    options: [
      {
        label: '帮幻蝶顺顺毛：「大翅膀也很华丽、很优雅嘛！」',
        reply: {
          speaker: 'huandie',
          speakerName: '幻蝶',
          voice: 'huandie',
          text: '「哼！那还用说嘛！成熟优雅的华丽身姿才是王道，才不是老气呢！」',
          stage: [
            { id: 'ronger', expr: 'default', slot: 24, active: false, z: 4 },
            { id: 'huandie', expr: 'smug', slot: 66, active: true, anim: 'proudFloat', emote: 'blush', z: 7 }
          ],
          sfx: 'smug'
        }
      },
      {
        label: '跟着绒耳点头：「小小只抱在怀里确实很可爱呀」',
        reply: {
          speaker: 'ronger',
          speakerName: '绒耳',
          voice: 'ronger',
          text: '「对吧对吧～这就是小只奇波不可替代的绝对优势哦♪」',
          stage: [
            { id: 'ronger', expr: 'happy_hug', slot: 30, active: true, anim: 'bounce', emote: 'heart', z: 7 },
            { id: 'huandie', expr: 'pout', slot: 68, active: false, anim: 'shake', emote: 'anger', z: 4 }
          ],
          sfx: 'sparkle'
        }
      }
    ]
  },

  {
    id: 's21',
    bgm: 'cozy',
    speaker: null,
    voice: 'narrator',
    text: '就在雪地里剑拔弩张、笑闹成一片的时候，远处雪坡上传来一阵急促又轻巧的「哒哒哒」脚步声——',
    stage: [
      { id: 'fudie', expr: 'letter', slot: 66, active: false, z: 4 },
      { id: 'songyelu', expr: 'curious', slot: 84, active: false, z: 3 }
    ],
    sfx: 'footsteps',
    pauseAfter: 850
  },
  {
    id: 's22',
    speaker: 'mudoudou',
    speakerName: '木兜兜',
    voice: 'mudoudou',
    text: '「呼……呼呜……太好了，终于赶上了吗？不知道为什么哥哥姐姐们非让我也来看看今天的问卷结果……」',
    stage: [
      { id: 'mudoudou', expr: 'panting', slot: 26, active: true, anim: 'runInLeft', emote: 'sweat', z: 6 },
      { id: 'fudie', expr: 'letter', slot: 64, active: false, z: 4 },
      { id: 'songyelu', expr: 'curious', slot: 82, active: false, z: 3 }
    ],
    sfx: 'hop',
    pauseAfter: 950
  },
  {
    id: 's23',
    speaker: 'mudoudou',
    speakerName: '木兜兜',
    voice: 'mudoudou',
    text: '「可、可我现在明明只会乖乖帮忙种地和浇水呀……」',
    stage: [
      { id: 'mudoudou', expr: 'default', slot: 30, active: true, anim: 'wiggle', z: 6 },
      { id: 'fudie', expr: 'letter', slot: 64, active: false, z: 4 }
    ],
    pauseAfter: 900
  },
  {
    id: 's24',
    speaker: null,
    voice: 'narrator',
    text: '木兜兜迈着小短腿慢慢凑到大家身边，可因为身形实在太迷你、连浮蝶都比他高出一截，他只能藏在奇波群后头，「咻、咻」地一跳一跳探出小脑袋张望。',
    stage: [
      { id: 'mudoudou', expr: 'default', slot: 22, active: true, anim: 'hopLoop', emote: 'sparkle', z: 6 },
      { id: 'fudie', expr: 'letter', slot: 52, active: false, z: 5 },
      { id: 'lanyinhua', expr: 'expectant', slot: 72, active: false, z: 4 },
      { id: 'fuyun', expr: 'sparkle', slot: 86, active: false, z: 3 }
    ],
    sfx: 'double_hop',
    pauseAfter: 1200
  },

  // ======================== 第三幕 · 问卷榜单大揭晓！ ========================
  {
    id: 's25',
    chapter: '第三幕 · 问卷榜单大揭晓！',
    bgm: 'reveal',
    snow: 'heavy',
    speaker: 'fudie',
    speakerName: '浮蝶',
    voice: 'fudie',
    text: '「大家安静一下！火漆拆开啦——结果正式揭晓！首先是万众瞩目的第一名……」',
    stage: [
      { id: 'fudie', expr: 'letter', slot: 50, active: true, anim: 'hop', emote: 'sparkle', z: 7 },
      { id: 'huandie', expr: 'smug', slot: 80, active: false, z: 4 },
      { id: 'ronger', expr: 'princess_smug', slot: 20, active: false, z: 4 }
    ],
    sfx: 'drumroll',
    pauseAfter: 1200
  },
  {
    id: 's26',
    cg: 'assets/bg/cg_christmas_finale.svg',
    banner: { rank: 'NO. 1', title: '木兜兜', subtitle: '最受星临者喜爱的奇波 · 冠军' },
    flash: 'gold',
    screenShake: true,
    speaker: 'fudie',
    speakerName: '浮蝶',
    voice: 'fudie',
    text: '「第一名是——木、木兜兜？！」',
    stage: [
      { id: 'mudoudou', expr: 'teary_blush', slot: 50, scale: 1.25, active: true, anim: 'enterPop', emote: 'sparkle', z: 8 }
    ],
    sfx: 'fanfare',
    pauseAfter: 1300
  },
  {
    id: 's27',
    cg: null,
    banner: null,
    speaker: 'fudie',
    speakerName: '浮蝶',
    voice: 'fudie',
    text: '「这……怎么会这样！虽然猜到星临者喜欢小小只的奇波，不过这也太迷你了吧？！」',
    stage: [
      { id: 'fudie', expr: 'shocked', slot: 28, active: true, anim: 'shake', emote: 'sweat', z: 6 },
      { id: 'huandie', expr: 'shocked', slot: 70, active: false, anim: 'shake', z: 5 }
    ],
    sfx: 'shock',
    pauseAfter: 950
  },
  {
    id: 's28',
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    screenShake: true,
    text: '「呜哇——连我都比他大三圈啊！早知道星临者好这一口，我当初就不进化了啦！！」',
    stage: [
      { id: 'fudie', expr: 'shocked', slot: 26, active: false, z: 4 },
      { id: 'huandie', expr: 'shocked', slot: 68, active: true, anim: 'angryShake', emote: 'sweat', z: 7 }
    ],
    sfx: 'shock',
    pauseAfter: 1000
  },
  {
    id: 's29',
    bgm: 'warm',
    speaker: null,
    voice: 'narrator',
    text: '喧闹的人群后方，原本一蹦一跳的小木兜兜突然停住了动作。小小的身影僵在雪地里，紫晶般的大眼睛渐渐泛起闪闪泪光。',
    stage: [
      { id: 'mudoudou', expr: 'teary_blush', slot: 50, scale: 1.18, active: true, anim: 'trembleSoft', emote: 'sparkle', z: 7 }
    ],
    sfx: 'teary',
    pauseAfter: 1100
  },
  {
    id: 's30',
    speaker: 'mudoudou',
    speakerName: '木兜兜',
    voice: 'mudoudou',
    text: '「星临者大人……居然、最喜欢只会种地的我吗……？」',
    stage: [
      { id: 'mudoudou', expr: 'teary_blush', slot: 50, scale: 1.22, active: true, anim: 'shyPeek', emote: 'blush', z: 7 }
    ],
    sfx: 'teary',
    pauseAfter: 1050
  },
  {
    id: 's31',
    speaker: null,
    voice: 'narrator',
    text: '一时间他惊喜得几乎说不出完整的话，嫩绿的小脸蛋瞬间染上一层害羞的红晕，头顶那根小嫩芽也跟着开心得轻轻晃了起来。',
    stage: [
      { id: 'mudoudou', expr: 'teary_blush', slot: 50, scale: 1.2, active: true, anim: 'bounce', emote: 'heart', z: 7 }
    ],
    sfx: 'sparkle',
    pauseAfter: 1100
  },
  {
    id: 's32',
    bgm: 'reveal',
    speaker: 'chorus',
    speakerName: '众奇波',
    voice: 'chorus',
    text: '「哇啊啊恭喜木兜兜！那第二名呢？第二名是谁呀第二名是谁呀！」',
    stage: [
      { id: 'songyelu', expr: 'excited', slot: 18, active: true, anim: 'bounce', z: 5 },
      { id: 'fuyun', expr: 'excited', slot: 34, active: true, anim: 'bounce', z: 5 },
      { id: 'fudie', expr: 'letter', slot: 52, active: false, z: 4 },
      { id: 'ronger', expr: 'default', slot: 72, active: true, anim: 'hop', z: 5 },
      { id: 'huandie', expr: 'angry', slot: 86, active: false, z: 4 }
    ],
    sfx: 'double_hop',
    pauseAfter: 900
  },
  {
    id: 's33',
    cg: 'assets/bg/cg_christmas_finale.svg',
    banner: { rank: 'NO. 2', title: '蔓音花 & 岚音花', subtitle: '并列亚军 · 温柔与旋律的守护者' },
    flash: 'gold',
    speaker: 'fudie',
    speakerName: '浮蝶',
    voice: 'fudie',
    text: '「第二名是并列获奖——蔓音花姐姐，还有岚音花姐姐！」',
    stage: [
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 34, scale: 1.05, active: true, anim: 'enterLeft', emote: 'sparkle', z: 7 },
      { id: 'manyinhua', expr: 'blush_shy', slot: 66, scale: 1.05, active: true, anim: 'enterRight', emote: 'music', z: 7 }
    ],
    sfx: 'fanfare',
    pauseAfter: 1300
  },
  {
    id: 's34',
    cg: null,
    banner: null,
    bgm: 'comedy',
    screenShake: true,
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    text: '「蔓音花和岚音花？！等、等一下！这也不小啊！蔓姐姐和岚姐姐可全都进化成完全体了呀！」',
    stage: [
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 20, active: false, z: 4 },
      { id: 'manyinhua', expr: 'gentle_smile', slot: 36, active: false, z: 4 },
      { id: 'huandie', expr: 'shocked', slot: 72, active: true, anim: 'angryShake', emote: 'anger', z: 7 }
    ],
    sfx: 'shock',
    pauseAfter: 1000
  },
  {
    id: 's35',
    speaker: 'huandie',
    speakerName: '幻蝶',
    voice: 'huandie',
    text: '「一定是哪里统计出错了吧！而且、而且怎么还能一次选两个啊喂——太犯规了吧！」',
    stage: [
      { id: 'huandie', expr: 'angry', slot: 52, active: true, anim: 'shake', emote: 'sweat', z: 7 }
    ],
    sfx: 'angry',
    pauseAfter: 950
  },
  {
    id: 's36',
    bgm: 'reveal',
    cg: 'assets/bg/cg_christmas_finale.svg',
    banner: { rank: 'NO. 3', title: '浮蝶 & 影蝠', subtitle: '并列季军 · 形影不离的可爱搭档' },
    flash: 'gold',
    speaker: 'fudie',
    speakerName: '浮蝶',
    voice: 'fudie',
    text: '「好啦好啦幻蝶姐，接下来是第三名——浮蝶，和影蝠！！哇——居然有我？！太好了，星临者果然心里有我呢！」',
    stage: [
      { id: 'fudie', expr: 'excited', slot: 38, scale: 1.08, active: true, anim: 'bounceTwice', emote: 'sparkle', z: 7 },
      { id: 'yingfu', expr: 'shy_happy', slot: 64, scale: 1.02, active: true, anim: 'hop', emote: 'heart', z: 7 }
    ],
    sfx: 'fanfare',
    pauseAfter: 1250
  },
  {
    id: 's37',
    cg: null,
    banner: null,
    bgm: 'warm',
    speaker: 'yingfu',
    speakerName: '影蝠',
    voice: 'yingfu',
    text: '「呜哇……我、我真的也上榜了吗……星、星临者大人，影蝠一定会永远永远追随您的……！」',
    stage: [
      { id: 'fudie', expr: 'excited', slot: 34, active: false, z: 5 },
      { id: 'yingfu', expr: 'shy_happy', slot: 62, active: true, anim: 'shyPeek', emote: 'blush', z: 7 }
    ],
    sfx: 'teary',
    pauseAfter: 1100
  },

  // ======================== 尾声 · 恶作剧宣言 ========================
  {
    id: 's38',
    chapter: '尾声 · 恶作剧宣言',
    bgm: 'comedy',
    snow: 'normal',
    speaker: null,
    voice: 'narrator',
    text: '榜单尘埃落定，雪谷里响起了此起彼伏的欢呼和祝福声。唯有落选的幻蝶鼓起腮帮子飘在半空，眼神幽怨地盯着那张写满别人名字的圣诞问卷……',
    stage: [
      { id: 'huandie', expr: 'pout', slot: 50, scale: 1.15, active: true, anim: 'trembleSoft', emote: 'anger', z: 7 }
    ],
    sfx: 'shy',
    pauseAfter: 1100
  },
  {
    id: 's39',
    speaker: 'huandie',
    speakerName: '幻蝶（内心）',
    voice: 'huandie',
    screenShake: true,
    flash: 'warm',
    text: '（气死我啦……那个花心大萝卜！大萝莉控！下次见面，我一定要再好好恶作剧捉弄他一顿！！）',
    stage: [
      { id: 'huandie', expr: 'pout', slot: 50, scale: 1.22, active: true, anim: 'angryShake', emote: 'anger', z: 7 }
    ],
    sfx: 'angry',
    pauseAfter: 1300
  },

  // [手动模式交互选项 3：圣诞彩蛋互动]
  {
    id: 'choice_03',
    manualChoice: true,
    prompt: '圣诞夜的雪还在温柔飘落，身为星临者的你决定给落选炸毛的幻蝶送上一份圣诞小惊喜——',
    options: [
      {
        label: '递上圣诞糖果：「其实问卷后面还藏着特别奖——最爱捣蛋奖给你！」',
        reply: {
          speaker: 'huandie',
          speakerName: '幻蝶',
          voice: 'huandie',
          text: '「唔……谁、谁要什么捣蛋奖啊！不过看在你亲自送糖的份上……哼，下次的恶作剧就稍微手下留情一点吧♪」',
          stage: [
            { id: 'huandie', expr: 'smug', slot: 50, scale: 1.18, active: true, anim: 'hop', emote: 'blush', z: 7 }
          ],
          sfx: 'sparkle'
        }
      },
      {
        label: '摸摸木兜兜的叶子，同时给全员递上圣诞热可可',
        reply: {
          speaker: 'mudoudou',
          speakerName: '木兜兜',
          voice: 'mudoudou',
          text: '「哇呀！热乎乎的圣诞可可！星临者大人，明年我也会把地里的果子种得大大的，全部分享给大家的！」',
          stage: [
            { id: 'mudoudou', expr: 'teary_blush', slot: 32, scale: 1.1, active: true, anim: 'bounceTwice', emote: 'heart', z: 7 },
            { id: 'fudie', expr: 'excited', slot: 54, active: true, anim: 'hop', z: 5 },
            { id: 'huandie', expr: 'pout', slot: 78, active: true, anim: 'sway', emote: 'blush', z: 5 }
          ],
          sfx: 'fanfare'
        }
      }
    ]
  },

  {
    id: 's40',
    bgm: 'warm',
    cg: 'assets/bg/cg_christmas_finale.svg',
    snow: 'heavy',
    speaker: null,
    voice: 'narrator',
    text: '星光与雪花交织在欢声笑语之中。无论榜单排在第几名，雪谷里每一只奇波与星临者共度的这个圣诞夜，都闪耀着独一无二的温暖光芒。',
    stage: [
      { id: 'fuyun', expr: 'excited', slot: 12, scale: 0.78, active: true, anim: 'sway', z: 3 },
      { id: 'lanyinhua', expr: 'gentle_blush', slot: 24, scale: 0.85, active: true, anim: 'sway', z: 4 },
      { id: 'mudoudou', expr: 'teary_blush', slot: 38, scale: 0.95, active: true, anim: 'bounce', z: 6 },
      { id: 'fudie', expr: 'excited', slot: 50, scale: 0.92, active: true, anim: 'sway', z: 5 },
      { id: 'yingfu', expr: 'shy_happy', slot: 62, scale: 0.86, active: true, anim: 'sway', z: 5 },
      { id: 'manyinhua', expr: 'gentle_smile', slot: 75, scale: 0.85, active: true, anim: 'sway', z: 4 },
      { id: 'huandie', expr: 'pout', slot: 86, scale: 0.64, active: true, anim: 'sway', z: 4 }
    ],
    sfx: 'bell',
    pauseAfter: 2000,
    isEnding: true
  }
];
