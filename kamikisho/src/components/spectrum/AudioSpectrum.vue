<template>
  <div class="spectrum-page">
    <!-- 左侧：频谱展示区 -->
    <div ref="stage" class="spectrum-stage" :style="stageBgStyle">
      <img
        v-if="bgType === 'image' && bgUrl"
        :src="bgUrl"
        class="spectrum-bg-media"
        :style="bgMediaStyle"
        alt="频谱背景"
      />
      <video
        v-else-if="bgType === 'video' && bgUrl"
        ref="bgVideo"
        :src="bgUrl"
        class="spectrum-bg-media"
        :style="bgMediaStyle"
        muted
        loop
        playsinline
        preload="auto"
      ></video>

      <div class="spectrum-bg-dim" :style="{ opacity: bgDim }"></div>

      <canvas ref="canvas" class="spectrum-canvas"></canvas>

      <div v-if="!audioUrl" class="spectrum-empty-hint">
        <v-icon size="48" color="rgba(255,255,255,0.45)">{{ icons.music }}</v-icon>
        <p class="mt-3 mb-1">声之形 · 音频频谱指示器</p>
        <span>请在右侧上传音频文件并点击播放</span>
      </div>

      <div v-else-if="!isPlaying" class="spectrum-paused-badge">
        <v-icon small color="rgba(255,255,255,0.8)" class="mr-1">{{ icons.pause }}</v-icon>
        <span>{{ audioName }}</span>
      </div>
    </div>

    <!-- 右侧：控制面板 -->
    <aside class="spectrum-panel">
      <!-- 前景特效开关（仅当前页面生效） -->
      <section class="panel-section effect-toggle-section">
        <div class="control-row">
          <div class="effect-label-wrap">
            <span class="control-label effect-label">全局前景特效</span>
            <span class="helper-hint">仅当前页面生效</span>
          </div>
          <label class="panel-switch" title="切换雪花等全局前景特效">
            <input
              type="checkbox"
              :checked="showForegroundEffect"
              @change="onToggleForegroundEffect"
            />
            <span class="panel-switch-slider"></span>
          </label>
        </div>
      </section>

      <!-- 音频上传与播放 -->
      <section class="panel-section">
        <h3 class="section-title">
          <v-icon small color="#ff5c8d" class="mr-1">{{ icons.music }}</v-icon>
          音频播放
        </h3>

        <div
          class="drop-zone"
          :class="{ 'is-dragover': isAudioDrag }"
          @click="$refs.audioInput.click()"
          @dragover.prevent="isAudioDrag = true"
          @dragleave.prevent="isAudioDrag = false"
          @drop.prevent="onAudioDrop"
        >
          <v-icon size="22" color="#ff5c8d">{{ icons.upload }}</v-icon>
          <span class="drop-text">
            {{ audioName || '点击或拖拽上传音乐文件' }}
          </span>
          <span class="drop-sub">支持 MP3 / WAV / FLAC / OGG / M4A 等</span>
        </div>
        <input
          ref="audioInput"
          type="file"
          accept="audio/*"
          class="hidden-input"
          @change="onAudioFileChange"
        />

        <audio
          ref="audio"
          :src="audioUrl"
          :loop="isLoop"
          crossorigin="anonymous"
          @loadedmetadata="onAudioLoaded"
          @timeupdate="onAudioTimeUpdate"
          @play="onAudioPlay"
          @pause="onAudioPause"
          @ended="onAudioEnded"
        ></audio>

        <div class="player-controls">
          <button
            class="play-btn"
            :disabled="!audioUrl"
            :title="isPlaying ? '暂停' : '播放'"
            @click="togglePlay"
          >
            <v-icon color="#fff">{{ isPlaying ? icons.pause : icons.play }}</v-icon>
          </button>

          <div class="progress-wrap">
            <input
              type="range"
              class="custom-range"
              min="0"
              :max="duration || 100"
              step="0.1"
              :value="currentTime"
              :disabled="!audioUrl"
              @input="onSeek"
            />
            <div class="time-row">
              <span>{{ formatTime(currentTime) }}</span>
              <span>{{ formatTime(duration) }}</span>
            </div>
          </div>

          <button
            class="icon-btn"
            :class="{ 'is-active': isLoop }"
            title="循环播放"
            @click="isLoop = !isLoop"
          >
            <v-icon small :color="isLoop ? '#ff5c8d' : 'rgba(255,255,255,0.6)'">
              {{ icons.loop }}
            </v-icon>
          </button>
        </div>

        <div class="control-row mt-2">
          <button class="icon-btn mr-2" :title="isMuted ? '取消静音' : '静音'" @click="toggleMute">
            <v-icon small color="rgba(255,255,255,0.75)">
              {{ isMuted || volume === 0 ? icons.volumeOff : icons.volume }}
            </v-icon>
          </button>
          <input
            type="range"
            class="custom-range flex-grow-1"
            min="0"
            max="1"
            step="0.01"
            :value="isMuted ? 0 : volume"
            @input="onVolumeChange"
          />
          <span class="value-label">{{ Math.round((isMuted ? 0 : volume) * 100) }}%</span>
        </div>
      </section>

      <!-- 频谱颜色 -->
      <section class="panel-section">
        <h3 class="section-title">
          <v-icon small color="#ff5c8d" class="mr-1">{{ icons.palette }}</v-icon>
          频谱颜色
        </h3>

        <div class="segmented">
          <button
            v-for="mode in colorModes"
            :key="mode.value"
            class="seg-btn"
            :class="{ 'is-active': colorMode === mode.value }"
            @click="colorMode = mode.value"
          >
            {{ mode.label }}
          </button>
        </div>

        <div class="preset-row mt-3">
          <button
            v-for="preset in colorPresets"
            :key="preset.name"
            class="preset-chip"
            :title="preset.name"
            :style="{ background: preset.preview }"
            @click="applyColorPreset(preset)"
          ></button>
        </div>

        <template v-if="colorMode === 'solid'">
          <div class="control-row mt-3">
            <span class="control-label">纯色</span>
            <input v-model="solidColor" type="color" class="color-picker" />
            <span class="hex-label">{{ solidColor }}</span>
          </div>
        </template>

        <template v-else>
          <div class="color-stops mt-3">
            <label class="stop-item">
              <span>色标 1</span>
              <input v-model="gradColors[0]" type="color" class="color-picker" />
            </label>
            <label class="stop-item">
              <span>色标 2</span>
              <input v-model="gradColors[1]" type="color" class="color-picker" />
            </label>
            <label v-if="useThirdColor" class="stop-item">
              <span>色标 3</span>
              <input v-model="gradColors[2]" type="color" class="color-picker" />
            </label>
          </div>
          <div class="control-row mt-2">
            <span class="control-label">启用第三色标</span>
            <input v-model="useThirdColor" type="checkbox" class="custom-checkbox" />
          </div>

          <div class="control-row mt-2">
            <span class="control-label">渐变方向</span>
            <div class="mini-segmented">
              <button
                v-for="dir in gradDirections"
                :key="dir.value"
                class="seg-btn"
                :class="{ 'is-active': gradDirection === dir.value }"
                @click="gradDirection = dir.value"
              >
                {{ dir.label }}
              </button>
            </div>
          </div>

          <template v-if="colorMode === 'animated'">
            <div class="control-row mt-2">
              <span class="control-label">动画模式</span>
              <div class="mini-segmented">
                <button
                  class="seg-btn"
                  :class="{ 'is-active': animType === 'hue' }"
                  @click="animType = 'hue'"
                >
                  色相流转
                </button>
                <button
                  class="seg-btn"
                  :class="{ 'is-active': animType === 'flow' }"
                  @click="animType = 'flow'"
                >
                  渐变流动
                </button>
              </div>
            </div>
            <div class="slider-block mt-2">
              <div class="slider-header">
                <span>动画速度</span>
                <span class="value-label">{{ animSpeed.toFixed(1) }}x</span>
              </div>
              <input
                v-model.number="animSpeed"
                type="range"
                class="custom-range"
                min="0.2"
                max="4"
                step="0.1"
              />
            </div>
          </template>
        </template>
      </section>

      <!-- 频谱样式 -->
      <section class="panel-section">
        <h3 class="section-title">
          <v-icon small color="#ff5c8d" class="mr-1">{{ icons.tune }}</v-icon>
          柱状图样式
        </h3>

        <div class="slider-block">
          <div class="slider-header">
            <span>柱子数量</span>
            <span class="value-label">{{ barCount }}</span>
          </div>
          <input v-model.number="barCount" type="range" class="custom-range" min="24" max="160" step="2" />
        </div>

        <div class="slider-block mt-2">
          <div class="slider-header">
            <span>柱子间距</span>
            <span class="value-label">{{ barGap }} px</span>
          </div>
          <input v-model.number="barGap" type="range" class="custom-range" min="0" max="8" step="0.5" />
        </div>

        <div class="slider-block mt-2">
          <div class="slider-header">
            <span>顶部圆角</span>
            <span class="value-label">{{ barRadius }} px</span>
          </div>
          <input v-model.number="barRadius" type="range" class="custom-range" min="0" max="12" step="1" />
        </div>

        <div class="slider-block mt-2">
          <div class="slider-header">
            <span>平滑度</span>
            <span class="value-label">{{ smoothing.toFixed(2) }}</span>
          </div>
          <input v-model.number="smoothing" type="range" class="custom-range" min="0" max="0.95" step="0.01" />
        </div>

        <div class="control-row mt-2">
          <span class="control-label">峰值掉落线</span>
          <input v-model="showPeaks" type="checkbox" class="custom-checkbox" />
        </div>
      </section>

      <!-- 背景设置 -->
      <section class="panel-section">
        <div class="section-header">
          <h3 class="section-title mb-0">
            <v-icon small color="#ff5c8d" class="mr-1">{{ icons.image }}</v-icon>
            背景设置
          </h3>
          <button class="text-btn" @click="resetBgParams">重置参数</button>
        </div>

        <div class="segmented mt-3">
          <button
            v-for="mode in bgModes"
            :key="mode.value"
            class="seg-btn"
            :class="{ 'is-active': bgType === mode.value }"
            @click="switchBgType(mode.value)"
          >
            {{ mode.label }}
          </button>
        </div>

        <template v-if="bgType === 'solid'">
          <div class="control-row mt-3">
            <span class="control-label">背景颜色</span>
            <input v-model="bgColor" type="color" class="color-picker" />
            <span class="hex-label">{{ bgColor }}</span>
            <button class="text-btn ml-auto" @click="bgColor = '#000000'">纯黑</button>
          </div>
        </template>

        <template v-else>
          <div class="media-upload-row mt-3">
            <button class="outline-btn flex-grow-1" @click="$refs.bgInput.click()">
              <v-icon x-small color="rgba(255,255,255,0.85)" class="mr-1">{{ icons.upload }}</v-icon>
              {{ bgFileName || (bgType === 'video' ? '上传视频背景' : '上传图片 / GIF 背景') }}
            </button>
            <button v-if="bgUrl" class="icon-btn ml-2" title="清除背景" @click="clearBgMedia">
              <v-icon small color="rgba(255,255,255,0.65)">{{ icons.close }}</v-icon>
            </button>
          </div>
          <input
            ref="bgInput"
            type="file"
            :accept="bgType === 'video' ? 'video/*' : 'image/*'"
            class="hidden-input"
            @change="onBgFileChange"
          />

          <p v-if="bgType === 'video'" class="helper-hint mt-1">
            视频默认静音循环，并跟随音乐播放/暂停
          </p>

          <div class="control-row mt-3">
            <span class="control-label">填充方式</span>
            <div class="mini-segmented">
              <button
                class="seg-btn"
                :class="{ 'is-active': bgFit === 'cover' }"
                @click="bgFit = 'cover'"
              >
                铺满 (cover)
              </button>
              <button
                class="seg-btn"
                :class="{ 'is-active': bgFit === 'contain' }"
                @click="bgFit = 'contain'"
              >
                完整 (contain)
              </button>
            </div>
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>缩放大小</span>
              <span class="value-label">{{ bgScale.toFixed(2) }}x</span>
            </div>
            <input v-model.number="bgScale" type="range" class="custom-range" min="0.5" max="3" step="0.05" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>水平位置 (X)</span>
              <span class="value-label">{{ bgPosX }}%</span>
            </div>
            <input v-model.number="bgPosX" type="range" class="custom-range" min="-50" max="50" step="1" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>垂直位置 (Y)</span>
              <span class="value-label">{{ bgPosY }}%</span>
            </div>
            <input v-model.number="bgPosY" type="range" class="custom-range" min="-50" max="50" step="1" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>压暗遮罩</span>
              <span class="value-label">{{ Math.round(bgDim * 100) }}%</span>
            </div>
            <input v-model.number="bgDim" type="range" class="custom-range" min="0" max="0.9" step="0.02" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>亮度</span>
              <span class="value-label">{{ Math.round(bgBrightness * 100) }}%</span>
            </div>
            <input v-model.number="bgBrightness" type="range" class="custom-range" min="0.2" max="2" step="0.05" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>饱和度</span>
              <span class="value-label">{{ Math.round(bgSaturation * 100) }}%</span>
            </div>
            <input v-model.number="bgSaturation" type="range" class="custom-range" min="0" max="2.5" step="0.05" />
          </div>

          <div class="slider-block mt-2">
            <div class="slider-header">
              <span>色调 (Hue)</span>
              <span class="value-label">{{ bgHue }}°</span>
            </div>
            <input v-model.number="bgHue" type="range" class="custom-range" min="0" max="360" step="1" />
          </div>
        </template>
      </section>
    </aside>
  </div>
