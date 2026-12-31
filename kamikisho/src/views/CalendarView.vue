<template>
  <div class="cal-page">
    <!-- 顶部 HUD 工具栏 -->
    <header class="cal-topbar">
      <div class="cal-topbar-inner">
        <!-- 左侧：标题与干支 -->
        <div class="cal-brand">
          <span class="cal-brand-accent"></span>
          <v-icon size="20" color="#f59e0b" class="mr-1">{{ icons.calendar }}</v-icon>
          <span class="cal-title">万年历</span>
          <span v-if="calendarData.ganZhi" class="cal-ganzhi">
            {{ calendarData.ganZhi }} · {{ calendarData.zodiac }}
          </span>
        </div>

        <!-- 中间：年份下拉切换 -->
        <div class="cal-year-center">
          <button
            type="button"
            class="year-step-btn"
            :disabled="currentYear <= MIN_YEAR"
            title="上一年 (←)"
            aria-label="上一年"
            @click="stepYear(-1)"
          >
            <v-icon size="18" color="currentColor">{{ icons.chevronLeft }}</v-icon>
          </button>

          <div class="year-select-wrap">
            <select
              v-model.number="currentYear"
              class="year-select"
              aria-label="选择年份"
            >
              <option v-for="y in yearOptions" :key="y" :value="y">
                {{ y }} 年
              </option>
            </select>
            <v-icon size="16" color="#f59e0b" class="year-select-arrow">
              {{ icons.chevronDown }}
            </v-icon>
          </div>

          <button
            type="button"
            class="year-step-btn"
            :disabled="currentYear >= MAX_YEAR"
            title="下一年 (→)"
            aria-label="下一年"
            @click="stepYear(1)"
          >
            <v-icon size="18" color="currentColor">{{ icons.chevronRight }}</v-icon>
          </button>
        </div>

        <!-- 右侧：图例与数据状态 -->
        <div class="cal-legend">
          <span class="legend-item">
            <i class="legend-dot is-today"></i>今
          </span>
          <span class="legend-item">
            <i class="legend-dot is-off"></i>休
          </span>
          <span class="legend-item">
            <i class="legend-dot is-work"></i>班
          </span>
          <span class="legend-item">
            <i class="legend-dot is-fest"></i>节
          </span>
          <span class="holiday-status" :class="holidayStatusClass" :title="holidayStatusTitle">
            <i class="status-pulse"></i>
            <span class="status-label">{{ holidayStatusText }}</span>
          </span>
        </div>
      </div>
    </header>

    <!-- 12 个月均分网格 -->
    <main class="cal-main">
      <transition name="cal-year-swap" mode="out-in">
        <section :key="currentYear" class="cal-grid">
          <article
            v-for="month in calendarData.months"
            :key="month.month"
            :ref="'month-' + month.month"
            class="month-card"
            :class="{ 'is-current-month': isCurrentMonth(month.month) }"
          >
            <div class="month-header">
              <div class="month-title-group">
                <span class="month-num">{{ month.monthNum }}</span>
                <span class="month-name">{{ month.label }}</span>
              </div>
              <span v-if="isCurrentMonth(month.month)" class="month-now-tag">本月</span>
            </div>

            <div class="weekday-row">
              <span
                v-for="(w, wi) in WEEKDAYS"
                :key="w"
                class="weekday-cell"
                :class="{ 'is-weekend-head': wi === 0 || wi === 6 }"
              >
                {{ w }}
              </span>
            </div>

            <div class="days-grid">
              <template v-for="cell in month.cells">
                <div v-if="cell.empty" :key="cell.key" class="day-cell is-empty"></div>
                <button
                  v-else
                  :key="cell.key"
                  type="button"
                  class="day-cell"
                  :class="getDayClasses(cell)"
                  @click="selectDay(cell)"
                >
                  <span
                    v-if="getDayBadge(cell)"
                    class="day-badge"
                    :class="getDayBadge(cell).cls"
                  >
                    {{ getDayBadge(cell).text }}
                  </span>
                  <span class="day-solar">{{ cell.day }}</span>
                  <span class="day-sub" :class="'sub-' + cell.subType">
                    {{ cell.subLabel }}
                  </span>
                </button>
              </template>
            </div>
          </article>
        </section>
      </transition>
    </main>

    <!-- 底部悬浮 HUD 状态栏 -->
    <aside v-if="selectedDay" class="cal-hud-bar" aria-live="polite">
      <div class="hud-left">
        <span class="hud-date">{{ selectedDay.key }}</span>
        <span class="hud-weekday">周{{ WEEKDAYS[selectedDay.weekIndex] }}</span>
        <span class="hud-divider">|</span>
        <span class="hud-lunar">{{ selectedDay.ganZhiYear }} {{ selectedDay.lunarFull }}</span>
        <span
          v-for="fest in selectedDay.festivals"
          :key="fest"
          class="hud-tag is-fest"
        >
          {{ fest }}
        </span>
        <span v-if="selectedDay.jieQi" class="hud-tag is-jieqi">
          {{ selectedDay.jieQi }}
        </span>
        <span v-if="selectedHolidayTag" class="hud-tag" :class="selectedHolidayTag.cls">
          {{ selectedHolidayTag.text }}
        </span>
      </div>

      <div class="hud-right">
        <span class="hud-delta" :class="selectedDeltaClass">
          {{ selectedDeltaText }}
        </span>
      </div>
    </aside>

    <!-- 右下角固定「今」字按钮 -->
    <button
      type="button"
      class="today-fab"
      :class="{ 'is-away': !isViewingToday }"
      :title="isViewingToday ? '当前已是今天' : '返回今天 (T)'"
      aria-label="返回今天"
      @click="jumpToToday"
    >
      <span class="today-fab-char">今</span>
      <span v-if="!isViewingToday" class="today-fab-hint">回今日</span>
    </button>
  </div>
