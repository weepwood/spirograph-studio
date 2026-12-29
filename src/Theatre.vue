<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import {
  Play,
  Pause,
  Expand,
  Shrink,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Layers,
  Orbit,
  Waves,
  Flower2,
  GalleryHorizontalEnd,
  ScatterChart,
  Box,
  Aperture,
  Spline,
  SlidersHorizontal,
  RotateCcw,
  X,
  DiamondPlus,
  Trash2,
} from '@lucide/vue'
import { glazes } from './light'
import {
  active as art,
  time,
  renderer,
  modified,
  change,
  modal,
  tour,
  immersive,
  playing,
  title,
  tell,
  nextSpeed,
  shift,
} from './studio'
import {
  digits,
  kinds,
  parameters,
  defaults,
  type Motion,
  type Keyframe,
} from './catalog'
import {
  frames,
  sample,
  setFrame,
  models,
  flows,
  effects,
  knots,
  harmonics,
} from './timeline'
import { bound } from './engine'
import Dial from './Dial.vue'
import CanvasStage from './CanvasStage.vue'
const palettes = computed<[string, string[]][]>(() => [
  ...glazes,
  ['自定', art.value.colors],
])
let timer = 0
watch([tour, playing, modal], () => {
  clearInterval(timer)
  if (tour.value && playing.value && !modal.value)
    timer = window.setInterval(() => {
      shift(1)
      playing.value = true
    }, 10000)
})
function fullscreen() {
  if (immersive.value) {
    immersive.value = false
    return
  }
  immersive.value = true
  document
    .querySelector('main')
    ?.requestFullscreen?.()
    .catch(() => {})
}
watch(immersive, (v) => {
  if (!v && document.fullscreenElement)
    document.exitFullscreen().catch(() => {})
})
function sync() {
  if (!document.fullscreenElement) immersive.value = false
}
document.addEventListener('fullscreenchange', sync)
onUnmounted(() => {
  clearInterval(timer)
  document.removeEventListener('fullscreenchange', sync)
})
function toggleTour() {
  tour.value = !tour.value
  if (tour.value) {
    playing.value = true
    tell('每 10 秒换一幅，退出巡展后回到原作')
  }
}

