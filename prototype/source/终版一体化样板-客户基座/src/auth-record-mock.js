const KEY = 'cosl-owp-final-auth-records-v1'
const clone = x => JSON.parse(JSON.stringify(x))

export const authStateLabels = {
  PENDING: '待认证',
  AUTHENTICATING: '认证中',
  PASSED: '认证通过',
  FAILED: '认证不通过',
  EXPIRED: '已过期',
}

export const authTypeLabels = {
  3: '运营商三要素',
}

// 仅在内存短期缓存签字会话（姓名/身份证/手机号），不写入 localStorage 持久化，签后立即清除
const ephemeralSessions = new Map()

export function maskIdCard(val = '') {
  const s = String(val).trim()
  if (s.length < 8) return '***********'
  return s.slice(0, 3) + '*'.repeat(Math.max(4, s.length - 7)) + s.slice(-4)
}

export function maskMobile(val = '') {
  const s = String(val).trim()
  if (s.length < 7) return '****'
  return s.slice(0, 3) + '****' + s.slice(-4)
}

function seedAuthRecords() {
  return [
    {
      id: 130100000000001,
      recordNo: 'AUTH-1301',
      userId: 201,
      expertName: '李研',
      idCardMask: '110***********1234',
      mobileMask: '138****8001',
      providerCode: 'JUNZIQIAN',
      authType: 3,
      linkType: 0,
      authSerialNo: 'JZQ-AUTH-20261216001',
      authState: 'PASSED',
      certSn: 'BF74B397AE3CB1A90AAD',
      certAlgorithm: 1,
      certType: 1,
      certExpireTime: '2027-12-16 23:59:59',
      projectId: 101,
      triggerProject: '耐高温钻井液配方研发',
      triggerRoundNo: 1,
      triggerScoreFileId: 111200000000001,
      initiatedAt: '2026-12-16 09:30:10',
      authenticatedAt: '2026-12-16 09:31:05',
      lastSyncAt: '2026-12-16 09:31:10',
      failReason: null,
      version: 2,
      events: [
        { at: '2026-12-16 09:30:10', description: '专家在 P07 签字前触发实名核验，生成运营商三要素认证链接（JZQ-AUTH-20261216001）' },
        { at: '2026-12-16 09:31:05', description: '收到君子签 personal_user.auth.status 回调：个人实名认证通过' },
        { at: '2026-12-16 09:31:10', description: '查询数字证书有效期成功，证书序列号 BF74B397AE3CB1A90AAD 已生效并清理会话明文' },
      ],
    },
    {
      id: 130200000000001,
      recordNo: 'AUTH-1302',
      userId: 206,
      expertName: '周航',
      idCardMask: '110***********2218',
      mobileMask: '139****2222',
      providerCode: 'JUNZIQIAN',
      authType: 3,
      linkType: 0,
      authSerialNo: 'JZQ-AUTH-20261216002',
      authState: 'AUTHENTICATING',
      certSn: null,
      certAlgorithm: null,
      certType: null,
      certExpireTime: null,
      projectId: 101,
      triggerProject: '耐高温钻井液配方研发',
      triggerRoundNo: 1,
      triggerScoreFileId: 111100000000001,
      initiatedAt: '2026-12-16 09:35:00',
      authenticatedAt: null,
      lastSyncAt: '2026-12-16 09:35:02',
      failReason: null,
      version: 1,
      events: [
        { at: '2026-12-16 09:35:00', description: '专家完成 Step1 证件查证，Step2 补输实名手机号并获取君子签运营商三要素认证链接' },
        { at: '2026-12-16 09:35:02', description: '专家跳转至君子签认证页面办理中，等待异步回调或状态刷新' },
      ],
    },
    {
      id: 130300000000001,
      recordNo: 'AUTH-1303',
      userId: 204,
      expertName: '郑青',
      idCardMask: '120***********3312',
      mobileMask: '137****6109',
      providerCode: 'JUNZIQIAN',
      authType: 3,
      linkType: 0,
      authSerialNo: 'JZQ-AUTH-20261215009',
      authState: 'FAILED',
      certSn: null,
      certAlgorithm: null,
      certType: null,
      certExpireTime: null,
      projectId: 101,
      triggerProject: '耐高温钻井液配方研发',
      triggerRoundNo: 1,
      triggerScoreFileId: 111100000000001,
      initiatedAt: '2026-12-15 15:20:00',
      authenticatedAt: null,
      lastSyncAt: '2026-12-15 15:21:18',
      failReason: '运营商三要素核验不一致：手机号非本人实名登记',
      version: 2,
      events: [
        { at: '2026-12-15 15:20:00', description: 'P07 签字前发起君子签运营商三要素实名认证（JZQ-AUTH-20261215009）' },
        { at: '2026-12-15 15:21:18', description: '君子签回调返回 status=2（认证不通过）：手机号与身份证姓名不匹配' },
      ],
    },
    {
      id: 130400000000001,
      recordNo: 'AUTH-1304',
      userId: 205,
      expertName: '许晨',
      idCardMask: '310***********441X',
      mobileMask: '136****5508',
      providerCode: 'JUNZIQIAN',
      authType: 3,
      linkType: 0,
      authSerialNo: 'JZQ-AUTH-20251201003',
      authState: 'EXPIRED',
      certSn: '8A21C09911DE0042',
      certAlgorithm: 2,
      certType: 1,
      certExpireTime: '2026-12-01 23:59:59',
      projectId: 102,
      triggerProject: '海底取样装置可靠性验证',
      triggerRoundNo: 1,
      triggerScoreFileId: 111000000000001,
      initiatedAt: '2025-12-01 10:12:00',
      authenticatedAt: '2025-12-01 10:13:05',
      lastSyncAt: '2026-12-15 08:55:00',
      failReason: '历史数字证书已于 2026-12-01 过期，需重新三要素核验申领',
      version: 3,
      events: [
        { at: '2025-12-01 10:13:05', description: '历史三要素认证通过并签发国密数字证书 8A21C09911DE0042' },
        { at: '2026-12-15 08:55:00', description: '调君子签 /v2/sign/cert/query 发现证书已超过有效期，标记为已过期' },
      ],
    },
    {
      id: 130500000000001,
      recordNo: 'AUTH-1305',
      userId: 202,
      expertName: '陈默',
      idCardMask: '440***********7890',
      mobileMask: '135****9002',
      providerCode: 'JUNZIQIAN',
      authType: 3,
      linkType: 0,
      authSerialNo: 'JZQ-AUTH-20261214011',
      authState: 'PASSED',
      certSn: '9C03D88201FA7711',
      certAlgorithm: 1,
      certType: 1,
      certExpireTime: '2027-12-14 23:59:59',
      projectId: 103,
      triggerProject: '海上油田绿色解堵技术',
      triggerRoundNo: 2,
      triggerScoreFileId: 110900000000001,
      initiatedAt: '2026-12-14 14:10:00',
      authenticatedAt: '2026-12-14 14:11:02',
      lastSyncAt: '2026-12-14 14:11:10',
      failReason: null,
      version: 2,
      events: [
        { at: '2026-12-14 14:10:00', description: 'P07 签字前触发三要素认证链接（JZQ-AUTH-20261214011）' },
        { at: '2026-12-14 14:11:02', description: '实名认证通过并下发 RSA 数字证书 9C03D88201FA7711' },
      ],
    },
  ]
}

