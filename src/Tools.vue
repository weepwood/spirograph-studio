<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { X, Trash2, Copy, Download, BookmarkPlus } from '@lucide/vue'
import {
  modal,
  code,
  view,
  active as art,
  library,
  type Saved,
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
  divisor,
  familyNotes,
  fact,
} from './catalog'
import { geometry } from './engine'
import { models, frequencies } from './timeline'
import { decode } from './recipe'
import { output, saveFile, type Format, mime, videoExt } from './export'
import { vThumb } from './thumb'
const dialog = ref<HTMLDialogElement>(),
  name = ref(title.value),
  input = ref(''),
  confirmId = ref(''),
  busy = ref(false),
  percent = ref(0)
const whole = ref(false)
const local = location.protocol === 'file:'
const share = local
  ? code.value
  : location.href.split('#')[0] + '#' + code.value
const intro = computed(() => fact(geometry(art.value)))
const items = computed(() =>
  modal.value === '收藏'
    ? library.value.flatMap((x) => {
        try {
          const s = decode(x.code).artwork
          return { ...x, design: s, kind: kinds[s.k] }
        } catch {
          return []
        }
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
const file = ref<HTMLInputElement>()
const newId = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random()
function backup() {
  const rows = library.value.map(({ name, code }) => ({ name, code }))
  saveFile(
    new Blob([JSON.stringify({ format: 'WH1.library', rows })], {
      type: 'application/json',
    }),
    '万花尺-收藏.json',
  )
}
async function merge() {
  const input = file.value!
  const source = input.files?.[0]
  input.value = ''
  if (!source) return
  try {
    const data = JSON.parse(await source.text())
    if (data?.format !== 'WH1.library' || !Array.isArray(data.rows))
      throw Error()
    const incoming: Saved[] = data.rows.map(
      ({ name, code }: { name: string; code: string }) => {
        if (typeof name !== 'string' || !name.trim() || name.length > 32)
          throw Error()
        decode(code)
        return { id: newId(), name, code }
      },
    )
    let added = 0
    const saved = await saveLibrary((list) => {
      const key = (s: Saved) => JSON.stringify([s.name, s.code])
      const seen = new Set(list.map(key))
      const entries = incoming.filter((x) => {
        if (seen.has(key(x))) return false
        seen.add(key(x))
        return true
      })
      added = entries.length
      return [...entries, ...list]
    })
    if (saved)
      tell(added ? '已导入 ' + added + ' 幅作品' : '收藏中已有这些作品')
  } catch {
    tell('备份文件无效，未更改收藏')
  }
}
async function save() {
  if (!name.value.trim()) {
    tell('请填写作品名称')
    return
  }
  const item = { id: newId(), name: name.value.trim(), code: code.value }
  const saved = await saveLibrary((list) => [item, ...list])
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
      whole.value,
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
        <template v-if="view === 2 && art.fx === 7">
          <h2>{{ models[art.motion.model] }}</h2>
          <p v-if="!art.motion.model">
            以当前花谱的原始轨迹为底，沿垂直方向叠加周期波，得到立体曲线。纵深控制波幅，管径控制截面大小。
          </p>
          <template v-else>
            <p>
              {{
                art.motion.model === 1
                  ? '让笔尖在环面上同时绕中心轴和管截面运动。'
                  : '沿三个互相垂直的方向各做简谐运动。频率比决定空间轨迹。'
              }}
            </p>
            <div class="equation">
              <div>
                {{ art.motion.model === 1 ? 'p ∶ q' : 'p ∶ q ∶ r' }} =
                {{ frequencies(art).join(' ∶ ') }}
              </div>
              <template v-if="art.motion.model === 1"
                ><div>R = 0.67 + 0.30 cos(qt)</div>
                <div>x = R cos(pt), y = R sin(pt)</div>
                <div>z = 0.53 sin(qt)</div></template
              >
              <template v-else
                ><div>x = 0.7 sin(pt + 0.4)</div>
                <div>y = 0.68 sin(qt)</div>
                <div>z = 0.72 cos(rt + 0.6)</div></template
              >
            </div>
          </template>
          <p>
            沿轨迹铺设圆形截面，相邻截面连接成三角形网格。WebGL
            通过深度测试确定遮挡关系，再用法线计算高光。
          </p>
        </template>
        <template v-else>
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
                    label +
                    ' ' +
                    x +
                    ' = ' +
                    art.p[i] / divisor(art, i) +
                    (unit || ''),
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
          <button class="solid" @click="navigate(1)">
            在绘图台试一试
          </button></template
        >
      </template>
      <template v-else-if="modal === '收藏'">
        <h2>我的收藏</h2>
        <p v-if="compare" class="notes">
          正在对照原图，收藏会使用编辑后的参数。
        </p>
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
          收藏保存在当前浏览器。导入备份会合并作品，跳过名称和参数都相同的条目。
        </p>
        <div class="backup">
          <button :disabled="!ready || !library.length" @click="backup">
            备份收藏</button
          ><button :disabled="!ready" @click="file?.click()">导入备份</button
          ><input
            ref="file"
            hidden
            type="file"
            accept=".json,application/json"
            @change="merge"
          />
        </div>
        <div class="saved" v-for="item in items" :key="item.id">
          <button class="entry" @click="restore(item.code)">
            <canvas
              v-thumb="item.design"
              width="196"
              height="196"
              aria-hidden="true"
            ></canvas
            ><span
              >{{ item.name }}<small>{{ item.kind }}</small></span
            >
          </button>
          <button
            v-if="confirmId === item.id"
            @click="saveLibrary((list) => list.filter((x) => x.id !== item.id))"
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
        <label v-if="view === 2 && art.fx >= 5" class="whole-loop"
          ><input
            type="checkbox"
            :disabled="busy"
            v-model="whole"
          />导出完整周期 · {{ art.motion.duration / art.speed }} 秒</label
        >
        <div class="formats">
          <button :disabled="busy" @click="run('png')">
            <Download />PNG <small>2400 × 2400</small>
          </button>
          <button v-if="view !== 2" :disabled="busy" @click="run('svg')">
            <Download />SVG <small>透明矢量图</small>
          </button>
          <template v-else>
            <button :disabled="busy" @click="run('gif')">
              <Download />GIF
              <small
                >480 px ·
                {{ whole ? art.motion.duration / art.speed : 4 }} 秒</small
              >
            </button>
            <button v-if="mime" :disabled="busy" @click="run('video')">
              <Download />{{ videoExt.toUpperCase() }}
              <small
                >960 px ·
                {{ whole ? art.motion.duration / art.speed : 5 }} 秒</small
              >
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
