# 终版一体化样板 · 客户基座构建工程

本目录用于将最新业务口径（M1 复用、P03–P12 全闭环）打包为两份零外部联网的终版离线评审 HTML，输出到：
- `../../终版技术评审设计/前端原型/COSL-业务协同管理-PC端全模块-终版评审.html`
- `../../终版技术评审设计/前端原型/COSL-海能Work专家评分H5-终版评审.html`

## 本地构建与回归测试（使用内置 Node 22）

```sh
./node_modules/.bin/node ./node_modules/vite/bin/vite.js build && ./node_modules/.bin/node build-html.mjs
./node_modules/.bin/node test-final.mjs
```
