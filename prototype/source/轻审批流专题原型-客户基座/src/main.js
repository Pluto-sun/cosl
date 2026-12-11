import {createApp, h} from 'vue'
import {createStore} from 'vuex'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import '@/assets/styles/base.scss'
import '@/assets/styles/base.css'
import '@/assets/styles/themes/coslBlue.css'
import util from '@/utils/apgUtil'
import iconFont from '@/assets/aliIconFonts/iconfont.ttf?inline'
import iconConfig from '@/assets/aliIconFonts/iconfont.json'
import * as elIcons from '@element-plus/icons-vue'
import LightApprovalApp from './LightApprovalApp.vue'

document.documentElement.classList.add('coslBlue')
if (iconFont) {
  const typeface = document.createElement('style')
  typeface.textContent = '@font-face{font-family:cosl-p08-icons;src:url("' + iconFont + '") format("truetype")}.cosl-p08-icon{font:1em cosl-p08-icons!important;font-style:normal;}'
  document.head.appendChild(typeface)
}

const app = createApp(LightApprovalApp)
const route = {name: 'OwpLightApproval', fullPath: '/owp/lightApproval', meta: {title: '轻审批流管理', functionStatus: false}}
app.config.globalProperties.$route = route
app.config.globalProperties.$util = util
app.config.globalProperties.$t = key => key
app.use(createStore({
  state: {userInfo: {enableFullScreen: false}},
  getters: {getBusinessConfig: () => ({}), getUserInfo: () => ({id: 10001}), getPreference: () => ({})},
}))
app.use(ElementPlus, {locale: zhCn})

for (const [name, icon] of Object.entries(elIcons)) app.component('Icon' + name, icon)
const named = {Shaixuan: 'Filter', Zengjiashuzi: 'Plus', Baocun: 'Check', Reset: 'Refresh', Shezhi: 'Setting', NoFullscreen: 'FullScreen', Daochu1: 'Download', Daoru: 'Upload'}
const glyphByName = new Map((iconConfig?.glyphs || []).map(g => [g.font_class.toLowerCase(), g.unicode]))
const registeredIcons = Array.from(new Set([...Object.keys(named), 'Search', 'View', 'Edit', 'Delete', 'Setting', 'Refresh', 'Calendar', 'User', 'FullScreen', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'CircleClose', 'Queren1', 'NoFullscreen', 'More', 'Sort', 'SortUp', 'SortDown']))
for (const suffix of registeredIcons) {
  const glyph = glyphByName.get(suffix.toLowerCase())
  if (glyph) app.component('Icon' + suffix, {render: () => h('i', {class: 'cosl-p08-icon', 'aria-hidden': 'true'}, String.fromCodePoint(parseInt(glyph, 16)))})
  else if (!elIcons[suffix]) app.component('Icon' + suffix, elIcons[named[suffix] || 'Operation'])
}
app.mount('#app')