</template>

<script>
import {
  mdiCalendarMonth,
  mdiChevronDown,
  mdiChevronLeft,
  mdiChevronRight,
} from '@mdi/js'
import { fetchCalendarHolidays } from '@/utils/analytics'
import {
  WEEKDAYS,
  buildYearCalendar,
  diffDays,
  formatRelativeDays,
  getTodayInfo,
} from '@/utils/calendarEngine'

const MIN_YEAR = 1900
const MAX_YEAR = 2100

// 节假日请求结果内存缓存
const _holidayCache = new Map()

export default {
  name: 'CalendarView',
  data() {
    const today = getTodayInfo()
    return {
      MIN_YEAR,
      MAX_YEAR,
      WEEKDAYS,
      icons: {
        calendar: mdiCalendarMonth,
        chevronLeft: mdiChevronLeft,
        chevronRight: mdiChevronRight,
        chevronDown: mdiChevronDown,
      },
      today,
      currentYear: today.year,
      selectedKey: today.key,
      holidayMap: {},
      holidayStatus: 'idle', // 'idle' | 'loading' | 'ok' | 'fallback'
      holidaySource: '',
      _activeHolidayReq: 0,
    }
  },
  computed: {
    yearOptions() {
      const list = []
      for (let y = MIN_YEAR; y <= MAX_YEAR; y += 1) {
        list.push(y)
      }
      return list
    },
    calendarData() {
      return buildYearCalendar(this.currentYear)
    },
    dayLookupMap() {
      const map = Object.create(null)
      const months = this.calendarData.months
      for (let i = 0; i < months.length; i += 1) {
        const cells = months[i].cells
        for (let j = 0; j < cells.length; j += 1) {
          const c = cells[j]
          if (!c.empty) {
            map[c.key] = c
          }
        }
      }
      return map
    },
    selectedDay() {
      if (this.dayLookupMap[this.selectedKey]) {
        return this.dayLookupMap[this.selectedKey]
      }
      // 切换年份后若选中日期不在当前年，回退到今日（如果在当年）或 1 月 1 日
      if (this.currentYear === this.today.year && this.dayLookupMap[this.today.key]) {
        return this.dayLookupMap[this.today.key]
      }
      return this.dayLookupMap[`${this.currentYear}-01-01`] || null
    },
    selectedDelta() {
      if (!this.selectedDay) return 0
      return diffDays(this.selectedDay.key, this.today.key)
    },
    selectedDeltaText() {
      return formatRelativeDays(this.selectedDelta)
    },
    selectedDeltaClass() {
      if (this.selectedDelta === 0) return 'is-today'
      if (this.selectedDelta > 0) return 'is-future'
      return 'is-past'
    },
    selectedHolidayTag() {
      if (!this.selectedDay) return null
      const info = this.holidayMap[this.selectedDay.key]
      if (info) {
        if (info.isOffDay) {
          return {
            text: info.name ? `法定休 · ${info.name}` : '法定休息日',
            cls: 'is-off',
          }
        }
        return {
          text: info.name ? `调休班 · ${info.name}` : '调休工作日',
          cls: 'is-work',
        }
      }
      if (this.selectedDay.isWeekend) {
        return { text: '周末休', cls: 'is-weekend' }
      }
      return { text: '工作日', cls: 'is-normal' }
    },
    isViewingToday() {
      return (
        this.currentYear === this.today.year &&
        this.selectedDay &&
        this.selectedDay.key === this.today.key
      )
    },
    holidayStatusClass() {
      if (this.holidayStatus === 'ok') return 'is-ok'
      if (this.holidayStatus === 'loading') return 'is-loading'
      return 'is-fallback'
    },
    holidayStatusText() {
      if (this.holidayStatus === 'loading') return '同步中…'
      if (this.holidayStatus === 'ok') return '法定休班'
      return '周末参考'
    },
    holidayStatusTitle() {
      if (this.holidayStatus === 'ok') {
        return `已加载 ${this.currentYear} 年中国法定节假日/调休数据（来源：${this.holidaySource || '缓存'}）`
      }
      if (this.holidayStatus === 'loading') {
        return `正在获取 ${this.currentYear} 年法定节假日数据…`
      }
      return `暂无 ${this.currentYear} 年法定节假日数据，已按周末高亮参考`
    },
  },
  watch: {
    currentYear(newYear, oldYear) {
      if (newYear !== oldYear) {
        this.loadYearHolidays(newYear)
        // 如果切换年份时选中日期不在新年份，更新选中日期为当年今日或 1 月 1 日
        if (newYear === this.today.year) {
          this.selectedKey = this.today.key
        } else if (!this.selectedKey.startsWith(`${newYear}-`)) {
          this.selectedKey = `${newYear}-01-01`
        }
      }
    },
  },
  methods: {
    isCurrentMonth(monthNum) {
      return this.currentYear === this.today.year && monthNum === this.today.month
    },
    stepYear(delta) {
      const next = this.currentYear + delta
      if (next >= MIN_YEAR && next <= MAX_YEAR) {
        this.currentYear = next
      }
    },
    selectDay(cell) {
      this.selectedKey = cell.key
    },
    jumpToToday() {
      const latest = getTodayInfo()
      this.today = latest
      const needYearChange = this.currentYear !== latest.year
      this.currentYear = latest.year
      this.selectedKey = latest.key
      this.$nextTick(() => {
        const delay = needYearChange ? 220 : 0
        setTimeout(() => {
          const refArr = this.$refs[`month-${latest.month}`]
          const el = Array.isArray(refArr) ? refArr[0] : refArr
          if (el && typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }
        }, delay)
      })
    },
    getDayBadge(cell) {
      const info = this.holidayMap[cell.key]
      if (!info) return null
      if (info.isOffDay) {
        return { text: '休', cls: 'is-off' }
      }
      return { text: '班', cls: 'is-work' }
    },
    getDayClasses(cell) {
      const info = this.holidayMap[cell.key]
      const isOffDay = info ? Boolean(info.isOffDay) : false
      const isWorkMakeup = info ? !info.isOffDay : false
      const isWeekendRest = !info && cell.isWeekend
      const isToday = cell.key === this.today.key
      const isSelected = this.selectedDay && cell.key === this.selectedDay.key

      return {
        'is-today': isToday,
        'is-selected': isSelected,
        'is-off-day': isOffDay,
        'is-makeup-work': isWorkMakeup,
        'is-weekend-rest': isWeekendRest,
        'is-festival': cell.subType === 'festival',
      }
    },
    async loadYearHolidays(year) {
      if (_holidayCache.has(year)) {
        const cached = _holidayCache.get(year)
        this.holidayMap = cached.days
        this.holidayStatus = cached.ok ? 'ok' : 'fallback'
        this.holidaySource = cached.source
        return
      }

      const reqId = (this._activeHolidayReq || 0) + 1
      this._activeHolidayReq = reqId
      this.holidayStatus = 'loading'
      this.holidayMap = {}
      this.holidaySource = ''

      try {
        const res = await fetchCalendarHolidays(year)
        if (this._activeHolidayReq !== reqId) return
        if (res && res.ok && res.days && Object.keys(res.days).length > 0) {
          const entry = {
            ok: true,
            days: res.days,
            source: res.source || 'latelan',
          }
          _holidayCache.set(year, entry)
          this.holidayMap = entry.days
          this.holidayStatus = 'ok'
          this.holidaySource = entry.source
        } else {
          const entry = { ok: false, days: {}, source: '' }
          // 不对 2020-2030 近期失败永久缓存，允许刷新重试
          if (year < 2000 || year > new Date().getFullYear() + 2) {
            _holidayCache.set(year, entry)
          }
          this.holidayMap = {}
          this.holidayStatus = 'fallback'
          this.holidaySource = ''
        }
      } catch (e) {
        if (this._activeHolidayReq !== reqId) return
        this.holidayMap = {}
        this.holidayStatus = 'fallback'
        this.holidaySource = ''
      }
    },
    onKeydown(e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : ''
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        this.stepYear(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        this.stepYear(1)
      } else if (e.key === 't' || e.key === 'T' || e.key === 'Home') {
        e.preventDefault()
        this.jumpToToday()
      }
    },
  },
  mounted() {
    this.loadYearHolidays(this.currentYear)
    window.addEventListener('keydown', this.onKeydown)
  },
  beforeDestroy() {
    window.removeEventListener('keydown', this.onKeydown)
  },
}
</script>