</template>

<script>
import {
  mdiClose,
  mdiImage,
  mdiMusicNote,
  mdiPalette,
  mdiPause,
  mdiPlay,
  mdiRepeat,
  mdiTune,
  mdiUpload,
  mdiVolumeHigh,
  mdiVolumeOff,
} from '@mdi/js'

const COLOR_PRESETS = [
  {
    name: '樱花粉',
    mode: 'solid',
    solid: '#e27fa7',
    grad: ['#e27fa7', '#ffb3d1', '#ffd6e7'],
    preview: '#e27fa7',
  },
  {
    name: '赛博青紫',
    mode: 'gradient',
    solid: '#00f5d4',
    grad: ['#00f5d4', '#5b7cfa', '#c77dff'],
    preview: 'linear-gradient(90deg, #00f5d4, #5b7cfa, #c77dff)',
  },
  {
    name: '日落橙红',
    mode: 'gradient',
    solid: '#ff6b6b',
    grad: ['#ffbe0b', '#fb5607', '#ff006e'],
    preview: 'linear-gradient(90deg, #ffbe0b, #fb5607, #ff006e)',
  },
  {
    name: '极光绿蓝',
    mode: 'animated',
    solid: '#38ef7d',
    grad: ['#11998e', '#38ef7d', '#4facfe'],
    preview: 'linear-gradient(90deg, #11998e, #38ef7d, #4facfe)',
  },
  {
    name: '虹彩动态',
    mode: 'animated',
    solid: '#ff5c8d',
    grad: ['#ff006e', '#ffbe0b', '#00f5d4'],
    preview: 'linear-gradient(90deg, #ff006e, #ffbe0b, #00f5d4)',
  },
]

