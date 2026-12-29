import { makeSquare } from './light'
import { printArt, geometry, prepare } from './engine'
import { effective } from './paint'
import type { ObjectDirective } from 'vue'
import { preset, type Art } from './catalog'
const cache = new Map<string, HTMLCanvasElement>()
export function thumb(a: Art) {
  const s = effective(a)
  const key = JSON.stringify([s.k, s.p, s.art, s.colors, s.edits])
  const cached = cache.get(key)
  if (cached) return cached
  const cv = makeSquare(196),
    ctx = cv.getContext('2d')!
  prepare(ctx, 196)
  printArt(
    ctx,
    180,
    { ...s, art: [Math.min(s.art[0], 8), ...s.art.slice(1)] },
    geometry(s),
    2.4,
  )

  if (cache.size >= 64) cache.delete(cache.keys().next().value!)
  cache.set(key, cv)
  return cv
}
const queued = new Map<HTMLCanvasElement, Art | number>()
let frame = 0
function paintVisible() {
  frame = 0
  const end = performance.now() + 8
  for (const [img, item] of queued) {
    queued.delete(img)
    img
      .getContext('2d')!
      .drawImage(thumb(typeof item === 'number' ? preset(item) : item), 0, 0)
    observer.unobserve(img)
    images.delete(img)
    if (performance.now() > end) break
  }
  if (queued.size) frame = requestAnimationFrame(paintVisible)
}
const images = new WeakMap<HTMLCanvasElement, Art | number>()
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const img = entry.target as HTMLCanvasElement,
        item = images.get(img)
      if (!entry.isIntersecting || item === undefined) queued.delete(img)
      else queued.set(img, item)
    }
    if (queued.size && !frame) frame = requestAnimationFrame(paintVisible)
  },
  { rootMargin: '100px' },
)
// Gallery and favorite entries are immutable and keyed by their IDs.
export const vThumb: ObjectDirective<HTMLCanvasElement, Art | number> = {
  mounted(img, { value }) {
    images.set(img, value)
    observer.observe(img)
  },
  unmounted(img) {
    observer.unobserve(img)
    queued.delete(img)
    images.delete(img)
  },
}
