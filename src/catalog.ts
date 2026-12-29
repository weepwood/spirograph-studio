/* A base path is independent of its print recipe (copies, contraction, twist and ink). */
import type { Geometry } from './engine.ts'
export type Layer = [number, number, string]
export type Keyframe = [position: number, parameter: number, twist: number]
export interface Motion {
  duration: number
  keys: Keyframe[]
  mirrors: number
  flow: number
  density: number
  finish: number
  variant: number
  model: number
  depth: number
  thickness: number
  yaw: number
  pitch: number
  zoom: number
  spin: boolean
}
export function defaults(): Motion {
  return {
    duration: 12,
    keys: [],
    mirrors: 8,
    flow: 0,
    density: 60,
    finish: 0,
    variant: -1,
    model: 0,
    depth: 65,
    thickness: 45,
    yaw: 22,
    pitch: -29,
    zoom: 100,
    spin: true,
  }
}
export interface Art {
  motion: Motion
  edits: Record<number, Layer>
  i: number
  k: number
  p: number[]
  art: number[]
  colors: string[]
  fx: number
  glaze: number
  speed: number
  layers: boolean
  particles: boolean
}
export const kinds = [
  '内旋轮线',
  '外旋轮线',
  '玫瑰线',
  '利萨如曲线',
  '多连杆',
  '傅里叶曲线',
  '多级齿轮',
  '弦线艺术',
  '叶序螺旋',
]
const entries: [string, string, number, number[], number[], string, string][] =
  [
    [
      '绯羽',
      'Crimson Plume',
      0,
      [96, 30, 48],
      [20, 0.49, 43, 1.55, 0.92],
      'ffac21 ff7320 f33a26 b81346 341854',
      '笔尖伸出滚轮，沿圆环内侧绕行五圈，画出十六瓣花。逐层旋转、缩小，花瓣便生出羽毛般的细纹。',
    ],
    [
      '碧涟',
      'Jade Ripples',
      1,
      [84, 36, 60],
      [16, 0.2, 14, 1.85, 0.86, 1],
      '082e52 007877 29ba96 13638b 132355',
      '把小轮移到圆环外侧，笔尖在七处折返，留下水滴形的回环。层层交叠的外缘像一圈涟漪。',
    ],
    [
      '金盏',
      'Marigold',
      2,
      [6, 1, 0],
      [19, 0.26, 16, 1.65, 0.88],
      '8d1b14 b94316 f29014 dd6c16 892318',
      '半径随角度有规律地伸缩。每穿过一次圆心，便从另一侧长出一片花瓣，最后围成十二瓣金盏。',
    ],
    [
      '青梭',
      'Shuttle',
      3,
      [3, 4, 30],
      [20, 0.34, 11, 1.6, 0.88, 1],
      '171957 3442c0 287bbc 209e9c 073969',
      '笔尖同时沿横向往返三次、纵向往返四次。两种节奏交错，织出一枚弧边的方结。',
    ],
    [
      '星芒',
      'Aster',
      0,
      [96, 40, 30],
      [20, 0.31, 15, 1.55, 0.86],
      '204656 299d90 287598 23477a 311a6b',
      '把笔尖收回滚轮之内，尖角便转成圆弧。十二道弧线在中心围起一块留白。',
    ],
    [
      '月轮',
      'Moonrise',
      1,
      [96, 28, 24],
      [7, 0.19, 14, 1.9, 0.84, 1],
      '302058 6c329a ca4b83 6a39ad 262554',
      '笔尖靠近滚轮边缘，绕着定圆外沿反复起伏。二十四处细小的凹口，刻出月轮般的内缘。',
    ],
    [
      '木槿',
      'Hibiscus',
      2,
      [5, 3, -18],
      [26, 0.34, 29, 1.7, 0.88, 1],
      '6c1643 c52357 e84a62 f18339 cc3b28',
      '把玫瑰线的频率调成三分之五。花瓣依次越过彼此，在圆心相遇，组成五瓣木槿。',
    ],
    [
      '松风',
      'Pine Breeze',
      0,
      [84, 24, 45],
      [22, 0.34, 24, 1.6, 0.86, 1],
      '07323a 007069 55a059 2c7855 0c4043',
      '滚轮沿内壁转过两圈，笔尖七次靠近外缘。把线条依次错开，弧线便像被风吹弯的叶片。',
    ],
    [
      '赤环',
      'Solar Wind',
      1,
      [96, 42, 96],
      [8, 0.21, 19, 1.7, 0.83],
      'ff9b22 fa691a e02d1e b51d45 54153f',
      '把笔尖固定在滚轮外的延长臂上，十六个回环向花心聚拢，外侧留下一道明亮的光环。',
    ],
    [
      '织锦',
      'Brocade',
      3,
      [5, 7, 45],
      [13, 0.22, -16, 1.65, 0.88, 1],
      '501570 6d46b2 4d6bd4 1c93ba 17335c',
      '横向五拍，纵向七拍，起点再错开四十五度。调整相位，能看到相同的节奏织出另一种纹样。',
    ],
    [
      '秋芒',
      'Sunburst',
      0,
      [96, 44, 40],
      [14, 0.29, 6, 1.65, 0.9],
      'def071 f9a416 e57912 bd4316 813514',
      '笔尖离滚轮边缘只差四个单位，轨迹在外侧几乎收成尖角。微微转动副本，便有二十四束光芒。',
    ],
    [
      '墨菊',
      'Ink Chrysanthemum',
      0,
      [96, 28, 54],
      [12, 0.19, 24, 1.5, 0.92],
      '008979 116871 1c4259 202b43 131822',
      '同一个笔尖绕行七圈，二十四瓣墨菊才合拢。花瓣两侧的细线交叉，勾出一层新月形的花边。',
    ],
    [
      '流萤',
      'Fireflies',
      4,
      [6, 13, 38],
      [15, 0.25, 17, 1.6, 0.83, 1],
      '176b74 079d9f 2572a9 523879 24264e',
      '三支旋转杆首尾相接。第二支逆向，第三支在末端勾出细小的弯钩。',
    ],
    [
      '潮汐',
      'Tidal Lace',
      5,
      [8, 6, 48],
      [18, 0.33, -22, 1.65, 0.86, 1],
      '351567 6648b4 396bc2 00a0b7 193d72',
      '让多个频率的圆周运动叠加，较慢的运动定下轮廓，更高的频率在边缘织出波纹。',
    ],
    [
      '星轮',
      'Orrery',
      6,
      [7, 5, 260],
      [12, 0.39, 29, 1.7, 0.92, 1],
      'e99418 ec5944 b22d5a 66388b 23356e',
      '七重对称的外环里，还藏着一只逆向公转的小齿轮。沿延长臂追踪笔尖，细小回环便一圈圈排开。',
    ],
    [
      '织月',
      'Moon Loom',
      7,
      [168, 5, 21],
      [3, 0.21, 24, 1.3, 0.69, 1],
      '12506b 178c94 4367ad 653e99 392455',
      '把圆周分成一百六十八份，每向前走一个点，另一端便前进五个点。一根根直线围出弯曲的轮廓。',
    ],
    [
      '向阳',
      'Sunflower',
      8,
      [480, 137508, 24],
      [2, 0.34, 13, 3, 0.94],
      '743219 b44918 d7780c e29712 46793e',
      '相邻的种子转过约 137.508°，从花心向边缘依次落下。微调夹角，观察两组方向相反的螺旋。',
    ],
  ]
