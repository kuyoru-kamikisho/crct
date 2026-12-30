<template>
  <div class="calc-page" :class="{ 'is-fullscreen': isFullscreen }">
    <div class="calc-shell">
      <!-- 顶部工具栏 -->
      <header class="calc-header">
        <div class="calc-brand">
          <v-icon color="#10b981" class="mr-2">{{ icons.calc }}</v-icon>
          <span class="calc-title">汇计算</span>
        </div>

        <div class="calc-header-right">
          <div class="calc-mode-switch">
            <button
              type="button"
              class="mode-btn"
              :class="{ 'is-active': mode === 'standard' }"
              @click="mode = 'standard'"
            >
              普通
            </button>
            <button
              type="button"
              class="mode-btn"
              :class="{ 'is-active': mode === 'currency' }"
              @click="mode = 'currency'"
            >
              汇率
            </button>
          </div>

          <button
            type="button"
            class="fullscreen-btn"
            :title="isFullscreen ? '退出全屏' : '全屏使用'"
            :aria-label="isFullscreen ? '退出全屏' : '全屏使用'"
            @click="toggleFullscreen"
          >
            <v-icon size="18" color="rgba(255,255,255,0.82)">
              {{ isFullscreen ? icons.fullscreenExit : icons.fullscreen }}
            </v-icon>
          </button>
        </div>
      </header>

      <!-- 显示区 -->
      <section class="calc-display">
        <!-- 第一行：表达式输入与计算结果 + 源货币 -->
        <div class="display-row primary-row">
          <div class="expr-area">
            <input
              ref="exprInput"
              v-model="expression"
              type="text"
              inputmode="none"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              class="expr-input"
              placeholder="输入表达式，如 (1000*2)/5"
              @focus="syncCaret"
              @click="syncCaret"
              @keyup="syncCaret"
              @keydown="onKeydown"
            />
            <div class="expr-result-line">
              <span v-if="evalResult.error" class="expr-error">{{ evalResult.error }}</span>
              <span v-else-if="evalResult.ok" class="expr-preview">= {{ formattedPreview }}</span>
              <span v-else class="expr-placeholder">支持括号、√、^、三角函数、π、e、!</span>
            </div>
          </div>

          <div v-if="mode === 'currency'" class="currency-select-wrap">
            <select v-model="fromCurrency" class="currency-select" aria-label="源货币">
              <option v-for="c in currencies" :key="'from-' + c.code" :value="c.code">
                {{ c.flag }} {{ c.code }}
              </option>
            </select>
            <span class="currency-name">{{ currencyName(fromCurrency) }}</span>
          </div>
        </div>

        <!-- 第二行（汇率模式）：换算结果 + 目标货币 -->
        <template v-if="mode === 'currency'">
          <div class="currency-divider">
            <span class="unit-rate-text">
              {{ unitRateText }}
            </span>
            <button
              type="button"
              class="swap-btn"
              title="交换货币"
              aria-label="交换货币"
              @click="swapCurrencies"
            >
              <v-icon small color="#38bdf8">{{ icons.swap }}</v-icon>
            </button>
          </div>

          <div class="display-row converted-row">
            <div class="converted-area">
              <div class="converted-value">{{ convertedDisplay }}</div>
              <div class="converted-sub">
                {{ evalResult.ok ? `${formattedPreview} ${fromCurrency}` : `0 ${fromCurrency}` }} 约合
              </div>
            </div>

            <div class="currency-select-wrap">
              <select v-model="toCurrency" class="currency-select" aria-label="目标货币">
                <option v-for="c in currencies" :key="'to-' + c.code" :value="c.code">
                  {{ c.flag }} {{ c.code }}
                </option>
              </select>
              <span class="currency-name">{{ currencyName(toCurrency) }}</span>
            </div>
          </div>

          <!-- 实时汇率查询状态栏 -->
          <div class="rate-status-bar">
            <div class="status-left">
              <span
                class="status-dot"
                :class="{
                  'is-ok': rateStatus === 'ok',
                  'is-error': rateStatus === 'error',
                  'is-loading': rateLoading,
                }"
              ></span>
              <span class="status-label">{{ rateStatusText }}</span>
              <span v-if="lastRateTime" class="status-time">上次查询 {{ lastRateTime }}</span>
              <span v-if="rateSource && rateStatus === 'ok'" class="status-source">· {{ rateSource }}</span>
            </div>
            <button
              type="button"
              class="rate-refresh-btn"
              :disabled="rateLoading"
              title="立即刷新汇率（每 5 秒自动查询）"
              @click="loadRates(true)"
            >
              <v-icon x-small color="rgba(255,255,255,0.75)" :class="{ 'is-spinning': rateLoading }">
                {{ icons.refresh }}
              </v-icon>
            </button>
          </div>
          <div v-if="rateError" class="rate-error-tip">
            {{ rateError }}（保留上次成功汇率用于估算）
          </div>
        </template>
      </section>

      <!-- 快捷辅助栏：角度制 / 科学键展开 / 历史 -->
      <div class="calc-subbar">
        <div class="subbar-left">
          <button
            type="button"
            class="pill-toggle"
            :class="{ 'is-active': angleMode === 'deg' }"
            @click="toggleAngleMode"
          >
            {{ angleMode.toUpperCase() }}
          </button>
          <button
            type="button"
            class="pill-toggle"
            :class="{ 'is-active': showScientific }"
            @click="showScientific = !showScientific"
          >
            科学键盘
          </button>
        </div>
        <button
          v-if="history.length"
          type="button"
          class="pill-toggle"
          :class="{ 'is-active': showHistory }"
          @click="showHistory = !showHistory"
        >
          历史 ({{ history.length }})
        </button>
      </div>

      <!-- 历史记录折叠条 -->
      <transition name="k-slide">
        <div v-if="showHistory && history.length" class="history-strip">
          <button
            v-for="(item, idx) in history"
            :key="idx"
            type="button"
            class="history-chip"
            @click="restoreHistory(item)"
          >
            <span class="h-expr">{{ item.expr }}</span>
            <span class="h-res">= {{ item.result }}</span>
          </button>
          <button type="button" class="history-clear" @click="clearHistory">清空</button>
        </div>
      </transition>

      <!-- 科学函数键盘 -->
      <transition name="k-slide">
        <div v-if="showScientific" class="sci-grid">
          <button
            v-for="key in scientificKeys"
            :key="key.label"
            type="button"
            class="calc-key key-sci"
            @click="pressKey(key.insert)"
          >
            {{ key.label }}
          </button>
        </div>
      </transition>

      <!-- 主数字/运算键盘（手机端大热区优化） -->
      <div class="main-grid">
        <button type="button" class="calc-key key-func" @click="clearAll">AC</button>
        <button type="button" class="calc-key key-func" aria-label="退格" @click="backspace">
          <v-icon size="20" color="rgba(255,255,255,0.9)">{{ icons.backspace }}</v-icon>
        </button>
        <button type="button" class="calc-key key-op" @click="pressKey('%')">%</button>
        <button type="button" class="calc-key key-op" @click="pressKey('÷')">÷</button>

        <button type="button" class="calc-key key-num" @click="pressKey('7')">7</button>
        <button type="button" class="calc-key key-num" @click="pressKey('8')">8</button>
        <button type="button" class="calc-key key-num" @click="pressKey('9')">9</button>
        <button type="button" class="calc-key key-op" @click="pressKey('×')">×</button>

        <button type="button" class="calc-key key-num" @click="pressKey('4')">4</button>
        <button type="button" class="calc-key key-num" @click="pressKey('5')">5</button>
        <button type="button" class="calc-key key-num" @click="pressKey('6')">6</button>
        <button type="button" class="calc-key key-op" @click="pressKey('-')">−</button>

        <button type="button" class="calc-key key-num" @click="pressKey('1')">1</button>
        <button type="button" class="calc-key key-num" @click="pressKey('2')">2</button>
        <button type="button" class="calc-key key-num" @click="pressKey('3')">3</button>
        <button type="button" class="calc-key key-op" @click="pressKey('+')">+</button>

        <button type="button" class="calc-key key-num key-wide" @click="pressKey('0')">0</button>
        <button type="button" class="calc-key key-num" @click="pressKey('.')">.</button>
        <button type="button" class="calc-key key-equals" @click="commitCalculation">=</button>
      </div>
    </div>
  </div>
