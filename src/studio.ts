import { ref, watch, computed, shallowRef } from 'vue'
import { get, set } from 'idb-keyval'
import { catalog, preset, parameters, type Art } from './catalog'
import { encode, decode } from './recipe'
import { bound } from './engine'
export const notice = ref('')
let nt = 0
export function tell(text: string) {
  notice.value = text
  clearTimeout(nt)
  nt = window.setTimeout(() => (notice.value = ''), 3100)
}
export const art = shallowRef<Art>(preset(0)),
  view = ref(0),
  modal = ref(''),
  tour = ref(false),
  guide = ref(true),
  playing = ref(false),
  progress = ref(1),
  time = ref(0),
  zoom = ref(1),
  compare = ref(false),
  immersive = ref(false)
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const source = computed(() => catalog[art.value.i])
export const modified = computed(() => {
  const a = art.value,
    b = preset(a.i)
  return (
    Object.keys(a.edits).length > 0 ||
    a.p.join() != b.p.join() ||
    a.art.join() != b.art.join() ||
    a.colors.join() != b.colors.join()
  )
})
export const title = computed(() =>
  modified.value ? '新作' : source.value.name,
)
export const shown = computed(() =>
  compare.value ? preset(art.value.i) : art.value,
)
export const code = computed(() => encode(art.value, view.value))
export const past = ref<Art[]>([]),
  future = ref<Art[]>([])
let lastKey = '',
  lastTime = 0
export function commit(a: Art, key = '') {
  if (JSON.stringify(art.value) === JSON.stringify(a)) return
  const now = performance.now()
  if (!key || key !== lastKey || now - lastTime > 550) {
    past.value.push(art.value)
    if (past.value.length > 80) past.value.shift()
  }
  lastKey = key
  lastTime = now
  future.value = []
  compare.value = false
  art.value = a
}
export function change(part: Partial<Art>, key = '') {
  commit({ ...art.value, ...part }, key)
}
export function undo(forward = false) {
  const [from, to] = forward ? [future, past] : [past, future]
  if (!from.value.length) return
  lastKey = ''
  compare.value = false
  to.value.push(art.value)
  art.value = JSON.parse(JSON.stringify(from.value.pop()))
}
export function start(reset = false) {
  zoom.value = 1
  time.value = 0
  compare.value = false
  playing.value = reset || (!reduced.matches && view.value !== 0)
  progress.value = reset ? 0 : view.value === 1 && playing.value ? 0.46 : 1
}
export function navigate(v: number) {
  view.value = v
  tour.value = false
  modal.value = ''
  start()
  window.scrollTo(0, 0)
}
export function choose(i: number) {
  const next = preset((i + catalog.length) % catalog.length)
  if (view.value === 2) {
    const { fx, speed, glaze, particles } = art.value
    Object.assign(next, { fx, speed, glaze, particles })
  }
  commit(next)
  start()
}
export const filter = ref(-1)
export const visible = computed(() =>
  catalog.filter((s) => filter.value < 0 || filter.value === s.k),
)
export function shift(step: number) {
  if (view.value === 0 && visible.value.length < 2) return
  if (view.value !== 0 || filter.value < 0) {
    choose(art.value.i + step)
    return
  }
  const list = visible.value
  choose(
    list[(list.indexOf(source.value) + list.length + step) % list.length].i,
  )
}
watch(source, (s) => {
  if (s.k !== filter.value) filter.value = -1
})
export function newKind(k: number) {
  if (art.value.k === k) return
  const a = preset(catalog.findIndex((x) => x.k === k))
  if (k < 2 && art.value.k < 2) {
    a.p = [...art.value.p]
    a.p[1] = Math.min(parameters(a)[1][3], a.p[1])
  }
  commit(a)
  guide.value = true
  zoom.value = 1
}
export function param(i: number, v: number) {
  const a = art.value,
    p = [...a.p],
    r = parameters(a)[i]
  p[i] = bound(Math.round(v), r[2], r[3])
  if (a.k === 0) p[1] = Math.min(p[1], p[0] - 1)
  change({ p }, 'p' + i)
}
export function randomize() {
  const a = art.value
  const ranges = parameters(a)
  const p = ranges.map(
    ([, , lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1)),
  )
  if (a.k < 2) {
    const [R, r] = [
      [96, 28],
      [84, 36],
      [80, 15],
      [100, 32],
      [96, 30],
      [90, 39],
      [96, 44],
      [84, 24],
      [72, 27],
      [96, 42],
    ][Math.floor(Math.random() * 10)]
    p.splice(0, 3, R, r, Math.round(r * (0.6 + Math.random() * 1.65)))
  }
  change({ p })
}
export function nextSpeed() {
  change({ speed: art.value.speed === 4 ? 0.5 : art.value.speed * 2 })
}
export function restore(key: string) {
  try {
    const s = decode(key)
    commit(s.artwork)
    navigate(s.view)
    return true
  } catch {
    tell('这组参数码无法读取')
    return false
  }
}
const local = 'bloom-draft-1'
try {
  const arg = location.hash.slice(1) || localStorage.getItem(local)
  if (arg) {
    const s = decode(arg)
    art.value = s.artwork
    view.value = s.view
  }
} catch {
  tell('未能载入草稿，已打开默认花谱')
}
start()
function cleanHash() {
  if (location.hash) history.replaceState(null, '', location.href.split('#')[0])
}
cleanHash()
addEventListener('hashchange', () => {
  if (location.hash) restore(location.hash)
  cleanHash()
})
let warned = false
watch(
  code,
  (v) => {
    try {
      localStorage.setItem(local, v)
    } catch {
      if (!warned) tell('当前浏览器无法保留草稿，请复制参数码')
      warned = true
    }
  },
  { immediate: true },
)
export interface Saved {
  id: string
  name: string
  code: string
}
export const library = ref<Saved[]>([]),
  ready = ref(false)
const dbKey = 'bloom-favorites-v1'
let fallback = false
export async function loadLibrary() {
  try {
    library.value = (await get<Saved[]>(dbKey)) || []
  } catch {
    fallback = true
    try {
      library.value = JSON.parse(localStorage.getItem(dbKey) || '[]')
    } catch {}
  }
  ready.value = true
}
export async function saveLibrary(list: Saved[]) {
  if (!ready.value) return
  try {
    if (fallback) localStorage.setItem(dbKey, JSON.stringify(list))
    else await set(dbKey, JSON.parse(JSON.stringify(list)))
    library.value = list
    return true
  } catch {
    tell('本地存储不可用，请复制参数码备份')
    return false
  }
}
loadLibrary()
