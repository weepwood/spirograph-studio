import { TAU, dot, type Ctx, type Geometry } from './engine.ts'
import type { Motion } from './catalog.ts'
export function sparks(
  ctx: Ctx,
  g: Geometry,
  colors: string[],
  m: Motion,
  u: number,
  scale = 1,
) {
  ctx.save()
  ctx.scale(scale, scale)
  for (let i = 0; i < m.density * 5; i++) {
    const h = i * 2.39996 + u * TAU
    const tail = m.flow === 1 ? (i % 20) / 20 : 0
    const f =
      m.flow === 1
        ? Math.floor(i / 20) * 0.618034 + u - 0.023 * tail
        : i * 0.618034 + u * (1 + (i % 2))
    const [x, y] = g.point(f)
    const d =
      m.flow === 0
        ? 0.022 * Math.cos(h * 2)
        : m.flow === 2
          ? 0.12 * Math.sin(h * 2)
          : 0
    const r = (0.002 + (0.004 * (i % 13)) / 13) * (1 - tail * 0.75)
    ctx.globalAlpha = (0.65 + 0.34 * Math.sin(h * 3)) * (1 - tail)
    dot(ctx, x + d * Math.sin(i), y + d * Math.cos(i), r, colors[i % 5])
    if (i % 4 === 0) {
      ctx.globalAlpha *= 0.15
      dot(ctx, x + d * Math.sin(i), y + d * Math.cos(i), r * 2.8, colors[i % 5])
    }
  }
  ctx.restore()
}