</template>

<script>
import {
  mdiBackspaceOutline,
  mdiCalculatorVariant,
  mdiFullscreen,
  mdiFullscreenExit,
  mdiRefresh,
  mdiSwapVertical,
} from '@mdi/js'
import { evaluateExpression, formatCurrency, formatNumber } from '@/utils/calcEngine'
import { fetchExchangeRates } from '@/utils/analytics'

const HISTORY_KEY = 'k_calc_history'
const RATE_POLL_MS = 5000

const CURRENCIES = [
  { code: 'JPY', name: '日元', flag: '🇯🇵' },
  { code: 'CNY', name: '人民币', flag: '🇨🇳' },
  { code: 'USD', name: '美元', flag: '🇺🇸' },
  { code: 'EUR', name: '欧元', flag: '🇪🇺' },
  { code: 'GBP', name: '英镑', flag: '🇬🇧' },
  { code: 'HKD', name: '港币', flag: '🇭🇰' },
  { code: 'TWD', name: '新台币', flag: '🇹🇼' },
  { code: 'KRW', name: '韩元', flag: '🇰🇷' },
  { code: 'SGD', name: '新加坡元', flag: '🇸🇬' },
  { code: 'AUD', name: '澳元', flag: '🇦🇺' },
  { code: 'CAD', name: '加元', flag: '🇨🇦' },
  { code: 'CHF', name: '瑞士法郎', flag: '🇨🇭' },
  { code: 'THB', name: '泰铢', flag: '🇹🇭' },
  { code: 'MYR', name: '马来西亚林吉特', flag: '🇲🇾' },
]

