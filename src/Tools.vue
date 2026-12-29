<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { X, Trash2, Copy, Download, BookmarkPlus } from '@lucide/vue'
import {
  modal,
  code,
  view,
  art,
  library,
  ready,
  restore,
  saveLibrary,
  notice,
  tell,
  title,
  navigate,
  time,
  compare,
} from './studio'
import {
  kinds,
  formulas,
  parameters,
  familyNotes,
  fact,
} from './catalog'
import { geometry } from './engine'
import { decode } from './recipe'
import { output, type Format, mime, videoExt } from './export'
import { thumb } from './thumb'
const dialog = ref<HTMLDialogElement>(),
  name = ref(title.value),
  input = ref(''),
  confirmId = ref(''),
  busy = ref(false),
  percent = ref(0)
const local = location.protocol === 'file:'
const share = local
  ? code.value
  : location.href.split('#')[0] + '#' + code.value
const intro = computed(() => fact(geometry(art.value)))
const items = computed(() =>
  modal.value === '收藏'
    ? library.value.map((x) => {
        const s = decode(x.code).artwork
        return { ...x, url: thumb(s), kind: kinds[s.k] }
      })
    : [],
)
const ctrl = new AbortController()
onMounted(() => {
  notice.value = ''
  dialog.value!.showModal()
})
onUnmounted(() => {
  ctrl.abort()
  notice.value = ''
})
function close() {
  modal.value = ''
}
async function save() {
  if (!name.value.trim()) {
    tell('请填写作品名称')
    return
  }
  const saved = await saveLibrary([
    { id: Date.now().toString(), name: name.value.trim(), code: code.value },
    ...library.value,
  ])
  if (saved) tell('已加入本地收藏')
}
async function copy() {
  try {
    await navigator.clipboard.writeText(share)
    tell(local ? '已复制参数码' : '已复制作品链接')
  } catch {
    const field = dialog.value!.querySelector('textarea')!
    field.focus()
    field.select()
    tell('已选中，请手动复制')
  }
}
async function run(f: Format) {
  busy.value = true
  percent.value = 0
  try {
    await output(
      f,
      art.value,
      view.value,
      time.value,
      ctrl.signal,
      (p) => (percent.value = p),
    )
    tell('文件已生成')
  } catch {
    if (!ctrl.signal.aborted) tell('导出失败，请尝试其他格式')
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <dialog
    id="info"
    ref="dialog"
    @cancel.prevent="close"
    @click.self="close"
    :aria-label="modal"
  >
    <div class="dialogbody">
      <div class="overline">
        {{
          modal === '原理'
            ? 'CURVE NOTES'
            : modal === '收藏'
              ? 'MY COLLECTION'
              : 'EXPORT'
        }}<button class="iconbtn" aria-label="关闭" @click="close">
          <X />
        </button>
      </div>
      <template v-if="modal === '原理'">
        <h2>{{ kinds[art.k] }}</h2>
        <p>{{ familyNotes[art.k] }}</p>
        <div class="equation">
          <div v-for="line of formulas[art.k]" :key="line">{{ line }}</div>
        </div>
        <p>
          {{
            parameters(art)
              .map(
                ([label, x, , , unit], i) =>
                  label + ' ' + x + ' = ' + art.p[i] + (unit || ''),
              )
              .join('，')
          }}。{{ intro }}。
        </p>
        <div class="howto">
          <strong>叠印方法</strong>
          <p>
            复制 {{ art.art[0] }} 层，末层为原图的
            {{ Math.round(100 - art.art[1] * 100) }}%，总转角
            {{ art.art[2] }}°。
          </p>
        </div>
        <button class="solid" @click="navigate(1)">在绘图台试一试</button>
      </template>
      <template v-else-if="modal === '收藏'">
        <h2>我的收藏</h2>
        <form class="field" @submit.prevent="save">
          <input
            aria-label="作品名称"
            placeholder="作品名称"
            maxlength="32"
            v-model="name"
          /><button :disabled="!ready" class="solid" type="submit">
            <BookmarkPlus />收藏当前
          </button>
        </form>
        <p class="notes">
          收藏保存在当前浏览器。换设备前可在导出面板复制参数码。
        </p>
        <div class="saved" v-for="item in items" :key="item.id">
          <button class="entry" @click="restore(item.code)">
            <img :src="item.url" alt="" /><span
              >{{ item.name }}<small>{{ item.kind }}</small></span
            >
          </button>
          <button
            v-if="confirmId === item.id"
            @click="saveLibrary(library.filter((x) => x.id !== item.id))"
          >
            确认删除
          </button>
          <button
            v-else
            aria-label="删除收藏"
            class="iconbtn"
            @click="confirmId = item.id"
          >
            <Trash2 />
          </button>
        </div>
      </template>
      <template v-else>
        <h2>导出与分享</h2>
        <p v-if="compare" class="notes">
          正在对照原图，导出会使用编辑后的参数。
        </p>
        <div class="formats">
          <button :disabled="busy" @click="run('png')">
            <Download />PNG <small>2400 × 2400</small>
          </button>
          <button v-if="view !== 2" :disabled="busy" @click="run('svg')">
            <Download />SVG <small>透明矢量图</small>
          </button>
          <template v-else>
            <button :disabled="busy" @click="run('gif')">
              <Download />GIF <small>480 px · 4 秒</small>
            </button>
            <button v-if="mime" :disabled="busy" @click="run('video')">
              <Download />{{ videoExt.toUpperCase() }}
              <small>960 px · 5 秒</small>
            </button>
          </template>
        </div>
        <p class="notes">
          {{
            view === 2
              ? 'PNG 保存当前帧。动画从此刻开始，请保持窗口在前台。'
              : '导出完整图案，不含辅助线。进入光影厅可导出动画。'
          }}
        </p>
        <p v-if="busy" role="status">正在生成 {{ percent }}% · 关闭可取消</p>
        <template v-else>
          <h3>{{ local ? '作品参数码' : '作品链接' }}</h3>
          <textarea
            aria-label="分享内容"
            readonly
            :value="share"
            @focus="($event.target as HTMLTextAreaElement).select()"
          ></textarea>
          <button class="solid" @click="copy">
            <Copy />{{ local ? '复制参数码' : '复制链接' }}
          </button>
          <form class="field" @submit.prevent="restore(input)">
            <input
              aria-label="导入参数码"
              placeholder="粘贴参数码或链接"
              v-model="input"
            /><button class="solid">导入</button>
          </form>
        </template>
      </template>
      <p role="status" v-if="notice" class="msg">{{ notice }}</p>
    </div>
  </dialog>
</template>