function hexToHsl(hex) {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.substring(0, 2), 16) / 255
  const g = parseInt(clean.substring(2, 4), 16) / 255
  const b = parseInt(clean.substring(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h *= 60
  }
  return { h, s: s * 100, l: l * 100 }
}

function shiftHue(hex, offsetDeg) {
  const { h, s, l } = hexToHsl(hex)
  const nh = (h + offsetDeg) % 360
  return `hsl(${nh < 0 ? nh + 360 : nh}, ${s.toFixed(1)}%, ${l.toFixed(1)}%)`
}

function drawRoundedTopBar(ctx, x, y, w, h, r) {
  if (h <= 0 || w <= 0) return
  const radius = Math.min(r, w / 2, h)
  if (radius <= 0) {
    ctx.fillRect(x, y, w, h)
    return
  }
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h)
  ctx.closePath()
  ctx.fill()
}

export default {
  name: 'AudioSpectrum',
  data() {
    return {
      icons: {
        music: mdiMusicNote,
        upload: mdiUpload,
        play: mdiPlay,
        pause: mdiPause,
        loop: mdiRepeat,
        volume: mdiVolumeHigh,
        volumeOff: mdiVolumeOff,
        palette: mdiPalette,
        tune: mdiTune,
        image: mdiImage,
        close: mdiClose,
      },
      // Audio state
      audioUrl: '',
      audioName: '',
      isAudioDrag: false,
      isPlaying: false,
      isLoop: true,
      isMuted: false,
      volume: 0.8,
      currentTime: 0,
      duration: 0,

      // Spectrum style
      barCount: 96,
      barGap: 2,
      barRadius: 1,
      smoothing: 0.78,
      showPeaks: false,

      // Color settings
      colorMode: 'solid',
      colorModes: [
        { label: '纯色', value: 'solid' },
        { label: '静态渐变', value: 'gradient' },
        { label: '动态渐变', value: 'animated' },
      ],
      colorPresets: COLOR_PRESETS,
      solidColor: '#e27fa7',
      gradColors: ['#00f5d4', '#5b7cfa', '#c77dff'],
      useThirdColor: true,
      gradDirection: 'horizontal',
      gradDirections: [
        { label: '横向', value: 'horizontal' },
        { label: '纵向', value: 'vertical' },
        { label: '斜向', value: 'diagonal' },
      ],
      animType: 'hue',
      animSpeed: 1.0,

      // Background settings
      bgType: 'solid',
      bgModes: [
        { label: '纯色', value: 'solid' },
        { label: '图片 / GIF', value: 'image' },
        { label: '视频', value: 'video' },
      ],
      bgColor: '#000000',
      bgUrl: '',
      bgFileName: '',
      bgFit: 'cover',
      bgDim: 0.15,
      bgScale: 1,
      bgPosX: 0,
      bgPosY: 0,
      bgBrightness: 1,
      bgSaturation: 1,
      bgHue: 0,
    }
  },
  computed: {
    stageBgStyle() {
      return {
        backgroundColor: this.bgColor || '#000000',
      }
    },
    bgMediaStyle() {
      return {
        objectFit: this.bgFit,
        transform: `translate(${this.bgPosX}%, ${this.bgPosY}%) scale(${this.bgScale})`,
        filter: `brightness(${this.bgBrightness}) saturate(${this.bgSaturation}) hue-rotate(${this.bgHue}deg)`,
      }
    },
    showForegroundEffect() {
      return this.$store.state.spectrumEffect
    },
  },
  watch: {
    smoothing(val) {
      if (this._analyser) {
        this._analyser.smoothingTimeConstant = val
      }
    },
    barCount() {
      this._peaks = new Float32Array(this.barCount)
      if (!this.isPlaying) {
        this._renderFrame(performance.now())
      }
    },
    isMuted(val) {
      if (this.$refs.audio) {
        this.$refs.audio.muted = val
      }
    },
    colorMode() {
      this._ensureLoop()
    },
  },
  mounted() {
    this._audioCtx = null
    this._analyser = null
    this._sourceNode = null
    this._freqData = null
    this._peaks = new Float32Array(this.barCount)
    this._rafId = 0
    this._lastTime = 0
    this._animPhase = 0
    this._canvasW = 0
    this._canvasH = 0
    this._dpr = 1

    this._initCanvas()

    this._resizeHandler = () => this._resizeCanvas()
    if (typeof ResizeObserver === 'function') {
      this._resizeObserver = new ResizeObserver(this._resizeHandler)
      this._resizeObserver.observe(this.$refs.stage)
    } else {
      window.addEventListener('resize', this._resizeHandler, { passive: true })
    }

    this._renderFrame(performance.now())
  },
  beforeDestroy() {
    this._stopLoop()
    if (this._resizeObserver) {
      this._resizeObserver.disconnect()
      this._resizeObserver = null
    } else {
      window.removeEventListener('resize', this._resizeHandler)
    }

    if (this.audioUrl) {
      URL.revokeObjectURL(this.audioUrl)
    }
    if (this.bgUrl) {
      URL.revokeObjectURL(this.bgUrl)
    }
    if (this._audioCtx) {
      this._audioCtx.close().catch(() => {})
      this._audioCtx = null
    }
    this.$store.commit('setSpectrumEffect', false)
  },
  methods: {
    onToggleForegroundEffect(e) {
      this.$store.commit('setSpectrumEffect', e.target.checked)
    },
    _initCanvas() {
      this._ctx = this.$refs.canvas.getContext('2d')
      this._resizeCanvas()
    },
    _resizeCanvas() {
      const stage = this.$refs.stage
      const canvas = this.$refs.canvas
      if (!stage || !canvas) return

      const rect = stage.getBoundingClientRect()
      this._dpr = Math.min(window.devicePixelRatio || 1, 2)
      this._canvasW = Math.max(1, Math.floor(rect.width))
      this._canvasH = Math.max(1, Math.floor(rect.height))

      canvas.width = Math.floor(this._canvasW * this._dpr)
      canvas.height = Math.floor(this._canvasH * this._dpr)
      this._ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0)

      if (!this._rafId) {
        this._renderFrame(performance.now())
      }
    },
    _ensureAudioContext() {
      if (this._audioCtx) {
        if (this._audioCtx.state === 'suspended') {
          this._audioCtx.resume().catch(() => {})
        }
        return
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      if (!AudioContextClass) return

      this._audioCtx = new AudioContextClass()
      this._analyser = this._audioCtx.createAnalyser()
      this._analyser.fftSize = 512
      this._analyser.smoothingTimeConstant = this.smoothing
      this._analyser.minDecibels = -90
      this._analyser.maxDecibels = -10

      this._sourceNode = this._audioCtx.createMediaElementSource(this.$refs.audio)
      this._sourceNode.connect(this._analyser)
      this._analyser.connect(this._audioCtx.destination)

      this._freqData = new Uint8Array(this._analyser.frequencyBinCount)
    },
    onAudioFileChange(e) {
      const file = e.target.files && e.target.files[0]
      if (file) {
        this._loadAudioFile(file)
      }
      e.target.value = ''
    },
    onAudioDrop(e) {
      this.isAudioDrag = false
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]
      if (file && file.type.startsWith('audio/')) {
        this._loadAudioFile(file)
      }
    },
    _loadAudioFile(file) {
      if (this.audioUrl) {
        URL.revokeObjectURL(this.audioUrl)
      }
      this.audioUrl = URL.createObjectURL(file)
      this.audioName = file.name.replace(/\.[^.]+$/, '')
      this.currentTime = 0
      this.duration = 0
      this.isPlaying = false
      this._syncBgVideo(false)

      this.$nextTick(() => {
        const audio = this.$refs.audio
        if (audio) {
          audio.volume = this.volume
          audio.muted = this.isMuted
          audio.load()
        }
      })
    },
    togglePlay() {
      const audio = this.$refs.audio
      if (!audio || !this.audioUrl) return

      this._ensureAudioContext()
      if (audio.paused) {
        audio.play().catch(() => {})
      } else {
        audio.pause()
      }
    },
    onAudioLoaded(e) {
      this.duration = e.target.duration || 0
    },
    onAudioTimeUpdate(e) {
      this.currentTime = e.target.currentTime || 0
    },
    onAudioPlay() {
      this.isPlaying = true
      this._syncBgVideo(true)
      this._ensureLoop()
    },
    onAudioPause() {
      this.isPlaying = false
      this._syncBgVideo(false)
    },
    onAudioEnded() {
      this.isPlaying = false
      this._syncBgVideo(false)
    },
    onSeek(e) {
      const val = parseFloat(e.target.value)
      this.currentTime = val
      if (this.$refs.audio) {
        this.$refs.audio.currentTime = val
      }
    },
    onVolumeChange(e) {
      const val = parseFloat(e.target.value)
      this.volume = val
      this.isMuted = val === 0
      if (this.$refs.audio) {
        this.$refs.audio.volume = val
        this.$refs.audio.muted = this.isMuted
      }
    },
    toggleMute() {
      this.isMuted = !this.isMuted
    },
    _syncBgVideo(play) {
      const video = this.$refs.bgVideo
      if (!video || this.bgType !== 'video' || !this.bgUrl) return
      if (play) {
        video.play().catch(() => {})
      } else {
        video.pause()
      }
    },
    switchBgType(type) {
      if (this.bgType === type) return
      this.clearBgMedia()
      this.bgType = type
    },
    onBgFileChange(e) {
      const file = e.target.files && e.target.files[0]
      if (!file) return

      if (this.bgUrl) {
        URL.revokeObjectURL(this.bgUrl)
      }
      this.bgUrl = URL.createObjectURL(file)
      this.bgFileName = file.name

      this.$nextTick(() => {
        if (this.bgType === 'video') {
          this._syncBgVideo(this.isPlaying)
        }
      })
      e.target.value = ''
    },
    clearBgMedia() {
      if (this.bgUrl) {
        URL.revokeObjectURL(this.bgUrl)
      }
      this.bgUrl = ''
      this.bgFileName = ''
    },
    resetBgParams() {
      this.bgFit = 'cover'
      this.bgDim = 0.15
      this.bgScale = 1
      this.bgPosX = 0
      this.bgPosY = 0
      this.bgBrightness = 1
      this.bgSaturation = 1
      this.bgHue = 0
    },
    applyColorPreset(preset) {
      this.colorMode = preset.mode
      this.solidColor = preset.solid
      this.gradColors = [...preset.grad]
      this.useThirdColor = true
      this._ensureLoop()
    },
    _buildFillStyle(ctx, w, h) {
      if (this.colorMode === 'solid') {
        return this.solidColor
      }

      const activeStops = this.useThirdColor
        ? [this.gradColors[0], this.gradColors[1], this.gradColors[2]]
        : [this.gradColors[0], this.gradColors[1]]

      let x0 = 0
      let y0 = h
      let x1 = 0
      let y1 = 0
      if (this.gradDirection === 'horizontal') {
        x0 = 0
        y0 = 0
        x1 = w
        y1 = 0
      } else if (this.gradDirection === 'diagonal') {
        x0 = 0
        y0 = h
        x1 = w
        y1 = 0
      }

      const grad = ctx.createLinearGradient(x0, y0, x1, y1)

      if (this.colorMode === 'animated' && this.animType === 'hue') {
        const hueOffset = (this._animPhase * 60) % 360
        const len = activeStops.length - 1
        for (let i = 0; i <= len; i++) {
          grad.addColorStop(i / len, shiftHue(activeStops[i], hueOffset))
        }
        return grad
      }

      if (this.colorMode === 'animated' && this.animType === 'flow') {
        const shift = this._animPhase % 1
        const ring = [...activeStops, activeStops[0]]
        const count = ring.length - 1
        // Build seamless looping stops shifted by phase
        const samples = []
        for (let i = 0; i < count; i++) {
          const pos = (i / count + shift) % 1
          samples.push({ pos, color: ring[i] })
        }
        samples.sort((a, b) => a.pos - b.pos)
        // Edge interpolation approximations
        if (samples[0].pos > 0) {
          grad.addColorStop(0, samples[samples.length - 1].color)
        }
        for (const s of samples) {
          grad.addColorStop(Math.max(0, Math.min(1, s.pos)), s.color)
        }
        if (samples[samples.length - 1].pos < 1) {
          grad.addColorStop(1, samples[0].color)
        }
        return grad
      }

      const len = activeStops.length - 1
      for (let i = 0; i <= len; i++) {
        grad.addColorStop(i / len, activeStops[i])
      }
      return grad
    },
    _ensureLoop() {
      if (this._rafId) return
      this._lastTime = performance.now()
      this._rafId = window.requestAnimationFrame((now) => this._tick(now))
    },
    _stopLoop() {
      if (this._rafId) {
        window.cancelAnimationFrame(this._rafId)
        this._rafId = 0
      }
    },
    _tick(now) {
      this._rafId = 0
      const dt = Math.min(0.05, Math.max(0, (now - this._lastTime) / 1000))
      this._lastTime = now

      if (this.colorMode === 'animated') {
        this._animPhase += dt * this.animSpeed * 0.45
      }

      const hasEnergy = this._renderFrame(now)

      if (this.isPlaying || hasEnergy) {
        this._rafId = window.requestAnimationFrame((t) => this._tick(t))
      }
    },
    _renderFrame() {
      const ctx = this._ctx
      const w = this._canvasW
      const h = this._canvasH
      if (!ctx || w <= 0 || h <= 0) return false

      ctx.clearRect(0, 0, w, h)

      const count = this.barCount
      const gap = Math.min(this.barGap, Math.max(0, w / count - 1))
      const totalGap = gap * (count - 1)
      const barWidth = Math.max(1, (w - totalGap) / count)
      const maxBarHeight = h * 0.88
      const baseLine = h

      let hasEnergy = false
      if (this._analyser && this._freqData) {
        this._analyser.getByteFrequencyData(this._freqData)
      }

      ctx.fillStyle = this._buildFillStyle(ctx, w, h)

      const usableBins = this._freqData ? Math.floor(this._freqData.length * 0.78) : 0
      if (this._peaks.length !== count) {
        this._peaks = new Float32Array(count)
      }

      for (let i = 0; i < count; i++) {
        let value = 0
        if (usableBins > 0) {
          const start = Math.floor((i / count) * usableBins)
          const end = Math.max(start + 1, Math.floor(((i + 1) / count) * usableBins))
          let sum = 0
          for (let j = start; j < end; j++) {
            sum += this._freqData[j]
          }
          value = sum / (end - start) / 255
        }

        const barHeight = value * maxBarHeight
        if (value > 0.004) hasEnergy = true

        const x = i * (barWidth + gap)
        const y = baseLine - barHeight

        if (barHeight > 0.5) {
          drawRoundedTopBar(ctx, x, y, barWidth, barHeight, this.barRadius)
        }

        if (this.showPeaks) {
          if (barHeight >= this._peaks[i]) {
            this._peaks[i] = barHeight
          } else {
            this._peaks[i] = Math.max(0, this._peaks[i] - 2.2)
          }
          if (this._peaks[i] > 1) {
            hasEnergy = true
            ctx.fillRect(x, baseLine - this._peaks[i] - 3, barWidth, 2)
          }
        }
      }

      return hasEnergy
    },
    formatTime(sec) {
      if (!sec || !Number.isFinite(sec)) return '0:00'
      const m = Math.floor(sec / 60)
      const s = Math.floor(sec % 60)
      return `${m}:${s < 10 ? '0' : ''}${s}`
    },
  },
}
</script>

