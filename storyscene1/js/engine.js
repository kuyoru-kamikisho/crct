// Galgame Visual Novel Engine: Snowfall Renderer, Sprite Choreography, Typewriter & Controls
import { GalgameAudio } from './audio.js';
import { CHARACTERS, CHAPTERS, STORY_SCRIPT } from './script.js';

const EMOTE_ICONS = {
  sparkle: '✨',
  heart: '💗',
  anger: '💢',
  sweat: '💧',
  music: '🎵',
  blush: '🌸'
};

const SPEED_PRESETS = [
  { key: 'slow',   label: '慢速', charMs: 68, pauseScale: 1.35 },
  { key: 'normal', label: '标准', charMs: 46, pauseScale: 1.0 },
  { key: 'fast',   label: '快速', charMs: 28, pauseScale: 0.72 }
];

class SnowRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.flakes = [];
    this.motes = [];
    this.intensity = 'normal';
    this.lastTime = performance.now();
    this._resize();
    window.addEventListener('resize', () => this._resize());
    this._initParticles();
    requestAnimationFrame(t => this._loop(t));
  }

  _resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.w = Math.max(640, Math.floor(rect.width));
    this.h = Math.max(360, Math.floor(rect.height));
    this.canvas.width = this.w;
    this.canvas.height = this.h;
  }

  setIntensity(level) {
    this.intensity = level || 'normal';
  }

  _initParticles() {
    this.flakes = Array.from({ length: 110 }, () => this._spawnFlake(true));
    this.motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * this.w,
      y: Math.random() * this.h,
      r: 1.8 + Math.random() * 3.2,
      vy: -8 - Math.random() * 12,
      vx: (Math.random() - 0.5) * 8,
      phase: Math.random() * Math.PI * 2
    }));
  }

  _spawnFlake(randomY = false) {
    const depth = Math.random(); // 0=far, 1=near
    return {
      x: Math.random() * this.w,
      y: randomY ? Math.random() * this.h : -12,
      r: 1.4 + depth * 3.8,
      vy: 14 + depth * 28, // px per second: slow, dreamy fairytale snowfall
      vx: -9 + Math.random() * 18,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.55 + Math.random() * 0.75,
      alpha: 0.30 + depth * 0.52
    };
  }

  _loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    const speedMult = this.intensity === 'heavy' ? 1.25 : 1.0;
    const count = this.intensity === 'heavy' ? this.flakes.length : Math.floor(this.flakes.length * 0.72);

    // Snowflakes (frame-rate independent)
    for (let i = 0; i < count; i++) {
      const f = this.flakes[i];
      f.wobble += f.wobbleSpeed * dt;
      f.x += (f.vx + Math.sin(f.wobble) * 14) * speedMult * dt;
      f.y += f.vy * speedMult * dt;
      if (f.y > this.h + 14) {
        Object.assign(f, this._spawnFlake(false));
      }
      if (f.x < -15) f.x = this.w + 15;
      if (f.x > this.w + 15) f.x = -15;

      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      grad.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
      grad.addColorStop(1, 'rgba(220, 240, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm golden Christmas light motes (frame-rate independent)
    for (const m of this.motes) {
      m.phase += 1.4 * dt;
      m.x += (m.vx + Math.sin(m.phase) * 7) * dt;
      m.y += m.vy * dt;
      if (m.y < -10) {
        m.y = this.h + 10;
        m.x = Math.random() * this.w;
      }
      const a = 0.25 + 0.38 * (0.5 + 0.5 * Math.sin(m.phase * 1.3));
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.4);
      g.addColorStop(0, `rgba(255, 244, 194, ${a})`);
      g.addColorStop(0.5, `rgba(255, 206, 102, ${a * 0.45})`);
      g.addColorStop(1, 'rgba(255, 195, 90, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(t => this._loop(t));
  }
}

class GalgameEngine {
  constructor() {
    this.audio = new GalgameAudio();
    this.mode = 'auto'; // 'auto' | 'manual'
    this.speedIndex = 1; // standard
    this.stepIndex = 0;
    this.isStarted = false;
    this.isTyping = false;
    this.isChoosing = false;
    this.uiHidden = false;

    this.fullText = '';
    this.typedCount = 0;
    this.typeTimer = null;
    this.autoTimer = null;
    this.hudFadeTimer = null;
    this.toastTimer = null;
    this.currentVoice = 'narrator';
    this.activeSprites = new Map(); // id -> DOM element
    this.history = [];
    this.pendingReplyStep = null;

    this._bindDom();
    this.snow = new SnowRenderer(this.el.snowCanvas);
    this._preloadAssets();
    this._buildChapterMenu();
    this._bindEvents();
  }

  _bindDom() {
    const $ = id => document.getElementById(id);
    this.el = {
      stage: $('game-stage'),
      bgImg: $('bg-img'),
      cgLayer: $('cg-layer'),
      cgImg: $('cg-img'),
      snowCanvas: $('snow-canvas'),
      charLayer: $('character-layer'),
      flashLayer: $('flash-layer'),
      rankBanner: $('rank-banner'),
      rankBadge: $('rank-badge'),
      rankTitle: $('rank-title'),
      rankSubtitle: $('rank-subtitle'),
      chapterToast: $('chapter-toast'),
      chapterToastText: $('chapter-toast-text'),
      topControls: $('top-controls'),
      btnMode: $('btn-mode'),
      modeLabel: $('mode-label'),
      btnSpeed: $('btn-speed'),
      speedLabel: $('speed-label'),
      btnChapters: $('btn-chapters'),
      chapterDropdown: $('chapter-dropdown'),
      btnReplay: $('btn-replay'),
      btnLog: $('btn-log'),
      btnMute: $('btn-mute'),
      volumeSlider: $('volume-slider'),
      btnHideUi: $('btn-hide-ui'),
      btnFullscreen: $('btn-fullscreen'),
      choiceOverlay: $('choice-overlay'),
      choicePrompt: $('choice-prompt'),
      choiceList: $('choice-list'),
      dialogueContainer: $('dialogue-container'),
      speakerBadge: $('speaker-badge'),
      speakerName: $('speaker-name'),
      speakerTitle: $('speaker-title'),
      dialogueBox: $('dialogue-box'),
      dialogueText: $('dialogue-text'),
      progressIndicator: $('progress-indicator'),
      nextIndicator: $('next-indicator'),
      backlogModal: $('backlog-modal'),
      backlogList: $('backlog-list'),
      btnCloseLog: $('btn-close-log'),
      titleScreen: $('title-screen'),
      startModeAuto: $('start-mode-auto'),
      startModeManual: $('start-mode-manual'),
      btnStart: $('btn-start'),
      endingOverlay: $('ending-overlay'),
      btnEndReplayAuto: $('btn-end-replay-auto'),
      btnEndReplayManual: $('btn-end-replay-manual')
    };
  }

  _preloadAssets() {
    const urls = new Set([
      'assets/bg/bg_christmas_valley.svg',
      'assets/bg/cg_letter_opening.svg',
      'assets/bg/cg_christmas_finale.svg'
    ]);
    Object.values(CHARACTERS).forEach(ch => {
      Object.values(ch.sprites).forEach(u => urls.add(u));
    });
    urls.forEach(src => {
      const img = new Image();
      img.src = src;
    });
  }

  _buildChapterMenu() {
    this.el.chapterDropdown.innerHTML = '';
    CHAPTERS.forEach(ch => {
      const btn = document.createElement('button');
      btn.className = 'dropdown-item';
      btn.textContent = ch.label;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this.el.chapterDropdown.classList.add('hidden');
        this.audio.playSfx('click');
        if (!this.isStarted) {
          this.startGame(ch.stepIndex);
        } else {
          this.jumpTo(ch.stepIndex);
        }
      });
      this.el.chapterDropdown.appendChild(btn);
    });
  }

  _bindEvents() {
    // Title screen mode pills
    [this.el.startModeAuto, this.el.startModeManual].forEach(pill => {
      pill.addEventListener('click', () => {
        this.audio.init();
        this.audio.playSfx('click');
        this.setMode(pill.dataset.mode);
        this.el.startModeAuto.classList.toggle('active', this.mode === 'auto');
        this.el.startModeManual.classList.toggle('active', this.mode === 'manual');
      });
    });

    // Start CTA
    this.el.btnStart.addEventListener('click', () => {
      this.audio.init();
      this.audio.playSfx('sparkle');
      this.startGame(0);
    });

    // Ending buttons
    this.el.btnEndReplayAuto.addEventListener('click', () => {
      this.audio.playSfx('sparkle');
      this.setMode('auto');
      this.el.endingOverlay.classList.add('hidden');
      this.jumpTo(0);
    });
    this.el.btnEndReplayManual.addEventListener('click', () => {
      this.audio.playSfx('choice');
      this.setMode('manual');
      this.el.endingOverlay.classList.add('hidden');
      this.jumpTo(0);
    });

    // Top-left control bar
    this.el.btnMode.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.playSfx('click');
      this.setMode(this.mode === 'auto' ? 'manual' : 'auto');
    });

    this.el.btnSpeed.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.playSfx('click');
      this.speedIndex = (this.speedIndex + 1) % SPEED_PRESETS.length;
      this.el.speedLabel.textContent = SPEED_PRESETS[this.speedIndex].label;
    });

    this.el.btnChapters.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.playSfx('click');
      this.el.chapterDropdown.classList.toggle('hidden');
    });

    this.el.btnReplay.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.playSfx('click');
      this.el.endingOverlay.classList.add('hidden');
      if (!this.isStarted) {
        this.startGame(0);
      } else {
        this.jumpTo(0);
      }
    });

    this.el.btnLog.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.playSfx('click');
      this._openBacklog();
    });
    this.el.btnCloseLog.addEventListener('click', e => {
      e.stopPropagation();
      this.el.backlogModal.classList.add('hidden');
    });

    this.el.btnMute.addEventListener('click', e => {
      e.stopPropagation();
      this.audio.init();
      const muted = this.audio.toggleMute();
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    this.el.volumeSlider.addEventListener('input', e => {
      e.stopPropagation();
      this.audio.init();
      const v = Number(e.target.value) / 100;
      this.audio.setVolume(v);
      this.el.btnMute.textContent = v === 0 ? '🔇' : '🔊';
    });

    this.el.btnHideUi.addEventListener('click', e => {
      e.stopPropagation();
      this.toggleUiHidden();
    });

    this.el.btnFullscreen.addEventListener('click', e => {
      e.stopPropagation();
      this.toggleFullscreen();
    });

    // Click dialogue or stage to advance / finish line
    this.el.dialogueBox.addEventListener('click', e => {
      e.stopPropagation();
      this.handleAdvanceInput();
    });

    this.el.stage.addEventListener('click', e => {
      if (!this.isStarted || this.isChoosing) return;
      if (e.target.closest('#top-controls') || e.target.closest('.modal') || e.target.closest('#ending-overlay')) return;
      this.el.chapterDropdown.classList.add('hidden');
      if (this.uiHidden) {
        this.toggleUiHidden(false);
        return;
      }
      this.handleAdvanceInput();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (e.key === 'f' || e.key === 'F') {
        this.toggleFullscreen();
        return;
      }
      if (!this.isStarted) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.audio.init();
          this.audio.playSfx('sparkle');
          this.startGame(0);
        }
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        this.toggleUiHidden();
      } else if (e.key === 'a' || e.key === 'A') {
        this.setMode(this.mode === 'auto' ? 'manual' : 'auto');
      } else if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.el.btnMute.textContent = muted ? '🔇' : '🔊';
      } else if (e.key === 'l' || e.key === 'L') {
        if (this.el.backlogModal.classList.contains('hidden')) {
          this._openBacklog();
        } else {
          this.el.backlogModal.classList.add('hidden');
        }
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (!this.isChoosing && this.el.backlogModal.classList.contains('hidden')) {
          this.handleAdvanceInput();
        }
      }
    });
  }

  setMode(newMode) {
    this.mode = newMode === 'manual' ? 'manual' : 'auto';
    this.el.modeLabel.textContent = this.mode === 'auto' ? '自动播放' : '手动推进';
    this.el.btnMode.classList.toggle('mode-auto', this.mode === 'auto');
    this.el.btnMode.classList.toggle('mode-manual', this.mode === 'manual');

    clearTimeout(this.hudFadeTimer);
    if (this.mode === 'auto') {
      if (this.isStarted && !this.isTyping && !this.isChoosing) {
        this._scheduleAutoNext(750);
      }
      this._scheduleHudFade();
    } else {
      clearTimeout(this.autoTimer);
      this.el.topControls.classList.remove('auto-faded');
    }
  }

  _scheduleHudFade() {
    clearTimeout(this.hudFadeTimer);
    if (this.mode !== 'auto' || !this.isStarted) {
      this.el.topControls.classList.remove('auto-faded');
      return;
    }
    this.hudFadeTimer = setTimeout(() => {
      if (this.mode === 'auto' && this.isStarted) {
        this.el.topControls.classList.add('auto-faded');
      }
    }, 2400);
  }

  toggleUiHidden(force) {
    this.uiHidden = typeof force === 'boolean' ? force : !this.uiHidden;
    this.el.stage.classList.toggle('ui-hidden', this.uiHidden);
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  startGame(startAt = 0) {
    this.isStarted = true;
    this.audio.startBgm('cozy');
    this.el.titleScreen.classList.add('fade-out');
    setTimeout(() => {
      this.el.titleScreen.style.display = 'none';
    }, 760);
    this.el.dialogueContainer.classList.remove('hidden');
    this._scheduleHudFade();
    this.jumpTo(startAt);
  }

  jumpTo(index) {
    clearTimeout(this.typeTimer);
    clearTimeout(this.autoTimer);
    this.pendingReplyStep = null;
    this.isChoosing = false;
    this.el.choiceOverlay.classList.add('hidden');
    this.el.endingOverlay.classList.add('hidden');
    this.el.rankBanner.classList.add('hidden');
    this.el.cgLayer.classList.add('hidden');

    // Clear sprites cleanly when jumping
    this.el.charLayer.innerHTML = '';
    this.activeSprites.clear();

    this.stepIndex = Math.max(0, Math.min(index, STORY_SCRIPT.length - 1));
    this._renderCurrentStep();
  }

  handleAdvanceInput() {
    if (this.isChoosing) return;
    if (this.isTyping) {
      this._finishTypingImmediately();
      return;
    }
    clearTimeout(this.autoTimer);
    this.audio.playSfx('click');
    this._advanceStep();
  }

  _advanceStep() {
    // If we just showed a manual-choice reply line, return to normal step progression
    if (this.pendingReplyStep) {
      this.pendingReplyStep = null;
    }
    const cur = STORY_SCRIPT[this.stepIndex];
    if (cur && cur.isEnding) {
      this.el.endingOverlay.classList.remove('hidden');
      this.el.topControls.classList.remove('auto-faded');
      return;
    }
    this.stepIndex++;
    if (this.stepIndex >= STORY_SCRIPT.length) {
      this.el.endingOverlay.classList.remove('hidden');
      this.el.topControls.classList.remove('auto-faded');
      return;
    }
    this._renderCurrentStep();
  }

  _renderCurrentStep() {
    const step = STORY_SCRIPT[this.stepIndex];
    if (!step) return;

    // Handle Manual-Mode Choice Nodes
    if (step.manualChoice) {
      if (this.mode === 'auto') {
        // Seamlessly skip choices during Auto-Play video recording
        this.stepIndex++;
        this._renderCurrentStep();
        return;
      }
      this._showChoiceOverlay(step);
      return;
    }

    this._applySceneStep(step);
  }

  _showChoiceOverlay(choiceStep) {
    this.isChoosing = true;
    clearTimeout(this.autoTimer);
    this.el.choicePrompt.textContent = choiceStep.prompt;
    this.el.choiceList.innerHTML = '';

    choiceStep.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', e => {
        e.stopPropagation();
        this.audio.playSfx('choice');
        this.isChoosing = false;
        this.el.choiceOverlay.classList.add('hidden');

        if (opt.reply) {
          this.pendingReplyStep = opt.reply;
          this._applySceneStep(opt.reply);
        } else {
          this.stepIndex++;
          this._renderCurrentStep();
        }
      });
      this.el.choiceList.appendChild(btn);
    });

    this.el.choiceOverlay.classList.remove('hidden');
  }

  _applySceneStep(step) {
    // Chapter toast
    if (step.chapter) {
      this._showChapterToast(step.chapter);
    }

    // Background
    if (step.bg) {
      this.el.bgImg.src = step.bg;
    }

    // BGM mood
    if (step.bgm) {
      this.audio.setBgmMood(step.bgm);
    }

    // Snow intensity
    if (step.snow) {
      this.snow.setIntensity(step.snow);
    }

    // CG overlay
    if (step.cg === null) {
      this.el.cgLayer.classList.add('hidden');
    } else if (typeof step.cg === 'string') {
      this.el.cgImg.src = step.cg;
      this.el.cgLayer.classList.remove('hidden');
    }

    // Ranking Reveal Banner
    if (step.banner === null) {
      this.el.rankBanner.classList.add('hidden');
    } else if (step.banner) {
      this.el.rankBadge.textContent = step.banner.rank;
      this.el.rankTitle.textContent = step.banner.title;
      this.el.rankSubtitle.textContent = step.banner.subtitle;
      this.el.rankBanner.classList.remove('hidden');
    }

    // Screen shake & flash
    if (step.screenShake) {
      this.el.stage.classList.remove('screen-shake');
      void this.el.stage.offsetWidth;
      this.el.stage.classList.add('screen-shake');
    }
    if (step.flash) {
      this.el.flashLayer.className = 'layer';
      void this.el.flashLayer.offsetWidth;
      this.el.flashLayer.classList.add(step.flash === 'gold' ? 'flash-gold' : 'flash-warm');
    }

    // SFX
    if (step.sfx) {
      this.audio.playSfx(step.sfx);
    }

    // Stage character sprites
    if (Array.isArray(step.stage)) {
      this._renderStageSprites(step.stage);
    }

    // Speaker nameplate
    this._updateSpeakerBadge(step);

    // Progress counter (mainline lines count)
    const displayTotal = STORY_SCRIPT.filter(s => !s.manualChoice).length;
    const displayCurrent = STORY_SCRIPT.slice(0, this.stepIndex + 1).filter(s => !s.manualChoice).length;
    this.el.progressIndicator.textContent = `${displayCurrent} / ${displayTotal}`;

    // Save to backlog
    this.history.push({
      speaker: step.speakerName || (step.speaker && CHARACTERS[step.speaker]?.name) || '旁白',
      text: step.text
    });

    // Typewriter text with bespoke Kibo vocal blips
    this.currentVoice = step.voice || step.speaker || 'narrator';
    this._startTypewriter(step.text, step.pauseAfter || 950, step.isEnding);
  }

  _updateSpeakerBadge(step) {
    if (!step.speaker && !step.speakerName) {
      this.el.speakerBadge.classList.add('hidden');
      this.el.dialogueText.classList.add('narration');
      return;
    }

    const ch = CHARACTERS[step.speaker];
    this.el.dialogueText.classList.remove('narration');
    this.el.speakerBadge.classList.remove('hidden');
    this.el.speakerName.textContent = step.speakerName || ch?.name || '';
    this.el.speakerTitle.textContent = ch?.title || (step.speaker === 'chorus' ? '雪谷奇波合唱' : '');

    if (ch) {
      this.el.speakerBadge.style.background = ch.badgeBg;
    } else {
      this.el.speakerBadge.style.background = 'linear-gradient(135deg, rgba(208,142,46,0.92), rgba(242,192,88,0.92))';
    }
  }

  _renderStageSprites(stageList) {
    const nextIds = new Set(stageList.map(item => item.id));

    // Fade out departed characters
    for (const [id, wrap] of this.activeSprites.entries()) {
      if (!nextIds.has(id)) {
        wrap.style.opacity = '0';
        setTimeout(() => {
          if (!this.activeSprites.has(id)) wrap.remove();
        }, 420);
        this.activeSprites.delete(id);
      }
    }

    // Add or update active characters
    stageList.forEach(cfg => {
      const ch = CHARACTERS[cfg.id];
      if (!ch) return;

      let wrap = this.activeSprites.get(cfg.id);
      const isNew = !wrap;
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'char-wrap';
        if (ch.floatAnim) wrap.classList.add('floating');
        wrap.innerHTML = `<div class="char-inner"><img class="char-sprite" alt="${ch.name}" /></div>`;
        this.el.charLayer.appendChild(wrap);
        this.activeSprites.set(cfg.id, wrap);
      }

      const inner = wrap.querySelector('.char-inner');
      const img = wrap.querySelector('.char-sprite');

      // Position, Width & Scale
      const scale = (ch.baseScale || 1) * (cfg.scale || 1) * (cfg.active ? 1.05 : 0.96);
      const yOffset = ch.baseY || 0;
      if (ch.wrapWidth) {
        wrap.style.width = `${ch.wrapWidth}%`;
      }
      wrap.style.left = `${cfg.slot}%`;
      wrap.style.zIndex = String(cfg.z || (cfg.active ? 7 : 4));
      wrap.style.opacity = '1';
      wrap.style.transform = `translateX(-50%) translateY(${yOffset}px) scale(${scale})`;

      // Focus dim / highlight
      wrap.classList.toggle('active', cfg.active !== false);
      wrap.classList.toggle('dimmed', cfg.active === false);

      // Expression sprite swap
      const spriteSrc = ch.sprites[cfg.expr] || ch.sprites.default;
      if (img.getAttribute('src') !== spriteSrc) {
        img.src = spriteSrc;
      }

      // Trigger kinetic animation on inner sprite
      img.className = 'char-sprite';
      if (cfg.anim) {
        void img.offsetWidth;
        img.classList.add(`anim-${cfg.anim}`);
      } else if (isNew) {
        void img.offsetWidth;
        img.classList.add('anim-enterFade');
      }

      // Emote badge
      const oldEmote = inner.querySelector('.emote-badge');
      if (oldEmote) oldEmote.remove();
      if (cfg.emote && EMOTE_ICONS[cfg.emote]) {
        const badge = document.createElement('div');
        badge.className = 'emote-badge';
        badge.textContent = EMOTE_ICONS[cfg.emote];
        inner.appendChild(badge);
      }
    });
  }

  _startTypewriter(text, pauseAfter, isEnding = false) {
    clearTimeout(this.typeTimer);
    clearTimeout(this.autoTimer);

    this.fullText = text;
    this.typedCount = 0;
    this.isTyping = true;
    this.el.dialogueText.textContent = '';
    this.el.nextIndicator.classList.add('hidden');

    const preset = SPEED_PRESETS[this.speedIndex];

    const stepChar = () => {
      if (this.typedCount >= this.fullText.length) {
        this._onTypingComplete(pauseAfter, isEnding);
        return;
      }
      const ch = this.fullText[this.typedCount];
      this.typedCount++;
      this.el.dialogueText.textContent = this.fullText.slice(0, this.typedCount);

      // Cute Kibo vocal blip every 2 visible characters
      if (this.typedCount % 2 === 1) {
        this.audio.playVoiceBlip(this.currentVoice, ch);
      }

      // Natural Galgame punctuation pause
      let delay = preset.charMs;
      if (/[，、；]/.test(ch)) delay *= 3.2;
      else if (/[。！？…—]/.test(ch)) delay *= 4.6;

      this.typeTimer = setTimeout(stepChar, delay);
    };

    stepChar();
  }

  _finishTypingImmediately() {
    clearTimeout(this.typeTimer);
    this.el.dialogueText.textContent = this.fullText;
    this.typedCount = this.fullText.length;
    const step = this.pendingReplyStep || STORY_SCRIPT[this.stepIndex];
    this._onTypingComplete(step?.pauseAfter || 950, Boolean(step?.isEnding));
  }

  _onTypingComplete(pauseAfter, isEnding) {
    this.isTyping = false;
    this.el.nextIndicator.classList.remove('hidden');

    if (this.mode === 'auto') {
      const preset = SPEED_PRESETS[this.speedIndex];
      const waitMs = Math.round((pauseAfter + Math.min(1400, this.fullText.length * 22)) * preset.pauseScale);
      this._scheduleAutoNext(isEnding ? Math.max(waitMs, 2600) : waitMs);
    }
  }

  _scheduleAutoNext(ms) {
    clearTimeout(this.autoTimer);
    this.autoTimer = setTimeout(() => {
      if (this.mode === 'auto' && !this.isTyping && !this.isChoosing) {
        this._advanceStep();
      }
    }, ms);
  }

  _showChapterToast(text) {
    clearTimeout(this.toastTimer);
    this.el.chapterToastText.textContent = text;
    this.el.chapterToast.classList.remove('hidden');
    this.toastTimer = setTimeout(() => {
      this.el.chapterToast.classList.add('hidden');
    }, 3600);
  }

  _openBacklog() {
    this.el.backlogList.innerHTML = '';
    this.history.forEach(item => {
      const div = document.createElement('div');
      div.className = 'backlog-entry';
      div.innerHTML = `<div class="backlog-speaker">${item.speaker}</div><div class="backlog-text">${item.text}</div>`;
      this.el.backlogList.appendChild(div);
    });
    this.el.backlogModal.classList.remove('hidden');
    this.el.backlogList.scrollTop = this.el.backlogList.scrollHeight;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__galgame = new GalgameEngine();
});
