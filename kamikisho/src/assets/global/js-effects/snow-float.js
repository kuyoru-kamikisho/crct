import { debounce } from './flow-control.js'

const CANVAS_ID = 'canvas_snow'
const DESKTOP_BREAKPOINT = 768
const MAX_DPR = 2
const MAX_DT = 0.05

// 底部积雪参数配置（可直接修改调试，单位：px）
const SNOW_DRIFT_CONFIG = {
  desktop: {
    baseHeight: 10, // 初始基准高度
    waveAmplitude: 6, // 自然起伏幅度
    minHeight: 5, // 最低厚度
    maxHeight: 24, // 落雪堆积的最大高度上限
    roughness: 0.75, // 顶部雪沿粗糙凹凸程度
  },
  mobile: {
    baseHeight: 7,
    waveAmplitude: 4,
    minHeight: 3.5,
    maxHeight: 16,
    roughness: 0.55,
  },
}

const DRIFT_BIN_PX = 4
let canvas = null
let ctx = null
let rafId = null
let running = false
let lastTime = 0
let elapsed = 0
let width = 0
let height = 0
let dpr = 1
let isDesktop = true
let particles = []
let driftHeights = null
let driftRoughness = null
let snowTextureCanvas = null
let snowPattern = null
let sprites = null
let motionMedia = null

const pointer = {
  active: false,
  x: -9999,
  y: -9999,
  vx: 0,
  vy: 0,
  lastMoveTime: 0,
}

function rand(min, max) {
  return min + Math.random() * (max - min)
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function createDotSprite() {
  const size = 64
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  const half = size / 2

  const grad = g.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.28, 'rgba(244, 249, 255, 0.9)')
  grad.addColorStop(0.6, 'rgba(220, 236, 255, 0.35)')
  grad.addColorStop(1, 'rgba(220, 236, 255, 0)')

  g.fillStyle = grad
  g.beginPath()
  g.arc(half, half, half, 0, Math.PI * 2)
  g.fill()
  return c
}

function createCrystalSprite(variant) {
  const size = 96
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const g = c.getContext('2d')
  const half = size / 2
  const arm = half * 0.8

  g.save()
  g.translate(half, half)

  // Soft outer halo so crystals blend smoothly with glowing dots
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, half)
  halo.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
  halo.addColorStop(0.45, 'rgba(225, 240, 255, 0.16)')
  halo.addColorStop(1, 'rgba(225, 240, 255, 0)')
  g.fillStyle = halo
  g.beginPath()
  g.arc(0, 0, half, 0, Math.PI * 2)
  g.fill()

  g.strokeStyle = 'rgba(255, 255, 255, 0.96)'
  g.lineCap = 'round'
  g.lineJoin = 'round'

  for (let i = 0; i < 6; i++) {
    g.save()
    g.rotate((i * Math.PI) / 3)

    // Main branch
    g.lineWidth = variant === 0 ? 2.6 : 2.8
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -arm)
    g.stroke()

    if (variant === 0) {
      // Classic dendrite side twigs
      const twigs = [
        { pos: 0.36, len: 0.24 },
        { pos: 0.62, len: 0.3 },
        { pos: 0.82, len: 0.16 },
      ]
      g.lineWidth = 2
      for (const twig of twigs) {
        const y = -arm * twig.pos
        const dx = arm * twig.len * 0.72
        const dy = arm * twig.len * 0.69
        g.beginPath()
        g.moveTo(0, y)
        g.lineTo(-dx, y - dy)
        g.moveTo(0, y)
        g.lineTo(dx, y - dy)
        g.stroke()
      }
    } else {
      // Geometric star with crisp mid chevron and outer V
      g.lineWidth = 2.1
      const midY = -arm * 0.56
      const midSpread = arm * 0.24
      g.beginPath()
      g.moveTo(-midSpread, midY - arm * 0.14)
      g.lineTo(0, midY)
      g.lineTo(midSpread, midY - arm * 0.14)
      g.stroke()

      const tipY = -arm * 0.82
      const tipSpread = arm * 0.16
      g.beginPath()
      g.moveTo(-tipSpread, tipY - arm * 0.12)
      g.lineTo(0, tipY)
      g.lineTo(tipSpread, tipY - arm * 0.12)
      g.stroke()
    }

    g.restore()
  }

  // Inner hexagon ring on geometric variant
  if (variant === 1) {
    g.lineWidth = 1.8
    const r = arm * 0.28
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2
      const px = Math.cos(a) * r
      const py = Math.sin(a) * r
      if (i === 0) g.moveTo(px, py)
      else g.lineTo(px, py)
    }
    g.closePath()
    g.stroke()
  }

  // Bright center core
  g.fillStyle = 'rgba(255, 255, 255, 0.98)'
  g.beginPath()
  g.arc(0, 0, 3.2, 0, Math.PI * 2)
  g.fill()

  g.restore()
  return c
}

