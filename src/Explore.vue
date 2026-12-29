<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  shallowRef,
  onMounted,
  onUnmounted,
  reactive,
} from 'vue'
import { X, Play, Pause, RefreshCw, Check, ZoomIn, ZoomOut } from '@lucide/vue'
import { art, commit, modal, navigate } from './studio'
import { divisor, kinds, fact, type Art } from './catalog'
import { geometry } from './engine'
import { printPainter } from './paint'
import { alter, at, axes, neighbors, variants } from './variants'

const dialog = ref<HTMLDialogElement>()
const base = art.value
const matrix = ref(modal.value === '变奏矩阵')
const axis = ref(base.k === 8 ? 1 : base.k < 2 ? 1 : 0)
const fields = axes(base)
const field = computed(() => fields[axis.value])
const count = ref(9)
const lock = reactive({ color: true, shape: false, units: 0, density: 0 })
const candidates = shallowRef<Art[]>([])
const selected = ref(0)
const chosen = computed(() => candidates.value[selected.value])
function numbers(row: Art) {
  return row.p.map((v, i) => v / divisor(row, i))
}
const drawing = ref(false),
  expanded = ref(false)
let frame = 0,
  elapsed = 0
function stop() {
  cancelAnimationFrame(frame)
  drawing.value = false
}
function generate() {
  expanded.value = false
  stop()
  candidates.value = matrix.value
    ? variants(base, count.value, lock)
    : neighbors(base, axis.value)
  selected.value = matrix.value
    ? 0
    : Math.max(
        0,
        candidates.value.findIndex(
          (row) => at(row, axis.value) === at(base, axis.value),
        ),
      )
}
function summary(row: Art) {
  const g = geometry(row)
  return g.k < 2 ? `${g.m} 单元 · ${g.n} 圈闭合` : fact(g)
}
function change(i: number, e: Event) {
  const next = [...candidates.value]
  next[i] = alter(
    base,
    axis.value,
    (e.target as HTMLInputElement).valueAsNumber,
  )
  candidates.value = next
  selected.value = i
}
function use() {
  commit(chosen.value)
  navigate(1)
}
function painters() {
  const list = dialog.value!.querySelectorAll('canvas')
  return candidates.value.flatMap((row, i) =>
    expanded.value && i !== selected.value ? [] : [printPainter(list[i], row)],
  )
}
function sync() {
  if (drawing.value) {
    stop()
    return
  }
  const draw = painters()
  if (elapsed >= 6000) elapsed = 0
  dialog
    .value!.querySelectorAll('canvas')
    .forEach((c) => (c.style.visibility = 'visible'))
  drawing.value = true
  const begin = performance.now() - elapsed
  function tick(now: number) {
    elapsed = Math.max(0, now - begin)
    draw.forEach((fn) => fn(Math.min(1, elapsed / 6000)))
    if (elapsed < 6000) frame = requestAnimationFrame(tick)
    else drawing.value = false
  }
  frame = requestAnimationFrame(tick)
}
watch([axis, matrix, count, lock], generate, { immediate: true })
function paint() {
  stop()
  elapsed = 0
  let i = 0
  const canvases = dialog.value!.querySelectorAll('canvas')
  if (matrix.value) for (const c of canvases) c.style.visibility = 'hidden'
  function batch() {
    const end = performance.now() + 12
    do {
      const c = canvases[i]
      if (expanded.value && i !== selected.value) {
        i++
        continue
      }
      printPainter(c, candidates.value[i])(1)
      c.style.visibility = 'visible'
      i++
    } while (i < canvases.length && performance.now() < end)
    if (i < canvases.length) frame = requestAnimationFrame(batch)
  }
  frame = requestAnimationFrame(batch)
}
watch([candidates, expanded], paint, { flush: 'post' })
onMounted(() => {
  dialog.value!.showModal()
  paint()
})
onUnmounted(stop)
</script>
<template>
  <dialog
    id="explore"
    ref="dialog"
    aria-label="探索曲线"
    tabindex="-1"
    autofocus
    @cancel.prevent="modal = ''"
    @click.self="modal = ''"
  >
    <div class="explore-body">
      <header>
        <div class="switches">
          <button
            v-for="(name, i) in ['参数对照', '变奏矩阵']"
            :key="name"
            :aria-pressed="matrix === !!i"
            @click="matrix = !!i"
          >
            {{ name }}
          </button>
        </div>
        <button aria-label="关闭" class="iconbtn" @click="modal = ''">
          <X />
        </button>
      </header>
      <div class="options" v-if="matrix">
        <select aria-label="矩阵数量" v-model.number="count">
          <option v-for="n in [3, 4, 5]" :value="n * n" :key="n">
            {{ n }} × {{ n }}
          </option>
        </select>
        <label><input type="checkbox" v-model="lock.color" />锁定配色</label>
        <label><input type="checkbox" v-model="lock.shape" />锁定曲线</label>
        <select
          v-if="base.k < 2"
          v-model.number="lock.units"
          :disabled="lock.shape"
          aria-label="重复单元"
        >
          <option :value="0">相近花形</option>
          <option
            v-for="n of [5, 6, 8, 10, 12, 16, 20, 24, 32]"
            :key="n"
            :value="n"
          >
            {{ n }} 个单元
          </option>
        </select>
        <select v-model.number="lock.density" aria-label="线条疏密">
          <option :value="-1">疏朗</option>
          <option :value="0">原有疏密</option>
          <option :value="1">浓密</option>
        </select>
        <button class="small-action" @click="generate">
          <RefreshCw />换一组
        </button>
      </div>
      <div class="options" v-else>
        <select v-model.number="axis" aria-label="对照参数">
          <option
            v-for="([label, symbol, lo, hi], i) in fields"
            :key="label"
            :value="i"
            :disabled="hi - lo < 2"
          >
            {{ label }} {{ symbol }}
          </option>
        </select>
        <span
          >原值 {{ at(base, axis) / divisor(base, axis) }}{{ field[4] }}</span
        >
        <button class="small-action" @click="sync">
          <component :is="drawing ? Pause : Play" />{{
            drawing
              ? '暂停对照'
              : elapsed > 0 && elapsed < 6000
                ? '继续对照'
                : '同步绘制'
          }}
        </button>
      </div>
      <div
        class="samples"
        :class="{ matrix, expanded }"
        :style="{ '--cols': matrix ? Math.sqrt(count) : 3 }"
      >
        <div
          class="sample"
          v-for="(row, i) in candidates"
          :key="i"
          :class="{ chosen: selected === i }"
        >
          <button
            :aria-label="'选择方案 ' + (i + 1)"
            :aria-pressed="selected === i"
            @click="selected = i"
          >
            <canvas
              :width="matrix && !expanded ? 320 : 640"
              :height="matrix && !expanded ? 320 : 640"
            ></canvas>
            <span v-if="matrix">{{ numbers(row).join(' · ') }}</span>
            <template v-else
              ><b
                >{{ field[1] }} = {{ at(row, axis) / divisor(row, axis)
                }}{{ field[4] }}</b
              ><span>{{ summary(row) }}</span></template
            >
            <Check v-if="selected === i" class="checked" />
          </button>
          <input
            v-if="!matrix"
            type="range"
            :aria-label="'方案 ' + (i + 1) + ' ' + field[0]"
            :min="field[2]"
            :max="field[3]"
            :value="at(row, axis)"
            :style="{
              '--fill':
                (100 * (at(row, axis) - field[2])) / (field[3] - field[2]) +
                '%',
            }"
            @input="change(i, $event)"
          />
        </div>
      </div>
      <footer>
        <div>
          <strong>{{ kinds[base.k] }} · 方案 {{ selected + 1 }}</strong>
          <p>
            {{
              matrix
                ? (base.k < 2 ? summary(chosen) : numbers(chosen).join(' / ')) +
                  ' · ' +
                  (chosen.layers
                    ? chosen.art[0] + ' 层 · ' + chosen.art[2] + '°'
                    : '单线')
                : '拖动滑块，单独改变每幅图的' + field[0] + '。'
            }}
          </p>
        </div>
        <button
          class="enlarge"
          :aria-label="expanded ? '查看全部方案' : '放大所选方案'"
          :title="expanded ? '查看全部方案' : '放大所选方案'"
          @click="expanded = !expanded"
        >
          <component :is="expanded ? ZoomOut : ZoomIn" />
        </button>
        <button class="solid" @click="use">应用到绘图台</button>
      </footer>
    </div>
  </dialog>