const m = computed(() => art.value.motion)
const editing = computed(() => art.value.fx === 5 || art.value.fx === 6)
const space = computed(() => art.value.fx === 7)
const loop = computed(() => art.value.fx >= 5)
const controls = ref(false)
const keys = computed(() => frames(art.value))
const span = computed(() =>
  loop.value ? m.value.duration : Math.max(30, 30 * Math.ceil(time.value / 30)),
)
const fraction = computed(() => Math.min(1, time.value / span.value))
const pos = computed(() => Math.round(fraction.value * 100) % 100)
const values = computed(() =>
  sample(keys.value, fraction.value).map(Math.round),
)
const field = computed(() => parameters(art.value)[2])
const onKey = computed(() => keys.value.some((k) => k[0] === pos.value))
function update(part: Partial<Motion>, key = '') {
  change({ motion: { ...m.value, ...part } }, key)
}
function selectEffect(fx: number) {
  if (fx === art.value.fx) return
  change({ fx })
  time.value = 0
}
function seek(t: number) {
  playing.value = false
  time.value = t
}
function goTo(k: number) {
  seek((k / 100) * m.value.duration)
}
function frameEdit(i: number, v = 0) {
  const point: Keyframe = [pos.value, values.value[0], values.value[1]]
  if (i) point[i] = v
  const frames = setFrame(keys.value, point)
  if (frames === keys.value) {
    tell('最多可保留 10 个关键帧')
    return
  }
  goTo(point[0])
  update({ keys: frames }, i ? 'frame' + point[0] + '-' + i : '')
}
function remove() {
  if (!pos.value || keys.value.length <= 2) return
  update({ keys: keys.value.filter((k) => k[0] !== pos.value) })
}
function wrapAngle(x: number) {
  return ((((Math.round(x) + 180) % 360) + 360) % 360) - 180
}
function toggleSpin() {
  // Retain the current view when switching the automatic orbit on or off.
  const delta = 360 * fraction.value * (m.value.spin ? 1 : -1)
  update({ spin: !m.value.spin, yaw: wrapAngle(m.value.yaw + delta) })
}
function reset() {
  if (space.value) {
    const { pitch, yaw, zoom } = defaults()
    seek(0)
    update({ pitch, yaw, zoom })
  } else {
    update({ keys: [] })
    seek(0)
  }
}
function duration(v: number) {
  const pct = fraction.value
  update({ duration: v }, 'duration')
  time.value = pct * v
}
let drag: { x: number; y: number; yaw: number; pitch: number } | undefined
function grab(e: PointerEvent) {
  if (!space.value || e.button !== 0) return
  const el = e.currentTarget as HTMLElement
  playing.value = false
  el.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, yaw: m.value.yaw, pitch: m.value.pitch }
}
function move(e: PointerEvent) {
  if (
    !drag ||
    !space.value ||
    !(e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)
  )
    return
  const x = Math.round(drag.yaw + (e.clientX - drag.x) * 0.6)
  const y = Math.round(drag.pitch + (e.clientY - drag.y) * 0.6)
  update({ yaw: wrapAngle(x), pitch: bound(y, -89, 89) }, 'camera')
}
function wheel(e: WheelEvent) {
  if (!space.value) return
  e.preventDefault()
  update(
    { zoom: bound(m.value.zoom - Math.sign(e.deltaY) * 5, 50, 180) },
    'zoom',
  )
}
function slideMotion() {
  const k = keys.value.find((f) => f[0] > pos.value)
  goTo(k ? k[0] : 0)
}
const notes = [
  '光点沿花瓣的轨迹依次掠过。',
  '两层光纹反向旋转，交点随之移动。',
  '多支画笔带着逐渐消散的光尾。',
  '改变相位，让同一条轨迹呈现不同姿态。',
  '从花心舒展，再缓缓收拢。',
]
watch(
  () => art.value.fx,
  () => {
    if (loop.value) time.value %= m.value.duration
  },
)
watch(
  () => m.value.duration,
  (v) => {
    if (loop.value && time.value > v) time.value %= v
  },
)
watch(immersive, () => (controls.value = false))
</script>
<template>
  <div class="screen" :class="{ adjusting: controls }">
    <div
      class="screen-plate"
      :class="{ orbiting: space }"
      @pointerdown="grab"
      @pointermove="move"
      @lostpointercapture="drag = undefined"
      @wheel="wheel"
      @dblclick="space && reset()"
    >
      <CanvasStage id="motion" />
    </div>
    <div class="filmname">
      <div class="index">
        {{ modified ? 'STUDY' : 'FIG. ' + digits(art.i + 1) }} /
        {{ space && m.model ? models[m.model] : kinds[art.k] }}
      </div>
      <h1>{{ title }}</h1>
      <div>
        <button class="iconbtn" aria-label="上一幅" @click="shift(-1)">
          <ArrowLeft /></button
        ><button class="iconbtn" aria-label="下一幅" @click="shift(1)">
          <ArrowRight />
        </button>
      </div>
    </div>
    <div class="palettes">
      <div class="pal-title">
        配色 <span>{{ palettes[art.glaze][0] }}</span>
      </div>
      <div class="wells">
        <button
          v-for="([name, colors], i) in palettes"
          :key="name"
          :title="name"
          :aria-label="name"
          :aria-pressed="art.glaze === i"
          @click="change({ glaze: i })"
        >
          <i
            :style="{
              background: 'linear-gradient(135deg,' + colors.join(',') + ')',
            }"
          ></i>
        </button>
      </div>
    </div>
    <aside class="score" :class="{ opened: controls }" :inert="immersive">
      <div class="score-title">
        <strong>{{ effects[art.fx] }}</strong><span>{{ renderer }}</span
        ><button
          class="mobile-toggle"
          aria-label="关闭设置"
          @click="controls = false"
        >
          <X />
        </button>
      </div>
      <template v-if="space">
        <select
          aria-label="三维模型"
          :value="m.model"
          @change="
            update({ model: +($event.target as HTMLSelectElement).value })
          "
        >
          <option v-for="(name, i) in models" :value="i" :key="name">
            {{ name }}
          </option>
        </select>
        <select
          v-if="m.model"
          aria-label="空间频率"
          :value="m.variant"
          @change="
            update({ variant: +($event.target as HTMLSelectElement).value })
          "
        >
          <option :value="-1">频率随花谱切换</option>
          <option
            v-for="(f, i) in m.model === 1 ? knots : harmonics"
            :key="i"
            :value="i"
          >
            {{ m.model === 1 ? '绕行比' : '三轴频率' }}　{{ f.join(' ∶ ') }}
          </option>
        </select>
        <div
          class="pair"
          v-if="renderer === 'WebGL 2'"
          role="group"
          aria-label="表面材质"
        >
          <button
            v-for="(name, i) of ['珠光', '金属', '霓虹']"
            :key="name"
            :aria-pressed="m.finish === i"
            @click="update({ finish: i })"
          >
            {{ name }}
          </button>
        </div>
        <Dial
          label="纵深"
          :value="m.depth"
          @input="update({ depth: $event }, 'depth')"
        />
        <Dial
          label="管径"
          :min="5"
          :value="m.thickness"
          @input="update({ thickness: $event }, 'thickness')"
        />
        <Dial
          label="缩放"
          :min="50"
          :max="180"
          :value="m.zoom"
          @input="update({ zoom: $event }, 'zoom')"
        />
        <div class="pair">
          <button :aria-pressed="m.spin" @click="toggleSpin">自动旋转</button
          ><button @click="reset">重置视角</button>
        </div>
        <p>拖动暂停并旋转 · 双击复位</p>
      </template>
      <template v-else-if="editing">
        <Dial
          v-if="art.fx === 6"
          label="镜面对数"
          :min="3"
          :max="16"
          unit=""
          :value="m.mirrors"
          @input="update({ mirrors: $event }, 'mirrors')"
        />
        <Dial
          :label="field[0]"
          :unit="field[4] || ''"
          :min="field[2]"
          :max="field[3]"
          :value="values[0]"
          @input="frameEdit(1, $event)"
        />
        <Dial
          label="叠印转角"
          unit="°"
          :min="-90"
          :max="90"
          :value="values[1]"
          @input="frameEdit(2, $event)"
        />
        <div class="pair">
          <button v-if="!onKey || playing" @click="frameEdit(0)">
            <DiamondPlus />加关键帧</button
          ><button v-else :disabled="!pos || keys.length <= 2" @click="remove">
            <Trash2 />删除帧</button
          ><button @click="slideMotion">下一关键帧</button>
        </div>
        <div class="score-info">
          <span>{{ keys.length }} / 10 关键帧</span
          ><button @click="reset">恢复默认</button>
        </div>
        <p>拖动时间轴，调参即可记录关键帧。</p>
      </template>
      <template v-else
        ><p>{{ notes[art.fx] }}</p>
        <button class="try-space" @click="selectEffect(7)">
          <Box />探索三维曲线
        </button></template
      >
      <Dial
        v-if="loop"
        label="周期"
        :min="4"
        :max="24"
        :value="m.duration"
        unit=" 秒"
        @input="duration"
      />
      <template v-if="art.particles">
        <div class="pair flows">
          <button
            v-for="(label, i) in flows"
            :key="label"
            :aria-pressed="m.flow === i"
            @click="update({ flow: i })"
          >
            {{ label }}
          </button>
        </div>
        <Dial
          label="粒子密度"
          :min="10"
          :value="m.density"
          @input="update({ density: $event }, 'density')"
        />
      </template>
    </aside>
  </div>
  <div class="console">
    <div class="effects">
      <button
        v-for="(label, i) in effects"
        :key="label"
        :aria-pressed="art.fx === i"
        @click="selectEffect(i)"
      >
        <component
          :is="
            [Sparkles, Layers, Orbit, Waves, Flower2, Spline, Aperture, Box][i]
          "
        />{{ label }}
      </button>
    </div>
    <div class="filmbar">
      <div class="filmplay">
        <button
          class="iconbtn"
          :aria-label="playing ? '暂停动画' : '播放动画'"
          @click="playing = !playing"
        >
          <component :is="playing ? Pause : Play" fill="currentColor" />
        </button>
        <button title="回到起点" aria-label="回到起点" @click="seek(0)">
          <RotateCcw />
        </button>
        <button data-act="lightspeed" title="切换动画速度" @click="nextSpeed">
          {{ art.speed }}×
        </button>
      </div>
      <div class="track">
        <input
          type="range"
          aria-label="动画时间轴"
          min="0"
          :max="span"
          step="0.01"
          :value="time"
          @input="seek(($event.target as HTMLInputElement).valueAsNumber)"
          :style="{ '--done': 100 * fraction + '%' }"
        />
        <template v-if="editing"
          ><button
            v-for="k of keys"
            :key="k[0]"
            :aria-label="'跳到关键帧 ' + k[0] + '%'"
            :title="k[0] + '%'"
            :aria-pressed="pos === k[0]"
            :style="{ left: k[0] + '%' }"
            @click="goTo(k[0])"
          ></button
        ></template>
      </div>
      <output
        >{{ time.toFixed(1) }}s <i>/ {{ span }}s</i></output
      >
      <div class="filmextras">
        <button
          class="mobile-toggle"
          :aria-pressed="controls"
          aria-label="动态设置"
          @click="controls = !controls"
        >
          <SlidersHorizontal />
        </button>
        <button
          title="粒子"
          aria-label="粒子"
          :aria-pressed="art.particles"
          @click="change({ particles: !art.particles })"
        >
          <ScatterChart /><span>粒子</span>
        </button>
        <button
          title="每 10 秒换一幅"
          aria-label="自动巡展"
          :aria-pressed="tour"
          @click="toggleTour"
        >
          <GalleryHorizontalEnd /><span>巡展</span>
        </button>
        <button
          class="expand"
          :title="immersive ? '退出沉浸' : '沉浸模式'"
          :aria-label="immersive ? '退出沉浸' : '沉浸模式'"
          @click="fullscreen"
        >
          <component :is="immersive ? Shrink : Expand" />
        </button>
      </div>
    </div>
  </div>
</template>
