import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, preset, parameters } from '../src/catalog.ts'
import { geometry, trace } from '../src/engine.ts'
import { encode, decode } from '../src/recipe.ts'
import { vector } from '../src/svg.ts'
import { axes, neighbors, variants } from '../src/variants.ts'
globalThis.Path2D = class {
  moveTo() {}
  lineTo() {}
  closePath() {}
}
test('单参数对照只改选中的变量，保留原图及旧版编号', () => {
  const rows = neighbors(preset(0), 1)
  assert.deepEqual(
    rows.map((x) => x.p),
    [
      [96, 30, 48],
      [96, 31, 48],
      [96, 32, 48],
    ],
  )
  assert.deepEqual(
    rows.map((x) => geometry(x).m),
    [16, 96, 3],
  )
  assert.deepEqual(
    rows.map((x) => geometry(x).turns),
    [5, 31, 1],
  )
  assert.equal(catalog[13].name, '潮汐')
  for (const { i } of catalog) {
    const original = preset(i)
    const code = encode(original, 0)
    for (let j = 0; j < axes(original).length; j++) {
      for (const row of neighbors(original, j)) {
        assert.deepEqual(decode(encode(row, 1)).artwork, row)
        if (j === 3) assert.deepEqual(row.p, original.p)
        else assert.deepEqual(row.art, original.art)
      }
    }
    assert.equal(encode(original, 0), code)
  }
})
test('变奏数量、锁定配色、锁定曲线及目标单元数', () => {
  for (const { i, k } of catalog) {
    const original = preset(i)
    for (const shape of [true, false]) {
      original.layers = !shape
      const rows = variants(original, 25, {
        color: true,
        shape,
        units: 12,
        density: 0,
      })
      assert.equal(new Set(rows.map((row) => encode(row, 0))).size, 25)
      for (const row of rows) {
        assert.deepEqual(row.colors, original.colors)
        if (shape) assert.deepEqual(row.p, original.p)
        else if (k < 2) assert.equal(geometry(row).m, 12)
        assert.deepEqual(decode(encode(row, 0)).artwork, row)
      }
    }
  }
})
test('新算法边界参数，弦和籽粒不跨笔连接', () => {
  for (const i of [14, 15, 16]) {
    const row = preset(i)
    for (const edge of [2, 3]) {
      row.p = parameters(row).map((p) => p[edge])
      const g = geometry(row)
      for (let j = 0; j < g.pts.length; j += 2)
        assert(Math.hypot(g.pts[j], g.pts[j + 1]) <= 1 + 1e-9)
      if (i === 14) continue
      const svg = vector(row)
      assert.equal(
        svg.match(/<path id="trace" d="([^"]+)"/)[1].split('M').length - 1,
        row.p[0],
      )
      let moves = 0
      trace(
        {
          moveTo() {
            moves++
          },
          lineTo() {},
        },
        g,
        0,
        1,
      )
      assert.equal(moves, row.p[0])
    }
  }
})
test('缓存不混用不同形状、相位与采样精度', () => {
  const row = preset(0)
  const g = geometry(row)
  assert.equal(geometry({ ...row, speed: 2 }), g)
  assert.notEqual(geometry(row, 0.1), g)
  assert.notEqual(geometry(row, 0, 40), g)
  row.p[1]++
  assert.notEqual(geometry(row), g)
})
