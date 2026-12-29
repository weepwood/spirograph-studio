import { parameters, type Art, type Keyframe } from './catalog.ts'
export const models = ['立体花谱', '环面纽结', '空间谐波']
export const flows = ['星尘', '流星', '脉冲']
export const effects = [
  '流光',
  '叠影',
  '拖尾',
  '相位',
  '绽放',
  '演化',
  '万花镜',
  '三维',
]
export const cycle = (time: number, duration: number) =>
  (((time % duration) + duration) % duration) / duration
export function frames(a: Art): Keyframe[] {
  if (a.motion.keys.length) return a.motion.keys
  const [, , min, max] = parameters(a)[2]
  const start = a.p[2],
    t = a.art[2]
  const end =
    a.k < 2
      ? Math.max(
          1,
          Math.min(140, Math.round(a.p[1] * (start > a.p[1] ? 0.56 : 1.75))),
        )
      : Math.round(min + (max - min) * (start > (min + max) / 2 ? 0.18 : 0.82))
  return [
    [0, start, t],
    [50, end, t > 0 ? -26 : 38],
  ]
}
// Fractional geometry is only used during rendering. Stored keyframes stay integral.
export function sample(keys: Keyframe[], u: number) {
  const pct = 100 * (u - Math.floor(u))
  const end = keys.findIndex((x) => x[0] > pct)
  const a = keys[end < 0 ? keys.length - 1 : end - 1],
    b = keys[end < 0 ? 0 : end]
  const t = (pct - a[0]) / ((b[0] || 100) - a[0])
  const q = t * t * (3 - 2 * t)
  return [a[1] + q * (b[1] - a[1]), a[2] + q * (b[2] - a[2])]
}
export function setFrame(keys: Keyframe[], frame: Keyframe) {
  const rest = keys.filter((x) => x[0] !== frame[0])
  if (rest.length >= 10) return keys
  return [...rest, frame].sort((a, b) => a[0] - b[0])
}

export const knots = [
  [2, 3],
  [3, 5],
  [3, 7],
  [4, 7],
  [5, 8],
]
export const harmonics = [
  [2, 3, 5],
  [3, 4, 7],
  [4, 5, 9],
  [3, 7, 11],
  [5, 8, 13],
]
export function frequencies(a: Art) {
  const combos = a.motion.model === 1 ? knots : harmonics
  return combos[a.motion.variant < 0 ? a.i % combos.length : a.motion.variant]
}
