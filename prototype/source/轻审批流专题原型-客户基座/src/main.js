import {createApp, h} from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
import '@/assets/styles/base.scss'
import '@/assets/styles/base.css'
import '@/assets/styles/themes/coslBlue.css'
import iconFont from '@/assets/aliIconFonts/iconfont.ttf?inline'
import iconConfig from '@/assets/aliIconFonts/iconfont.json'
import * as elIcons from '@element-plus/icons-vue'
import LightApprovalApp from './LightApprovalApp.vue'

document.documentElement.classList.add('coslBlue')
const typeface = document.createElement('style')
typeface.textContent = '@font-face{font-family:cosl-p08-icons;src:url("' + iconFont + '") format("truetype")}.cosl-p08-icon{font:1em cosl-p08-icons!important;font-style:normal;}'
document.head.appendChild(typeface)

const app = createApp(LightApprovalApp)
app.use(ElementPlus, {locale: zhCn})

for (const [name, icon] of Object.entries(elIcons)) app.component('Icon' + name, icon)
const glyphByName = new Map(iconConfig.glyphs.map(g => [g.font_class.toLowerCase(), g.unicode]))
for (const suffix of ['Search', 'View', 'Edit', 'Delete', 'Setting', 'Refresh', 'Calendar', 'User', 'ArrowDown', 'CircleClose', 'More']) {
  const glyph = glyphByName.get(suffix.toLowerCase())
  if (glyph && !elIcons[suffix]) {
    app.component('Icon' + suffix, {render: () => h('i', {class: 'cosl-p08-icon', 'aria-hidden': 'true'}, String.fromCodePoint(parseInt(glyph, 16)))})
  }
}
app.mount('#app')
