import {
  geometry,
  TAU,
  prepare,
  dot,
  trace,
  ink,
  printArt,
  strands,
  bound,
  type Ctx,
} from './engine.ts'
import { type Art } from './catalog.ts'

export function labPainter(
  cv: HTMLCanvasElement,
  design: Art,
  showGuide: boolean,
) {
  const g = geometry(design),
    ctx = cv.getContext('2d')!,
    layerLab = design.layers
  let ratio: number, r: number, underlay: HTMLCanvasElement
  function cache() {
    const size = cv.width,
      [a, b] = design.p
    ratio = size / cv.clientWidth
    const room =
      showGuide && g.k === 6
        ? Math.max(1, 1 / g.span)
        : showGuide && g.k < 2
          ? Math.max(1, (g.k === 0 ? a : a + 2 * b) / g.span)
          : 1
    r = (0.457 * size) / room
    underlay = document.createElement('canvas')
    underlay.width = underlay.height = size
    const c = underlay.getContext('2d')!
    prepare(c, size)
    if (layerLab) {
      printArt(c, r * 2, design, g, 1.15)
      c.fillStyle = 'rgba(247,249,253,.30)'
      c.fillRect(-size / 2, -size / 2, size, size)
    }
    c.rotate(g.angle)
    c.scale(r, r)
    c.strokeStyle = layerLab ? '#2758c744' : '#2153c357'
    c.lineWidth = (ratio * 1.46) / r
    c.stroke(g.path)
    if (!showGuide) return
    c.scale(1 / r, 1 / r)
    if (g.k >= 6)
      dot(c, 0, 0, g.k === 6 ? r / g.span : r, null, '#52668b90', ratio)
    if (g.k < 3) {
      const R = g.k === 2 ? r : (r * a) / g.span
      dot(c, 0, 0, R, null, '#52668b9e', ratio * 1.15)
      if (g.k < 2) {
        c.strokeStyle = '#53678388'
        c.lineWidth = ratio * 0.8
        c.beginPath()
        for (let i = 0; i < a; i++) {
          const theta = (i * TAU) / a,
            x = Math.cos(theta),
            y = Math.sin(theta)
          c.moveTo(R * x, R * y)
          const l = R + (g.k === 0 ? -1 : 1) * ratio * (i % 5 ? 3 : 6)
          c.lineTo(l * x, l * y)
        }
        c.stroke()
        c.setLineDash([4 * ratio, 5 * ratio])
        dot(
          c,
          0,
          0,
          (r * (g.k === 0 ? a - b : a + b)) / g.span,
          null,
          '#6780ad6b',
          ratio,
        )
      }
    } else if (g.k === 3) {
      const h = r / Math.SQRT2
      c.strokeStyle = '#75849c'
      c.lineWidth = 0.9 * ratio
      c.setLineDash([4 * ratio, 4 * ratio])
      c.strokeRect(-h, -h, h * 2, h * 2)
      c.beginPath()
      c.moveTo(-h, 0)
      c.lineTo(h, 0)
      c.moveTo(0, -h)
      c.lineTo(0, h)
      c.stroke()
    }
  }
  function draw(progress: number) {
    const size = cv.width,
      k = g.k,
      [a, b, d] = design.p
    const [px, py, ox, oy, t] = g.point(progress),
      x = r * px,
      y = r * py,
      mx = r * ox,
      my = r * oy
    prepare(ctx, size)
    ctx.drawImage(underlay, -size / 2, -size / 2)
    ctx.rotate(g.angle)
    ctx.save()
    ctx.scale(r, r)
    ctx.strokeStyle = layerLab
      ? '#183873'
      : ink(ctx, design.colors, 1, design.art[5])
    ctx.lineWidth = layerLab
      ? (ratio * 1.55) / r
      : Math.max(1.8, design.art[3] * 2) / 500
    ctx.globalAlpha = layerLab ? 1 : design.art[4]
    ctx.beginPath()
    trace(ctx, g, 0, progress)
    ctx.stroke()
    ctx.restore()
    const line = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      w: number,
      dashed = false,
    ) => {
      ctx.setLineDash(dashed ? [4 * ratio, 4 * ratio] : [])
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      ctx.strokeStyle = color
      ctx.lineWidth = w * ratio
      ctx.stroke()
      ctx.setLineDash([])
    }
    const pivot = (xx: number, yy: number) =>
      dot(ctx, xx, yy, 3.4 * ratio, '#fff', '#223155', ratio * 1.65)
    if (showGuide) {
      if (k < 2) {
        const small = (r * b) / g.span,
          R = (r * a) / g.span
        const tx = R * Math.cos(t),
          ty = R * Math.sin(t)
        line(0, 0, k ? mx : tx, k ? my : ty, '#42517699', 1, true)
        dot(ctx, mx, my, small, '#547bf317', '#1e3c78c9', 1.25 * ratio)
        ctx.beginPath()
        for (let j = 0; j < b; j++) {
          const th = (j * TAU) / b + t * (k ? (a + b) / b : -(a - b) / b)
          const sx = Math.cos(th),
            sy = Math.sin(th)
          ctx.moveTo(mx + small * sx, my + small * sy)
          ctx.lineTo(
            mx + (small - 3.5 * ratio) * sx,
            my + (small - 3.5 * ratio) * sy,
          )
        }
        ctx.lineWidth = ratio * 0.85
        ctx.strokeStyle = '#183661a0'
        ctx.stroke()
        dot(ctx, tx, ty, 2.6 * ratio, '#314572')
        line(mx, my, x, y, '#de6028', 1.85)
        pivot(mx, my)
        pivot(0, 0)
      } else if (k === 2) {
        line(0, 0, r * Math.cos(t), r * Math.sin(t), '#3b4b67aa', 1.3, true)
        line(0, 0, x, y, '#de6028', 1.85)
        pivot(0, 0)
      } else if (k === 4) {
        const l = (100 * r) / (160 + d),
          ax = l * Math.cos(t),
          ay = l * Math.sin(t)
        line(0, 0, ax, ay, '#345392', 1.7)
        line(ax, ay, mx, my, '#285bbc', 1.7)
        line(mx, my, x, y, '#e04724', 2)
        pivot(0, 0)
        pivot(ax, ay)
        pivot(mx, my)
      } else if (k === 5) {
        let xx = 0,
          yy = 0,
          w = (r * (1 - d / 100)) / (1 - (d / 100) ** (b + 1))
        for (let j = 0; j <= b; j++) {
          const theta = (j % 2 ? -1 : 1) * (1 + j * a) * t
          const nx = xx + w * Math.cos(theta),
            ny = yy + w * Math.sin(theta)
          dot(ctx, xx, yy, w, null, '#75849c85', ratio)
          line(xx, yy, nx, ny, '#d96932', 1.35)
          pivot(xx, yy)
          xx = nx
          yy = ny
          w *= d / 100
        }
      } else if (k === 6) {
        const size = r / g.span,
          ax = size * (1 - 1 / a) * Math.cos(t),
          ay = size * (1 - 1 / a) * Math.sin(t)
        dot(ctx, ax, ay, size / a, '#547bf317', '#1e3c78c9', ratio)
        dot(ctx, mx, my, size / (a * b), '#547bf32a', '#1e3c78', ratio)
        line(0, 0, ax, ay, '#42517699', 1, true)
        line(ax, ay, mx, my, '#285bbc', 1.4)
        line(mx, my, x, y, '#de6028', 1.85)
        pivot(ax, ay)
        pivot(mx, my)
      } else if (k >= 7) {
        if (k === 8) line(0, 0, mx, my, '#42517699', 1, true)
        line(mx, my, x, y, '#de6028', 1.65)
        pivot(mx, my)
      } else {
        line(x, 0, x, y, '#de6028', 1.5, true)
        line(0, y, x, y, '#de6028', 1.5, true)
        pivot(x, 0)
        pivot(0, y)
      }
    }
    dot(ctx, x, y, 9 * ratio, '#f35f2f35')
    dot(ctx, x, y, 5 * ratio, '#fa5b25', '#fff', 1.6 * ratio)
  }
  cache()
  return draw
}
function gauge(ctx: Ctx, r: number, factor: number) {
  ctx.save()
  ctx.strokeStyle = 'rgba(113,95,76,.43)'
  ctx.lineWidth = 0.76 * factor
  ctx.beginPath()
  for (let i = 0; i < 180; i++) {
    const a = (i * TAU) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      len = (i % 15 === 0 ? 7 : i % 5 === 0 ? 3.8 : 1.3) * factor
    ctx.moveTo(r * c, r * s)
    ctx.lineTo((r + len) * c, (r + len) * s)
  }
  ctx.stroke()
  ctx.restore()
}