function getSprites() {
  if (!sprites) {
    sprites = {
      dot: createDotSprite(),
      crystals: [createCrystalSprite(0), createCrystalSprite(1)],
    }
  }
  return sprites
}

function getTargetCount(w, h) {
  const desktop = w >= DESKTOP_BREAKPOINT
  if (desktop) {
    const areaRatio = (w * h) / (1440 * 900)
    return clamp(Math.round(20 * Math.pow(areaRatio, 0.45)), 10, 30)
  }
  const areaRatio = (w * h) / (390 * 844)
  return clamp(Math.round(12 * Math.pow(areaRatio, 0.4)), 8, 15)
}

function getDriftConfig() {
  return isDesktop ? SNOW_DRIFT_CONFIG.desktop : SNOW_DRIFT_CONFIG.mobile
}

function getMaxDriftHeight() {
  return getDriftConfig().maxHeight
}

function getDriftBinCount(w) {
  return clamp(Math.ceil(w / DRIFT_BIN_PX) + 1, 90, 480)
}

function hash1D(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123
  return s - Math.floor(s)
}

function valueNoise1D(x) {
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return hash1D(i) * (1 - u) + hash1D(i + 1) * u
}

function fbm1D(x) {
  let value = 0
  let amp = 0.52
  let freq = 1
  for (let o = 0; o < 4; o++) {
    value += amp * valueNoise1D(x * freq)
    freq *= 2.18
    amp *= 0.48
  }
  return value
}

function createInitialDrift(count, config, seedOffset = 0) {
  const arr = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    const macro = fbm1D(t * 7.2 + seedOffset)
    const medium = valueNoise1D(t * 28 + seedOffset * 2.1) - 0.5
    const fine = valueNoise1D(t * 72 + seedOffset * 4.7) - 0.5
    const h =
      config.baseHeight +
      (macro - 0.48) * config.waveAmplitude +
      medium * (config.waveAmplitude * 0.32) +
      fine * (config.waveAmplitude * 0.16)
    arr[i] = clamp(h, config.minHeight, config.maxHeight)
  }
  return arr
}

function createRoughnessProfile(count, strength = 1, seed = 0) {
  const arr = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const n1 = hash1D(i * 1.13 + seed) - 0.5
    const n2 = hash1D(i * 3.71 + seed + 19.3) - 0.5
    const clump = valueNoise1D(i * 0.34 + seed) - 0.5
    arr[i] = (n1 * 2.2 + n2 * 1.4 + clump * 3.0) * strength
  }
  return arr
}

