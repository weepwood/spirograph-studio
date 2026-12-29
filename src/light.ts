import {
  geometry,
  rad,
  prepare,
  dot,
  trace,
  ink,
  strands,
  bound,
  type Geometry,
  type Ctx,
} from './engine.ts'
import { type Art } from './catalog.ts'
export const glazes: [string, string[]][] = [
  ['极光', ['#fff2c6', '#49f6e3', '#25a4ff', '#8d6aff', '#ff8ecf']],
  ['熔金', ['#ff3552', '#ff6a22', '#ffac36', '#ffe5a2', '#ff843e']],
  ['薄荷', ['#c2ff73', '#5cf59f', '#24dfc7', '#4dcdff', '#d0fefa']],
  ['星莓', ['#fff29a', '#ff746a', '#f72993', '#ae55ff', '#9aa5ff']],
]
export function makeSquare(size: number) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  return cv
}
function spectrum(colors: string[]) {
  return colors.map((hex) =>
    [0, 2, 4].map((j) => parseInt(hex.substring(j + 1, j + 3), 16)),
  )
}
export function luminousSet(size: number, s: Art) {
  const { fx, glaze } = s,
    g = geometry(s),
    colors = glaze === 4 ? s.colors : glazes[glaze][1]
  const radius = size * 0.448

  function build(variant: number) {
    const cv = makeSquare(size),
      ctx = cv.getContext('2d')!
    prepare(ctx, size)
    ctx.globalCompositeOperation = 'lighter'
    const limit = s.art[0]
    const count = limit
    const ls = strands({ ...s, art: [count, ...s.art.slice(1)] })
    const rgb = spectrum(colors)
    const value = (u: number) => {
      const n = bound(u, 0, 0.999) * 4,
        i = Math.floor(n),
        part = n - i
      return (
        'rgb(' +
        rgb[i]
          .map((c, k) => Math.round(c + part * (rgb[i + 1][k] - c)))
          .join(',') +
        ')'
      )
    }
    for (let i = 0; i < count; i++) {
      const z = ls[i],
        f = z.f
      const scale = variant ? 1 - 0.29 * f : z.size
      const a =
        g.angle +
        (variant
          ? (variant === 1 ? 1 : -1) * (0.58 * z.spin + 0.1 * f)
          : z.spin)
      ctx.save()
      ctx.rotate(a)
      ctx.scale(scale * radius, scale * radius)
      const linear = ctx.createLinearGradient(-0.88, -0.5, 0.87, 0.55)
      if (!variant) {
        linear.addColorStop(0, value(0.9 - 0.4 * f))
        linear.addColorStop(0.27, value(0.25 + 0.25 * f))
        linear.addColorStop(0.5, value(0.06 + 0.64 * f))
        linear.addColorStop(0.77, value(0.99 - 0.55 * f))
        linear.addColorStop(1, value(0.6 - 0.42 * f))
      } else {
        linear.addColorStop(
          0,
          value(variant === 1 ? 0.98 - 0.45 * f : 0.48 - 0.27 * f),
        )
        linear.addColorStop(
          0.5,
          value(variant === 1 ? 0.86 - 0.18 * f : 0.15 + 0.23 * f),
        )
        linear.addColorStop(
          1,
          value(variant === 1 ? 0.95 - 0.2 * f : 0.32 + 0.31 * f),
        )
      }
      ctx.strokeStyle = z.color || linear
      ctx.lineWidth =
        ((variant ? 1.52 : 1.72) * Math.min(3, s.art[3] / 1.55)) / (500 * scale)
      ctx.globalAlpha =
        (variant ? 0.55 : 0.79) *
        z.alpha *
        bound(15 / count, 0.66, 1) *
        (0.75 + 0.25 * Math.cos(i * 0.81))
      ctx.stroke(g.path)
      ctx.restore()
    }
    const sm = Math.min(size, 640),
      glow = makeSquare(sm),
      gc = glow.getContext('2d')!
    gc.drawImage(cv, 0, 0, sm, sm)
    ctx.resetTransform()
    for (const [b, alpha] of [
      [3, 0.68],
      [10, 0.55],
      [25, 0.33],
    ]) {
      ctx.filter = 'blur(' + (size * b) / 800 + 'px)'
      ctx.globalAlpha = alpha
      ctx.drawImage(glow, 0, 0, size, size)
    }
    ctx.filter = 'none'
    ctx.globalAlpha = 1
    return cv
  }
  return {
    size,
    g,
    colors,
    radius,
    design: s,
    base: build(fx === 1 ? 1 : 0),
    echo: fx === 1 ? build(2) : null,
  }
}
function penLight(
  ctx: Ctx,
  g: Geometry,
  r: number,
  angle: number,
  head: number,
  length: number,
  color: string,
  tail: boolean,
) {
  ctx.save()
  ctx.rotate(angle)
  ctx.scale(r, r)
  const [x, y] = g.point(head)
  const steps = tail ? 14 : 10
  for (let j = 0; j < steps; j++) {
    const k = (j + 1) / steps
    const start = head - (1 - j / steps) * length,
      end = head - (1 - k) * length
    ctx.beginPath()
    trace(ctx, g, start, end)
    ctx.strokeStyle = color
    ctx.globalAlpha = k * k * (tail ? 0.93 : 0.6)
    ctx.lineWidth = (tail ? 3.5 : 2.8) / 500
    ctx.stroke()
    ctx.globalAlpha = k * k * 0.13
    ctx.lineWidth = (tail ? 12 : 7) / 500
    ctx.stroke()
  }
  ctx.globalAlpha = 0.95
  const shine = ctx.createRadialGradient(x, y, 0.001, x, y, 0.065)
  shine.addColorStop(0, '#ffffff')
  shine.addColorStop(0.12, color)
  shine.addColorStop(1, color + '00')
  dot(ctx, x, y, 0.065, shine)
  dot(ctx, x, y, tail ? 0.008 : 0.0055, '#fff')
  ctx.restore()
}
export function lightPaint(
  ctx: Ctx,
  set: ReturnType<typeof luminousSet>,
  t: number,
  solid = false,
) {
  const { design } = set,
    { fx } = design
  const { size, g, radius, colors, base, echo } = set
  prepare(ctx, size, solid ? '#060711' : null)
  const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.5)
  mist.addColorStop(0, colors[3] + '1a')
  mist.addColorStop(0.65, colors[2] + '0d')
  mist.addColorStop(1, '#00000000')
  ctx.fillStyle = mist
  ctx.fillRect(-size / 2, -size / 2, size, size)
  ctx.globalCompositeOperation = 'lighter'
  const layer = (
    texture: HTMLCanvasElement,
    angle: number,
    scale: number,
    alpha: number,
  ) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.rotate(angle)
    ctx.scale(scale, scale)
    ctx.drawImage(texture, -size / 2, -size / 2)
    ctx.restore()
  }
  let rot = t * 0.042
  let path = g
  if (fx === 4) {
    const opening = 0.5 - 0.5 * Math.cos(t * 1.12 + 0.9)
    layer(base, rot + 0.24 * (1 - opening), 0.55 + 0.45 * opening, 0.82)
    layer(base, -rot * 0.7, 0.32 + 0.55 * opening, 0.32)
  } else if (fx === 3) {
    const phase = 1.7 * Math.sin(t * 0.67)
    if (g.k <= 2) {
      // For closed roulettes and roses a phase shift is a rigid rotation.
      rot -= (phase * g.b) / g.a
      layer(base, rot, 1, 0.82)
      layer(base, rot + 0.052 * Math.sin(t * 0.9), 0.91, 0.37)
    } else {
      path = geometry(design, phase, 36)
      ctx.save()
      ctx.rotate(path.angle + rot)
      ctx.scale(radius, radius)
      ctx.strokeStyle = ink(ctx, colors, 1, 1)
      const copies = Math.min(5, Math.max(1, Math.floor(8500 / path.count)))
      for (let i = 0; i < copies; i++) {
        ctx.globalAlpha = 0.49
        ctx.lineWidth = 0.003
        ctx.stroke(path.path)
        if (i === 0) {
          ctx.globalAlpha = 0.13
          ctx.lineWidth = 0.013
          ctx.stroke(path.path)
        }
        ctx.scale(0.976, 0.976)
        ctx.rotate(0.019 + 0.011 * Math.cos(t * 0.9))
      }
      ctx.restore()
    }
  } else if (fx === 1 && echo) {
    const z = 0.92 + 0.074 * Math.sin(t * 0.47)
    layer(base, t * 0.084, z, 0.83)
    layer(echo, -t * 0.066 + 0.15, 1.85 - z, 0.85)
  } else {
    const trail = fx === 2
    layer(base, rot, 1, trail ? 0.17 : 0.87)
    const period = bound(g.count / 180, 7, 65)
    const total = trail ? 5 : 4
    for (let i = 0; i < total; i++) {
      const f =
        Math.round((i / (total - 1)) * (design.art[0] - 1)) /
        (design.art[0] - 1)
      const offset =
        g.angle +
        rot +
        (design.art[2] * f +
          (design.edits[Math.round(f * (design.art[0] - 1))]?.[0] || 0)) *
          rad
      const r = radius * (1 - f * design.art[1])
      const head = t / period + i * 0.173 + 0.115
      if (trail) {
        for (let j = 1; j <= 2; j++)
          penLight(
            ctx,
            g,
            r * (1 - 0.013 * j),
            offset + 0.027 * j,
            head - 0.0011 * j,
            0.115,
            colors[i],
            true,
          )
      }
      penLight(ctx, g, r, offset, head, trail ? 0.126 : 0.021, colors[i], trail)
    }
  }
  if (design.particles) {
    ctx.save()
    ctx.rotate(path.angle + (fx === 1 ? t * 0.084 : rot))
    ctx.scale(radius, radius)
    for (let i = 0; i < 380; i++) {
      const [x, y] = path.point(i * 0.61803399 + t * (0.009 + 0.003 * (i % 3)))
      const s =
        fx === 1
          ? 0.92 + 0.074 * Math.sin(t * 0.47)
          : fx === 4
            ? 0.775 - 0.225 * Math.cos(t * 1.12 + 0.9)
            : 1
      const jitter = 0.015 * Math.cos(i + t * 2)
      ctx.globalAlpha = 0.6 + 0.39 * Math.sin(i * 1.7 + t * 3)
      dot(
        ctx,
        s * x + jitter,
        s * y + jitter * Math.sin(i),
        0.002 + (0.004 * (i % 13)) / 13,
        colors[i % 5],
      )
    }
    ctx.restore()
  }
  ctx.globalCompositeOperation = 'source-over'
}
