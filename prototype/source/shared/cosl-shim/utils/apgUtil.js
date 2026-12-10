export default {
  isEmpty(v) {
    return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
  },
  filterEmptyObject(obj = {}) {
    const out = {}
    for (const [k, v] of Object.entries(obj || {})) {
      if (v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0)) {
        out[k] = v
      }
    }
    return out
  },
  dateTimeRangeShortcuts() {
    return []
  },
  getCurrentDateToYMDHMSNoSplit() {
    const d = new Date()
    const p = n => String(n).padStart(2, '0')
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
  },
  handleSortChange({ prop, order }, sortField, form, cb) {
    if (prop) {
      form.orderBys = order ? `${prop} ${order}` : undefined
    }
    if (typeof cb === 'function') cb()
  },
}