</template>
<style>
#explore {
  width: min(1080px, 95vw);
  max-width: none;
  max-height: 94svh;
  border: 0;
  border-radius: 18px;
  padding: 0;
  background: var(--paper);
  color: var(--text);
  overscroll-behavior: contain;
}
#explore::backdrop {
  background: #10193280;
}
.explore-body {
  padding: 0 clamp(14px, 3vw, 36px);
}
#explore header,
#explore footer,
.options,
.options label,
.switches {
  display: flex;
  align-items: center;
  gap: 14px;
}
#explore header,
#explore footer {
  justify-content: space-between;
  position: sticky;
  z-index: 2;
  background: var(--paper);
  padding: 16px 0;
}
#explore header {
  top: 0;
  border-bottom: 1px solid var(--thin);
}
#explore footer {
  bottom: 0;
  border-top: 1px solid var(--thin);
  font-size: 14px;
}
#explore footer p {
  color: var(--muted);
  margin-top: 5px;
  font-size: 13px;
}
#stage #explore .solid {
  padding: 0 18px;
  min-height: 42px;
}
#stage .switches button {
  font-size: 18px;
  color: var(--muted);
  padding: 4px 0;
  border-bottom: 2px solid transparent;
}
#stage .switches [aria-pressed='true'] {
  font-weight: 600;
  color: var(--accent);
  border-color: currentColor;
}
.options {
  flex-wrap: wrap;
  padding: 17px 0;
  font-size: 13px;
  color: var(--muted);
}
.options label {
  gap: 4px;
  cursor: pointer;
}
.options input {
  accent-color: var(--accent);
}
.options select {
  border: 1px solid var(--stroke);
  background: transparent;
  border-radius: 7px;
  padding: 7px;
  color: var(--text);
}
#stage .options .small-action {
  margin-left: auto;
  color: var(--accent);
  height: 32px;
  font-size: 13px;
  gap: 5px;
}
.samples {
  display: grid;
  grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
  gap: 14px;
  padding-bottom: 20px;
}
.sample {
  background: #ffffff9e;
  border: 1px solid var(--thin);
  border-radius: 13px;
  position: relative;
  padding: 10px 10px 16px;
  text-align: center;
}
.sample.chosen {
  background: white;
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent);
}
#stage .sample button {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  white-space: normal;
}
.sample canvas {
  width: 100%;
  max-width: 44svh;
  aspect-ratio: 1;
}
.sample b {
  font: 600 17px var(--mono);
}
.sample span {
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
.sample .checked {
  position: absolute;
  top: 7px;
  right: 7px;
  color: var(--accent);
}
#stage .sample input {
  width: 86%;
  margin: 15px auto 0;
  display: block;
  accent-color: var(--accent);
}
.matrix .sample {
  padding: 6px 4px 10px;
}
.matrix canvas {
  max-width: 26svh;
}
@media (max-width: 680px) {
  .samples {
    gap: 6px;
  }
  .samples.matrix {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .options {
    gap: 8px;
    font-size: 12px;
  }
  .sample {
    padding: 8px 2px 10px;
    border-radius: 8px;
  }
  .sample b,
  .sample span {
    font-size: 11px;
    line-height: 1.5;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  .matrix .sample span {
    font-size: 10px;
  }
  .sample b {
    font-family: var(--sans);
  }
  #stage .sample .checked {
    width: 12px;
    height: 12px;
    right: 1px;
    top: 1px;
  }
  #stage .sample button {
    gap: 3px;
  }
  #stage #explore .solid {
    padding: 0 10px;
    font-size: 13px;
  }
  #explore footer,
  #explore footer p {
    font-size: 12px;
  }
  #stage .switches button {
    font-size: 16px;
  }
}
.samples.expanded {
  grid-template-columns: 1fr;
  justify-items: center;
}
.samples.expanded .sample:not(.chosen) {
  display: none;
}
.samples.expanded .chosen {
  width: min(100%, 56svh);
}
.samples.expanded canvas {
  max-width: 52svh;
}
#stage #explore .enlarge {
  margin-left: auto;
  min-width: 32px;
  min-height: 36px;
  color: var(--accent);
}
#stage #explore .enlarge svg {
  width: 21px;
  height: 21px;
}
@media (max-width: 400px) {
  #explore footer {
    gap: 5px;
  }
}
</style>