<style scoped lang="less">
.cal-page {
  min-height: calc(100vh - 56px);
  background:
    radial-gradient(ellipse 80% 45% at 50% -10%, rgba(245, 158, 11, 0.12), transparent 65%),
    radial-gradient(ellipse 60% 40% at 88% 92%, rgba(56, 189, 248, 0.08), transparent 60%),
    linear-gradient(180deg, #090e1a 0%, #0d1526 50%, #0a101d 100%);
  color: #e2e8f0;
  padding: 14px 16px 88px;
  font-family: 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', system-ui, sans-serif;
  box-sizing: border-box;
  position: relative;
}

/* ===== 顶部 HUD 工具栏 ===== */
.cal-topbar {
  max-width: 1920px;
  margin: 0 auto 14px;
  background: rgba(15, 23, 42, 0.82);
  border: 1px solid rgba(148, 163, 184, 0.18);
  border-radius: 4px;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.32);
}

.cal-topbar-inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 10px 16px;
}

.cal-brand {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.cal-brand-accent {
  width: 3px;
  height: 18px;
  background: linear-gradient(180deg, #f59e0b 0%, #ef4444 100%);
  border-radius: 1px;
  margin-right: 4px;
}

.cal-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.12em;
  color: #f8fafc;
  white-space: nowrap;
}

.cal-ganzhi {
  margin-left: 8px;
  padding: 2px 8px;
  font-size: 11.5px;
  letter-spacing: 0.06em;
  color: #fbbf24;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.28);
  border-radius: 2px;
  white-space: nowrap;
}

/* 顶部居中年份选择器 */
.cal-year-center {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.year-step-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  color: #cbd5e1;
  background: rgba(30, 41, 59, 0.85);
  border: 1px solid rgba(148, 163, 184, 0.24);
  border-radius: 3px;
  cursor: pointer;
  transition: color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease, transform 0.1s ease;

  &:hover:not(:disabled) {
    color: #fbbf24;
    border-color: rgba(245, 158, 11, 0.6);
    background: rgba(245, 158, 11, 0.12);
  }

  &:active:not(:disabled) {
    transform: scale(0.94);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.year-select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.year-select {
  appearance: none;
  -webkit-appearance: none;
  height: 34px;
  padding: 0 32px 0 18px;
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
  color: #f8fafc;
  background: rgba(15, 23, 42, 0.95);
  border: 1px solid rgba(245, 158, 11, 0.45);
  border-radius: 3px;
  cursor: pointer;
  outline: none;
  transition: border-color 0.18s ease, box-shadow 0.18s ease;

  &:hover,
  &:focus {
    border-color: #f59e0b;
    box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.2);
  }

  option {
    background: #0f172a;
    color: #f1f5f9;
    font-size: 14px;
  }
}

.year-select-arrow {
  position: absolute;
  right: 9px;
  pointer-events: none;
}

/* 右侧图例与同步状态 */
.cal-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  font-size: 12px;
  color: #94a3b8;
  flex-wrap: wrap;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.legend-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;

  &.is-today {
    background: #38bdf8;
    box-shadow: 0 0 6px rgba(56, 189, 248, 0.7);
  }

  &.is-off {
    background: #f43f5e;
  }

  &.is-work {
    background: #f59e0b;
  }

  &.is-fest {
    background: #fb923c;
  }
}

.holiday-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 8px;
  border-radius: 2px;
  font-size: 11px;
  border: 1px solid rgba(148, 163, 184, 0.22);
  background: rgba(30, 41, 59, 0.6);
  white-space: nowrap;

  .status-pulse {
    width: 6px;
    height: 6px;
    border-radius: 1px;
    background: #64748b;
  }

  &.is-ok {
    color: #34d399;
    border-color: rgba(16, 185, 129, 0.35);
    background: rgba(16, 185, 129, 0.1);

    .status-pulse {
      background: #10b981;
      box-shadow: 0 0 6px rgba(16, 185, 129, 0.8);
    }
  }

  &.is-loading {
    color: #38bdf8;
    border-color: rgba(56, 189, 248, 0.35);

    .status-pulse {
      background: #38bdf8;
    }
  }

  &.is-fallback {
    color: #94a3b8;

    .status-pulse {
      background: #64748b;
    }
  }
}

