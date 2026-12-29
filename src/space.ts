import { frequencies } from './timeline.ts'
import type { Art } from './catalog.ts'
import { geometry, TAU, rad, type Ctx, bound } from './engine.ts'
import { makeSquare } from './light.ts'

type V = [number, number, number]
const { sin, cos } = Math
function cross(a: V, b: V): V {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]
}
function normal(v: V): V {
  const r = Math.hypot(...v) || 1
  return [v[0] / r, v[1] / r, v[2] / r]
}
export function paths3D(a: Art) {
  const g = geometry(a),
    model = a.motion.model
  const paths: V[][] = []
  if (model === 0 && g.stride) {
    for (let j = 0; j < g.a; j++) {
      const path: V[] = []
      const steps = g.stride === 2 ? 10 : 12
      for (let i = 0; i <= steps; i++) {
        const u = i / steps,
          [x, y] = g.discrete(j, u)
        const z =
          g.k === 7
            ? 0.34 * sin((j * TAU * 5) / g.a + u * Math.PI)
            : 0.55 * (x * x + y * y) - 0.26
        path.push([y, -x, z])
      }
      paths.push(path)
    }
    return paths
  }
  const [p, q, hz] = frequencies(a)
  const count =
    model === 0 ? bound(Math.round(g.count * 0.65), 1200, 6500) : 1200
  const path: V[] = []
  for (let i = 0; i <= count; i++) {
    const u = i / count,
      t = u * TAU
    if (model === 1) {
      const r = 0.67 + 0.3 * cos(q * t)
      path.push([r * cos(p * t), r * sin(p * t), 0.53 * sin(q * t)])
    } else if (model === 2) {
      path.push([
        0.7 * sin(p * t + 0.4),
        0.68 * sin(q * t),
        0.72 * cos(hz * t + 0.6),
      ])
    } else {
      const [x, y] = g.point(u),
        r = g.angle
      const w = g.k < 2 ? g.m : g.k === 6 ? g.a : 5 + (a.i % 5)
      path.push([
        x * cos(r) - y * sin(r),
        x * sin(r) + y * cos(r),
        0.38 * sin(t * w + 0.25) + 0.1 * sin(3 * t),
      ])
    }
  }
  paths.push(path)
  return paths
}
// Transport a normal along each path so the ring doesn't flip at inflections.
export function tubes(paths: V[][]) {
  const vertices: number[] = [],
    indices: number[] = []
  const sides = paths.length > 1 ? 7 : 12
  for (let j = 0; j < paths.length; j++) {
    const path = paths[j],
      last = path.length - 1
    let axis: V = [0, 0, 1]
    const rings: { axis: V; v: V }[] = []
    const first = vertices.length / 7
    const closed =
      Math.hypot(...path[0].map((x, i) => x - path[last][i])) < 1e-6
    for (let i = 0; i <= last; i++) {
      const before = path[i === 0 ? (closed ? last - 1 : 0) : i - 1]
      const after = path[i === last ? (closed ? 1 : last) : i + 1]
      const tangent = normal([
        after[0] - before[0],
        after[1] - before[1],
        after[2] - before[2],
      ])
      let v = cross(tangent, axis)
      if (Math.hypot(...v) < 1e-6)
        v = cross(tangent, Math.abs(tangent[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0])
      v = normal(v)
      axis = normal(cross(v, tangent))
      rings.push({ axis, v })
    }
    // Spread the transported frame's residual roll around a closed loop.
    const dot = (x: V, y: V) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2]
    const roll = closed
      ? Math.atan2(
          dot(rings[last].v, rings[0].axis),
          dot(rings[last].axis, rings[0].axis),
        )
      : 0
    for (let i = 0; i <= last; i++) {
      const { axis, v } = rings[i]
      const offset = vertices.length / 7
      for (let k = 0; k < sides; k++) {
        const th = (k * TAU) / sides + (roll * i) / last
        vertices.push(...path[i])
        for (let l = 0; l < 3; l++)
          vertices.push(
            closed && i === last
              ? vertices[first * 7 + k * 7 + 3 + l]
              : cos(th) * axis[l] + sin(th) * v[l],
          )
        vertices.push((j + i / last) / paths.length)
        if (i) {
          const x = offset + k,
            y = offset + ((k + 1) % sides)
          indices.push(x - sides, y - sides, x, x, y - sides, y)
        }
      }
    }
  }
  return {
    vertices: new Float32Array(vertices),
    indices: new Uint32Array(indices),
  }
}
const vertex = `#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in float along;
uniform mat3 rotation;
uniform float depth, radius, zoom;
out vec3 N, P;
out float phase;
void main(){
 vec3 scale=vec3(1.,1.,depth);
 N=rotation*normalize(norm/scale);
 P=rotation*(pos*scale)+radius*N;
 float w=1.-P.z*.225;
 gl_Position=vec4(P.x*zoom,-P.y*zoom,-P.z*.43,w);
 phase=along;
}`
const fragment = `#version 300 es
precision highp float;
in vec3 N,P;
in float phase;
uniform vec3 colors[5];
uniform float clock,finish;
out vec4 frag;
void main(){
 vec3 n=normalize(N),eye=normalize(vec3(0.,0.,4.44)-P);
 vec3 key=normalize(vec3(-.53,-.75,.62));
 float f=2.+1.995*cos(12.56637*phase-clock+P.y*1.4);
 int i=int(f);
 vec3 tint=mix(colors[i],colors[i+1],smoothstep(0.,1.,fract(f)));
 float rim=pow(1.-max(0.,dot(n,eye)),2.5);
 float shininess=pow(max(0.,dot(n,normalize(key+eye))),38.);
 float line=pow(.5+.5*cos(50.26548*phase-clock*3.),12.);
 float light=.38+.49*max(0.,dot(n,key))+.12*line;
 vec3 rgb=tint*light+vec3(.94,1.,1.)*shininess*.66+mix(tint,vec3(1.),.29)*rim*.78;
 if(finish>.5 && finish<1.5){
   // Two studio strip lights reflected in polished metal.
   vec3 r=reflect(-eye,n);
   float horizon=smoothstep(-.12,.1,r.y);
   float bars=exp(-abs(r.y+.47)*12.)+.72*exp(-abs(dot(r,normalize(vec3(.6,.7,.4)))-.6)*29.);
   rgb=tint*(.18+.37*horizon+.38*rim)+mix(tint,vec3(1.),.76)*bars+shininess*.55;
 }else if(finish>1.5){
   float band=pow(max(dot(eye,n),0.),5.);
   rgb=tint*(.62+.26*line)+vec3(.8,.95,1.)*(.76*band+.20*rim);
 }
 frag=vec4(rgb*clamp(.91+P.z*.46,.38,1.22),1.);
}`
function init(gl: WebGL2RenderingContext, paths: V[][]) {
  const program = gl.createProgram()!
  for (const [kind, src] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(shader) || 'shader')
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) || 'program')
  gl.useProgram(program)
  const { vertices, indices } = tubes(paths)
  const vb = gl.createBuffer(),
    ib = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vb)
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW)
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, i === 2 ? 1 : 3, gl.FLOAT, false, 28, i * 12)
  }
  gl.enable(gl.DEPTH_TEST)
  const loc = (s: string) => gl.getUniformLocation(program, s)
  const uniforms = ['depth', 'radius', 'zoom', 'clock', 'finish'].map(loc)
  const palette = loc('colors[0]'),
    matrix = loc('rotation')
  return {
    draw: (colors: string[], rotation: number[], values: number[]) => {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3fv(
        palette,
        colors.flatMap((c) =>
          [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255),
        ),
      )
      gl.uniformMatrix3fv(matrix, false, rotation)
      values.forEach((v, i) => gl.uniform1f(uniforms[i], v))
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0)
    },
    dispose: () => {
      gl.deleteBuffer(vb)
      gl.deleteBuffer(ib)
      gl.deleteProgram(program)
    },
  }
}
export function spatial(size: number, a: Art) {
  const cv = makeSquare(size),
    paths = paths3D(a)
  let gpu: ReturnType<typeof init> | undefined,
    gl: WebGL2RenderingContext | null = null
  try {
    gl = cv.getContext('webgl2', {
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    })
    if (gl) gpu = init(gl, paths)
  } catch (err) {
    console.warn('WebGL 初始化失败', err)
  }
  const reach = paths.reduce(
    (r, path) =>
      path.reduce((d, [x, y, z]) => Math.max(d, Math.hypot(x, y, z)), r),
    1,
  )
  const lost = (e: Event) => {
    e.preventDefault()
    gpu = undefined
  }
  const restored = () => {
    if (gl) gpu = init(gl, paths)
  }
  cv.addEventListener('webglcontextlost', lost)
  cv.addEventListener('webglcontextrestored', restored)
  return {
    dispose() {
      cv.removeEventListener('webglcontextlost', lost)
      cv.removeEventListener('webglcontextrestored', restored)
      gpu?.dispose()
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    },
    draw(ctx: Ctx, art: Art, colors: string[], u: number) {
      const m = art.motion,
        t = u * TAU
      const pitch = m.pitch * rad,
        yaw = m.yaw * rad + (m.spin ? t : 0)
      const c = cos(yaw),
        s = sin(yaw),
        p = cos(pitch),
        q = sin(pitch)
      const rotation = [c, s * q, -s * p, 0, p, q, s, -c * q, c * p]
      const depth = 0.015 + m.depth / 70
      const zoom = (m.zoom * 0.00845) / Math.max(1, reach / 1.06)
      const radius =
        (m.model ? 0.00116 : paths.length > 1 ? 0.000115 : 0.00037) *
        m.thickness
      const project = ([x, y, z]: V) => {
        z *= depth
        const X = c * x + s * z,
          Z = c * z - s * x,
          Y = p * y - q * Z,
          D = q * y + p * Z
        const r = (size * 0.5 * zoom) / (1 - 0.225 * D)
        return [X * r, Y * r, D]
      }
      if (gpu) {
        gpu.draw(colors, rotation, [depth, radius, zoom, t, m.finish])
        ctx.drawImage(cv, -size / 2, -size / 2)
      } else {
        const segments = []
        for (const path of paths) {
          let prev = project(path[0])
          for (let i = 1; i < path.length; i++) {
            const at = project(path[i])
            segments.push({
              prev,
              at,
              z: at[2] + prev[2],
              color: colors[Math.floor((i / path.length) * 5)],
            })
            prev = at
          }
        }
        ctx.save()
        for (const line of segments.sort((x, y) => x.z - y.z)) {
          const { prev, at, z, color } = line
          ctx.globalAlpha = bound(0.76 + 0.2 * z, 0.24, 1)
          ctx.lineWidth = Math.max(1, (size * zoom * radius) / (1 - 0.1125 * z))
          ctx.strokeStyle = color
          ctx.beginPath()
          ctx.moveTo(prev[0], prev[1])
          ctx.lineTo(at[0], at[1])
          ctx.stroke()
        }
        ctx.restore()
      }
      if (art.particles) {
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        for (let j = 0; j < m.density * 2; j++) {
          const tail = m.flow === 1 ? (j % 16) / 16 : 0
          const base =
            m.flow === 1
              ? Math.floor(j / 16) * 0.61803399 - 0.024 * tail
              : j * 0.61803399
          const f = (2 + base + u) * paths.length
          const path = paths[Math.floor(f) % paths.length]
          const [x, y, z] = project(
            path[Math.floor((f % 1) * (path.length - 1))],
          )
          const h = j * 5.7 + t
          const drift =
            m.flow === 0
              ? sin(h) * 0.033
              : m.flow === 2
                ? 0.045 * sin(3 * t)
                : 0.004
          ctx.globalAlpha = bound(0.75 + 0.3 * z, 0.2, 1) * (1 - tail)
          ctx.fillStyle = colors[(m.flow === 1 ? Math.floor(j / 16) : j) % 5]
          ctx.beginPath()
          ctx.arc(
            x + size * drift * sin(j),
            y + size * drift * cos(j),
            size * (0.0016 + 0.001 * (1 + cos(h))),
            0,
            TAU,
          )
          ctx.fill()
        }
        ctx.restore()
      }
      return gpu ? 'WebGL 2' : 'Canvas 兼容模式'
    },
  }
}