<style scoped lang="less">
.spectrum-page {
  display: flex;
  width: 100%;
  height: calc(100vh - 56px);
  background: #0b0b0f;
  overflow: hidden;
}

.spectrum-stage {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
  background: #000000;
  overflow: hidden;
}

.spectrum-bg-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform-origin: center;
  pointer-events: none;
  user-select: none;
}

.spectrum-bg-dim {
  position: absolute;
  inset: 0;
  background: #000000;
  pointer-events: none;
}

.spectrum-canvas {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  z-index: 2;
}

.spectrum-empty-hint {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.72);
  pointer-events: none;
  text-align: center;
  padding: 24px;

  p {
    font-size: 20px;
    font-weight: 500;
    letter-spacing: 2px;
  }

  span {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.45);
  }
}

.spectrum-paused-badge {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  backdrop-filter: blur(6px);
  pointer-events: none;
}

.spectrum-panel {
  width: 360px;
  flex-shrink: 0;
  height: 100%;
  overflow-y: auto;
  background: #14141a;
  color: rgba(255, 255, 255, 0.9);
  border-left: 1px solid rgba(255, 255, 255, 0.08);
  padding: 16px;
  box-sizing: border-box;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.16);
    border-radius: 3px;
  }
}

.panel-section {
  padding-bottom: 16px;
  margin-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);

  &:last-child {
    border-bottom: none;
    margin-bottom: 0;
  }
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-title {
  display: flex;
  align-items: center;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.5px;
  color: rgba(255, 255, 255, 0.92);
  margin: 0 0 12px;
}

