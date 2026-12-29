import { geometry, rad, strands } from './engine.ts'
import { type Art } from './catalog.ts'
import { catalog } from './catalog.ts'
export function vector(s: Art) {
  const g = geometry(s)
  let d = ''

  for (let i = 0; i < g.count + (g.stride ? 0 : 1); i++)
    d +=
      (i && (!g.stride || i % g.stride) ? 'L' : 'M') +
      (g.pts[2 * i] * 1050).toFixed(3) +
      ' ' +
      (g.pts[2 * i + 1] * 1050).toFixed(3)
  if (!g.stride) d += 'Z'
  const stops = s.colors
    .map(
      (col, i) =>
        `<stop offset="${i / (s.colors.length - 1)}" stop-color="${col}"/>`,
    )
    .join('')
  const defs: string[] = [],
    draw: string[] = []
  for (const [i, z] of strands(s).entries()) {
    const r = 1050 / z.size
    defs.push(
      z.style === 1
        ? `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="${-0.8 * r}" y1="${-0.72 * r}" x2="${0.65 * r}" y2="${0.78 * r}">${stops}</linearGradient>`
        : `<radialGradient id="g${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${r}">${stops}</radialGradient>`,
    )
    draw.push(
      `<use xlink:href="#trace" transform="rotate(${(g.angle + z.spin) / rad}) scale(${z.size})" stroke="${z.color ? z.color : z.style === 2 ? s.colors[0] : `url(#g${i})`}" stroke-width="${(z.width * 2.1) / z.size}" opacity="${z.alpha}"/>`,
    )
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 2400 2400" width="2400" height="2400"><title>万花尺 · ${catalog[s.i].name}</title><defs><path id="trace" d="${d}"/>${defs.join('')}</defs><g transform="translate(1200 1200)" fill="none" stroke-linecap="round" stroke-linejoin="round">${draw.join('')}</g></svg>`
  return svg
}
