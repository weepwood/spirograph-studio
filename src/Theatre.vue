<script setup lang="ts">
import { computed, watch, onUnmounted } from 'vue'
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
} from '@lucide/vue'
import { glazes } from './light'
import {
  active as art,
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
import { digits, kinds } from './catalog'
import CanvasStage from './CanvasStage.vue'
const palettes = computed<[string, string[]][]>(() => [
  ...glazes,
  ['自定', art.value.colors],
])
const effects = ['流光', '叠影', '拖尾', '相位', '绽放']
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
</script>
<template>
  <div class="screen">
    <div class="screen-plate"><CanvasStage id="motion" /></div>
    <div class="filmname">
      <div class="index">
        {{ modified ? 'STUDY' : 'FIG. ' + digits(art.i + 1) }} /
        {{ kinds[art.k] }}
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
  </div>
  <div class="filmbar">
    <div class="filmplay">
      <button
        class="iconbtn"
        :aria-label="playing ? '暂停动画' : '播放动画'"
        @click="playing = !playing"
      >
        <component :is="playing ? Pause : Play" fill="currentColor" /></button
      ><button data-act="lightspeed" title="切换动画速度" @click="nextSpeed">
        {{ art.speed }}×
      </button>
    </div>
    <div class="effects">
      <button
        v-for="(fx, i) in effects"
        :key="fx"
        :aria-pressed="art.fx === i"
        @click="change({ fx: i })"
      >
        <component :is="[Sparkles, Layers, Orbit, Waves, Flower2][i]" />{{ fx }}
      </button>
    </div>
    <div class="filmextras">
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
</template>