.hidden-input {
  display: none;
}

.drop-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 16px 12px;
  border-radius: 10px;
  border: 1px dashed rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.03);
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
  text-align: center;

  &:hover,
  &.is-dragover {
    border-color: #ff5c8d;
    background: rgba(255, 92, 141, 0.08);
  }
}

.drop-text {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.9);
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drop-sub {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
}

.player-controls {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
}

.play-btn {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: none;
  background: #ff5c8d;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: transform 0.15s ease, opacity 0.2s ease;

  &:hover:not(:disabled) {
    transform: scale(1.06);
  }

  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
}

.progress-wrap {
  flex: 1;
  min-width: 0;
}

.time-row {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 2px;
}

.icon-btn {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }

  &.is-active {
    background: rgba(255, 92, 141, 0.14);
  }
}

.text-btn {
  border: none;
  background: transparent;
  color: #ff7aa3;
  font-size: 12px;
  cursor: pointer;
  padding: 2px 4px;

  &:hover {
    text-decoration: underline;
  }
}

.outline-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(255, 255, 255, 0.9);
  font-size: 12px;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    border-color: #ff5c8d;
    background: rgba(255, 92, 141, 0.08);
  }
}

.media-upload-row {
  display: flex;
  align-items: center;
}

.helper-hint {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  margin: 0;
}

