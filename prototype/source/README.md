# COSL 业务协同管理 · 离线原型构建与本地预览说明

本目录包含两套 Vue 3 + Element Plus 原型构建源码，以及零客户源码依赖时的轻量兼容兜底层（`shared/cosl-shim/`）：

- `终版一体化样板-客户基座/`：构建全模块（M1/M2/M3/M5，V1.5 已移除原 M4 签章管理 P11/P13）3 份离线单文件 HTML：
  - `prototype/前端原型/COSL-业务协同管理-PC端全模块-终版评审.html`（P01–P06、P08/P09、**P14–P16 轻审批流管理**）
  - `prototype/前端原型/COSL-海能Work专家评分H5-终版评审.html`（P07 方案 A 三步式 + 客户内部手写签名）
  - `prototype/前端原型/COSL-海能Work会议签到H5-终版评审.html`（P10 方案 A 两步式：普通会子会议/阶段会）
- `轻审批流专题原型-客户基座/`：构建轻审批流专题 2 份离线单文件 HTML（已全面对齐 `@lbtg/sys` `Admin.vue` / `CPage` / `coslBlue.css` 与 `@lbtg-h5/sys` 规范）：
  - `prototype/前端原型/COSL-轻审批流-PC端演示原型.html`（P14–P16）
  - `prototype/前端原型/COSL-轻审批流-海能Work审批H5-演示原型.html`（P17）

---

## 一、基座源码解析优先级（`vite.config.mjs`）

两套源码的 `vite.config.mjs` 均已消除硬编码旧路径依赖，按如下优先级自动解析 `@`（PC 基座）与 `@h5-sys`（H5 基座）：

1. **环境变量覆盖**（推荐 CI 或自定义目录使用）：
   - `COSL_UI_SYS_SRC=/path/to/cosl-oc-ui-sys-develop/src`
   - `COSL_H5_SYS_SRC=/path/to/cosl-oc-h5-sys-develop/src`
2. **客户私服 npm 包**：`./node_modules/@lbtg/sys/src`（或 `@lbtg-h5/sys/src`）
3. **本机只读参考目录自动探测**：`/Users/alexander/work/Projects/cosl_客户仓库/开发交接资料/cosl-oc/cosl-oc-ui-sys-develop/src`（仅存在时只读引用，严禁修改原目录、严禁复制进仓库）
4. **内置轻量兼容 Shim 兜底**：`prototype/source/shared/cosl-shim/`（无客户源码目录时也能稳定完成构建与离线预览）

---

## 二、安装依赖与重建离线 HTML

> 仓库已通过 `.gitignore` 忽略 `node_modules/` 与 `.render/`，严禁提交依赖包或中间构建缓存。

```bash
# 1. 构建终版一体化全模块原型（PC 全模块 + P07 H5 + P10 H5）
cd prototype/source/终版一体化样板-客户基座
npm install          # 或在无公网环境复用本地已安装依赖
npm run build        # 产物输出至 prototype/前端原型/

# 2. 构建轻审批流专题原型（PC + P17 H5）
cd ../轻审批流专题原型-客户基座
npm install
npm run build        # 产物输出至 prototype/前端原型/

# 3. 强制使用内置 Shim 兜底验证构建（无客户源码环境）
COSL_UI_SYS_SRC=../shared/cosl-shim npm run build
```

---

## 三、自动化功能验证与截图脚本

```bash
# 终版全模块（含 M1–M5 端到端与离线零请求审计）
cd prototype/source/终版一体化样板-客户基座
npm test

# 轻审批流专题（PC + P17 H5 四态 + 零外链审计）
cd ../轻审批流专题原型-客户基座
npm test

# 补拍前端设计文档截图（输出至 docs/终版技术评审设计/Apifox导入包/2-前端设计文档/images/）
cd ../终版一体化样板-客户基座
npm run shots
```

---

## 四、本地浏览器直接预览（支持断网 / Orca 浏览器演示）

离线 HTML 为纯单文件（内联全部 CSS/JS/图标/图片、零公网 CDN、严格 CSP `connect-src 'none'`），可直接双击打开或通过本地静态服务访问：

```bash
# 在仓库根目录启动本地静态文件服务（默认端口 4173）
python3 -m http.server 4173 --directory prototype/前端原型
```

随后在浏览器打开：
- PC 全模块（M1–M5）：`http://127.0.0.1:4173/COSL-业务协同管理-PC端全模块-终版评审.html`
- P07 专家评分 H5：`http://127.0.0.1:4173/COSL-海能Work专家评分H5-终版评审.html`
- P10 会议签到 H5：`http://127.0.0.1:4173/COSL-海能Work会议签到H5-终版评审.html?state=ready`
- 轻审批流 PC 专题：`http://127.0.0.1:4173/COSL-轻审批流-PC端演示原型.html`
- P17 轻审批流 H5：`http://127.0.0.1:4173/COSL-轻审批流-海能Work审批H5-演示原型.html?state=pending`
