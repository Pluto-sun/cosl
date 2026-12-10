import {readFile, writeFile, mkdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(dir, '../../前端原型')
await mkdir(outDir, {recursive: true})

const read = ext => readFile(path.join(dir, '.render/review.' + ext), 'utf8')
const [css, js] = await Promise.all([read('css'), read('js')])

const uuidPolyfill = `(function(){if(typeof crypto==='undefined'){window.crypto={};}if(typeof crypto.randomUUID!=='function'){crypto.randomUUID=function(){return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0,v=c==='x'?r:(r&0x3|0x8);return v.toString(16);});};}})();`

const targets = [
  ['pc', 'COSL-业务协同管理-PC端全模块-终版评审'],
  ['work', 'COSL-海能Work专家评分H5-终版评审'],
  ['checkin', 'COSL-海能Work会议签到H5-终版评审'],
]

for (const [entry, title] of targets) {
  const html = `<!doctype html><html lang="zh-CN" class="coslBlue"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"><title>${title}</title><style>${css.replace(/<\/style/gi, '<\\/style')}</style></head><body data-entry="${entry}"><div id="app"></div><noscript>请启用 JavaScript 后查看离线终版评审原型。</noscript><script>${uuidPolyfill}${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
  await writeFile(path.join(outDir, title + '.html'), html, 'utf8')
}
console.log(`Built ${targets.length} final offline HTML files into`, outDir)