.segmented,
.mini-segmented {
  display: flex;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 3px;
  gap: 2px;
}

.seg-btn {
  flex: 1;
  border: none;
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  font-size: 12px;
  padding: 5px 8px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease;

  &.is-active {
    background: #ff5c8d;
    color: #ffffff;
  }
}

.preset-row {
  display: flex;
  gap: 8px;
}

.preset-chip {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.25);
  cursor: pointer;
  transition: transform 0.15s ease, border-color 0.15s ease;

  &:hover {
    transform: scale(1.12);
    border-color: #ffffff;
  }
}

.color-stops {
  display: flex;
  gap: 10px;
}

.stop-item {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.65);
}

.color-picker {
  width: 34px;
  height: 26px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  padding: 0;
  background: transparent;
  cursor: pointer;
}

.hex-label {
  font-family: monospace;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
  margin-left: 8px;
}

.control-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.control-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.72);
  white-space: nowrap;
}

.slider-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.slider-header {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.72);
}

.value-label {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.55);
  min-width: 34px;
  text-align: right;
}

.custom-range {
  width: 100%;
  accent-color: #ff5c8d;
  cursor: pointer;
  height: 4px;
}

.custom-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #ff5c8d;
  cursor: pointer;
}

.effect-toggle-section {
  padding-bottom: 12px;
  margin-bottom: 14px;
}

