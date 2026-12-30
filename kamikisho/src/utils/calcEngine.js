/**
 * 安全数学表达式解析与求值器（基于递归下降解析，不使用 eval/Function）
 * 支持：+ - * / × ÷ ^ % ! ()、π e、sin/cos/tan/asin/acos/atan/sqrt/√/ln/log/abs、隐式乘法、DEG/RAD
 */

const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'ln', 'log', 'abs'])
const CONSTANTS = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
}

function factorial(n) {
  if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) {
    throw new Error('阶乘仅支持非负整数')
  }
  if (n > 170) {
    throw new Error('阶乘结果超出范围')
  }
  let res = 1
  for (let i = 2; i <= n; i++) res *= i
  return res
}

function normalizeExpr(raw) {
  return String(raw || '')
    .replace(/\s+/g, '')
    .replace(/[×xX]/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
}

function tokenize(expr) {
  const tokens = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]

    if (/[0-9.]/.test(ch)) {
      let numStr = ''
      let hasDot = false
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        if (expr[i] === '.') {
          if (hasDot) throw new Error('数字格式错误')
          hasDot = true
        }
        numStr += expr[i++]
      }
      if (numStr === '.') throw new Error('数字格式错误')
      const val = parseFloat(numStr)
      if (!Number.isFinite(val)) throw new Error('数字无效')
      tokens.push({ type: 'number', value: val })
      continue
    }

    if (/[a-zA-Z]/.test(ch)) {
      let id = ''
      while (i < expr.length && /[a-zA-Z]/.test(expr[i])) {
        id += expr[i++]
      }
      const lower = id.toLowerCase()
      if (FUNCTIONS.has(lower)) {
        tokens.push({ type: 'func', value: lower })
      } else if (Object.prototype.hasOwnProperty.call(CONSTANTS, lower)) {
        tokens.push({ type: 'number', value: CONSTANTS[lower] })
      } else {
        throw new Error(`未知符号: ${id}`)
      }
      continue
    }

    if ('+-*/^%()!'.includes(ch)) {
      if (ch === '(') tokens.push({ type: 'lparen', value: ch })
      else if (ch === ')') tokens.push({ type: 'rparen', value: ch })
      else tokens.push({ type: 'op', value: ch })
      i++
      continue
    }

    throw new Error(`不支持的字符: ${ch}`)
  }

  // 插入隐式乘法，如 2(3+4)、(2)(3)、2pi、2sin(30)、2sqrt(9)
  const result = []
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx]
    if (result.length > 0) {
      const prev = result[result.length - 1]
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'op' && (prev.value === '!' || prev.value === '%'))
      const curStartsValue =
        cur.type === 'number' ||
        cur.type === 'lparen' ||
        cur.type === 'func'
      if (prevEndsValue && curStartsValue) {
        result.push({ type: 'op', value: '*' })
      }
    }
    result.push(cur)
  }

  return result
}