function getSnowTextureCanvas() {
  if (snowTextureCanvas) return snowTextureCanvas
  const tw = 192
  const th = 96
  const c = document.createElement('canvas')
  c.width = tw
  c.height = th
  const g = c.getContext('2d')

  // Soft uneven powdery patches (light cool-grey depressions inside pure white snow)
  for (let i = 0; i < 65; i++) {
    const x = hash1D(i * 2.1 + 1.3) * tw
    const y = hash1D(i * 3.7 + 4.9) * th
    const rx = 5 + hash1D(i * 5.3 + 2.1) * 16
    const ry = 2.5 + hash1D(i * 7.1 + 8.3) * 6.5
    const alpha = 0.045 + hash1D(i * 11.7 + 0.5) * 0.06
    g.fillStyle = `rgba(176, 188, 206, ${alpha})`

    // Tile across edges seamlessly
    for (const ox of [-tw, 0, tw]) {
      for (const oy of [-th, 0, th]) {
        g.beginPath()
        g.ellipse(x + ox, y + oy, rx, ry, (hash1D(i) - 0.5) * 0.35, 0, Math.PI * 2)
        g.fill()
      }
    }
  }

  // Rough grainy snow speckles (mix of crisp shadow pits and bright powder crumbs)
  for (let i = 0; i < 480; i++) {
    const x = hash1D(i * 13.3 + 7.1) * tw
    const y = hash1D(i * 17.9 + 3.4) * th
    const r = 0.6 + hash1D(i * 23.1 + 9.2) * 1.6
    if (i % 3 === 0) {
      const a = 0.08 + hash1D(i * 29.3) * 0.1
      g.fillStyle = `rgba(162, 174, 192, ${a})`
    } else {
      const a = 0.45 + hash1D(i * 31.7) * 0.5
      g.fillStyle = `rgba(255, 255, 255, ${a})`
    }
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }

  // Subtle tiny ice glints
  for (let i = 0; i < 26; i++) {
    const x = hash1D(i * 41.7 + 5.5) * tw
    const y = hash1D(i * 47.3 + 2.2) * th
    g.fillStyle = 'rgba(255, 255, 255, 0.96)'
    g.fillRect(x, y, 1.5, 1.5)
  }

  snowTextureCanvas = c
  return c
}

function getSnowPattern() {
  if (!snowPattern && ctx) {
    snowPattern = ctx.createPattern(getSnowTextureCanvas(), 'repeat')
  }
  return snowPattern
}

function resampleDrift(oldArr, newCount) {
  const arr = new Float32Array(newCount)
  const oldMax = oldArr.length - 1
  for (let i = 0; i < newCount; i++) {
    const pos = (i / (newCount - 1)) * oldMax
    const idx = Math.floor(pos)
    const next = Math.min(idx + 1, oldMax)
    const frac = pos - idx
    arr[i] = oldArr[idx] * (1 - frac) + oldArr[next] * frac
  }
  return arr
}

function syncDrift() {
  const count = getDriftBinCount(width)
  const cfg = getDriftConfig()
  if (!driftHeights) {
    driftHeights = createInitialDrift(count, cfg, 2.4)
    driftRoughness = createRoughnessProfile(count, cfg.roughness, 3.1)
  } else if (driftHeights.length !== count) {
    driftHeights = resampleDrift(driftHeights, count)
    driftRoughness = createRoughnessProfile(count, cfg.roughness, 3.1)
  }
}

function getDriftHeightAt(x) {
  if (!driftHeights || driftHeights.length < 2) return 0
  const maxIdx = driftHeights.length - 1
  const pos = clamp((x / Math.max(width, 1)) * maxIdx, 0, maxIdx)
  const idx = Math.floor(pos)
  const next = Math.min(idx + 1, maxIdx)
  const frac = pos - idx
  return driftHeights[idx] * (1 - frac) + driftHeights[next] * frac
}

function depositSnow(x, size) {
  if (!driftHeights || driftHeights.length < 3) return
  const count = driftHeights.length
  const maxDrift = getMaxDriftHeight()
  const binWidth = width / (count - 1)
  const centerIdx = clamp(Math.round(x / binWidth), 0, count - 1)
  const sigma = Math.max(2.6, (size * 1.25) / Math.max(binWidth, 1))
  const spread = Math.ceil(sigma * 2.5)
  const start = Math.max(0, centerIdx - spread)
  const end = Math.min(count - 1, centerIdx + spread)
  const amount = clamp(size * 0.16, 0.7, 3.0)

  for (let i = start; i <= end; i++) {
    const d = i - centerIdx
    const weight = Math.exp(-(d * d) / (2 * sigma * sigma))
    const headroom = Math.max(0, 1 - driftHeights[i] / maxDrift)
    driftHeights[i] += amount * weight * headroom
  }

  // Light relaxation keeps snow lumpy and powdery instead of glass-smooth
  const smoothStart = Math.max(1, start)
  const smoothEnd = Math.min(count - 2, end)
  for (let i = smoothStart; i <= smoothEnd; i++) {
    const avg = (driftHeights[i - 1] + driftHeights[i] * 2 + driftHeights[i + 1]) * 0.25
    driftHeights[i] = driftHeights[i] * 0.85 + avg * 0.15
  }
}