.effect-label-wrap {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.effect-label {
  font-size: 13px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.92);
}

.panel-switch {
  position: relative;
  display: inline-block;
  width: 38px;
  height: 21px;
  flex-shrink: 0;
  cursor: pointer;

  input {
    opacity: 0;
    width: 0;
    height: 0;
    position: absolute;

    &:checked + .panel-switch-slider {
      background-color: #ff5c8d;
    }

    &:checked + .panel-switch-slider::before {
      transform: translateX(17px);
    }

    &:focus-visible + .panel-switch-slider {
      box-shadow: 0 0 0 2px rgba(255, 92, 141, 0.4);
    }
  }
}

.panel-switch-slider {
  position: absolute;
  inset: 0;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  transition: background-color 0.2s ease;

  &::before {
    content: '';
    position: absolute;
    width: 15px;
    height: 15px;
    left: 3px;
    top: 3px;
    border-radius: 50%;
    background-color: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
    transition: transform 0.2s ease;
  }
}

@media screen and (max-width: 960px) {
  .spectrum-page {
    flex-direction: column;
    height: auto;
    min-height: calc(100vh - 56px);
  }

  .spectrum-stage {
    height: 55vh;
    min-height: 300px;
  }

  .spectrum-panel {
    width: 100%;
    height: auto;
    border-left: none;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
  }
}
</style>
