import {handleLightApproval} from './approval-store.js'

export const sys = {setSysUserConfig: async () => ({demo: true})}
export const isPostLoginResourceReady = () => false
export const loadPostLoginResource = () => Promise.reject(new Error('当前离线样板不提供平台导出服务'))
export const ensurePostLoginResourcesReady = async () => true
export const safeAiData = data => data

export async function cAxios(path, method, d = {}) {
  if (String(path || '').startsWith('/lightApproval/')) {
    return handleLightApproval(path, method, d)
  }
  return {demo: true}
}

export const cAxiosForm = cAxios
export const cAxiosDownload = cAxios
export default {cAxios, cAxiosForm, cAxiosDownload}
