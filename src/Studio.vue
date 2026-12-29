<script setup lang="ts">
import { computed, ref, watch, onUnmounted } from 'vue'
import {
  RotateCcw,
  Play,
  Pause,
  Undo2,
  Redo2,
  Dices,
  Sparkles,
  Columns2,
} from '@lucide/vue'
import {
  art,
  modal,
  pendingPen,
  commit,
  shown,
  compare,
  source,
  guide,
  past,
  future,
  undo,
  choose,
  navigate,
  param,
  newKind,
  change,
  nextSpeed,
  randomize,
  progress,
  playing,
  start,
  title,
} from './studio'
import {
  type Layer,
  parameters,
  divisor,
  kinds,
  familyNotes,
  catalog,
  fact,
} from './catalog'
import { geometry, bound } from './engine'
import CanvasStage from './CanvasStage.vue'
import Slider from './Slider.vue'
const tab = ref(0)
const layer = ref(-1)
const currentLayer = computed<Layer>(
  () => art.value.edits[layer.value] ?? [0, 100, ''],
)
watch(
  () => art.value.art[0],
  (n) => {
    if (layer.value >= n) layer.value = -1
  },
)
function editLayer(i: number, v: number | string) {
  const edits = { ...art.value.edits }
  const row: Layer = [...currentLayer.value]
  row[i] = v
  if (i < 0 || (!row[0] && row[1] === 100 && !row[2])) delete edits[layer.value]
  else edits[layer.value] = row
  change({ edits, layers: true }, 'individual' + layer.value + '-' + i)
}
const note = computed(() => fact(geometry(shown.value)))
const paintParams: [string, number, number, string, number, number][] = [
  ['层数', 2, 32, '', 1, 1],
  ['末层大小', 20, 100, '%', 1, 100],
  ['总转角', -90, 90, '°', 1, 1],
  ['线宽', 0.5, 9, '', 0.05, 1],
  ['不透明度', 5, 100, '%', 1, 100],
]
function style(i: number, v: number) {
  const a = [...art.value.art]
  a[i] = i === 1 ? (100 - v) / 100 : i === 4 ? v / 100 : v
  change({ art: a, ...(i < 3 ? { layers: true } : {}) }, 'style' + i)
}
function color(i: number, c: string) {
  const colors = [...art.value.colors]
  colors[i] = c
  change({ colors }, 'color' + i)
}
function togglePlay() {
  compare.value = false
  playing.value = !playing.value
}
function seek(event: Event) {
  compare.value = false
  playing.value = false
  progress.value = (event.target as HTMLInputElement).valueAsNumber / 1000
}

// The canvas rotates both rolling curves by −π/2. Use its CSS size for hit testing.
const pen = computed(() => {
  const a = shown.value,
    g = geometry(a)
  const [x, y, mx, my] = g.point(progress.value)
  const span = Math.max(g.span, a.k === 0 ? a.p[0] : a.p[0] + 2 * a.p[1])
  const scale = (0.457 * g.span) / span
  return {
    x: y * scale,
    y: -x * scale,
    mx: my * scale,
    my: -mx * scale,
    unit: 0.457 / span,
  }
})
let drag:
  | {
      id: number
      x: number
      y: number
      unit: number
      original: typeof art.value
    }
  | undefined
