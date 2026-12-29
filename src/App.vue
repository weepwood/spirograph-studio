<script setup lang="ts">
import { watch, onMounted, onUnmounted } from 'vue'
import { BookOpen, Bookmark, Download } from '@lucide/vue'
import {
  view,
  notice,
  previewing,
  finishPreview,
  modal,
  navigate,
  undo,
  start,
  shift,
  immersive,
  playing,
  compare,
  progress,
} from './studio'
import Gallery from './Gallery.vue'
import Studio from './Studio.vue'
import Theatre from './Theatre.vue'
import Explore from './Explore.vue'
import Tools from './Tools.vue'
watch(
  view,
  (v) => {
    document.body.dataset.view = String(v)
    immersive.value = false
  },
  { immediate: true },
)
watch(immersive, (v) => document.body.classList.toggle('immersive', v))
function key(e: KeyboardEvent) {
  if (
    modal.value ||
    e.altKey ||
    /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as Element).tagName)
  )
    return
  if ((e.target as Element).tagName === 'SELECT') return
  if (e.key === 'Escape') {
    immersive.value = false
    compare.value = false
    return
  }
  if (e.metaKey || e.ctrlKey) {
    if (e.key.toLowerCase() === 'z') {
      e.preventDefault()
      undo(e.shiftKey)
    }
    if (e.key.toLowerCase() === 'y') {
      e.preventDefault()
      undo(true)
    }
    return
  }
  if (['1', '2', '3'].includes(e.key)) navigate(+e.key - 1)
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    shift(e.key === 'ArrowRight' ? 1 : -1)
  if (e.key.toLowerCase() === 'r') start(true)
  if (e.key === ' ' && (e.target as Element).tagName !== 'BUTTON') {
    e.preventDefault()
    if (progress.value === 1 && view.value !== 2) progress.value = 0
    playing.value = !playing.value
  }
}
onMounted(() => window.addEventListener('keydown', key))
onUnmounted(() => window.removeEventListener('keydown', key))
</script>
<template>
  <main class="sheet" :class="['atlas', 'lab', 'theatre'][view]">
    <header class="topbar">
      <div class="brand">
        <svg
          class="mark"
          viewBox="-22 -22 44 44"
          fill="none"
          aria-hidden="true"
        >
          <ellipse
            v-for="j in 9"
            :key="j"
            cy="-7.2"
            rx="6"
            ry="13.4"
            :transform="'rotate(' + j * 40 + ')'"
            stroke="currentColor"
            stroke-width="1.45"
          /></svg
        ><span>万花尺</span><i></i><small>繁花曲线</small>
      </div>
      <nav>
        <button
          v-for="(name, i) in ['花谱', '绘图台', '光影厅']"
          :key="name"
          :aria-current="view === i ? 'page' : undefined"
          @click="navigate(i)"
        >
          {{ name }}
        </button>
      </nav>
      <div class="actions">
        <button title="曲线原理" aria-label="曲线原理" @click="modal = '原理'">
          <BookOpen /><span>原理</span>
        </button>
        <button title="我的收藏" aria-label="我的收藏" @click="modal = '收藏'">
          <Bookmark /><span>收藏</span>
        </button>
        <button
          class="outline save"
          aria-label="导出与分享"
          title="导出与分享"
          @click="modal = '导出'"
        >
          <Download /><span>导出与分享</span>
        </button>
      </div>
    </header>
    <Gallery v-if="view === 0" /><Studio v-else-if="view === 1" /><Theatre
      v-else
    />
  </main>
  <div
    class="share-preview"
    v-if="previewing && !modal && !immersive"
    role="status"
  >
    分享预览 · 未保存<button @click="finishPreview(false)">返回草稿</button
    ><button @click="finishPreview(true)">替换草稿</button>
  </div>
  <Explore v-if="modal === '参数对照' || modal === '变奏矩阵'" /><Tools
    v-else-if="modal"
  />
  <div v-if="!modal" id="notice" role="status" :class="{ on: notice }">
    {{ notice }}
  </div>
</template>
