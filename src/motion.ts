import type { Art } from './catalog.ts'
import { prepare, geometry, TAU, rad, ink, type Ctx } from './engine.ts'
import { cycle, frames, sample } from './timeline.ts'
import { makeSquare, luminousSet, lightPaint, glazes } from './light.ts'
import { spatial } from './space.ts'
import { sparks } from './particles.ts'

function evolve(ctx: Ctx, size: number, a: Art, colors: string[], u: number) {
  const [value, twist] = sample(frames(a), u)
  const g = geometry({ ...a, p: [a.p[0], a.p[1], value] }, 0, 34)
  const count = Math.min(a.art[0], 12, Math.max(2, Math.floor(18000 / g.count)))
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.rotate(g.angle + 0.32 * Math.sin(TAU * u))
  ctx.scale(size * 0.438, size * 0.438)
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1)
    const scale = 1 - f * a.art[1]
    ctx.save()
    ctx.rotate(f * twist * rad)
    ctx.scale(scale, scale)
    ctx.lineWidth = Math.max(0.0024, a.art[3] / 500) / scale
    ctx.globalAlpha = a.art[4] * (0.78 - 0.31 * f)
    ctx.strokeStyle = i % 2 ? ink(ctx, colors, 1, 1) : colors[i % 5]
    ctx.stroke(g.path)
    ctx.restore()
  }
  if (a.particles) sparks(ctx, g, colors, a.motion, u)
  ctx.restore()
}
function reflect(ctx: Ctx, src: HTMLCanvasElement, u: number, n: number) {
  const r = src.width / 2,
    angle = Math.PI / n
  const x = r * 0.19 * Math.sin(TAU * u),
    y = r * 0.23 * Math.cos(TAU * u)
  for (let i = 0; i < 2 * n; i++) {
    ctx.save()
    ctx.rotate(i * angle)
    if (i % 2) {
      ctx.rotate(angle)
      ctx.scale(1, -1)
    }
    ctx.beginPath()
    ctx.moveTo(-1, -0.5)
    ctx.lineTo(r * 0.94, -0.5)
    ctx.arc(0, 0, r * 0.94, 0, angle + 0.001)
    ctx.closePath()
    ctx.clip()
    ctx.scale(0.87, 0.87)
    ctx.translate(x, y)
    ctx.rotate(0.6 * Math.sin(TAU * u))
    ctx.drawImage(src, -r, -r)
    ctx.restore()
  }
}
export function scene(size: number, a: Art) {
  const classic = a.fx < 5 ? luminousSet(size, a) : null
  const space = a.fx === 7 ? spatial(size, a) : null
  const src = makeSquare(classic ? 1 : size)
  const c = src.getContext('2d')!
  const glow = makeSquare(Math.min(size, 320)),
    gc = glow.getContext('2d')!
  return {
    dispose() {
      space?.dispose()
    },
    paint(ctx: Ctx, art: Art, time: number, solid = false) {
      if (classic) {
        lightPaint(ctx, { ...classic, design: art }, time, solid)
        return 'Canvas 2D'
      }
      const u = cycle(time, art.motion.duration)
      const colors = art.glaze === 4 ? art.colors : glazes[art.glaze][1]
      prepare(ctx, size, solid ? '#060711' : null)
      prepare(c, size)
      let renderer = 'Canvas 2D'
      if (space) renderer = space.draw(c, art, colors, u)
      else evolve(c, size, art, colors, u)
      ctx.save()
      if (art.fx === 6) reflect(ctx, src, u, art.motion.mirrors)
      else ctx.drawImage(src, -size / 2, -size / 2)
      ctx.restore()
      const d = glow.width
      gc.clearRect(0, 0, d, d)
      gc.drawImage(ctx.canvas, 0, 0, d, d)
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      ctx.globalAlpha = space ? (art.motion.finish === 2 ? 0.65 : 0.3) : 0.68
      ctx.filter = 'blur(' + size * 0.009 + 'px)'
      ctx.drawImage(glow, -size / 2, -size / 2, size, size)
      ctx.restore()
      return renderer
    },
  }
}
