import { catalog, parameters, type Art } from './catalog.ts'
import { bound } from './engine.ts'

export function axes(a: Art) {
  const list = parameters(a)
  if (a.k === 0) list[0][2] = Math.max(list[0][2], a.p[1] + 1)
  if (a.layers) list.push(['总转角', 'θ', -90, 90, '°'])
  return list
}
export const at = (a: Art, i: number) => (i === 3 ? a.art[2] : a.p[i])
export function alter(a: Art, i: number, v: number) {
  const copy = { ...a, p: [...a.p], art: [...a.art] }
  const [, , lo, hi] = axes(a)[i]
  const value = bound(Math.round(v), lo, hi)
  if (i === 3) copy.art[2] = value
  else copy.p[i] = value
  return copy
}
export function neighbors(a: Art, i: number) {
  const [, , lo, hi] = axes(a)[i]
  const step = Math.min(
    Math.floor((hi - lo) / 2),
    i === 3
      ? 20
      : a.k < 2 && i === 2
        ? 12
        : a.k === 8
          ? [60, 60, 5][i]
          : a.k === 7 && i === 0
            ? 24
            : 1,
  )
  const center = bound(
    at(a, i) + (a.k < 2 && i === 1 ? step : 0),
    lo + step,
    hi - step,
  )
  return [-1, 0, 1].map((j) => alter(a, i, center + j * step))
}
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x)
export function wheels(units: number, ratio: number) {
  const scale = Math.round(96 / units)
  const possible = Array.from({ length: units - 1 }, (_, i) => i + 1).filter(
    (x) => gcd(x, units) === 1 && x * scale >= 3 && x * scale <= 96,
  )
  const n = possible.sort(
    (a, b) => Math.abs(a / units - ratio) - Math.abs(b / units - ratio),
  )[0]
  return [units * scale, n * scale]
}
export interface Options {
  color: boolean
  shape: boolean
  units: number
  density: number
}
export function variants(a: Art, total: number, lock: Options) {
  const rows: Art[] = []
  const keys = new Set([JSON.stringify([a.p, a.art, a.colors])])
  const pick = (n: number) => Math.floor(Math.random() * n)
  const vary = (v: number, r: number) => v + pick(2 * r + 1) - r
  const ranges = parameters(a)
  for (let j = 0; rows.length < total && j < total * 80; j++) {
    const next = { ...a, p: [...a.p], art: [...a.art] }
    const p = next.p,
      style = next.art
    if (!lock.shape) {
      if (a.k < 2) {
        if (lock.units) {
          const [R, r] = wheels(
            lock.units,
            a.p[1] / a.p[0] + (Math.random() - 0.5) * 0.32,
          )
          p[0] = R
          p[1] = r
        } else {
          // Favor small changes in the reduced ratio to avoid solid disks of ink.
          const f = gcd(p[0], p[1])
          const near = Math.max(4, Math.min(40, Math.round(p[0] / f)))
          const n = bound(vary(near, 5), 4, 40)
          const [R, r] = wheels(
            n,
            Math.min(0.8, p[1] / p[0] + (Math.random() - 0.5) * 0.24),
          )
          p[0] = R
          p[1] = r
        }
        p[2] = bound(
          Math.round(p[1] * (a.p[2] / a.p[1] + (Math.random() - 0.5) * 1.15)),
          1,
          140,
        )
      } else {
        ranges.forEach(([, , lo, hi], i) => {
          const delta =
            a.k === 8 && i === 1
              ? 130
              : Math.max(1, Math.round((hi - lo) * 0.13))
          p[i] = bound(vary(p[i], delta), lo, hi)
        })
      }
    }
    if (a.layers) {
      style[0] = bound(
        vary(style[0] + lock.density * 4, lock.density ? 1 : 3),
        2,
        32,
      )
      style[1] = bound(vary(Math.round(style[1] * 100), 14), 0, 80) / 100
      style[2] = bound(vary(style[2], 32), -90, 90)
    } else {
      style[3] =
        bound(vary(Math.round(style[3] * 20) + lock.density * 8, 16), 10, 180) /
        20
      style[4] = bound(vary(Math.round(style[4] * 100), 25), 5, 100) / 100
    }
    if (!lock.color) next.colors = [...catalog[pick(catalog.length)].colors]
    const key = JSON.stringify([p, style, next.colors])
    if (keys.has(key)) continue
    keys.add(key)
    rows.push(next)
  }
  return rows
}