export const catalog = entries.map(([name, en, k, p, art, ink, desc], i) => ({
  name,
  en,
  k,
  p,
  art,
  colors: ink.split(' ').map((c) => '#' + c),
  desc,
  i,
}))
export const familyNotes = [
  '小轮沿定圆内壁滚动。笔尖离轮心越远，起伏越大。笔距超过滚轮半径时，笔尖装在延长臂上。',
  '让小轮沿定圆外侧滚动。把笔尖从轮内移到轮外，内缘会从浅弧变成尖点，再卷成回环。',
  '让半径随方向周期性变化。试着把频率从 5/1 改为 6/1，花瓣会从五瓣变成十二瓣。',
  '让笔尖同时做水平和竖直往复运动。频率决定两种运动的节奏，相位决定它们从哪里开始。',
  '三根连杆的长度分别为 100、60 和可调的末杆长度。两支副杆分别逆转和正转。',
  '从单位圆开始，叠加一组旋转方向交替、振幅逐级衰减的谐波。',
  '大轮在定圆内滚动，小轮又沿大轮内壁滚动。调节两级半径比，让笔尖在每瓣上勾出不同的细节。',
  '把圆周等分并从 0 开始编号。将每个编号乘以倍率，加上偏移，再对点数取余，就找到了弦的另一端。',
  '每颗种子与上一颗相隔相同角度，离中心的距离随编号的平方根增长。试着把 137.508° 改到 137°，观察螺旋的变化。',
]
export const divisor = (a: Art, i: number) => (a.k === 8 && i === 1 ? 1000 : 1)
export function parameters(
  s: Art,
): [string, string, number, number, string?][] {
  if (s.k === 6)
    return [
      ['一级半径比', 'A', 3, 14],
      ['二级半径比', 'B', 3, 12],
      ['笔距比', 'd', 10, 480, '%'],
    ]
  if (s.k === 7)
    return [
      ['圆周点数', 'N', 36, 480],
      ['连线倍率', 'm', 2, 32],
      ['起点偏移', 'h', 0, 35],
    ]
  if (s.k === 8)
    return [
      ['种子数量', 'N', 48, 900],
      ['相邻夹角', 'α', 130000, 145000, '°'],
      ['籽粒半径', 'r', 5, 55, '‰'],
    ]
  if (s.k === 4)
    return [
      ['逆转圈数', 'a', 1, 20],
      ['正转圈数', 'b', 2, 32],
      ['末杆长度', 'L', 1, 100],
    ]
  if (s.k === 5)
    return [
      ['频率间隔', 'n', 2, 20],
      ['谐波项数', 'N', 1, 9],
      ['振幅衰减', 'q', 10, 87, '%'],
    ]

  if (s.k < 2)
    return [
      ['定圆半径', 'R', 24, 120],
      ['滚轮半径', 'r', 3, s.k === 0 ? s.p[0] - 1 : 96],
      ['笔尖偏距', 'd', 1, 140],
    ]
  if (s.k === 2)
    return [
      ['频率分子', 'p', 1, 24],
      ['频率分母', 'q', 1, 12],
      ['旋转角度', 'φ', -180, 180, '°'],
    ]
  return [
    ['水平频率', 'a', 1, 18],
    ['垂直频率', 'b', 1, 18],
    ['初相位', 'δ', 0, 360, '°'],
  ]
}
export function fact(geo: Geometry) {
  if (geo.k === 6) return `两级内啮合 · ${geo.a} 重旋转对称`
  if (geo.k === 7) return `${geo.a} 根弦 · 编号乘 ${geo.b} 后平移`
  if (geo.k === 8) return `${geo.a} 颗种子 · 相邻夹角 ${geo.b / 1000}°`
  if (geo.k === 4) return '三杆联动 · 首杆一圈闭合'
  if (geo.k === 5) return '谐波叠加 · 基频一圈闭合'

  if (geo.k < 2) return `轮心绕行 ${geo.n} 圈后闭合`
  if (geo.k === 2)
    return `${(geo.m * geo.n) % 2 ? geo.m : geo.m * 2} 瓣 · 转过 ${geo.turns * 360}° 后闭合`
  return `横向 ${geo.m} 次 · 纵向 ${geo.n} 次`
}

