<template>
  <div ref="root" class="cursor-collimator" aria-hidden="true">
    <div ref="scaler" class="cursor-collimator__scaler">
      <svg
        class="cursor-collimator__svg"
        viewBox="-32 -32 64 64"
        width="64"
        height="64"
      >
        <circle class="cursor-collimator__inner-ring" cx="0" cy="0" r="12" />
        <line class="cursor-collimator__hair" x1="0" y1="-9" x2="0" y2="9" />
        <line class="cursor-collimator__hair" x1="-9" y1="0" x2="9" y2="0" />
        <circle class="cursor-collimator__dot" cx="0" cy="0" r="3" />
      </svg>

      <svg
        ref="outerRing"
        class="cursor-collimator__svg cursor-collimator__outer"
        viewBox="-32 -32 64 64"
        width="64"
        height="64"
      >
        <circle class="cursor-collimator__outer-ring" cx="0" cy="0" r="21" />
        <line class="cursor-collimator__tick" x1="0" y1="-29.5" x2="0" y2="-15.5" />
        <line class="cursor-collimator__tick" x1="0" y1="15.5" x2="0" y2="29.5" />
        <line class="cursor-collimator__tick" x1="-29.5" y1="0" x2="-15.5" y2="0" />
        <line class="cursor-collimator__tick" x1="15.5" y1="0" x2="29.5" y2="0" />
      </svg>
    </div>
  </div>
</template>

<script>
const IDLE_TIMEOUT_MS = 4000;
const BASE_ROTATE_DURATION_MS = 4000;
const FAST_ROTATE_RATE = BASE_ROTATE_DURATION_MS / 1500;
const LERP_SPEED = 18;
const SETTLE_EPSILON = 0.05;
const MAX_FRAME_DT = 0.05;

