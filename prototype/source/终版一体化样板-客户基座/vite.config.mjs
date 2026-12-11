import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const at = name => fileURLToPath(new URL(name, import.meta.url))
const local = at('./src/offline-platform.js')

function resolveUiSysBase() {
  const candidates = [
    process.env.COSL_UI_SYS_SRC,
    at('./node_modules/@lbtg/sys/src'),
    '/Users/alexander/work/Projects/cosl_客户仓库/开发交接资料/cosl-oc/cosl-oc-ui-sys-develop/src',
    at('../shared/cosl-shim'),
  ].filter(Boolean)
  for (const dir of candidates) {
    const abs = path.resolve(dir)
    if (existsSync(path.join(abs, 'components/CPage.vue')) && existsSync(path.join(abs, 'assets/styles/themes/coslBlue.css'))) {
      console.log('[cosl-owp-final-review] Using @lbtg/sys base:', abs)
      return abs
    }
  }
  const fallback = at('../shared/cosl-shim')
  console.log('[cosl-owp-final-review] Using built-in cosl-shim fallback:', fallback)
  return fallback
}

function resolveH5SysBase() {
  const candidates = [
    process.env.COSL_H5_SYS_SRC,
    at('./node_modules/@lbtg-h5/sys/src'),
    '/Users/alexander/work/Projects/cosl_客户仓库/开发交接资料/cosl-oc/cosl-oc-h5-sys-develop/src',
    at('../shared/cosl-shim'),
  ].filter(Boolean)
  for (const dir of candidates) {
    const abs = path.resolve(dir)
    if (existsSync(abs)) return abs
  }
  return at('../shared/cosl-shim')
}

const base = resolveUiSysBase()
const h5Base = resolveH5SysBase()

export default defineConfig({
  publicDir: false,
  define: {'process.env.NODE_ENV': JSON.stringify('production')},
  plugins: [vue()],
  resolve: {
    alias: [
      {find: '@/api/axios', replacement: at('./src/mock-transport.js')},
      {find: '@/api/sys/sys', replacement: local},
      {find: '@/utils/cpageAiFiles', replacement: local},
      {find: /^(?:@\/utils\/|\.\/|\.\.\/utils\/)postLoginResources(?:\.js)?$/, replacement: local},
      {find: '@h5-sys', replacement: h5Base},
      {find: '@', replacement: base},
    ],
    dedupe: ['vue', 'vuex', 'element-plus', 'vue-router', '@vueuse/core', 'vuedraggable', 'file-saver', 'dompurify', 'crypto-js', 'mustache', 'date-fns'],
  },
  build: {
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    outDir: '.render',
    lib: {
      entry: at('./src/main.js'),
      name: 'CoslOwpFinalReview',
      formats: ['iife'],
      fileName: () => 'review.js',
      cssFileName: 'review',
    },
  },
})
