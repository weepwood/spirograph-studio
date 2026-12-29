import test from 'node:test'
import assert from 'node:assert/strict'
import { preset, catalog, parameters } from '../src/catalog.ts'
import { encode, decode } from '../src/recipe.ts'
import { frames, cycle, sample, setFrame } from '../src/timeline.ts'
import { paths3D, tubes } from '../src/space.ts'

globalThis.Path2D = class {
  moveTo() {}
  lineTo() {}
  closePath() {}
}
test('逐帧采样落在合法范围，首尾一致，插入和替换不改变原作', () => {
  for (const { i } of catalog) {
    const a = preset(i),
      before = encode(a, 2)
    const ks = frames(a)
    assert.deepEqual(sample(ks, 0), sample(ks, 1))
    assert.deepEqual(sample(ks, 0.5), ks[1].slice(1))
    const [, , min, max] = parameters(a)[2]
    for (let j = 0; j <= 240; j++) {
      const [v, w] = sample(ks, j / 240)
      assert(v >= min && v <= max && w >= -90 && w <= 90)
    }
    const keys = setFrame(ks, [25, max, -70])
    assert.deepEqual(sample(keys, 0.25), [max, -70])
    assert.equal(setFrame(keys, [25, min, 20]).length, 3)
    assert.equal(encode(a, 2), before)
  }
  assert.equal(cycle(12, 12), 0)
  assert.equal(cycle(27, 12), 0.25)
})
test('兼容旧参数码，拒绝越界相机与无效关键帧', () => {
  const a = preset(0)
  const legacy = [
    2,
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
  ]
  assert.deepEqual(decode('WH1.' + btoa(JSON.stringify(legacy))).artwork, a)
  a.motion.keys = frames(a)
  for (const fx of [5, 6, 7]) {
    a.fx = fx
    assert.deepEqual(decode(encode(a, 2)).artwork, a)
    assert.equal(encode(decode(encode(a, 2)).artwork, 2), encode(a, 2))
  }
  for (const invalid of [
    { duration: 0 },
    { variant: 9 },
    {
      keys: [
        [0, 80, 0],
        [0, 20, 0],
      ],
    },
    {
      keys: [
        [0, 1, 0],
        [50, 888, 0],
      ],
    },
    { zoom: 900 },
    { pitch: 90 },
    { density: 1e8 },
    { mirrors: 2 },
    { spin: 1 },
  ]) {
    assert.throws(() =>
      decode(encode({ ...a, motion: { ...a.motion, ...invalid } }, 2)),
    )
  }
})
test('立体花谱保留独立笔画，三维管网闭合且索引合法', () => {
  for (const { i, k } of catalog) {
    const a = preset(i),
      paths = paths3D(a)
    assert.equal(paths.length, k >= 7 ? a.p[0] : 1)
    assert(paths.every((path) => path.every((x) => x.every(Number.isFinite))))
  }
  const a = preset(0)
  for (let model = 0; model < 3; model++) {
    a.motion.model = model
    for (let variant = 0; variant < (model ? 5 : 1); variant++) {
      a.motion.variant = variant
      const paths = paths3D(a)
      const { vertices, indices } = tubes(paths)
      assert(vertices.every(Number.isFinite))
      assert(indices.every((i) => i < vertices.length / 7))
      assert(indices.length > 36000)
      for (let j = 0; j < 12; j++)
        for (let k = 0; k < 6; k++) {
          assert(
            Math.abs(
              vertices[j * 7 + k] - vertices[vertices.length - 84 + j * 7 + k],
            ) < 1e-6,
          )
        }
    }
  }
})
