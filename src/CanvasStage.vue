<script setup lang="ts">
import { onMounted, onUnmounted, watch, ref } from 'vue'
import {
  active as art,
  shown,
  view,
  progress,
  playing,
  time,
  modal,
  renderer,
  guide,
  compare,
} from './studio'
import { labPainter, printPainter } from './paint'
import { scene } from './motion'
import { geometry } from './engine'
const canvas = ref<HTMLCanvasElement>()
let observer: ResizeObserver,
  id = 0,
  last = 0,
  dirty = true,
  duration = 8
let kit: ReturnType<typeof scene> | undefined
let draw: (t: number) => void
function rebuild() {
  const cv = canvas.value!,
    a = shown.value,
    v = view.value
  const size = Math.max(
    1,
    Math.min(
      v === 2 ? 1550 : 1920,
      Math.round(cv.clientWidth * Math.max(1.65, devicePixelRatio)),
    ),
  )
  kit?.dispose()
  kit = undefined
  cv.width = cv.height = size
  if (v === 2) {
    kit = scene(size, a)
    const ctx = cv.getContext('2d')!
    draw = (t) => {
      renderer.value = kit!.paint(ctx, shown.value, t)
    }
  } else if (v === 1) {
    const g = geometry(a)
    duration = g.k < 2 ? Math.max(9, g.turns * 2.8) : 12
    draw = labPainter(cv, a, guide.value)
  } else {
    draw = printPainter(cv, a)
    duration = a.layers ? 8 : 4.8
  }
  dirty = false
}
function wake() {
  if (!id && !document.hidden) id = requestAnimationFrame(frame)
}
function frame(t: number) {
  id = 0
  if (!canvas.value) return
  if (dirty) rebuild()
  const dt = last ? Math.min((t - last) / 1000, 0.1) : 0,
    v = view.value
  if (playing.value && !modal.value && !compare.value) {
    if (v === 2) {
      time.value += dt * art.value.speed
      if (art.value.fx >= 5 && time.value >= art.value.motion.duration)
        time.value %= art.value.motion.duration
    } else {
      const q = progress.value + (dt * art.value.speed) / duration
      if (v === 0 && q >= 1) {
        progress.value = 1
        playing.value = false
      } else progress.value = q % 1
    }
    last = t
    wake()
  } else last = 0
  draw(v === 2 ? time.value : compare.value ? 1 : progress.value)
}
function invalidate() {
  dirty = true
  wake()
}
watch(() => {
  const { i, k, p, art, colors, layers, edits, fx, glaze } = shown.value
  return JSON.stringify([
    k,
    p,
    art,
    colors,
    layers,
    edits,
    fx,
    fx < 5 ? glaze : 0,
    fx === 7 ? [i, shown.value.motion.model, shown.value.motion.variant] : 0,
    guide.value,
  ])
}, invalidate)
watch(shown, wake)
watch([playing, progress, time, modal, compare], wake)
onMounted(() => {
  observer = new ResizeObserver(invalidate)
  observer.observe(canvas.value!)
  document.addEventListener('visibilitychange', wake)
  wake()
})
onUnmounted(() => {
  cancelAnimationFrame(id)
  kit?.dispose()
  observer.disconnect()
  document.removeEventListener('visibilitychange', wake)
})
</script>
<template>
  <canvas ref="canvas" role="img" aria-label="繁花曲线画布" />
</template>