export default {
  name: 'CalcView',
  data() {
    return {
      icons: {
        calc: mdiCalculatorVariant,
        swap: mdiSwapVertical,
        refresh: mdiRefresh,
        backspace: mdiBackspaceOutline,
        fullscreen: mdiFullscreen,
        fullscreenExit: mdiFullscreenExit,
      },
      mode: 'currency',
      isFullscreen: false,
      expression: '',
      angleMode: 'deg',
      showScientific: true,
      showHistory: false,
      history: [],
      currencies: CURRENCIES,
      fromCurrency: 'JPY',
      toCurrency: 'CNY',
      rates: {},
      rateBase: '',
      rateStatus: 'idle', // idle | ok | error
      rateLoading: false,
      rateError: '',
      rateSource: '',
      lastRateTime: '',
      scientificKeys: [
        { label: '(', insert: '(' },
        { label: ')', insert: ')' },
        { label: '√', insert: '√(' },
        { label: 'x²', insert: '^2' },
        { label: 'xʸ', insert: '^' },
        { label: 'sin', insert: 'sin(' },
        { label: 'cos', insert: 'cos(' },
        { label: 'tan', insert: 'tan(' },
        { label: 'π', insert: 'π' },
        { label: 'e', insert: 'e' },
        { label: 'ln', insert: 'ln(' },
        { label: 'log', insert: 'log(' },
        { label: 'n!', insert: '!' },
        { label: '|x|', insert: 'abs(' },
        { label: '00', insert: '00' },
      ],
    }
  },
  computed: {
    evalResult() {
      return evaluateExpression(this.expression, this.angleMode)
    },
    formattedPreview() {
      if (!this.evalResult.ok) return ''
      return formatNumber(this.evalResult.value)
    },
    currentRate() {
      if (this.fromCurrency === this.toCurrency) return 1
      if (this.rateBase === this.fromCurrency && this.rates[this.toCurrency]) {
        return Number(this.rates[this.toCurrency])
      }
      return null
    },
    convertedDisplay() {
      if (this.fromCurrency === this.toCurrency) {
        return this.evalResult.ok ? formatCurrency(this.evalResult.value) : '0.00'
      }
      if (this.currentRate === null) return '--'
      const baseAmount = this.evalResult.ok ? this.evalResult.value : 0
      return formatCurrency(baseAmount * this.currentRate)
    },
    unitRateText() {
      if (this.fromCurrency === this.toCurrency) {
        return `1 ${this.fromCurrency} = 1 ${this.toCurrency}`
      }
      if (this.currentRate === null) return '汇率获取中...'
      const rateStr = this.currentRate < 0.1 ? this.currentRate.toFixed(6) : this.currentRate.toFixed(4)
      return `1 ${this.fromCurrency} ≈ ${rateStr} ${this.toCurrency}`
    },
    rateStatusText() {
      if (this.rateLoading && this.rateStatus === 'idle') return '正在查询汇率...'
      if (this.rateStatus === 'ok') return '汇率查询成功'
      if (this.rateStatus === 'error') return '汇率查询失败'
      return '等待查询'
    },
  },
  watch: {
    mode(val) {
      if (val === 'currency') {
        this.startPolling()
      } else {
        this.stopPolling()
      }
    },
    fromCurrency() {
      if (this.mode === 'currency') {
        this.loadRates(true)
      }
    },
  },
  methods: {
    currencyName(code) {
      const hit = this.currencies.find((c) => c.code === code)
      return hit ? hit.name : code
    },
    pressKey(val) {
      const input = this.$refs.exprInput
      const isFocused = input && document.activeElement === input
      if (!isFocused) {
        // 输入框未聚焦时直接追加到末尾，避免未聚焦时 selectionStart 为 0 导致输入顺序倒置
        this.expression += val
        this._caretPos = this.expression.length
        return
      }
      const fallback = this.expression.length
      const start =
        typeof this._caretPos === 'number'
          ? Math.min(this._caretPos, fallback)
          : typeof input.selectionStart === 'number'
          ? input.selectionStart
          : fallback
      const end =
        typeof input.selectionEnd === 'number' && input.selectionEnd > start
          ? input.selectionEnd
          : start
      this.expression = this.expression.slice(0, start) + val + this.expression.slice(end)
      const nextPos = start + val.length
      this._caretPos = nextPos
      this.$nextTick(() => {
        try {
          if (document.activeElement === input) {
            input.setSelectionRange(nextPos, nextPos)
          }
        } catch (e) {
          // ignore on unsupported inputs
        }
      })
    },
    backspace() {
      if (!this.expression) return
      const input = this.$refs.exprInput
      const isFocused = input && document.activeElement === input
      if (isFocused && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
        const start =
          typeof this._caretPos === 'number'
            ? Math.min(this._caretPos, this.expression.length)
            : input.selectionStart
        const end = input.selectionEnd > start ? input.selectionEnd : start
        if (start !== end) {
          this.expression = this.expression.slice(0, start) + this.expression.slice(end)
          this._caretPos = start
          this.$nextTick(() => {
            if (document.activeElement === input) input.setSelectionRange(start, start)
          })
          return
        }
        if (start > 0) {
          this.expression = this.expression.slice(0, start - 1) + this.expression.slice(start)
          const nextPos = start - 1
          this._caretPos = nextPos
          this.$nextTick(() => {
            if (document.activeElement === input) input.setSelectionRange(nextPos, nextPos)
          })
          return
        }
      }
      this.expression = this.expression.slice(0, -1)
      this._caretPos = this.expression.length
    },
    syncCaret() {
      const input = this.$refs.exprInput
      if (input && typeof input.selectionStart === 'number') {
        this._caretPos = input.selectionStart
      }
    },
    clearAll() {
      this.expression = ''
      this._caretPos = 0
    },
    onKeydown(e) {
      if (e.key === 'Enter') {
        e.preventDefault()
        this.commitCalculation()
      } else if (e.key === 'Escape') {
        this.clearAll()
      }
    },
    commitCalculation() {
      if (!this.evalResult.ok) return
      const expr = this.expression.trim()
      const resStr = this.formattedPreview
      if (expr && expr !== resStr) {
        this.saveHistory(expr, resStr)
      }
      this.expression = resStr
    },
    toggleAngleMode() {
      this.angleMode = this.angleMode === 'deg' ? 'rad' : 'deg'
    },
    swapCurrencies() {
      const tmp = this.fromCurrency
      this.fromCurrency = this.toCurrency
      this.toCurrency = tmp
    },
    loadHistory() {
      try {
        const raw = localStorage.getItem(HISTORY_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) this.history = parsed.slice(0, 12)
        }
      } catch (e) {
        this.history = []
      }
    },
    saveHistory(expr, result) {
      const next = [{ expr, result }, ...this.history.filter((h) => h.expr !== expr)].slice(0, 12)
      this.history = next
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next))
      } catch (e) {
        // ignore quota errors
      }
    },
    restoreHistory(item) {
      this.expression = item.expr
    },
    clearHistory() {
      this.history = []
      this.showHistory = false
      try {
        localStorage.removeItem(HISTORY_KEY)
      } catch (e) {
        // ignore
      }
    },
    async loadRates(force = false) {
      if (this.rateLoading && !force) return
      const reqBase = this.fromCurrency
      this.rateLoading = true
      const nowStr = new Date().toLocaleTimeString('zh-CN', { hour12: false })
      try {
        const data = await fetchExchangeRates(reqBase)
        if (this.fromCurrency !== reqBase) return
        this.lastRateTime = nowStr
        if (data && data.ok && data.rates) {
          this.rates = data.rates
          this.rateBase = data.base || reqBase
          this.rateSource = data.source || ''
          this.rateStatus = 'ok'
          this.rateError = ''
        } else {
          this.rateStatus = 'error'
          this.rateError = (data && data.error) || '接口返回异常'
        }
      } catch (err) {
        if (this.fromCurrency !== reqBase) return
        this.lastRateTime = nowStr
        this.rateStatus = 'error'
        this.rateError = (err && err.message) || '网络异常'
      } finally {
        this.rateLoading = false
      }
    },
    toggleFullscreen() {
      if (this.isFullscreen) {
        this.exitFullscreen()
      } else {
        this.enterFullscreen()
      }
    },
    enterFullscreen() {
      if (this.isFullscreen) return
      this.isFullscreen = true
      this._pushedFullscreenState = true
      try {
        window.history.pushState({ calcFullscreen: true }, '')
      } catch (e) {
        this._pushedFullscreenState = false
      }
    },
    exitFullscreen(fromPopstate = false) {
      if (!this.isFullscreen) return
      this.isFullscreen = false
      if (!fromPopstate && this._pushedFullscreenState) {
        this._ignoreNextPopstate = true
        this._pushedFullscreenState = false
        window.history.back()
      } else {
        this._pushedFullscreenState = false
      }
    },
    onPopstate() {
      if (this._ignoreNextPopstate) {
        this._ignoreNextPopstate = false
        return
      }
      if (this.isFullscreen) {
        this.exitFullscreen(true)
      }
    },
    startPolling() {
      this.stopPolling()
      this.loadRates(true)
      this._pollTimer = setInterval(() => {
        if (this.mode === 'currency' && !document.hidden) {
          this.loadRates(false)
        }
      }, RATE_POLL_MS)
    },
    stopPolling() {
      if (this._pollTimer) {
        clearInterval(this._pollTimer)
        this._pollTimer = null
      }
    },
  },
  mounted() {
    this.loadHistory()
    this._pollTimer = null
    this._pushedFullscreenState = false
    this._ignoreNextPopstate = false
    window.addEventListener('popstate', this.onPopstate)
    if (window.innerWidth <= 600) {
      this.showScientific = false
    }
    if (this.mode === 'currency') {
      this.startPolling()
    }
  },
  beforeDestroy() {
    this.stopPolling()
    window.removeEventListener('popstate', this.onPopstate)
  },
}
</script>