/* ===== 12 个月均分网格（仅使用整除 12 的列数：6 / 4 / 3 / 2 / 1） ===== */
.cal-main {
  max-width: 1920px;
  margin: 0 auto;
}

.cal-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}

@media screen and (max-width: 1519px) {
  .cal-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
}

@media screen and (max-width: 1119px) {
  .cal-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }

  .cal-topbar-inner {
    grid-template-columns: 1fr;
    justify-items: center;
    gap: 10px;
  }

  .cal-brand,
  .cal-legend {
    justify-content: center;
  }
}

@media screen and (max-width: 819px) {
  .cal-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}

@media screen and (max-width: 539px) {
  .cal-page {
    padding: 10px 10px 96px;
  }

  .cal-grid {
    grid-template-columns: repeat(1, minmax(0, 1fr));
    gap: 12px;
  }
}

/* ===== 单月卡片 ===== */
.month-card {
  display: flex;
  flex-direction: column;
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 4px;
  padding: 10px 8px 8px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: rgba(148, 163, 184, 0.34);
  }

  &.is-current-month {
    border-color: rgba(56, 189, 248, 0.45);
    box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.15), 0 8px 24px rgba(2, 132, 199, 0.14);
  }
}

.month-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 7px;
  margin-bottom: 6px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14);
}

