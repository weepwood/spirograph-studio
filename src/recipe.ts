import { catalog, preset, parameters, type Art } from './catalog.ts'
export function encode(a: Art, v: number) {
  return (
    'WH1.' +
    btoa(
      JSON.stringify([
        v,
        a.i,
        a.p,
        a.art,
        a.colors,
        a.layers,
        a.fx,
        a.glaze,
        a.speed,
        a.particles,
        a.edits,
        a.motion,
      ]),
    )
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '')
  )
}
export function decode(code: string) {
  const check = (v: unknown) => {
    if (!v) throw new Error('参数码无效')
  }
  const str = code.trim().split('#').pop()!
  check(str.startsWith('WH1.') && str.length < 4000)
  const [
    view,
    i,
    p,
    art,
    colors,
    layers,
    fx,
    glaze,
    speed,
    particles,
    edits = {},
    motion,
  ] = JSON.parse(atob(str.slice(4).replaceAll('-', '+').replaceAll('_', '/')))
  const between = (n: number, a: number, b: number) =>
    Number.isFinite(n) && n >= a && n <= b
  const int = (n: number, a: number, b: number) =>
    Number.isInteger(n) && between(n, a, b)
  check(int(i, 0, catalog.length - 1) && int(view, 0, 2))
  const a = preset(i)
  check(Array.isArray(p) && p.length === 3 && p.every(Number.isInteger))
  a.p = p
  check(parameters(a).every((r, j) => int(p[j], r[2], r[3])))
  check(
    Array.isArray(art) &&
      art.length === 6 &&
      int(art[0], 2, 32) &&
      between(art[1], 0, 0.8) &&
      int(art[2], -90, 90) &&
      between(art[3], 0.5, 9) &&
      between(art[4], 0.05, 1) &&
      int(art[5], 0, 2),
  )
  check(
    Array.isArray(colors) &&
      colors.length === 5 &&
      colors.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)),
  )
  check(
    typeof layers === 'boolean' &&
      typeof particles === 'boolean' &&
      int(fx, 0, 7) &&
      int(glaze, 0, 4) &&
      [0.5, 1, 2, 4].includes(speed),
  )
  check(edits && typeof edits === 'object' && !Array.isArray(edits))
  for (const [key, x] of Object.entries(edits)) {
    check(
      String(Number(key)) === key &&
        int(+key, 0, 31) &&
        Array.isArray(x) &&
        x.length === 3 &&
        int(x[0], -180, 180) &&
        int(x[1], 5, 100) &&
        typeof x[2] === 'string' &&
        (!x[2] || /^#[0-9a-f]{6}$/i.test(x[2])),
    )
  }
  if (motion !== undefined) {
    check(motion && typeof motion === 'object' && !Array.isArray(motion))
    const {
      finish,
      variant,
      duration,
      keys,
      mirrors,
      flow,
      density,
      model,
      depth,
      thickness,
      yaw,
      pitch,
      zoom,
      spin,
    } = motion
    check(
      int(finish, 0, 2) &&
        int(variant, -1, 4) &&
        int(duration, 4, 24) &&
        int(mirrors, 3, 16) &&
        int(flow, 0, 2) &&
        int(density, 10, 100) &&
        int(model, 0, 2) &&
        int(depth, 0, 100) &&
        int(thickness, 5, 100) &&
        int(yaw, -180, 180) &&
        int(pitch, -89, 89) &&
        int(zoom, 50, 180) &&
        typeof spin === 'boolean',
    )
    check(Array.isArray(keys) && keys.length <= 10 && keys.length !== 1)
    const [, , lo, hi] = parameters(a)[2]
    let last = -1
    for (const frame of keys) {
      check(
        Array.isArray(frame) &&
          frame.length === 3 &&
          int(frame[0], last + 1, 99) &&
          int(frame[1], lo, hi) &&
          int(frame[2], -90, 90),
      )
      last = frame[0]
    }
    check(!keys.length || keys[0][0] === 0)
    a.motion = {
      duration,
      keys,
      mirrors,
      flow,
      density,
      finish,
      variant,
      model,
      depth,
      thickness,
      yaw,
      pitch,
      zoom,
      spin,
    }
  }
  return {
    view: view as number,
    artwork: Object.assign(a, {
      edits,
      art,
      colors,
      layers,
      fx,
      glaze,
      speed,
      particles,
    }) as Art,
  }
}