export function effective(a: Art): Art {
  return a.layers
    ? a
    : { ...a, art: [1, 0, 0, Math.max(1.8, a.art[3] * 2), ...a.art.slice(4)] }
}
export function printPainter(cv: HTMLCanvasElement, a: Art) {
  const ctx = cv.getContext('2d')!,
    side = cv.width,
    s = effective(a),
    g = geometry(s),
    radius = 0.427 * side
  return (u: number) => {
    prepare(ctx, side)
    gauge(ctx, 0.472 * side, side / cv.clientWidth)
    if (u >= 1) {
      printArt(ctx, radius * 2, s, g)
      return
    }
    ctx.save()
    ctx.rotate(g.angle)
    ctx.scale(radius, radius)
    ctx.globalAlpha = 0.13
    ctx.strokeStyle = s.colors[2]
    ctx.lineWidth = 0.003
    ctx.stroke(g.path)
    ctx.restore()
    for (const z of strands(s)) {
      const t = s.layers
        ? bound(z.f === 0 ? u * 2 : (u - 0.25 - 0.45 * z.f) / 0.3, 0, 1)
        : u
      if (t <= 0) break
      const r = radius * z.size
      ctx.save()
      ctx.rotate(g.angle + z.spin)
      ctx.scale(r, r)
      ctx.strokeStyle = z.color || ink(ctx, s.colors, 1 / z.size, z.style)
      ctx.globalAlpha = z.alpha
      ctx.lineWidth = (z.width + (1 - t) * 2) / (500 * z.size)
      if (t === 1) ctx.stroke(g.path)
      else {
        ctx.beginPath()
        trace(ctx, g, 0, t)
        ctx.stroke()
      }
      if (z.f === 0 && t < 1) {
        const [x, y] = g.point(t)
        dot(ctx, x, y, 0.015, '#d63d27', '#fff', 0.005)
      }
      ctx.restore()
    }
  }
}
