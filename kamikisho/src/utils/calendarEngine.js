import { Solar } from 'lunar-javascript'

export const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六']

export const MONTH_NAMES = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
]

// 精简筛选后的常见阳历节日：key 为 "M-D"
const SOLAR_FESTIVALS = {
  '1-1': { short: '元旦', full: '元旦' },
  '2-14': { short: '情人节', full: '情人节' },
  '3-8': { short: '妇女节', full: '国际妇女节' },
  '3-12': { short: '植树节', full: '植树节' },
  '4-1': { short: '愚人节', full: '愚人节' },
  '5-1': { short: '劳动节', full: '国际劳动节' },
  '5-4': { short: '青年节', full: '五四青年节' },
  '6-1': { short: '儿童节', full: '国际儿童节' },
  '7-1': { short: '建党节', full: '建党节' },
  '8-1': { short: '建军节', full: '建军节' },
  '9-10': { short: '教师节', full: '教师节' },
  '10-1': { short: '国庆节', full: '国庆节' },
  '10-31': { short: '万圣夜', full: '万圣节前夜' },
  '11-1': { short: '万圣节', full: '万圣节' },
  '12-24': { short: '平安夜', full: '平安夜' },
  '12-25': { short: '圣诞节', full: '圣诞节' },
}

// 精简筛选后的常见农历节日：key 为 "M-D"（仅非闰月）
const LUNAR_FESTIVALS = {
  '1-1': { short: '春节', full: '春节' },
  '1-15': { short: '元宵', full: '元宵节' },
  '2-2': { short: '龙抬头', full: '龙抬头' },
  '5-5': { short: '端午', full: '端午节' },
  '7-7': { short: '七夕', full: '七夕节' },
  '7-15': { short: '中元', full: '中元节' },
  '8-15': { short: '中秋', full: '中秋节' },
  '9-9': { short: '重阳', full: '重阳节' },
  '12-8': { short: '腊八', full: '腊八节' },
  '12-23': { short: '小年', full: '北方小年' },
}

// 按需缓存已计算过的年份（绝不一次性预计算二十年）
const _yearCache = new Map()
const MAX_CACHED_YEARS = 16

export function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`
}

export function makeDateKey(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`
}

export function getTodayInfo() {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const day = now.getDate()
  return {
    year,
    month,
    day,
    key: makeDateKey(year, month, day),
  }
}

export function parseDateKeyToUtcMs(dateKey) {
  const parts = String(dateKey).split('-')
  const y = Number(parts[0])
  const m = Number(parts[1])
  const d = Number(parts[2])
  return Date.UTC(y, m - 1, d)
}

export function diffDays(targetKey, baseKey) {
  const msPerDay = 86400000
  return Math.round((parseDateKeyToUtcMs(targetKey) - parseDateKeyToUtcMs(baseKey)) / msPerDay)
}

export function formatRelativeDays(delta) {
  if (delta === 0) return '今天'
  if (delta > 0) return `${delta} 天后`
  return `${Math.abs(delta)} 天前`
}

function getWeekFestival(month, day, weekIndex) {
  // 母亲节：5月第2个周日
  if (month === 5 && weekIndex === 0 && day >= 8 && day <= 14) {
    return { short: '母亲节', full: '母亲节' }
  }
  // 父亲节：6月第3个周日
  if (month === 6 && weekIndex === 0 && day >= 15 && day <= 21) {
    return { short: '父亲节', full: '父亲节' }
  }
  // 感恩节：11月第4个周四
  if (month === 11 && weekIndex === 4 && day >= 22 && day <= 28) {
    return { short: '感恩节', full: '感恩节' }
  }
  return null
}

