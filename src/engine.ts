import type { Art } from './catalog.ts'
export type Ctx = CanvasRenderingContext2D
export type Geometry = ReturnType<typeof geometry>
export const TAU = Math.PI * 2,
  rad = Math.PI / 180
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
export const bound = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(b, x))
const cache = new Map<string, ReturnType<typeof makeGeometry>>()
export function geometry(design: Art, phase = 0, quality = 142) {
  if (phase !== 0 || quality !== 142)
    return makeGeometry(design, phase, quality)
  const key = [design.k, ...design.p].join()
  const hit = cache.get(key)
  if (hit) return hit
  const value = makeGeometry(design, phase, quality)
  if (cache.size >= 32) cache.delete(cache.keys().next().value!)
  cache.set(key, value)
  return value
}
function makeGeometry(
  { k, p: [a, b, c] }: Art,
  phase: number,
  quality: number,
) {
  const g = gcd(a, b),
    m = a / g,
    n = b / g
  const turns =
    k >= 4 ? 1 : k < 2 ? n : k === 2 ? ((m * n) % 2 === 1 ? n * 0.5 : n) : 1 / g
  const reach = k < 2 ? a + (k ? b : -b) : 0
  const span =
    k === 6
      ? 1 + (c / 100 - 1) / (a * b)
      : k < 2
        ? reach + c
        : k === 2
          ? 1
          : Math.SQRT2
  const angle = k === 2 ? c * rad : k === 3 ? 0 : -Math.PI / 2
  const ratio =
    k === 4
      ? Math.max(a, b)
      : k === 5
        ? 1 + a * b
        : Math.max(1, k < 2 ? reach / b : k === 2 ? 1 + a / b : Math.max(a, b))
  // Separate strokes occupy one time slot per chord or seed.
  const stride = k === 7 ? 2 : k === 8 ? 17 : 0
  const count = stride
    ? a * stride
    : Math.max(
        1200,
        Math.ceil(
          quality *
            (k === 6 ? Math.max(2 * a - 1, 1 + a * (b - 2)) : ratio) *
            turns,
        ),
      )
  function discrete(j: number, f: number) {
    if (k === 7) {
      const t = (j * TAU) / a,
        h = ((j * b + c) * TAU) / a + phase
      const x = Math.cos(t),
        y = Math.sin(t)
      return [
        x * (1 - f) + Math.cos(h) * f,
        y * (1 - f) + Math.sin(h) * f,
        x,
        y,
        t,
      ]
    }
    const h = ((b / 1000) * rad + phase / 100) * j,
      r = c / 1000,
      rho = (1 - r) * Math.sqrt((j + 0.5) / a)
    const x = rho * Math.cos(h),
      y = rho * Math.sin(h)
    return [x + r * Math.cos(f * TAU), y + r * Math.sin(f * TAU), x, y, h]
  }
  function point(u: number) {
    if (stride) {
      const h = (u - Math.floor(u)) * a
      return discrete(Math.floor(h), h % 1)
    }
    const t = u * turns * TAU
    if (k === 6) {
      const r = 1 / a,
        s = r / b,
        d = (s * c) / 100,
        h = (1 - 2 * a) * t,
        w = (1 + a * (b - 2)) * t + phase
      const x = (1 - r) * Math.cos(t) + (r - s) * Math.cos(h),
        y = (1 - r) * Math.sin(t) + (r - s) * Math.sin(h)
      return [
        (x + d * Math.cos(w)) / span,
        (y + d * Math.sin(w)) / span,
        x / span,
        y / span,
        t,
      ]
    }
    if (k < 2) {
      const s = (reach / b) * t + phase
      const ox = (reach * Math.cos(t)) / span,
        oy = (reach * Math.sin(t)) / span
      return [
        ox + ((k ? -1 : 1) * c * Math.cos(s)) / span,
        oy - (c * Math.sin(s)) / span,
        ox,
        oy,
        t,
      ]
    }
    if (k === 2) {
      const r = Math.cos((m / n) * t + phase)
      return [r * Math.cos(t), r * Math.sin(t), 0, 0, t]
    }
    if (k === 4) {
      const x = 100 * Math.cos(t) + 60 * Math.cos(-a * t + phase),
        y = 100 * Math.sin(t) + 60 * Math.sin(-a * t + phase)
      return [
        (x + c * Math.cos(b * t)) / (160 + c),
        (y + c * Math.sin(b * t)) / (160 + c),
        x / (160 + c),
        y / (160 + c),
        t,
      ]
    }
    if (k === 5) {
      let x = 0,
        y = 0,
        sum = 0,
        w = 1
      for (let j = 0; j <= b; j++) {
        const h = (j % 2 ? -1 : 1) * (1 + a * j) * t + j * phase
        x += w * Math.cos(h)
        y += w * Math.sin(h)
        sum += w
        w *= c / 100
      }
      return [x / sum, y / sum, 0, 0, t]
    }
    return [
      Math.sin(a * t + rad * c + phase) / span,
      Math.sin(b * t) / span,
      0,
      0,
      t,
    ]
  }
  const pts = new Float64Array(2 * (count + 1)),
    path = new Path2D()
  for (let i = 0; i <= count; i++) {
    const [x, y] = stride
      ? discrete(Math.floor(i / stride) % a, (i % stride) / (stride - 1))
      : point(i / count)
    pts[2 * i] = x
    pts[2 * i + 1] = y
    if (!i || (stride && i % stride === 0)) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  if (!stride) path.closePath()
  return {
    a,
    b,
    stride,
    discrete,
    k,
    m,
    n,
    turns,
    span,
    count,
    angle,
    path,
    pts,
    point,
  }
}
export function prepare(ctx: Ctx, side: number, bg?: string | null) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, side, side)
  if (bg) {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, side, side)
  }
  ctx.translate(side / 2, side / 2)
  ctx.lineJoin = ctx.lineCap = 'round'
}
export function ink(ctx: Ctx, colors: string[], r: number, style: number) {
  if (style === 2) return colors[0]
  const grd =
    style === 1
      ? ctx.createLinearGradient(-0.8 * r, -0.72 * r, 0.65 * r, 0.78 * r)
      : ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  colors.forEach((c, i) => grd.addColorStop(i / (colors.length - 1), c))
  return grd
}
export function strands(s: Art) {
  const [layers, shrink, twist, width, alpha, style] = s.art
  const result = []
  for (let i = 0; i < layers; i++) {
    const f = i / (layers - 1 || 1)
    const [spin, opacity, color] = (layers > 1 ? s.edits[i] : undefined) ?? [
      0,
      100,
      '',
    ]
    result.push({
      size: 1 - shrink * f,
      spin: (twist * f + spin) * rad,
      width,
      alpha: (alpha * opacity) / 100,
      style,
      f,
      color,
    })
  }
  return result
}
export function printArt(
  ctx: Ctx,
  dia: number,
  s: Art,
  geo: Geometry,
  scale = 1,
) {
  const radius = dia / 2
  for (const z of strands(s)) {
    const r = z.size * radius
    ctx.save()
    ctx.rotate(geo.angle + z.spin)
    ctx.scale(r, r)
    ctx.strokeStyle = z.color || ink(ctx, s.colors, 1 / z.size, z.style)
    ctx.lineWidth = (z.width * scale) / (500 * z.size)
    ctx.globalAlpha = z.alpha
    ctx.stroke(geo.path)
    ctx.restore()
  }
}
export function dot(
  ctx: Ctx,
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient | null,
  line?: string,
  width = 1,
) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, TAU)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (line) {
    ctx.strokeStyle = line
    ctx.lineWidth = width
    ctx.stroke()
  }
}
export function trace(ctx: Ctx, g: Geometry, start: number, end: number) {
  const n = g.count,
    pts = g.pts
  if (g.stride) {
    const from = start * g.a,
      to = end * g.a
    for (let i = Math.floor(from); i < to; i++) {
      const j = ((i % g.a) + g.a) % g.a,
        lo = Math.max(0, from - i),
        hi = Math.min(1, to - i)
      const [x, y] = g.discrete(j, lo)
      ctx.moveTo(x, y)
      const steps = g.stride - 1
      for (let z = Math.floor(lo * steps) + 1; z < hi * steps; z++) {
        const at = 2 * (j * g.stride + z)
        ctx.lineTo(pts[at], pts[at + 1])
      }
      const [u, v] = g.discrete(j, hi)
      ctx.lineTo(u, v)
    }
    return
  }
  const idx = (i: number) => 2 * (((i % n) + n) % n)
  const first = g.point(start)
  ctx.moveTo(first[0], first[1])
  for (let i = Math.floor(start * n) + 1; i < end * n; i++) {
    const j = idx(i)
    ctx.lineTo(pts[j], pts[j + 1])
  }
  const last = g.point(end)
  ctx.lineTo(last[0], last[1])
}