export default {
  name: "CursorCollimator",
  mounted() {
    this._root = this.$refs.root;
    this._scaler = this.$refs.scaler;
    this._outerRing = this.$refs.outerRing;

    this._targetX = 0;
    this._targetY = 0;
    this._currentX = 0;
    this._currentY = 0;
    this._rafId = 0;
    this._lastFrameTime = 0;
    this._hideTimer = 0;
    this._lastMoveTime = 0;
    this._isVisible = false;
    this._isPressed = false;
    this._rotateAnim = null;

    this._motionQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    this._reducedMotion = this._motionQuery ? this._motionQuery.matches : false;

    this._initRotationAnimation();

    this._onMove = this._handleMove.bind(this);
    this._onDown = this._handleDown.bind(this);
    this._onUp = this._handleUp.bind(this);
    this._onLeave = this._hide.bind(this);
    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    this._onMotionChange = this._handleMotionChange.bind(this);
    this._tick = this._renderFrame.bind(this);
    this._checkIdle = this._handleIdleCheck.bind(this);

    const passive = { passive: true };
    document.addEventListener("mousemove", this._onMove, passive);
    document.addEventListener("mousedown", this._onDown, passive);
    document.addEventListener("mouseup", this._onUp, passive);
    document.addEventListener("mouseleave", this._onLeave, passive);
    document.addEventListener("visibilitychange", this._onVisibilityChange);
    window.addEventListener("blur", this._onLeave, passive);

    if (this._motionQuery) {
      if (this._motionQuery.addEventListener) {
        this._motionQuery.addEventListener("change", this._onMotionChange);
      } else if (this._motionQuery.addListener) {
        this._motionQuery.addListener(this._onMotionChange);
      }
    }
  },
  beforeDestroy() {
    document.removeEventListener("mousemove", this._onMove);
    document.removeEventListener("mousedown", this._onDown);
    document.removeEventListener("mouseup", this._onUp);
    document.removeEventListener("mouseleave", this._onLeave);
    document.removeEventListener("visibilitychange", this._onVisibilityChange);
    window.removeEventListener("blur", this._onLeave);

    if (this._motionQuery) {
      if (this._motionQuery.removeEventListener) {
        this._motionQuery.removeEventListener("change", this._onMotionChange);
      } else if (this._motionQuery.removeListener) {
        this._motionQuery.removeListener(this._onMotionChange);
      }
    }

    this._stopRaf();
    this._clearHideTimer();

    if (this._rotateAnim) {
      this._rotateAnim.cancel();
      this._rotateAnim = null;
    }
  },
  methods: {
    _initRotationAnimation() {
      if (!this._outerRing || typeof this._outerRing.animate !== "function") {
        return;
      }
      this._rotateAnim = this._outerRing.animate(
        [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
        {
          duration: BASE_ROTATE_DURATION_MS,
          iterations: Infinity,
          easing: "linear",
        }
      );
      this._rotateAnim.pause();
    },
    _syncRotationState() {
      if (!this._rotateAnim) {
        if (this._outerRing) {
          this._outerRing.classList.toggle(
            "is-spinning",
            this._isVisible && !this._reducedMotion
          );
          this._outerRing.classList.toggle("is-fast", this._isPressed);
        }
        return;
      }

      if (!this._isVisible || this._reducedMotion || document.hidden) {
        this._rotateAnim.pause();
        return;
      }

      this._rotateAnim.playbackRate = this._isPressed ? FAST_ROTATE_RATE : 1;
      if (this._rotateAnim.playState !== "running") {
        this._rotateAnim.play();
      }
    },
    _applyPosition(x, y) {
      this._root.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    },
    _show() {
      if (!this._isVisible) {
        this._isVisible = true;
        this._root.classList.add("is-visible");
        this._syncRotationState();
      }
    },
    _hide() {
      this._clearHideTimer();
      this._stopRaf();
      if (this._isPressed) {
        this._isPressed = false;
        this._scaler.classList.remove("is-pressed");
      }
      if (this._isVisible) {
        this._isVisible = false;
        this._root.classList.remove("is-visible");
        this._syncRotationState();
      }
    },
    _scheduleIdleCheck(delayMs = IDLE_TIMEOUT_MS) {
      if (this._hideTimer || this._isPressed) {
        return;
      }
      this._hideTimer = window.setTimeout(this._checkIdle, delayMs);
    },
    _clearHideTimer() {
      if (this._hideTimer) {
        window.clearTimeout(this._hideTimer);
        this._hideTimer = 0;
      }
    },
    _handleIdleCheck() {
      this._hideTimer = 0;
      if (this._isPressed || !this._isVisible) {
        return;
      }
      const elapsed = performance.now() - this._lastMoveTime;
      if (elapsed >= IDLE_TIMEOUT_MS) {
        this._hide();
      } else {
        this._scheduleIdleCheck(IDLE_TIMEOUT_MS - elapsed);
      }
    },
    _startRaf() {
      if (this._rafId) {
        return;
      }
      this._lastFrameTime = performance.now();
      this._rafId = window.requestAnimationFrame(this._tick);
    },
    _stopRaf() {
      if (this._rafId) {
        window.cancelAnimationFrame(this._rafId);
        this._rafId = 0;
      }
    },
    _renderFrame(now) {
      this._rafId = 0;
      const dt = Math.min(MAX_FRAME_DT, Math.max(0, (now - this._lastFrameTime) / 1000));
      this._lastFrameTime = now;

      const alpha = this._reducedMotion ? 1 : 1 - Math.exp(-LERP_SPEED * dt);
      const dx = this._targetX - this._currentX;
      const dy = this._targetY - this._currentY;

      if (Math.abs(dx) < SETTLE_EPSILON && Math.abs(dy) < SETTLE_EPSILON) {
        this._currentX = this._targetX;
        this._currentY = this._targetY;
        this._applyPosition(this._currentX, this._currentY);
        return;
      }

      this._currentX += dx * alpha;
      this._currentY += dy * alpha;
      this._applyPosition(this._currentX, this._currentY);
      this._rafId = window.requestAnimationFrame(this._tick);
    },
    _handleMove(e) {
      this._targetX = e.clientX;
      this._targetY = e.clientY;
      this._lastMoveTime = performance.now();

      if (!this._isVisible) {
        this._currentX = this._targetX;
        this._currentY = this._targetY;
        this._applyPosition(this._currentX, this._currentY);
        this._show();
      } else if (this._reducedMotion) {
        this._currentX = this._targetX;
        this._currentY = this._targetY;
        this._applyPosition(this._currentX, this._currentY);
      } else {
        this._startRaf();
      }

      this._scheduleIdleCheck();
    },
    _handleDown(e) {
      this._targetX = e.clientX;
      this._targetY = e.clientY;
      this._lastMoveTime = performance.now();
      this._clearHideTimer();

      if (!this._isVisible) {
        this._currentX = this._targetX;
        this._currentY = this._targetY;
        this._applyPosition(this._currentX, this._currentY);
        this._show();
      }

      this._isPressed = true;
      this._scaler.classList.add("is-pressed");
      this._syncRotationState();
    },
    _handleUp() {
      if (!this._isPressed) {
        return;
      }
      this._isPressed = false;
      this._lastMoveTime = performance.now();
      this._scaler.classList.remove("is-pressed");
      this._syncRotationState();
      this._scheduleIdleCheck();
    },
    _handleVisibilityChange() {
      if (document.hidden) {
        this._hide();
      }
    },
    _handleMotionChange(e) {
      this._reducedMotion = e.matches;
      this._syncRotationState();
    },
  },
};
</script>

<style scoped lang="less">
.cursor-collimator {
  position: fixed;
  top: 0;
  left: 0;
  width: 64px;
  height: 64px;
  margin: -32px 0 0 -32px;
  pointer-events: none;
  z-index: 999;
  mix-blend-mode: difference;
  opacity: 0;
  contain: layout style;
  will-change: transform, opacity;
  transition: opacity 0.4s ease;

  &.is-visible {
    opacity: 1;
  }
}

.cursor-collimator__scaler {
  position: relative;
  width: 100%;
  height: 100%;
  transform: scale(1);
  transform-origin: center;
  will-change: transform;
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);

  &.is-pressed {
    transform: scale(1.3);
  }
}

.cursor-collimator__svg {
  position: absolute;
  inset: 0;
  display: block;
  overflow: visible;
}

.cursor-collimator__outer {
  transform-origin: center;
  will-change: transform;

  &.is-spinning {
    animation: cursor-collimator-spin 4s linear infinite;
  }

  &.is-fast {
    animation-duration: 1.5s;
  }
}

.cursor-collimator__dot {
  fill: red;
}

.cursor-collimator__inner-ring {
  fill: none;
  stroke: red;
  stroke-width: 1;
}

.cursor-collimator__hair {
  stroke: red;
  stroke-width: 1;
}

.cursor-collimator__outer-ring {
  fill: none;
  stroke: red;
  stroke-width: 2;
}

.cursor-collimator__tick {
  stroke: red;
  stroke-width: 2;
}

@media (prefers-reduced-motion: reduce) {
  .cursor-collimator {
    transition: none;
  }

  .cursor-collimator__scaler {
    transition: none;
  }
}

@keyframes cursor-collimator-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>