.month-title-group {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.month-num {
  font-size: 16px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #f59e0b;
  letter-spacing: 0.04em;
}

.month-name {
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
  letter-spacing: 0.06em;
}

.month-now-tag {
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #38bdf8;
  background: rgba(56, 189, 248, 0.12);
  border: 1px solid rgba(56, 189, 248, 0.38);
  border-radius: 2px;
  padding: 1px 5px;
}

.weekday-row {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
  margin-bottom: 4px;
}

.weekday-cell {
  text-align: center;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  padding: 2px 0;
  user-select: none;

  &.is-weekend-head {
    color: rgba(251, 113, 133, 0.8);
  }
}

.days-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
}

/* ===== 单日单元格 ===== */
.day-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 4px 1px 3px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: rgba(30, 41, 59, 0.25);
  color: #e2e8f0;
  cursor: pointer;
  outline: none;
  user-select: none;
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease,
    transform 0.1s ease,
    box-shadow 0.14s ease;

  &.is-empty {
    background: transparent;
    border-color: transparent;
    cursor: default;
    pointer-events: none;
  }

  &:not(.is-empty):hover {
    background: rgba(51, 65, 85, 0.65);
    border-color: rgba(148, 163, 184, 0.38);
    z-index: 2;
  }

  &:not(.is-empty):active {
    transform: scale(0.95);
  }

  &.is-weekend-rest {
    background: rgba(244, 63, 94, 0.08);

    .day-solar {
      color: #fda4af;
    }
  }

  &.is-off-day {
    background: rgba(244, 63, 94, 0.18);
    border-color: rgba(244, 63, 94, 0.28);

    .day-solar {
      color: #fecdd3;
    }
  }

  &.is-makeup-work {
    background: rgba(245, 158, 11, 0.11);
    border-color: rgba(245, 158, 11, 0.25);
  }

  &.is-today {
    background: rgba(14, 165, 233, 0.2);
    border-color: #38bdf8;
    box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.25), 0 0 10px rgba(56, 189, 248, 0.22);
    z-index: 3;

    .day-solar {
      color: #f0f9ff;
      font-weight: 800;
    }
  }

  &.is-selected {
    border-color: #10b981;
    background: rgba(16, 185, 129, 0.18);
    box-shadow: 0 0 0 1px rgba(16, 185, 129, 0.45), 0 0 14px rgba(16, 185, 129, 0.28);
    z-index: 4;

    .day-solar {
      color: #ffffff;
    }
  }

  &.is-today.is-selected {
    border-color: #38bdf8;
    background: rgba(14, 165, 233, 0.28);
    box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.55), 0 0 14px rgba(56, 189, 248, 0.32);
  }
}