let store = loadStore()
function loadStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY))
    if (Array.isArray(raw) && raw.length) return raw
  } catch {}
  return seedAuthRecords()
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {}
}

export function resetAuthRecords() {
  store = seedAuthRecords()
  ephemeralSessions.clear()
  persist()
}

function nowText() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
}

export function handleAuthRecord(path, method, d = {}) {
  const pageMatch = path.match(/^\/signatureAuthRecord\/(\d+)\/(\d+)$/)
  if (pageMatch && method === 'GET') {
    const num = Number(pageMatch[1])
    const size = Number(pageMatch[2])
    const kwName = String(d.expertName || '').trim().toLowerCase()
    const kwSerial = String(d.authSerialNo || '').trim().toLowerCase()
    const rows = store.filter(r => {
      if (kwName && !r.expertName.toLowerCase().includes(kwName) && !r.recordNo.toLowerCase().includes(kwName)) return false
      if (kwSerial && !(r.authSerialNo || '').toLowerCase().includes(kwSerial)) return false
      if (d.authState && r.authState !== d.authState) return false
      if (d.projectId && Number(r.projectId) !== Number(d.projectId)) return false
      if (d.initiatedDateFrom && r.initiatedAt.slice(0, 10) < d.initiatedDateFrom) return false
      if (d.initiatedDateTo && r.initiatedAt.slice(0, 10) > d.initiatedDateTo) return false
      return true
    })
    const start = (num - 1) * size
    // PageSignAuthRecord { pageNum, total, results: SignAuthRecordPageVo[] }
    return clone({ pageNum: num, total: rows.length, results: rows.slice(start, start + size) })
  }

  const detailMatch = path.match(/^\/signatureAuthRecord\/(\d+)$/)
  if (detailMatch && method === 'GET') {
    const rec = store.find(r => r.id === Number(detailMatch[1]))
    if (!rec) throw Error('未找到该实名认证记录。')
    return clone(rec)
  }

  const syncMatch = path.match(/^\/signatureAuthRecord\/(\d+)\/syncStatus$/)
  if (syncMatch && method === 'POST') {
    const rec = store.find(r => r.id === Number(syncMatch[1]))
    if (!rec) throw Error('未找到该实名认证记录。')
    const ts = nowText()
    rec.lastSyncAt = ts
    rec.version += 1
    let msg = '已向君子签同步最新认证状态。'
    if (rec.authState === 'PENDING' || rec.authState === 'AUTHENTICATING') {
      rec.authState = 'PASSED'
      rec.authenticatedAt = ts
      rec.certSn = rec.certSn || 'C9A1' + String(rec.id).slice(-8) + 'EE'
      rec.certAlgorithm = rec.certAlgorithm || 1
      rec.certType = rec.certType || 1
      rec.certExpireTime = '2027-12-16 23:59:59'
      rec.failReason = null
      rec.events.push({ at: ts, description: '管理员手动同步君子签认证记录：认证已通过并下发证书 ' + rec.certSn })
      msg = '同步成功：专家已完成运营商三要素认证，数字证书已生效。'
    } else if (rec.authState === 'PASSED') {
      rec.events.push({ at: ts, description: '复核君子签数字证书有效期，证书状态有效' })
      msg = '同步完成：数字证书仍在有效期内。'
    } else {
      rec.events.push({ at: ts, description: '向君子签查证：当前仍为' + authStateLabels[rec.authState] })
    }
    persist()
    return clone({ ...rec, message: msg })
  }

  throw Error('未知的认证记录接口：' + path)
}

