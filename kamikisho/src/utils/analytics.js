function getApiBase() {
  const runtimeCfg = typeof window !== 'undefined' && window.__APP_CONFIG__
  const base = (runtimeCfg && runtimeCfg.apiBaseUrl) || import.meta.env.VITE_API_BASE || ''
  return String(base).replace(/\/+$/, '')
}

function apiUrl(path) {
  return `${getApiBase()}${path}`
}

export function detectBrowser() {
  if (typeof navigator === 'undefined') return 'Unknown'
  const ua = navigator.userAgent || ''
  const lower = ua.toLowerCase()

  if (lower.includes('edg/') || lower.includes('edge/')) return 'Edge'
  if (lower.includes('opr/') || lower.includes('opera')) return 'Opera'
  if (lower.includes('micromessenger')) return 'WeChat'
  if (lower.includes('qqbrowser')) return 'QQ Browser'
  if (lower.includes('quark')) return 'Quark'
  if (lower.includes('ucbrowser')) return 'UC Browser'
  if (lower.includes('360se') || lower.includes('360ee') || lower.includes('qihu')) return '360 Browser'
  if (lower.includes('brave')) return 'Brave'
  if (navigator.brave && typeof navigator.brave.isBrave === 'function') return 'Brave'
  if (lower.includes('firefox/') || lower.includes('fxios/')) return 'Firefox'
  if (lower.includes('chrome/') || lower.includes('crios/')) return 'Chrome'
  if (lower.includes('safari/')) return 'Safari'
  return 'Other'
}

function sendJsonBeacon(path, payload) {
  const url = apiUrl(path)
  const body = JSON.stringify(payload)

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon(url, blob)) {
        return
      }
    }
  } catch (e) {
    // fallback to fetch below
  }

  try {
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {})
  } catch (e) {
    // ignore network errors silently
  }
}

export function reportVisit() {
  try {
    fetch(apiUrl('/api/visit'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ browser: detectBrowser() }),
    }).catch(() => {})
  } catch (e) {
    // ignore network errors silently
  }
}

export function reportLinkClick({ name, url, category = '' }) {
  if (!name || !url) return
  sendJsonBeacon('/api/click', { name, url, category })
}

export function reportSearch({ keyword, engine = '' }) {
  const trimmed = (keyword || '').trim()
  if (!trimmed || trimmed.toLowerCase() === 'tamago') return
  sendJsonBeacon('/api/search', { keyword: trimmed, engine })
}

export async function fetchHotSearches(limit = 8) {
  try {
    const res = await fetch(apiUrl(`/api/search/hot?limit=${encodeURIComponent(limit)}`))
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data.items) ? data.items : []
  } catch (e) {
    return []
  }
}

export async function fetchStats(top = 20) {
  const res = await fetch(apiUrl(`/api/stats?top=${encodeURIComponent(top)}`))
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json()
}

export async function fetchRecentLogs(limit = 30) {
  const res = await fetch(apiUrl(`/api/stats/recent?limit=${encodeURIComponent(limit)}`))
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json()
}

export async function fetchExchangeRates(base = 'JPY') {
  const res = await fetch(apiUrl(`/api/rates?base=${encodeURIComponent(base)}`))
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json()
}

export async function fetchCalendarHolidays(year) {
  const res = await fetch(apiUrl(`/api/calendar/holidays?year=${encodeURIComponent(year)}`))
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`)
  }
  return res.json()
}