.day-badge {
  position: absolute;
  top: 1px;
  right: 1px;
  font-size: 8.5px;
  line-height: 1;
  font-weight: 700;
  padding: 1px 2px;
  border-radius: 1px;
  letter-spacing: 0;

  &.is-off {
    color: #fff1f2;
    background: #e11d48;
  }

  &.is-work {
    color: #1c1917;
    background: #f59e0b;
  }
}

.day-solar {
  font-size: 13.5px;
  line-height: 1.15;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #f1f5f9;
}

.day-sub {
  margin-top: 2px;
  font-size: 9.5px;
  line-height: 1.1;
  color: #7c8ca3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
  letter-spacing: -0.02em;

  &.sub-festival {
    color: #fb923c;
    font-weight: 600;
  }

  &.sub-jieqi {
    color: #34d399;
    font-weight: 600;
  }

  &.sub-month {
    color: #38bdf8;
    font-weight: 600;
  }
}

/* ===== 底部悬浮 HUD 状态栏 ===== */
.cal-hud-bar {
  position: fixed;
  left: 50%;
  bottom: 16px;
  transform: translateX(-50%);
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  max-width: calc(100vw - 104px);
  padding: 9px 14px;
  background: rgba(15, 23, 42, 0.92);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 4px;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.48);
}

.hud-left {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
  font-size: 13px;
}

.hud-date {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #f8fafc;
  letter-spacing: 0.04em;
}

.hud-weekday {
  color: #94a3b8;
  font-size: 12.5px;
}