<style scoped lang="less">
.calc-page {
  min-height: calc(100vh - 56px);
  background: #0b0b0f;
  color: rgba(255, 255, 255, 0.92);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 20px 14px 36px;
  box-sizing: border-box;
  user-select: none;
}

.calc-shell {
  width: 100%;
  max-width: 480px;
  background: #14141a;
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 22px;
  padding: 16px;
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.45);
  box-sizing: border-box;
}

.calc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 14px;
}

.calc-brand {
  display: inline-flex;
  align-items: center;
}

.calc-title {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #ffffff;
}

.calc-header-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.fullscreen-btn {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.06);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.18s ease, border-color 0.18s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    border-color: rgba(255, 255, 255, 0.25);
  }
}

.calc-page.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 200;
  min-height: 100vh;
  min-height: 100dvh;
  height: 100vh;
  height: 100dvh;
  padding: 12px;
  align-items: center;

  .calc-shell {
    height: 100%;
    max-height: 100%;
    display: flex;
    flex-direction: column;
  }

  .calc-header,
  .calc-display,
  .calc-subbar,
  .history-strip,
  .sci-grid {
    flex-shrink: 0;
  }

  .main-grid {
    flex: 1;
    min-height: 0;
    grid-template-rows: repeat(5, minmax(0, 1fr));
  }

  .calc-key {
    min-height: 0;
    height: 100%;
  }

  .sci-grid .key-sci {
    height: clamp(32px, 4.8dvh, 42px);
    min-height: 0;
  }
}