function buildDayMeta(year, month, day, weekIndex) {
  const solar = Solar.fromYmd(year, month, day)
  const lunar = solar.getLunar()
  const lunarMonth = lunar.getMonth() // 负数表示闰月
  const lunarDay = lunar.getDay()
  const isLeapMonth = lunarMonth < 0
  const absLunarMonth = Math.abs(lunarMonth)

  const solarFest = SOLAR_FESTIVALS[`${month}-${day}`] || null
  let lunarFest = null
  if (!isLeapMonth) {
    lunarFest = LUNAR_FESTIVALS[`${absLunarMonth}-${lunarDay}`] || null
  }

  // 判断除夕：明天是农历正月初一
  if (!lunarFest && (absLunarMonth === 12) && lunarDay >= 29 && !isLeapMonth) {
    const nextSolar = solar.next(1)
    const nextLunar = nextSolar.getLunar()
    if (nextLunar.getMonth() === 1 && nextLunar.getDay() === 1) {
      lunarFest = { short: '除夕', full: '除夕' }
    }
  }

  const weekFest = getWeekFestival(month, day, weekIndex)
  const jieQi = lunar.getJieQi() || ''

  const lunarMonthName = `${isLeapMonth ? '闰' : ''}${lunar.getMonthInChinese()}月`
  const lunarDayName = lunar.getDayInChinese()

  // 显示优先级：常见/法定节日 > 二十四节气 > 初一显示月份 > 农历日期
  let subLabel = lunarDayName
  let subType = 'lunar' // 'festival' | 'jieqi' | 'month' | 'lunar'
  const festivalNames = []
  if (lunarFest) festivalNames.push(lunarFest.full)
  if (solarFest) festivalNames.push(solarFest.full)
  if (weekFest) festivalNames.push(weekFest.full)

  const primaryFest = lunarFest || solarFest || weekFest
  if (primaryFest) {
    subLabel = primaryFest.short
    subType = 'festival'
  } else if (jieQi) {
    subLabel = jieQi
    subType = 'jieqi'
  } else if (lunarDay === 1) {
    subLabel = lunarMonthName
    subType = 'month'
  }

  return {
    key: makeDateKey(year, month, day),
    year,
    month,
    day,
    weekIndex, // 0=周日, 6=周六
    isWeekend: weekIndex === 0 || weekIndex === 6,
    subLabel,
    subType,
    lunarFull: `${lunarMonthName}${lunarDayName}`,
    ganZhiYear: `${lunar.getYearInGanZhi()}年`,
    ganZhiMonth: `${lunar.getMonthInGanZhi()}月`,
    ganZhiDay: `${lunar.getDayInGanZhi()}日`,
    zodiac: lunar.getYearShengXiao(),
    jieQi,
    festivals: festivalNames,
  }
}

export function buildYearCalendar(year) {
  const safeYear = Math.max(1900, Math.min(2100, Number(year) || new Date().getFullYear()))
  if (_yearCache.has(safeYear)) {
    return _yearCache.get(safeYear)
  }

  const months = []
  let yearGanZhi = ''
  let yearZodiac = ''

  for (let m = 1; m <= 12; m += 1) {
    const firstDate = new Date(safeYear, m - 1, 1)
    const firstWeekDay = firstDate.getDay() // 0=周日
    const daysInMonth = new Date(safeYear, m, 0).getDate()

    const cells = []
    for (let lead = 0; lead < firstWeekDay; lead += 1) {
      cells.push({
        empty: true,
        key: `empty-${safeYear}-${m}-l-${lead}`,
      })
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const weekIndex = (firstWeekDay + d - 1) % 7
      const meta = buildDayMeta(safeYear, m, d, weekIndex)
      cells.push(meta)
      if (m === 6 && d === 1) {
        yearGanZhi = meta.ganZhiYear
        yearZodiac = meta.zodiac
      }
    }

    // 末尾补齐到 7 的倍数（不强制填 42 格，保持紧凑整齐）
    const remainder = cells.length % 7
    if (remainder !== 0) {
      const tailCount = 7 - remainder
      for (let t = 0; t < tailCount; t += 1) {
        cells.push({
          empty: true,
          key: `empty-${safeYear}-${m}-t-${t}`,
        })
      }
    }

    months.push({
      year: safeYear,
      month: m,
      label: MONTH_NAMES[m - 1],
      monthNum: pad2(m),
      cells,
      rowCount: cells.length / 7,
    })
  }

  const result = {
    year: safeYear,
    ganZhi: yearGanZhi,
    zodiac: yearZodiac,
    months,
  }

  if (_yearCache.size >= MAX_CACHED_YEARS) {
    const oldestKey = _yearCache.keys().next().value
    _yearCache.delete(oldestKey)
  }
  _yearCache.set(safeYear, result)
  return result
}