.hud-divider {
  color: rgba(148, 163, 184, 0.35);
}

.hud-lunar {
  color: #cbd5e1;
  font-size: 12.5px;
}

.hud-tag {
  padding: 1px 6px;
  border-radius: 2px;
  font-size: 11px;
  font-weight: 600;
  border: 1px solid transparent;
  white-space: nowrap;

  &.is-fest {
    color: #fdba74;
    background: rgba(249, 115, 22, 0.14);
    border-color: rgba(249, 115, 22, 0.35);
  }

  &.is-jieqi {
    color: #6ee7b7;
    background: rgba(16, 185, 129, 0.14);
    border-color: rgba(16, 185, 129, 0.35);
  }

  &.is-off {
    color: #fda4af;
    background: rgba(244, 63, 94, 0.16);
    border-color: rgba(244, 63, 94, 0.38);
  }

  &.is-work {
    color: #fcd34d;
    background: rgba(245, 158, 11, 0.16);
    border-color: rgba(245, 158, 11, 0.38);
  }

  &.is-weekend {
    color: #fda4af;
    background: rgba(244, 63, 94, 0.1);
    border-color: rgba(244, 63, 94, 0.24);
  }

  &.is-normal {
    color: #94a3b8;
    background: rgba(51, 65, 85, 0.45);
    border-color: rgba(148, 163, 184, 0.2);
  }
}

.hud-right {
  flex-shrink: 0;
}

.hud-delta {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 2px;
  font-size: 13px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.05em;
  white-space: nowrap;

  &.is-today {
    color: #e0f2fe;
    background: rgba(14, 165, 233, 0.25);
    border: 1px solid rgba(56, 189, 248, 0.6);
  }

  &.is-future {
    color: #d1fae5;
    background: rgba(16, 185, 129, 0.22);
    border: 1px solid rgba(16, 185, 129, 0.55);
  }

  &.is-past {
    color: #fef3c7;
    background: rgba(245, 158, 11, 0.22);
    border: 1px solid rgba(245, 158, 11, 0.55);
  }
}

/* ===== 右下角固定「今」字按钮 ===== */
.today-fab {
  position: fixed;
  right: 18px;
  bottom: 16px;
  z-index: 25;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  color: #38bdf8;
  background: rgba(15, 23, 42, 0.94);
  border: 1px solid rgba(56, 189, 248, 0.45);
  border-radius: 4px;
  cursor: pointer;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);
  transition: transform 0.14s ease, border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;

  &:hover {
    transform: translateY(-2px);
    background: rgba(14, 165, 233, 0.22);
    border-color: #38bdf8;
    box-shadow: 0 12px 28px rgba(14, 165, 233, 0.32);
  }

  &:active {
    transform: scale(0.94);
  }

  &.is-away {
    color: #fff;
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.92), rgba(2, 132, 199, 0.92));
    border-color: #7dd3fc;
    box-shadow: 0 0 0 2px rgba(56, 189, 248, 0.28), 0 12px 28px rgba(14, 165, 233, 0.38);
  }
}

.today-fab-char {
  font-size: 20px;
  font-weight: 800;
  line-height: 1;
}

.today-fab-hint {
  margin-top: 2px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  opacity: 0.92;
}

/* ===== 切换年份过渡动画 ===== */
.cal-year-swap-enter-active,
.cal-year-swap-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.cal-year-swap-enter {
  opacity: 0;
  transform: translateY(6px);
}

.cal-year-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media screen and (max-width: 640px) {
  .cal-hud-bar {
    left: 10px;
    right: 72px;
    transform: none;
    max-width: none;
    padding: 8px 10px;
    gap: 8px;
  }

  .hud-left {
    gap: 6px;
    font-size: 12px;
  }

  .hud-delta {
    padding: 2px 7px;
    font-size: 12px;
  }

  .today-fab {
    right: 10px;
    width: 48px;
    height: 48px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cal-year-swap-enter-active,
  .cal-year-swap-leave-active,
  .day-cell,
  .year-step-btn,
  .today-fab {
    transition: none;
  }
}
</style>