.calc-mode-switch {
  display: inline-flex;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 3px;
  gap: 2px;
}

.mode-btn {
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
  font-weight: 600;
  padding: 6px 12px;
  border-radius: 7px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.18s ease, color 0.18s ease;

  &.is-active {
    background: #10b981;
    color: #04130e;
  }
}

.calc-display {
  background: #0e0e14;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 14px;
  margin-bottom: 12px;
}

.display-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.expr-area,
.converted-area {
  flex: 1;
  min-width: 0;
}

.expr-input {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #ffffff;
  font-size: 24px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.3;
  padding: 2px 0;
  user-select: text;

  &::placeholder {
    font-size: 15px;
    font-weight: 400;
    color: rgba(255, 255, 255, 0.28);
  }
}

.expr-result-line {
  min-height: 22px;
  margin-top: 4px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.expr-preview {
  color: #10b981;
  font-weight: 600;
}

.expr-error {
  color: #ff5c8d;
  font-size: 12px;
}

.expr-placeholder {
  color: rgba(255, 255, 255, 0.34);
  font-size: 11px;
}

.currency-select-wrap {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
}

.currency-select {
  appearance: none;
  -webkit-appearance: none;
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 10px;
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  touch-action: manipulation;

  option {
    background: #181822;
    color: #ffffff;
  }

  &:focus {
    border-color: #38bdf8;
  }
}

.currency-name {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.45);
}