function traceRoughDriftPath(heights, roughness, yOffset = 0) {
  const count = heights.length
  const stepX = width / (count - 1)
  const minH = getDriftConfig().minHeight

  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let i = 0; i < count; i++) {
    const x = i * stepX
    const bump = roughness ? roughness[i] : 0
    const y = height - Math.max(minH * 0.6, heights[i] + bump) + yOffset
    ctx.lineTo(x, y)
  }
  ctx.lineTo(width, height)
  ctx.closePath()
}

function traceRoughCrest(heights, roughness, yOffset = 0) {
  const count = heights.length
  const stepX = width / (count - 1)
  const minH = getDriftConfig().minHeight

  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const x = i * stepX
    const bump = roughness ? roughness[i] : 0
    const y = height - Math.max(minH * 0.6, heights[i] + bump) + yOffset
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
}

function drawSnowDrift() {
  if (!driftHeights || driftHeights.length < 2) return
  const maxDrift = getMaxDriftHeight()
  const pattern = getSnowPattern()

  ctx.save()
  traceRoughDriftPath(driftHeights, driftRoughness)

  // Clean bright single-layer snow strip along the bottom edge
  const grad = ctx.createLinearGradient(0, height - maxDrift, 0, height)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(0.55, 'rgba(244, 248, 253, 0.99)')
  grad.addColorStop(1, 'rgba(228, 236, 246, 0.97)')
  ctx.fillStyle = grad
  ctx.fill()

  ctx.clip()

  // Subtle granular snow texture anchored to the viewport bottom
  if (pattern) {
    ctx.save()
    ctx.translate(0, height)
    ctx.globalAlpha = 0.72
    ctx.fillStyle = pattern
    ctx.fillRect(0, -maxDrift - 12, width, maxDrift + 16)
    ctx.restore()
  }

  // Crisp powdery top edge highlight
  traceRoughCrest(driftHeights, driftRoughness, 0.4)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
  ctx.lineWidth = 1.6
  ctx.lineJoin = 'round'
  ctx.stroke()

  ctx.restore()
}

function createFlake(initialY = null) {
  const roll = Math.random()
  let kind = 'dot'
  let layer = 0
  let size = 0
  let speedY = 0
  let opacity = 0
  let swayAmp = 0
  let swayFreq = 0
  let depth = 0
  let spinSpeed = 0

  if (roll < 0.48) {
    // Far layer: delicate distant snow dots
    layer = 0
    depth = rand(0.32, 0.55)
    size = rand(3, 6.5)
    speedY = rand(22, 42)
    opacity = rand(0.3, 0.56)
    swayAmp = rand(8, 18)
    swayFreq = rand(0.35, 0.7)
  } else if (roll < 0.82) {
    // Mid layer: soft glowing medium flakes
    layer = 1
    depth = rand(0.58, 0.85)
    size = rand(6.5, 12)
    speedY = rand(40, 74)
    opacity = rand(0.52, 0.82)
    swayAmp = rand(12, 26)
    swayFreq = rand(0.45, 0.9)
  } else if (roll < 0.94) {
    // Foreground crystal snowflakes (rotating geometric 6-pointed flakes)
    kind = Math.random() < 0.5 ? 'crystal0' : 'crystal1'
    layer = 2
    depth = rand(0.9, 1.2)
    size = rand(12, 21)
    speedY = rand(56, 94)
    opacity = rand(0.68, 0.95)
    swayAmp = rand(16, 30)
    swayFreq = rand(0.4, 0.85)
    spinSpeed = rand(0.25, 0.85) * (Math.random() < 0.5 ? 1 : -1)
  } else {
    // Foreground bokeh soft flakes
    layer = 2
    depth = rand(0.95, 1.28)
    size = rand(13, 22)
    speedY = rand(64, 102)
    opacity = rand(0.36, 0.62)
    swayAmp = rand(18, 32)
    swayFreq = rand(0.35, 0.75)
  }

  return {
    kind,
    layer,
    depth,
    x: rand(0, width),
    y: initialY !== null ? initialY : rand(-size, height),
    size,
    speedY,
    opacity,
    swayAmp,
    swayFreq,
    phase: rand(0, Math.PI * 2),
    angle: rand(0, Math.PI * 2),
    spinSpeed,
    vx: 0,
    vy: 0,
    spinBoost: 0,
  }
}

