import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preset } from '../src/catalog.ts'
import { encode } from '../src/recipe.ts'

const url = 'https://bloom.test/'
const html = await readFile('dist/index.html')
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  })
  const errors = []
  ctx.on('weberror', (e) => errors.push(e.error().message))
  await ctx.route(url + '**', (route) =>
    route.fulfill({ body: html, contentType: 'text/html' }),
  )
  async function page(hash = '') {
    const p = await ctx.newPage()
    p.setDefaultTimeout(20000)
    await p.goto(url + hash)
    await p.locator('.sheet canvas').first().waitFor()
    return p
  }
  const click = (p, name) =>
    p.getByRole('button', { name, exact: true }).first().click()
  const draft = (p) => p.evaluate(() => localStorage.getItem('bloom-draft-1'))
  const p = await page()
  await click(p, '绘图台')
  await p.locator('#笔尖偏距').fill('27')
  const saved = await draft(p)
  assert.ok(saved)
  const other = await page('#bad-code')
  assert.equal(await other.locator('#笔尖偏距').inputValue(), '27')
  await other.goto(url + '#' + encode(preset(1), 0))
  await click(other, '返回草稿')
  assert.equal(await draft(other), saved)
  assert.equal(await other.locator('#笔尖偏距').inputValue(), '27')
  async function collect(p, name) {
    await click(p, '我的收藏')
    await p.getByLabel('作品名称').fill(name)
    await click(p, '收藏当前')
    await p.locator('.entry').filter({ hasText: name }).waitFor()
  }
  await Promise.all([collect(p, '作品 A'), collect(other, '作品 B')])
  await other.locator('.saved').nth(1).waitFor()
  const row = other.locator('.saved').filter({ hasText: '作品 A' })
  await row.getByLabel('删除收藏').click()
  await row.getByText('确认删除').click()
  await p
    .locator('.saved')
    .filter({ hasText: '作品 A' })
    .waitFor({ state: 'detached' })
  await other.close()
  await p.reload()
  await click(p, '我的收藏')
  await p.locator('.entry').filter({ hasText: '作品 B' }).waitFor()
  assert.equal(await p.locator('.entry').count(), 1)
  await click(p, '关闭')
  await click(p, '光影厅')
  const before = await draft(p)
  await click(p, '自动巡展')
  await p.locator('.filmname h1').filter({ hasText: '碧涟' }).waitFor()
  assert.equal(await draft(p), before)
  await p.reload()
  await click(p, '绘图台')
  assert.equal(await p.locator('#笔尖偏距').inputValue(), '27')
  await click(p, '参数对照')
  await click(p, '选择方案 3')
  await click(p, '放大所选方案')
  await p.locator('.expanded canvas:visible').waitFor()
  await click(p, '应用到绘图台')
  assert.equal(await p.locator('#滚轮半径').inputValue(), '32')
  await click(p, '撤销')
  assert.equal(await p.locator('#滚轮半径').inputValue(), '30')
  await click(p, '变奏矩阵')
  await p.getByLabel('矩阵数量').selectOption({ label: '5 × 5' })
  await p.locator('.sample').nth(24).waitFor()
  assert.equal(await p.locator('.sample').count(), 25)
  await click(p, '关闭')
  const rows = Array.from({ length: 100 }, (_, i) => {
    const a = preset(0)
    a.p[2] = i + 1
    return { name: 'test-' + i, code: encode(a, 1) }
  })
  await click(p, '我的收藏')
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'favorites.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ format: 'WH1.library', rows })),
    })
  await p.locator('.saved').nth(100).waitFor()
  const painted = () =>
    p
      .locator('.saved canvas')
      .first()
      .evaluate((c) =>
        c
          .getContext('2d')
          .getImageData(0, 0, 196, 196)
          .data.some((x) => x),
      )
  for (let i = 0; i < 2; i++) {
    if (i) {
      await click(p, '关闭')
      await click(p, '我的收藏')
    }
    await p.waitForFunction(() => {
      const c = document.querySelector('.saved canvas')
      return c
        ?.getContext('2d')
        .getImageData(0, 0, 196, 196)
        .data.some((x) => x)
    })
    assert(await painted())
    assert.equal(await p.locator('.saved').count(), 101)
  }
  assert.deepEqual(errors, [])
  console.log('浏览器检查通过 · 分享、跨页收藏、巡展、对照、矩阵及百条收藏导入')
} finally {
  await browser.close()
}