export function preset(i: number): Art {
  const { k, p, art, colors } = catalog[i]
  return {
    motion: defaults(),
    edits: {},
    i,
    k,
    p: [...p],
    art: [...art.slice(0, 5), art[5] || 0],
    colors: [...colors],
    layers: true,
    speed: 1,
    fx: 0,
    glaze: 0,
    particles: false,
  }
}
export const digits = (i: number) => String(i).padStart(2, '0')
export const formulas = [
  [
    'x = (R − r) cos t + d cos(ut)',
    'y = (R − r) sin t − d sin(ut)',
    'u = (R − r) / r',
  ],
  [
    'x = (R + r) cos t − d cos(ut)',
    'y = (R + r) sin t − d sin(ut)',
    'u = (R + r) / r',
  ],
  ['ρ = cos(pt / q)', 'x = ρ cos(t + φ)', 'y = ρ sin(t + φ)'],
  ['x = sin(at + δ)', 'y = sin(bt)'],
  ['z = 100 eⁱᵗ + 60 e⁻ⁱᵃᵗ + L eⁱᵇᵗ', 'x = Re(z), y = Im(z)'],
  ['z = Σ qʲ exp(i ωⱼ t), j = 0 … N', 'ωⱼ = (−1)ʲ (1 + j n)', 'q 以小数计算'],

  [
    'r = 1/A，s = r/B，D = s·d/100',
    'z = (1−r) exp(it) + (r−s) exp(iut)',
    '     + D exp(ivt)',
    'u = 1−2A，v = 1+A(B−2)',
  ],
  ['θⱼ = 2πj/N，j = 0 … N−1', '从 θⱼ 连至 θ₍ₘⱼ₊ₕ₎ mod 2π'],
  ['θⱼ = j α（度）', 'ρⱼ = (1 − r/1000) √((j+½)/N)', '籽粒半径 = r/1000'],
]
