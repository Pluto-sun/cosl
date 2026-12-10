import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {fileURLToPath} from 'node:url'
const at = name => fileURLToPath(new URL(name, import.meta.url))
const base = at('../../开发交接资料/cosl-oc/cosl-oc-ui-sys-develop/src')
const local = at('./src/offline-platform.js')
export default defineConfig({
  publicDir: false,
  define: {"process.env.NODE_ENV": JSON.stringify("production")},
  plugins: [vue()],
  resolve: {
    alias: [
      {find: '@/api/axios', replacement: at('./src/mock-transport.js')},
      {find: '@/api/sys/sys', replacement: local},
      {find: '@/utils/cpageAiFiles', replacement: local},
      {find: /^(?:@\/utils\/|\.\/|\.\.\/utils\/)postLoginResources(?:\.js)?$/, replacement: local},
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