.currency-divider {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 10px 0;
  padding: 6px 0;
  border-top: 1px dashed rgba(255, 255, 255, 0.08);
  border-bottom: 1px dashed rgba(255, 255, 255, 0.08);
}

.unit-rate-text {
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.58);
  font-variant-numeric: tabular-nums;
}

.swap-btn {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid rgba(56, 189, 248, 0.3);
  background: rgba(56, 189, 248, 0.12);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  transition: transform 0.2s ease, background 0.2s ease;

  &:active {
    transform: rotate(180deg) scale(0.94);
    background: rgba(56, 189, 248, 0.24);
  }
}

.converted-value {
  font-size: 28px;
  font-weight: 700;
  color: #38bdf8;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.converted-sub {
  margin-top: 2px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
}

.rate-status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.status-left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.58);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.3);
  flex-shrink: 0;

  &.is-ok {
    background: #10b981;
    box-shadow: 0 0 8px rgba(16, 185, 129, 0.65);
  }

  &.is-error {
    background: #ff5c8d;
    box-shadow: 0 0 8px rgba(255, 92, 141, 0.65);
  }

  &.is-loading {
    background: #38bdf8;
    animation: pulse 0.9s ease-in-out infinite;
  }
}

.status-time,
.status-source {
  color: rgba(255, 255, 255, 0.44);
  font-variant-numeric: tabular-nums;
}

.rate-refresh-btn {
  width: 26px;
  height: 26px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  touch-action: manipulation;

  &:disabled {
    opacity: 0.5;
  }
}

.rate-error-tip {
  margin-top: 6px;
  font-size: 11px;
  color: #ffb3cb;
  line-height: 1.4;
}