function grab(e: PointerEvent) {
  if (e.button !== 0 || drag) return
  playing.value = false
  const target = e.currentTarget as HTMLElement
  const box = target
    .parentElement!.querySelector('canvas')!
    .getBoundingClientRect()
  const { x, y, mx, my, unit } = pen.value
  drag = {
    id: e.pointerId,
    x: e.clientX + (mx - x) * box.width,
    y: e.clientY + (my - y) * box.height,
    unit: unit * box.width,
    original: art.value,
  }
  target.setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  if (!drag || drag.id !== e.pointerId || art.value !== drag.original) return
  const d = bound(
    Math.round(Math.hypot(e.clientX - drag.x, e.clientY - drag.y) / drag.unit),
    1,
    140,
  )
  pendingPen.value = { ...art.value, p: [art.value.p[0], art.value.p[1], d] }
}
function drop(save: boolean) {
  if (save && pendingPen.value && art.value === drag?.original)
    commit(pendingPen.value)
  pendingPen.value = undefined
  drag = undefined
}
onUnmounted(() => drop(false))
</script>
<template>
  <div class="bench">
    <section class="plot">
      <div class="plot-title">
        <div>
          <b id="diagram-name"
            >{{ compare ? '原图 · ' + source.name : title }} /
            {{ kinds[art.k] }}</b
          ><span id="fact">{{ note }}</span>
        </div>
        <button
          class="switch"
          role="switch"
          :aria-checked="guide"
          @click="guide = !guide"
        >
          辅助线<i></i>
        </button>
      </div>
      <div class="mechanism">
        <CanvasStage id="roller" /><span
          v-if="guide && !compare && art.k < 2"
          class="pen-handle"
          title="拖动笔尖调整偏距"
          :style="{
            left: `calc(50% + ${pen.x} * min(99cqw,99cqh))`,
            top: `calc(50% + ${pen.y} * min(99cqw,99cqh))`,
          }"
          @pointerdown="grab"
          @pointermove="move"
          @pointerup="drop(true)"
          @lostpointercapture="drop(false)"
          @pointercancel="drop(false)"
        ></span>
      </div>
      <div class="transport">
        <button
          class="iconbtn"
          title="从头绘制"
          aria-label="从头绘制"
          @click="start(true)"
        >
          <RotateCcw />
        </button>
        <button
          class="iconbtn labplay"
          :aria-label="playing ? '暂停' : '播放'"
          @click="togglePlay"
        >
          <component :is="playing ? Pause : Play" fill="currentColor" />
        </button>
        <input
          type="range"
          id="timeline"
          aria-label="绘制进度"
          min="0"
          max="1000"
          :style="{ '--fill': progress * 100 + '%' }"
          :value="Math.round(progress * 1000)"
          @input="seek"
        />
        <output for="timeline">{{ Math.round(progress * 100) }}%</output
        ><button class="rate" title="切换速度" @click="nextSpeed">
          {{ art.speed }}×
        </button>
      </div>
    </section>
    <aside class="settings">
      <div class="param-title">
        <div class="discover">
          <button @click="modal = '参数对照'">参数对照</button
          ><button @click="modal = '变奏矩阵'">变奏矩阵</button>
        </div>
        <div class="history">
          <button
            aria-label="撤销"
            title="撤销"
            :disabled="!past.length"
            @click="undo()"
          >
            <Undo2 />
          </button>
          <button
            aria-label="重做"
            title="重做"
            :disabled="!future.length"
            @click="undo(true)"
          >
            <Redo2 />
          </button>
          <button @click="choose(art.i)"><RotateCcw />重置</button>
        </div>
      </div>
      <div class="tabs">
        <button
          v-for="(t, i) in ['形状', '笔触', '图层']"
          :aria-pressed="tab === i"
          :key="t"
          @click="tab = i"
        >
          {{ t }}
        </button>
      </div>
      <div class="tuning">
        <template v-if="tab === 0">
          <div class="families">
            <button
              v-for="(name, k) in kinds"
              :key="k"
              :aria-pressed="art.k === k"
              @click="newKind(k)"
            >
              {{ name }}
            </button>
          </div>
          <div id="knobs">
            <Slider
              v-for="([label, symbol, min, max, unit], i) in parameters(art)"
              :key="label"
              :label="label"
              :symbol="symbol"
              :min="min / divisor(art, i)"
              :max="max / divisor(art, i)"
              :step="1 / divisor(art, i)"
              :unit="unit"
              :value="(pendingPen ?? art).p[i] / divisor(art, i)"
              @change="param(i, $event * divisor(art, i))"
            />
          </div>
          <p class="lab-note">
            {{ familyNotes[art.k]
            }}{{ art.k < 2 && guide ? '拖动橙色笔尖可调笔距。' : '' }}
          </p>
        </template>
        <template v-else>
          <template v-if="tab === 1">
            <div class="tabs inks">
              <button
                v-for="(x, i) in ['径向渐变', '线性渐变', '单色']"
                :key="x"
                :aria-pressed="art.art[5] === i"
                @click="style(5, i)"
              >
                {{ x }}
              </button>
            </div>
            <div class="inkrow">
              <label
                v-for="(c, i) in art.colors"
                :key="i"
                :style="{ background: c }"
                v-show="art.art[5] !== 2 || i === 0"
                ><input
                  type="color"
                  :aria-label="'颜色 ' + (i + 1)"
                  :value="c"
                  @input="color(i, ($event.target as HTMLInputElement).value)"
              /></label>
            </div>
            <div class="palettemenu">
              <button
                v-for="i in [1, 2, 3, 4, 6, 12]"
                :key="i"
                :title="catalog[i - 1].name"
                :aria-label="'套用' + catalog[i - 1].name + '配色'"
                :style="{
                  background:
                    'linear-gradient(110deg,' +
                    catalog[i - 1].colors.join(',') +
                    ')',
                }"
                @click="change({ colors: [...catalog[i - 1].colors] })"
              ></button>
            </div>
          </template>
          <select
            v-if="tab === 2"
            class="picklayer"
            aria-label="编辑图层"
            v-model.number="layer"
          >
            <option :value="-1">全部图层</option>
            <option v-for="i in art.art[0]" :value="i - 1" :key="i">
              第 {{ i }} 层 {{ art.edits[i - 1] ? '· 已调整' : '' }}
            </option>
          </select>
          <template v-if="tab === 2 && layer >= 0">
            <div id="knobs">
              <Slider
                label="单层偏转"
                unit="°"
                :min="-180"
                :max="180"
                :value="currentLayer[0]"
                @change="editLayer(0, $event)"
              />
              <Slider
                label="相对透明度"
                unit="%"
                :min="5"
                :max="100"
                :value="currentLayer[1]"
                @change="editLayer(1, $event)"
              />
              <div class="layerrow">
                单层颜色<input
                  type="color"
                  aria-label="单层颜色"
                  :value="currentLayer[2] || art.colors[0]"
                  @input="
                    editLayer(2, ($event.target as HTMLInputElement).value)
                  "
                /><button @click="editLayer(-1, 0)">恢复本层</button>
              </div>
            </div>
            <p class="lab-note">
              颜色、角度和透明度只作用于所选层。切换到全部图层可调整整体结构。
            </p>
          </template>
          <template v-else>
            <div id="knobs">
              <template
                v-for="(
                  [label, min, max, unit, step, factor], i
                ) in paintParams"
                :key="i"
                ><Slider
                  v-if="tab === 1 ? i > 2 : i <= 2"
                  :label="label"
                  :value="
                    +((i === 1 ? 1 - art.art[i] : art.art[i]) * factor).toFixed(
                      2,
                    )
                  "
                  :min="min"
                  :max="max"
                  :unit="unit"
                  :step="step"
                  @change="style(i, $event)"
              /></template>
            </div>
            <p class="lab-note">
              {{
                tab === 1
                  ? '点色块单独调色，或套用一组配色。在光影厅选「自定」可沿用这组颜色。'
                  : '每层从同一条曲线复制而来。改变末层大小和角度，观察花瓣之间的交叉纹理。'
              }}
            </p>
          </template></template
        >
      </div>
      <div class="render-select">
        <button
          class="compare"
          :aria-pressed="compare"
          @click="compare = !compare"
        >
          <Columns2 />{{ compare ? '回到当前' : '对照原图' }}
        </button>
        <div>
          <button
            :aria-pressed="!art.layers"
            @click="change({ layers: false })"
          >
            单线</button
          ><button :aria-pressed="art.layers" @click="change({ layers: true })">
            叠印
          </button>
        </div>
      </div>
      <div class="ctas">
        <button class="outline" @click="randomize"><Dices />随机参数</button
        ><button class="solid" @click="navigate(2)">
          <Sparkles />光影预览
        </button>
      </div>
    </aside>
  </div>
</template>