export function checkCertForWork(taskId, { realName, idCard }) {
  const name = String(realName || '').trim()
  const card = String(idCard || '').trim().toUpperCase()
  if (!name || name.length < 2) throw Error('请输入真实姓名')
  if (!/^[1-9]\d{16}[\dX]$/.test(card)) throw Error('请输入 18 位有效身份证号')

  const token = 'sess-auth-' + Math.random().toString(36).slice(2, 10)
  // 演示规则：周航、许晨、姓名含"未认证"，或证件号尾号为9999时判定为未认证/已过期
  const unverified = name === '周航' || name === '许晨' || name.includes('未认证') || card.endsWith('9999')
  ephemeralSessions.set(token, { taskId, realName: name, idCard: card, mobile: null, verified: !unverified, createdAt: Date.now() })

  if (unverified) {
    return {
      authenticated: false,
      needCarrierMobile: true,
      authSessionToken: token,
      expertName: name,
      idCardMask: maskIdCard(card),
      authState: 'PENDING',
      message: '未检索到有效个人数字证书，请补充本人实名手机号完成运营商三要素认证。',
    }
  }
  return {
    authenticated: true,
    needCarrierMobile: false,
    authSessionToken: token,
    expertName: name,
    idCardMask: maskIdCard(card),
    defaultMobileMask: '138****8001',
    certSn: 'BF74B397AE3CB1A90AAD',
    certExpireTime: '2027-12-16 23:59:59',
    authState: 'PASSED',
    message: '已核验本人持有有效数字证书，可继续确认签署。',
  }
}

