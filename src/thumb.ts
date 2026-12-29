import { makeSquare } from './light'
import { printArt, geometry, prepare } from './engine'
import { effective } from './paint'
import type { Art } from './catalog'
export function thumb(a: Art) {
  const s = effective(a),
    cv = makeSquare(196),
    ctx = cv.getContext('2d')!
  prepare(ctx, 196)
  printArt(
    ctx,
    180,
    { ...s, art: [Math.min(s.art[0], 8), ...s.art.slice(1)] },
    geometry(s),
    2.4,
  )
  return cv.toDataURL()
}
