import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const url = process.argv[2] || pathToFileURL(resolve('dist/index.html')).href
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const errors = []
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(20000)
  const hit = (label) =>
    p.getByRole('button', { name: label, exact: true }).first().click()
  const range = (label) => p.locator('input[aria-label="' + label + '"]')
  const rendered = async () =>
    p.waitForFunction(() => {
      const c = document.querySelector('#motion')
      if (!c) return false
      const pixels = c
        .getContext('2d')
        .getImageData(0, 0, c.width, c.height).data
      let on = 0
      for (let i = 0; i < pixels.length; i += 40) if (pixels[i] > 20) on++
      return on > 150
    })
  await p.goto(url)
  await hit('三维预览')
  await rendered()
  await p.getByText('WebGL 2', { exact: true }).waitFor()
  await hit('金属')
  await p.getByLabel('三维模型').selectOption('1')
  await p.getByLabel('空间频率').selectOption('3')
  await hit('曲线原理')
  await p.getByText('p ∶ q = 4 ∶ 7').waitFor()
  await hit('关闭')
  const canvas = p.locator('#motion')
  const before = await canvas.screenshot()
  const box = await canvas.boundingBox()
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * 0.63, box.y + box.height * 0.59, {
    steps: 3,
  })
  await p.mouse.up()
  assert(!(await canvas.screenshot()).equals(before))
  await range('纵深').fill('80')
  await hit('粒子')
  await hit('流星')
  await hit('演化')
  await range('动画时间轴').fill('3')
  await range('笔尖偏距').fill('41')
  await p.getByLabel('跳到关键帧 25%').waitFor()
  await hit('下一关键帧')
  await hit('跳到关键帧 25%')
  assert.equal(await range('笔尖偏距').inputValue(), '41')
  await hit('万花镜')
  await range('镜面对数').fill('11')
  await range('周期').fill('8')
  await p.reload()
  await rendered()
  assert.equal(await range('周期').inputValue(), '8')
  assert.equal(await range('镜面对数').inputValue(), '11')
  await hit('跳到关键帧 25%')
  assert.equal(await range('笔尖偏距').inputValue(), '41')
  await hit('删除帧')
  assert.equal(await p.getByLabel('跳到关键帧 25%').count(), 0)
  await hit('三维')
  assert.equal(await range('纵深').inputValue(), '80')
  assert.equal(
    await p.getByRole('button', { name: '金属' }).getAttribute('aria-pressed'),
    'true',
  )
  await p.setViewportSize({ width: 390, height: 844 })
  await hit('动态设置')
  const frame = await canvas.boundingBox()
  const panel = await p.locator('.score').boundingBox()
  assert(frame.y + frame.height <= panel.y + 1)
  await p.getByLabel('三维模型').selectOption('2')
  await hit('关闭设置')
  await rendered()
  await p.reload()
  await p.getByText('WebGL 2', { exact: true }).waitFor({ state: 'attached' })
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : get.call(this, kind, ...args)
    }
  })
  await p.reload()
  await hit('动态设置')
  await p.getByText('Canvas 兼容模式').waitFor()
  await rendered()
  assert.deepEqual(errors, [])
  console.log('动态模式、关键帧、三维旋转、窄屏和无 WebGL 回退检查通过')
} finally {
  await browser.close()
}
