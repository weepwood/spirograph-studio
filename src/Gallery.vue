<script setup lang="ts">
import { computed, watch, ref, nextTick } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Pause,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from '@lucide/vue'
import {
  catalog,
  kinds,
  parameters,
  divisor,
  digits,
  familyNotes,
} from './catalog'
import {
  filter,
  modal,
  visible,
  source,
  modified,
  title,
  art,
  navigate,
  choose,
  shift,
  change,
  progress,
  playing,
  zoom,
} from './studio'
import CanvasStage from './CanvasStage.vue'
import { vThumb } from './thumb'
const rail = ref<HTMLElement>()
watch(
  source,
  async (s) => {
    await nextTick()
    const box = rail.value
    if (!box) return
    const item = box.querySelector(`[data-index="${s.i}"]`) as HTMLElement
    if (!item) return
    box.scrollLeft = item.offsetLeft - (box.clientWidth - item.clientWidth) / 2
  },
  { immediate: true },
)
function openSpace() {
  change({ fx: 7 })
  navigate(2)
}
function classify(e: Event) {
  filter.value = +(e.target as HTMLSelectElement).value
  if (filter.value >= 0 && source.value.k !== filter.value)
    choose(visible.value[0].i)
}
const state = computed(() =>
  playing.value ? '暂停绘制' : progress.value < 1 ? '继续绘制' : '观看绘制',
)
const x = ref(0),
  y = ref(0)
let dx = 0,
  dy = 0
function pan(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  if (!el.hasPointerCapture(e.pointerId)) return
  const max = (el.clientWidth * (zoom.value - 1)) / 2
  x.value = Math.min(max, Math.max(-max, e.clientX - dx))
  y.value = Math.min(max, Math.max(-max, e.clientY - dy))
}
watch(zoom, () => {
  x.value = 0
  y.value = 0
})
function grab(e: PointerEvent) {
  if (zoom.value <= 1) return
  dx = e.clientX - x.value
  dy = e.clientY - y.value
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function toggleDrawing() {
  if (progress.value >= 1) progress.value = 0
  playing.value = !playing.value
}
</script>
<template>
  <div class="hero">
    <figure class="plate">
      <div
        class="artframe"
        :class="{ drag: zoom > 1 }"
        @pointerdown="grab"
        @pointermove="pan"
      >
        <CanvasStage
          id="flower"
          :style="{
            transform: 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')',
          }"
        />
      </div>
      <div class="stamp">
        <button :aria-pressed="!art.layers" @click="change({ layers: false })">
          单线</button
        ><button :aria-pressed="art.layers" @click="change({ layers: true })">
          叠印
        </button>
      </div>
      <button
        class="zoom iconbtn"
        :aria-label="zoom > 1 ? '恢复大小' : '放大查看'"
        :title="zoom > 1 ? '恢复大小' : '放大后可拖动'"
        @click="zoom = zoom > 1 ? 1 : 2.1"
      >
        <ZoomIn v-if="zoom === 1" /><ZoomOut v-else />
      </button>
    </figure>
    <article class="story">
      <div class="numbering">
        <span>{{
          modified ? 'STUDY' : 'FIG. ' + digits(art.i + 1)
        }}</span><i></i>{{ kinds[art.k]
        }}<select
          class="classify"
          aria-label="花谱分类"
          :value="filter"
          @change="classify"
        >
          <option :value="-1">全部花谱</option>
          <option v-for="(k, j) in kinds" :value="j" :key="k">{{ k }}</option>
        </select>
      </div>
      <h1>
        {{ title }}<em>{{ modified ? 'Étude' : source.en }}</em>
      </h1>
      <p class="intro">{{ modified ? familyNotes[art.k] : source.desc }}</p>
      <dl>
        <div
          v-for="([label, symbol, , , unit], i) in parameters(art)"
          :key="label"
        >
          <dt>
            {{ label }} <i>{{ symbol }}</i>
          </dt>
          <dd :class="{ decimal: divisor(art, i) > 1 }">
            {{ art.p[i] / divisor(art, i) }}{{ unit }}
          </dd>
        </div>
      </dl>
      <div class="ctas">
        <button class="solid" @click="toggleDrawing">
          <component :is="playing ? Pause : Play" fill="currentColor" />{{
            state
          }}</button
        ><button class="outline" @click="navigate(1)">
          <SlidersHorizontal />调整参数
        </button>
      </div>
      <div class="discover">
        <button @click="modal = '参数对照'">参数对照</button
        ><button @click="modal = '变奏矩阵'">变奏矩阵</button
        ><button @click="openSpace">三维预览</button>
      </div>
    </article>
  </div>
  <div class="shelf">
    <button
      class="iconbtn step"
      :disabled="visible.length === 1"
      aria-label="上一幅"
      @click="shift(-1)"
    >
      <ArrowLeft />
    </button>
    <div
      ref="rail"
      :class="{ filtered: filter >= 0 }"
      class="library"
      aria-label="选择花谱"
    >
      <button
        class="tile"
        v-for="{ i } in visible"
        :data-index="i"
        :key="i"
        :aria-pressed="!modified && art.i === i"
        :title="catalog[i].name + ' · ' + kinds[catalog[i].k]"
        @click="choose(i)"
      >
        <canvas v-thumb="i" width="196" height="196" aria-hidden="true"></canvas
        ><span>{{ catalog[i].name }}</span>
      </button>
    </div>
    <button
      class="iconbtn step"
      :disabled="visible.length === 1"
      aria-label="下一幅"
      @click="shift(1)"
    >
      <ArrowRight />
    </button>
  </div>
</template>