export function startCarrierAuthForWork(taskId, { authSessionToken, mobile, expertUserId = 206, triggerProject = '耐高温钻井液配方研发', triggerRoundNo = 1, scoreFileId = 111100000000001 }) {
  const sess = ephemeralSessions.get(authSessionToken)
  if (!sess || sess.taskId !== taskId) throw Error('核验会话已失效，请重新输入姓名与身份证号')
  const mob = String(mobile || '').trim()
  if (!/^1[3-9]\d{9}$/.test(mob)) throw Error('请输入 11 位有效实名手机号')
  sess.mobile = mob

  const ts = nowText()
  const seq = store.length + 1301
  const serial = 'JZQ-AUTH-' + Date.now().toString().slice(-8)
  const id = Number('13' + String(seq).padStart(13, '0'))
  const rec = {
    id,
    recordNo: 'AUTH-' + seq,
    userId: expertUserId,
    expertName: sess.realName,
    idCardMask: maskIdCard(sess.idCard),
    mobileMask: maskMobile(mob),
    providerCode: 'JUNZIQIAN',
    authType: 3,
    linkType: 0,
    authSerialNo: serial,
    authState: 'AUTHENTICATING',
    certSn: null,
    certAlgorithm: null,
    certType: null,
    certExpireTime: null,
    projectId: 101,
    triggerProject,
    triggerRoundNo,
    triggerScoreFileId: scoreFileId,
    initiatedAt: ts,
    authenticatedAt: null,
    lastSyncAt: ts,
    failReason: null,
    version: 1,
    events: [
      { at: ts, description: 'P07 签字前 Step2 补输手机号发起君子签运营商三要素认证（' + serial + '）' },
    ],
  }
  store.unshift(rec)
  persist()
  return {
    authRecordId: rec.id,
    recordNo: rec.recordNo,
    authSerialNo: rec.authSerialNo,
    authLink: 'https://api.sandbox.junziqian.com/saas/auth?serial=' + serial + '&authType=3',
    authType: 3,
    authState: 'AUTHENTICATING',
  }
}

export function completeCarrierAuthForWork({ authRecordId, authSessionToken }) {
  const sess = ephemeralSessions.get(authSessionToken)
  if (!sess) throw Error('核验会话已过期，请重新发起')
  const rec = store.find(r => r.id === Number(authRecordId))
  if (!rec) throw Error('未找到认证记录')
  const ts = nowText()
  rec.authState = 'PASSED'
  rec.authenticatedAt = ts
  rec.lastSyncAt = ts
  rec.certSn = 'JZQ-' + String(rec.id).slice(-6) + '-CA'
  rec.certAlgorithm = 1
  rec.certType = 1
  rec.certExpireTime = '2027-12-16 23:59:59'
  rec.version += 1
  rec.events.push({ at: ts, description: '完成君子签运营商三要素核验，证书 ' + rec.certSn + ' 已生效' })
  sess.verified = true
  persist()
  return {
    authenticated: true,
    authRecordId: rec.id,
    authSerialNo: rec.authSerialNo,
    certSn: rec.certSn,
    certExpireTime: rec.certExpireTime,
    authState: 'PASSED',
  }
}

export function purgeAuthSession(authSessionToken) {
  if (!authSessionToken) return false
  return ephemeralSessions.delete(authSessionToken)
}
