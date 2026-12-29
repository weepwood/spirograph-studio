import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, preset } from '../src/catalog.ts'
import { geometry, strands } from '../src/engine.ts'
import { encode, decode } from '../src/recipe.ts'
import { vector } from '../src/svg.ts'
// Geometry also builds a browser path. Only its numeric output is needed here.
globalThis.Path2D = class {
  moveTo() {}
  lineTo() {}
  closePath() {}
}
for (const [i, item] of catalog.entries())
  test(item.name + ' 闭合、范围和参数往返', () => {
    const a = preset(i)
    for (const phase of [0, 0.531, -1.4]) {
      const g = geometry(a, phase),
        [x, y] = g.point(0),
        [u, v] = g.point(1)
      assert(Math.hypot(x - u, y - v) < 1e-9)
      for (let j = 0; j < g.pts.length; j += 2)
        assert(Math.hypot(g.pts[j], g.pts[j + 1]) <= 1 + 1e-9)
    }
    const data = decode('https://example.test/#' + encode(a, 1))
    assert.deepEqual(data, { view: 1, artwork: a })
  })
test('绯羽闭合周期和退化直线', () => {
  const a = preset(0),
    g = geometry(a)
  assert.equal(g.m, 16)
  assert.equal(g.turns, 5)
  a.p = [96, 48, 48]
  assert(geometry(a).pts.every((v, i) => i % 2 === 0 || Math.abs(v) < 1e-9))
})
test('图层数据与矢量序列化', () => {
  const a = preset(0)
  a.art[0] = 32
  for (let i = 0; i < 32; i++) a.edits[i] = [-120, 65, '#abcdef']
  assert.deepEqual(decode(encode(a, 2)).artwork, a)
  assert.equal(strands(a).length, 32)
  const svg = vector(a)
  assert.equal(svg.match(/stroke="#abcdef"/g).length, 32)
  assert(!/NaN|Infinity/.test(svg))
})
test('无效参数不会被应用', () => {
  for (const invalid of [
    { p: [96, 97, 34] },
    { colors: ['#123'] },
    { fx: -1 },
    { art: [10000, 1, 0, 1, 1, 1] },
    { edits: { 0: [1, 80, 'javascript:'] } },
  ]) {
    assert.throws(() => decode(encode({ ...preset(0), ...invalid }, 0)))
  }
  assert.throws(() => decode('bad'))
})
