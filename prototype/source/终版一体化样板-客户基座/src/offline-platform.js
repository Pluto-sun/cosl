export const sys = { setSysUserConfig: async () => ({demo: true}) }
export const isPostLoginResourceReady = () => false
export const loadPostLoginResource = () => Promise.reject(new Error('当前离线样板不提供平台导出服务'))
export const safeAiData = data => data
