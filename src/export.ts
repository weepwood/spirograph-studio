import { GIFEncoder, applyPalette, quantize } from 'gifenc'
import { makeSquare } from './light'
import { scene } from './motion'
import { geometry, prepare, printArt } from './engine'
import { vector } from './svg'
import { effective } from './paint'
import { catalog, type Art } from './catalog'
export type Format = 'svg' | 'png' | 'gif' | 'video'
export const mime =
  typeof MediaRecorder !== 'undefined' &&
  HTMLCanvasElement.prototype.captureStream !== undefined
    ? [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
        'video/mp4',
      ].find((t) => MediaRecorder.isTypeSupported(t))
    : undefined
export const videoExt = mime?.includes('mp4') ? 'mp4' : 'webm'
function download(blob: Blob, a: Art, ext: string) {
  saveFile(blob, '万花尺-' + catalog[a.i].name + '.' + ext)
}
export function saveFile(blob: Blob, name: string) {
  if (blob.size === 0) throw Error('empty')
  const el = document.createElement('a')
  el.href = URL.createObjectURL(blob)
  el.download = name
  document.body.append(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(el.href), 60000)
}
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
export async function output(
  format: Format,
  a: Art,
  view: number,
  t: number,
  signal: AbortSignal,
  update: (p: number) => void,
  loop = false,
) {
  const s = effective(a)
  if (format === 'svg') {
    download(new Blob([vector(s)], { type: 'image/svg+xml' }), a, format)
    return
  }
  const size = format === 'gif' ? 480 : format === 'video' ? 960 : 2400
  const cv = makeSquare(size),
    ctx = cv.getContext('2d', { willReadFrequently: format === 'gif' })!
  const kit = view === 2 ? scene(size, a) : null
  try {
    if (format === 'png') {
      if (kit) kit.paint(ctx, a, t, true)
      else {
        prepare(ctx, size, view === 1 ? '#f9fbfd' : '#faf8f2')
        printArt(ctx, size * 0.875, s, geometry(s))
      }
      const blob = await new Promise<Blob>((resolve, reject) =>
        cv.toBlob((b) => (b ? resolve(b) : reject())),
      )
      signal.throwIfAborted()
      download(blob, a, format)
      return
    }
    const duration = loop ? a.motion.duration / a.speed : 5
    function paint(seconds: number) {
      kit!.paint(ctx, a, t + seconds * a.speed, true)
    }
    if (format === 'gif') {
      const encoder = GIFEncoder()
      const length = loop ? duration : 4
      const steps = Math.min(150, Math.round(length * 12.5))
      for (let i = 0; i < steps; i++) {
        signal.throwIfAborted()
        paint((i * length) / steps)
        const pixels = ctx.getImageData(0, 0, size, size).data
        const palette = quantize(pixels, 256)
        encoder.writeFrame(applyPalette(pixels, palette), size, size, {
          palette,
          delay:
            (Math.round(((i + 1) * length * 100) / steps) -
              Math.round((i * length * 100) / steps)) *
            10,
          repeat: 0,
        })
        update(Math.round(((i + 1) * 100) / steps))
        await wait(0)
      }
      signal.throwIfAborted()
      encoder.finish()
      download(
        new Blob([new Uint8Array(encoder.bytes())], { type: 'image/gif' }),
        a,
        format,
      )
      return
    }
    if (!mime) throw Error('video unavailable')
    const stream = cv.captureStream(30),
      parts: Blob[] = []
    try {
      const rec = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 6500000,
      })
      rec.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      let failed = false
      const stopped = new Promise<void>((resolve) => {
        rec.onstop = () => resolve()
        rec.onerror = () => {
          failed = true
          resolve()
        }
      })
      rec.start()
      const begin = performance.now()
      try {
        for (
          let ms = 0;
          ms < duration * 1000 && !failed;
          ms = performance.now() - begin
        ) {
          signal.throwIfAborted()
          paint(ms / 1000)
          update(Math.round(ms / (duration * 10)))
          await wait(30)
        }
      } finally {
        if (rec.state !== 'inactive') rec.stop()
      }
      await stopped
      signal.throwIfAborted()
      if (failed) throw Error('video unavailable')
      download(new Blob(parts, { type: mime.split(';')[0] }), a, videoExt)
    } finally {
      stream.getTracks().forEach((t) => t.stop())
    }
  } finally {
    kit?.dispose()
  }
}