function syncParticleCount() {
  const target = getTargetCount(width, height)
  if (particles.length < target) {
    while (particles.length < target) {
      particles.push(createFlake(null))
    }
  } else if (particles.length > target) {
    particles.length = target
  }
}

function resizeCanvas() {
  if (!canvas || !ctx) return
  width = window.innerWidth
  height = window.innerHeight
  dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
  isDesktop = width >= DESKTOP_BREAKPOINT

  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  if (!isDesktop) {
    pointer.active = false
    pointer.vx = 0
    pointer.vy = 0
  }

  syncDrift()
  syncParticleCount()
}

const handleResize = debounce(resizeCanvas, 150)

function handlePointerMove(e) {
  if (!isDesktop) return
  const now = performance.now()
  if (pointer.active) {
    const dt = Math.max((now - pointer.lastMoveTime) / 1000, 0.008)
    const rawVx = (e.clientX - pointer.x) / dt
    const rawVy = (e.clientY - pointer.y) / dt
    pointer.vx = clamp(rawVx, -900, 900)
    pointer.vy = clamp(rawVy, -900, 900)
  } else {
    pointer.vx = 0
    pointer.vy = 0
  }
  pointer.x = e.clientX
  pointer.y = e.clientY
  pointer.active = true
  pointer.lastMoveTime = now
}

function handlePointerLeave(e) {
  if (e && e.type === 'mouseout' && (e.relatedTarget || e.toElement)) return
  pointer.active = false
  pointer.vx = 0
  pointer.vy = 0
}

function handleVisibilityChange() {
  if (!running) return
  if (document.hidden) {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  } else if (rafId === null) {
    lastTime = performance.now()
    rafId = requestAnimationFrame(tick)
  }
}

