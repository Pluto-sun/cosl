// 模拟客户 cosl-oc-sys 个人手写签名库 (/sys/userSignature) 与文档预览测试接口
// 对齐 client: src/api/cosl-oc-sys/userSignature/sysUserSignature.js & CUserSignSingle.vue

const KEY = 'cosl-owp-sys-user-signature-v15'
const clone = x => JSON.parse(JSON.stringify(x))

function makeHandwrittenSvg(text, variant = 1) {
  const path1 = variant === 1
    ? 'M22,52 C34,26 52,22 64,46 C74,64 92,28 112,44 C126,56 142,24 166,42 C180,52 198,34 218,46'
    : 'M26,48 C42,32 58,56 78,34 C94,18 116,58 144,36 C164,22 184,52 212,38'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="84" viewBox="0 0 240 84">
  <rect width="240" height="84" fill="transparent"/>
  <path d="${path1}" fill="none" stroke="#18222c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.22"/>
  <text x="120" y="54" text-anchor="middle" font-family="KaiTi, STKaiti, 'Songti SC', serif" font-size="34" font-style="italic" font-weight="700" fill="#18222c" letter-spacing="6">${text}</text>
</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

function seedSignatures() {
  return [
    {
      id: 160000000000001,
      userId: 203,
      signatureName: '周宁（常用正楷）',
      signatureData: makeHandwrittenSvg('周宁', 1),
      attachmentId: 190000000000088,
      isDefaultSignature: 1,
      sortOrder: 1,
      createDate: '2026-11-20 14:30:00',
    },
    {
      id: 160000000000002,
      userId: 203,
      signatureName: '周宁（行书简签）',
      signatureData: makeHandwrittenSvg('周 宁', 2),
      attachmentId: 190000000000089,
      isDefaultSignature: 0,
      sortOrder: 2,
      createDate: '2026-12-02 09:15:00',
    },
  ]
}

let sigStore = seedSignatures()
try {
  const saved = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(saved) && saved.length) sigStore = saved
} catch {}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(sigStore))
  } catch {}
}

export function resetUserSignatures() {
  sigStore = seedSignatures()
  persist()
}

export function handleUserSignature(path, method, d = {}) {
  // GET /sys/userSignature
  if (path === '/sys/userSignature' && method === 'GET') {
    const uid = d.userId ? Number(d.userId) : null
    const list = uid ? sigStore.filter(s => s.userId === uid || s.userId === 203) : sigStore
    return clone(list)
  }
  // POST /sys/userSignature
  if (path === '/sys/userSignature' && method === 'POST') {
    if (!d.signatureData) throw new Error('签名图片数据不能为空')
    const id = Math.max(160000000000000, ...sigStore.map(s => s.id)) + 1
    const attachmentId = Math.max(190000000000080, ...sigStore.map(s => s.attachmentId || 190000000000080)) + 1
    const item = {
      id,
      userId: Number(d.userId || 203),
      signatureName: d.signatureName || `手写签名 ${sigStore.length + 1}`,
      signatureData: d.signatureData,
      attachmentId,
      isDefaultSignature: Number(d.isDefaultSignature || 0),
      sortOrder: sigStore.length + 1,
      createDate: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }),
    }
    if (item.isDefaultSignature === 1) {
      sigStore.forEach(s => { s.isDefaultSignature = 0 })
    }
    sigStore.unshift(item)
    persist()
    return clone(item)
  }
  // DELETE /sys/userSignature/{ids}
  const delMatch = path.match(/^\/sys\/userSignature\/([\d,]+)$/)
  if (delMatch && method === 'DELETE') {
    const ids = delMatch[1].split(',').map(Number)
    sigStore = sigStore.filter(s => !ids.includes(s.id))
    persist()
    return { deleted: ids.length }
  }
  // GET /reviewInvitation/{invitationId}/materials/{materialId}/preview
  const previewMatch = path.match(/^\/reviewInvitation\/(\d+)\/materials\/(\d+)\/preview$/)
  if (previewMatch && method === 'GET') {
    const materialId = Number(previewMatch[2])
    const catalog = {
      9001: {
        materialId: 9001,
        materialName: '科研立项申请书.pdf',
        fileType: 'PDF',
        pages: 18,
        previewUrl: `/api/fileServer/mockPreview/9001`,
        mockPreview: true,
        summary: '阐述 220℃ 超深井耐高温钻井液配方目标、关键流变指标、研发周期与现场应用需求。',
        highlights: [
          '1. 项目目标：抗温 220℃、抗盐至饱和，高温高压失水 ≤ 12 mL。',
          '2. 研发周期：2026-12 至 2027-11，分室内配方、中试放大与井场试验三阶段。',
          '3. 预算总额：480 万元（含高温流变仪耗材与海上井场试验费）。',
        ],
      },
      9002: {
        materialId: 9002,
        materialName: '技术可行性论证报告.docx',
        fileType: 'WORD',
        pages: 12,
        previewUrl: `/api/fileServer/mockPreview/9002`,
        mockPreview: true,
        summary: '包含高温流变性对比数据、室内配方试验曲线及竞品性能对标分析。',
        highlights: [
          '1. 室内老化 16h 后表观粘度保持率达 86.4%，优于现用体系 14.2%。',
          '2. 环保指标满足海洋排放标准，无重金属及高毒添加剂。',
          '3. 关键风险与预案：已备选两家国产抗温聚合物供应商，规避断供风险。',
        ],
      },
    }
    return clone(catalog[materialId] || {
      materialId,
      materialName: `评审材料-${materialId}.pdf`,
      fileType: 'PDF',
      pages: 8,
      previewUrl: `/api/fileServer/mockPreview/${materialId}`,
      mockPreview: true,
      summary: '预留测试预览接口返回文档内容摘要（后续对接正式文档预览服务）。',
      highlights: ['文档预览测试接口已连通（mockPreview=true）。'],
    })
  }
  throw new Error('未支持的签名或材料预览离线接口：' + path)
}