.calc-subbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.subbar-left {
  display: flex;
  gap: 6px;
}

.pill-toggle {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.68);
  font-size: 11.5px;
  font-weight: 600;
  padding: 5px 11px;
  border-radius: 999px;
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;

  &.is-active {
    background: rgba(255, 255, 255, 0.14);
    border-color: rgba(255, 255, 255, 0.28);
    color: #ffffff;
  }
}

.history-strip {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 8px;
  margin-bottom: 6px;
}

.history-chip {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.8);
  font-size: 11.5px;
  padding: 4px 10px;
  border-radius: 999px;
  cursor: pointer;
  touch-action: manipulation;

  .h-res {
    color: #10b981;
    font-weight: 600;
  }
}

.history-clear {
  flex-shrink: 0;
  border: none;
  background: transparent;
  color: #ff5c8d;
  font-size: 11px;
  padding: 4px 6px;
  cursor: pointer;
}

.sci-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
  margin-bottom: 10px;
}

.main-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.calc-key {
  min-height: 54px;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  font-size: 19px;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.08s ease, background-color 0.15s ease;

  &:active {
    transform: scale(0.95);
  }
}

.key-sci {
  min-height: 40px;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 500;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.86);

  &:hover {
    background: rgba(255, 255, 255, 0.1);
  }
}

.key-num {
  background: #1d1d26;
  color: #ffffff;

  &:hover {
    background: #252532;
  }
}

.key-func {
  background: #272733;
  color: #ff8fb1;
  font-size: 16px;

  &:hover {
    background: #303040;
  }
}

.key-op {
  background: rgba(56, 189, 248, 0.14);
  color: #7dd3fc;
  font-size: 22px;

  &:hover {
    background: rgba(56, 189, 248, 0.22);
  }
}

.key-equals {
  background: linear-gradient(135deg, #10b981, #059669);
  color: #04130e;
  border-color: transparent;
  font-size: 24px;
  font-weight: 700;

  &:hover {
    filter: brightness(1.08);
  }
}

.key-wide {
  grid-column: span 2;
}

.k-slide-enter-active,
.k-slide-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.k-slide-enter,
.k-slide-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

.is-spinning {
  animation: spin 0.85s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

@media screen and (max-width: 600px) {
  .calc-page {
    padding: 0;
    align-items: stretch;
    height: calc(100vh - 56px);
    height: calc(100dvh - 56px);
    min-height: 0;
    overflow: hidden;
  }

  .calc-page.is-fullscreen {
    padding: 0;
    height: 100vh;
    height: 100dvh;

    .calc-shell {
      height: 100%;
      padding-top: calc(10px + env(safe-area-inset-top));
    }
  }

  .calc-shell {
    max-width: 100%;
    height: 100%;
    min-height: 0;
    border-radius: 0;
    border: none;
    padding: 8px 10px calc(10px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .calc-header {
    flex-shrink: 0;
    margin-bottom: 8px;
  }

  .calc-display {
    flex-shrink: 0;
    padding: 10px 12px;
    margin-bottom: 8px;
  }

  .calc-subbar {
    flex-shrink: 0;
    margin-bottom: 6px;
  }

  .history-strip {
    flex-shrink: 0;
    padding-bottom: 6px;
    margin-bottom: 4px;
  }

  .expr-input {
    font-size: 20px;
  }

  .converted-value {
    font-size: 22px;
  }

  .currency-divider {
    margin: 6px 0;
    padding: 4px 0;
  }

  .rate-status-bar {
    margin-top: 6px;
    padding-top: 6px;
  }

  .sci-grid {
    flex-shrink: 0;
    gap: 5px;
    margin-bottom: 6px;
  }

  .sci-grid .key-sci {
    height: clamp(30px, 4.5dvh, 38px);
    min-height: 0;
    font-size: 12.5px;
    border-radius: 8px;
  }

  .main-grid {
    flex: 1;
    min-height: 0;
    gap: 6px;
    grid-template-rows: repeat(5, minmax(0, 1fr));
  }

  .calc-key {
    min-height: 0;
    height: 100%;
    font-size: 20px;
    border-radius: 12px;
  }
}
</style>
