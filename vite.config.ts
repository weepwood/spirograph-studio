import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'
const notices = readFileSync('THIRD_PARTY_NOTICES.txt', 'utf8').replaceAll(
  '--',
  '—',
)
export default defineConfig({
  base: './',
  plugins: [
    vue(),
    viteSingleFile(),
    {
      name: 'third-party-notices',
      enforce: 'post',
      transformIndexHtml(html) {
        return html + '\n<!--\n' + notices + '\n-->'
      },
    },
  ],
  build: { target: 'es2022' },
})