function updateAndDraw(dt) {
  ctx.clearRect(0, 0, width, height)

  const sp = getSprites()
  // Gentle oscillating breeze across the whole viewport
  const wind = Math.sin(elapsed * 0.25) * 16 + Math.sin(elapsed * 0.09) * 10
  const damping = Math.pow(0.92, dt * 60)

  // Decay pointer velocity when idle so holding the mouse stays subtle
  pointer.vx *= Math.pow(0.82, dt * 60)
  pointer.vy *= Math.pow(0.82, dt * 60)

  const pointerFresh = pointer.active && isDesktop

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]

    // Mouse repel & brush-away force on desktop
    if (pointerFresh) {
      const repelRadius = 115 + p.depth * 32
      const dx = p.x - pointer.x
      const dy = p.y - pointer.y
      const distSq = dx * dx + dy * dy

      if (distSq < repelRadius * repelRadius) {
        const dist = Math.sqrt(distSq) || 0.001
        const falloff = 1 - dist / repelRadius
        const push = falloff * falloff * 680 * p.depth * dt

        p.vx += (dx / dist) * push + pointer.vx * falloff * 0.045 * p.depth
        p.vy += (dy / dist) * push * 0.72 + pointer.vy * falloff * 0.03 * p.depth

        if (p.kind !== 'dot') {
          p.spinBoost += (dx >= 0 ? 1 : -1) * falloff * 2.2 * dt
        }
      }
    }

    p.vx *= damping
    p.vy *= damping
    p.spinBoost *= damping

    const sway = Math.sin(elapsed * p.swayFreq + p.phase) * p.swayAmp
    p.x += (wind * p.depth + sway + p.vx) * dt
    p.y += (p.speedY + p.vy) * dt

    if (p.kind !== 'dot') {
      p.angle += (p.spinSpeed + p.spinBoost) * dt
    }

    const margin = p.size + 12
    const surfaceY = height - getDriftHeightAt(p.x) + p.size * 0.25
    if (p.y >= surfaceY) {
      depositSnow(p.x, p.size)
      p.y = -margin - rand(0, 40)
      p.x = rand(-margin, width + margin)
      p.vx = 0
      p.vy = 0
      p.spinBoost = 0
    } else if (p.y < -margin - 120) {
      p.y = -margin
    }

    if (p.x > width + margin) {
      p.x = -margin
    } else if (p.x < -margin) {
      p.x = width + margin
    }

    ctx.globalAlpha = p.opacity
    if (p.kind === 'dot') {
      const half = p.size / 2
      ctx.drawImage(sp.dot, p.x - half, p.y - half, p.size, p.size)
    } else {
      const img = p.kind === 'crystal0' ? sp.crystals[0] : sp.crystals[1]
      const half = p.size / 2
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.angle)
      ctx.drawImage(img, -half, -half, p.size, p.size)
      ctx.restore()
    }
  }

  ctx.globalAlpha = 1
  drawSnowDrift()
}

function tick(now) {
  if (!running) return
  const dt = Math.min((now - lastTime) / 1000, MAX_DT)
  lastTime = now
  elapsed += dt

  updateAndDraw(dt)
  rafId = requestAnimationFrame(tick)
}

export function startSnow() {
  if (running) return
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const existing = document.getElementById(CANVAS_ID)
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing)
  }

  canvas = document.createElement('canvas')
  canvas.id = CANVAS_ID
  canvas.setAttribute('aria-hidden', 'true')
  canvas.setAttribute(
    'style',
    'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:50;'
  )
  document.body.appendChild(canvas)
  ctx = canvas.getContext('2d')
  if (!ctx) {
    canvas.parentNode.removeChild(canvas)
    canvas = null
    return
  }

  particles = []
  driftHeights = null
  driftRoughness = null
  snowPattern = null
  resizeCanvas()

  window.addEventListener('resize', handleResize, { passive: true })
  window.addEventListener('mousemove', handlePointerMove, { passive: true })
  window.addEventListener('mouseout', handlePointerLeave, { passive: true })
  window.addEventListener('blur', handlePointerLeave, { passive: true })
  document.addEventListener('visibilitychange', handleVisibilityChange)

  running = true
  elapsed = 0
  lastTime = performance.now()
  rafId = requestAnimationFrame(tick)
}

export function stopSnow() {
  if (!running && !canvas) return
  running = false

  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }

  window.removeEventListener('resize', handleResize)
  window.removeEventListener('mousemove', handlePointerMove)
  window.removeEventListener('mouseout', handlePointerLeave)
  window.removeEventListener('blur', handlePointerLeave)
  document.removeEventListener('visibilitychange', handleVisibilityChange)

  if (canvas && canvas.parentNode) {
    canvas.parentNode.removeChild(canvas)
  }
  canvas = null
  ctx = null
  particles = []
  driftHeights = null
  driftRoughness = null
  snowPattern = null
}

function bindMotionPreference() {
  if (!window.matchMedia) return
  motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onChange = (e) => {
    if (e.matches) stopSnow()
    else startSnow()
  }
  if (typeof motionMedia.addEventListener === 'function') {
    motionMedia.addEventListener('change', onChange)
  } else if (typeof motionMedia.addListener === 'function') {
    motionMedia.addListener(onChange)
  }
}

bindMotionPreference()
startSnow()