export function evaluateExpression(rawExpr, angleMode = 'deg') {
  const normalized = normalizeExpr(rawExpr)
  if (!normalized) {
    return { ok: false, empty: true, value: null, error: '' }
  }

  let tokens
  try {
    tokens = tokenize(normalized)
  } catch (err) {
    return { ok: false, empty: false, value: null, error: err.message }
  }

  let pos = 0
  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]
  const toRad = (x) => (angleMode === 'deg' ? (x * Math.PI) / 180 : x)
  const fromRad = (x) => (angleMode === 'deg' ? (x * 180) / Math.PI : x)

  function parseAddSub() {
    let left = parseMulDiv()
    while (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const right = parseMulDiv()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseMulDiv() {
    let left = parseUnary()
    while (peek() && peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value
      const right = parseUnary()
      if (op === '/') {
        if (right === 0) throw new Error('不能除以 0')
        left = left / right
      } else {
        left = left * right
      }
    }
    return left
  }

  function parseUnary() {
    if (peek() && peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value
      const val = parseUnary()
      return op === '-' ? -val : val
    }
    return parsePower()
  }

  function parsePower() {
    const base = parsePostfix()
    if (peek() && peek().type === 'op' && peek().value === '^') {
      consume()
      // 指数右结合，如 2^3^2 = 512，并支持 2^-3
      const exp = parseUnary()
      const res = Math.pow(base, exp)
      if (!Number.isFinite(res)) throw new Error('结果超出范围或无定义')
      return res
    }
    return base
  }

  function parsePostfix() {
    let val = parsePrimary()
    while (peek() && peek().type === 'op' && (peek().value === '%' || peek().value === '!')) {
      const op = consume().value
      if (op === '%') val = val / 100
      else val = factorial(val)
    }
    return val
  }

  function parsePrimary() {
    const tok = peek()
    if (!tok) throw new Error('表达式不完整')

    if (tok.type === 'number') {
      consume()
      return tok.value
    }

    if (tok.type === 'func') {
      const fn = consume().value
      let arg
      if (peek() && peek().type === 'lparen') {
        consume()
        arg = parseAddSub()
        if (!peek() || peek().type !== 'rparen') {
          throw new Error('缺少右括号 )')
        }
        consume()
      } else {
        // 支持 √9、sin30 等省略括号的写法
        arg = parseUnary()
      }

      switch (fn) {
        case 'sin': {
          const r = Math.sin(toRad(arg))
          return Math.abs(r) < 1e-12 ? 0 : r
        }
        case 'cos': {
          const r = Math.cos(toRad(arg))
          return Math.abs(r) < 1e-12 ? 0 : r
        }
        case 'tan': {
          const rad = toRad(arg)
          if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error('正切函数在此角度无定义')
          const r = Math.tan(rad)
          return Math.abs(r) < 1e-12 ? 0 : r
        }
        case 'asin':
          if (arg < -1 || arg > 1) throw new Error('asin 参数需在 [-1, 1]')
          return fromRad(Math.asin(arg))
        case 'acos':
          if (arg < -1 || arg > 1) throw new Error('acos 参数需在 [-1, 1]')
          return fromRad(Math.acos(arg))
        case 'atan':
          return fromRad(Math.atan(arg))
        case 'sqrt':
          if (arg < 0) throw new Error('不能对负数开平方')
          return Math.sqrt(arg)
        case 'ln':
          if (arg <= 0) throw new Error('对数参数需大于 0')
          return Math.log(arg)
        case 'log':
          if (arg <= 0) throw new Error('对数参数需大于 0')
          return Math.log10(arg)
        case 'abs':
          return Math.abs(arg)
        default:
          throw new Error(`未知函数: ${fn}`)
      }
    }

    if (tok.type === 'lparen') {
      consume()
      const val = parseAddSub()
      if (!peek() || peek().type !== 'rparen') {
        throw new Error('缺少右括号 )')
      }
      consume()
      return val
    }

    throw new Error('表达式格式错误')
  }

  try {
    const value = parseAddSub()
    if (pos < tokens.length) {
      throw new Error('存在多余的字符或括号')
    }
    if (!Number.isFinite(value)) {
      throw new Error('结果超出范围')
    }
    return { ok: true, empty: false, value, error: '' }
  } catch (err) {
    return { ok: false, empty: false, value: null, error: err.message }
  }
}

export function formatNumber(value, maxDecimals = 10) {
  if (value === null || value === undefined || !Number.isFinite(value)) return ''
  if (Object.is(value, -0) || Math.abs(value) < 1e-12) return '0'
  const abs = Math.abs(value)
  if (abs >= 1e12 || abs < 1e-7) {
    return value.toExponential(6).replace(/\.?0+e/, 'e')
  }
  const fixed = Number(value.toPrecision(12))
  return fixed.toLocaleString('en-US', {
    useGrouping: false,
    maximumFractionDigits: maxDecimals,
  })
}

export function formatCurrency(value, decimals = 2) {
  if (value === null || value === undefined || !Number.isFinite(value)) return '--'
  const abs = Math.abs(value)
  const frac = abs > 0 && abs < 0.01 ? 6 : abs < 1 ? 4 : decimals
  return value.toLocaleString('en-US', {
    minimumFractionDigits: Math.min(2, frac),
    maximumFractionDigits: frac,
  })
}
