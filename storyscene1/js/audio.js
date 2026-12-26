// Procedural Galgame Audio Engine (Web Audio API)
// - Multi-track Christmas Storybook BGM with smooth mood switching
// - 9 unique Kibo indie-game vocal synth blips (Animal Crossing / Undertale style)
// - Rich Galgame SFX suite (letter rustle, shock, sparkles, hops, fanfare, etc.)

export class GalgameAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.voiceGain = null;

    this.muted = false;
    this.volume = 0.85;
    this.bgmPlaying = false;
    this.bgmMood = 'cozy'; // 'cozy' | 'comedy' | 'reveal' | 'warm'
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.windNode = null;
    this.windGain = null;
    this.lastBlipTime = 0;

    // Bespoke cute vocal synth profile for each Kibo
    this.voiceProfiles = {
      narrator: { wave: 'sine', baseFreq: 330, range: 35, dur: 0.04, gain: 0.08, attack: 0.008, vibrato: 0 },
      fudie:    { wave: 'triangle', baseFreq: 690, range: 130, dur: 0.055, gain: 0.16, attack: 0.005, vibrato: 12, glide: 1.08 },
      huandie:  { wave: 'sine', baseFreq: 560, range: 110, dur: 0.065, gain: 0.17, attack: 0.006, vibrato: 18, harmonic: 2.0, glide: 0.94 },
      yingfu:   { wave: 'sine', baseFreq: 520, range: 65, dur: 0.07, gain: 0.12, attack: 0.014, vibrato: 22, breathy: true, glide: 0.98 },
      mudoudou: { wave: 'triangle', baseFreq: 810, range: 165, dur: 0.048, gain: 0.16, attack: 0.003, vibrato: 8, glide: 1.16 },
      lanyinhua:{ wave: 'sine', baseFreq: 610, range: 85, dur: 0.072, gain: 0.14, attack: 0.01, vibrato: 9, harmonic: 1.5, glide: 1.03 },
      manyinhua:{ wave: 'triangle', baseFreq: 515, range: 95, dur: 0.08, gain: 0.14, attack: 0.004, vibrato: 6, plucked: true },
      songyelu: { wave: 'square', baseFreq: 640, range: 150, dur: 0.045, gain: 0.085, attack: 0.003, filter: 1900, glide: 1.12 },
      ronger:   { wave: 'sine', baseFreq: 760, range: 140, dur: 0.055, gain: 0.15, attack: 0.004, harmonic: 2.5, glide: 1.14 },
      fuyun:    { wave: 'sine', baseFreq: 455, range: 95, dur: 0.068, gain: 0.16, attack: 0.008, vibrato: 15, glide: 1.18 },
      chorus:   { wave: 'triangle', baseFreq: 660, range: 180, dur: 0.05, gain: 0.14, attack: 0.004, glide: 1.1 }
    };
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;
    this.masterGain.connect(this.ctx.destination);

    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 0.42;
    this.bgmGain.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 0.72;
    this.sfxGain.connect(this.masterGain);

    this.voiceGain = this.ctx.createGain();
    this.voiceGain.gain.value = 0.65;
    this.voiceGain.connect(this.masterGain);

    this._startSnowAmbience();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  // Gentle snowy winter breeze ambience
  _startSnowAmbience() {
    if (!this.ctx || this.windNode) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.2;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.035;

    whiteNoise.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    whiteNoise.start();

    this.windNode = whiteNoise;
    this.windGain = gain;
  }

  // Start procedural Christmas Music-Box + Celesta + Strings BGM
  startBgm(mood = 'cozy') {
    this.init();
    this.bgmMood = mood;
    if (this.bgmPlaying) return;
    this.bgmPlaying = true;
    this.bgmStep = 0;
    this._scheduleBgmLoop();
  }

  setBgmMood(mood) {
    if (this.bgmMood === mood) return;
    this.bgmMood = mood;
    if (this.bgmPlaying) {
      clearInterval(this.bgmTimer);
      this._scheduleBgmLoop();
    }
  }

  stopBgm() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _playCelestaNote(midi, dur = 0.7, vol = 0.16, delay = 0) {
    if (!this.ctx || !midi) return;
    const t = this.ctx.currentTime + delay;
    const freq = this._midiToFreq(midi);

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2, t);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.22, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(dur, 0.25));

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.bgmGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
  }

  _playPadChord(midis, dur = 1.8, vol = 0.045) {
    if (!this.ctx || !midis) return;
    const t = this.ctx.currentTime;
    midis.forEach(m => {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(this._midiToFreq(m), t);
      filter.type = 'lowpass';
      filter.frequency.value = 900;

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    });
  }

  _playSleighBell(vol = 0.03) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const freqs = [3135, 4186, 5274, 6271];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 35, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol / (idx + 1), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  _scheduleBgmLoop() {
    // 3/4 Christmas waltz music box patterns
    const patterns = {
      cozy: {
        interval: 340,
        // F major fairytale winter waltz
        melody: [
          72, 77, 79, 81, 0, 79,
          77, 74, 72, 74, 0, 72,
          69, 72, 77, 76, 0, 72,
          74, 76, 77, 79, 0, 0,
          81, 84, 81, 79, 0, 77,
          79, 77, 74, 72, 0, 74,
          77, 76, 72, 74, 0, 76,
          77, 0, 72, 77, 0, 0
        ],
        bass: [
          53, 60, 65, 53, 60, 65,
          50, 57, 62, 50, 57, 62,
          48, 55, 60, 48, 55, 60,
          55, 62, 67, 48, 55, 60,
          53, 60, 65, 50, 57, 62,
          58, 65, 70, 53, 60, 65,
          55, 62, 67, 48, 55, 60,
          53, 60, 65, 53, 60, 65
        ],
        chords: {
          0: [53, 57, 60], 6: [50, 53, 57], 12: [48, 52, 55], 18: [55, 58, 62],
          24: [53, 57, 60], 30: [58, 62, 65], 36: [55, 58, 62], 42: [53, 57, 60]
        }
      },
      comedy: {
        interval: 245,
        // Bouncy pizzicato playful banter
        melody: [
          76, 0, 79, 81, 79, 76,
          74, 76, 74, 72, 0, 74,
          76, 79, 83, 81, 0, 79,
          76, 74, 72, 0, 79, 0
        ],
        bass: [
          48, 55, 60, 55, 48, 55,
          50, 57, 62, 57, 50, 57,
          52, 59, 64, 59, 52, 59,
          55, 62, 67, 55, 48, 55
        ],
        chords: {
          0: [48, 52, 55], 6: [50, 53, 57], 12: [52, 55, 59], 18: [55, 59, 62]
        }
      },
      reveal: {
        interval: 280,
        // Sparkling triumphant holiday fanfare waltz
        melody: [
          79, 84, 83, 84, 88, 86,
          84, 81, 79, 81, 84, 0,
          86, 84, 83, 79, 83, 86,
          88, 0, 84, 88, 91, 0
        ],
        bass: [
          48, 55, 60, 48, 55, 60,
          53, 60, 65, 53, 60, 65,
          55, 62, 67, 55, 62, 67,
          48, 55, 60, 64, 67, 72
        ],
        chords: {
          0: [48, 52, 55, 60], 6: [53, 57, 60, 65], 12: [55, 59, 62, 67], 18: [48, 52, 55, 64]
        }
      },
      warm: {
        interval: 380,
        // Heartwarming gentle starry night lullaby
        melody: [
          76, 79, 84, 83, 0, 79,
          77, 81, 79, 76, 0, 0,
          74, 76, 79, 77, 74, 72,
          76, 0, 79, 84, 0, 0
        ],
        bass: [
          48, 55, 60, 52, 59, 64,
          53, 60, 65, 48, 55, 60,
          50, 57, 62, 55, 62, 67,
          48, 55, 60, 64, 60, 55
        ],
        chords: {
          0: [48, 52, 55], 6: [53, 57, 60], 12: [50, 53, 57], 18: [48, 52, 55]
        }
      }
    };

    const pat = patterns[this.bgmMood] || patterns.cozy;
    const tick = () => {
      if (!this.bgmPlaying || !this.ctx || this.ctx.state !== 'running') return;
      const idx = this.bgmStep % pat.melody.length;
      const mel = pat.melody[idx];
      const bas = pat.bass[idx];

      if (mel) {
        const dur = this.bgmMood === 'comedy' ? 0.25 : 0.72;
        const vol = this.bgmMood === 'reveal' ? 0.16 : 0.13;
        this._playCelestaNote(mel, dur, vol);
      }
      if (bas) {
        this._playCelestaNote(bas, 0.55, 0.055);
      }
      if (pat.chords[idx]) {
        this._playPadChord(pat.chords[idx], (pat.interval * 6) / 1000, this.bgmMood === 'reveal' ? 0.055 : 0.038);
      }
      if (idx % 3 === 0 && (this.bgmMood === 'cozy' || this.bgmMood === 'reveal')) {
        this._playSleighBell(this.bgmMood === 'reveal' ? 0.036 : 0.022);
      }
      this.bgmStep++;
    };

    tick();
    this.bgmTimer = setInterval(tick, pat.interval);
  }

  // Play cute character speech blip as text types out
  playVoiceBlip(characterId = 'narrator', char = '', moodPitchOffset = 0) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (!char || /[\s，。！？、…“”‘’（）—～~·《》\n]/.test(char)) return;

    const now = this.ctx.currentTime;
    if (now - this.lastBlipTime < 0.048) return;
    this.lastBlipTime = now;

    const p = this.voiceProfiles[characterId] || this.voiceProfiles.narrator;
    // Deterministic cute musical pitch variance based on character code
    const code = char.charCodeAt(0);
    const scaleOffsets = [0, 2, 4, 7, 9, 12];
    const semi = scaleOffsets[code % scaleOffsets.length] + moodPitchOffset;
    const freq = p.baseFreq * Math.pow(2, semi / 24) + (Math.random() - 0.5) * 18;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = p.wave;
    osc.frequency.setValueAtTime(freq, now);
    if (p.glide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(120, freq * p.glide), now + p.dur);
    }

    let lastNode = osc;
    if (p.filter) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = p.filter;
      lastNode.connect(flt);
      lastNode = flt;
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(p.gain, now + p.attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur);

    lastNode.connect(gain);
    gain.connect(this.voiceGain);

    // Optional delicate overtone for harp/fairy characters
    if (p.harmonic) {
      const hOsc = this.ctx.createOscillator();
      const hGain = this.ctx.createGain();
      hOsc.type = 'sine';
      hOsc.frequency.setValueAtTime(freq * p.harmonic, now);
      hGain.gain.setValueAtTime(p.gain * 0.28, now);
      hGain.gain.exponentialRampToValueAtTime(0.0008, now + p.dur * 0.85);
      hOsc.connect(hGain);
      hGain.connect(this.voiceGain);
      hOsc.start(now);
      hOsc.stop(now + p.dur + 0.02);
    }

    osc.start(now);
    osc.stop(now + p.dur + 0.03);
  }

  // Galgame SFX Library
  playSfx(name) {
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    switch (name) {
      case 'click': {
        this._tone(880, 1240, 0.07, 'sine', 0.14, t);
        break;
      }
      case 'choice': {
        this._tone(659, 988, 0.09, 'triangle', 0.18, t);
        this._tone(988, 1318, 0.14, 'sine', 0.16, t + 0.06);
        break;
      }
      case 'sparkle': {
        [1046, 1318, 1568, 2093, 2637].forEach((f, i) => {
          this._tone(f, f * 1.03, 0.22, 'sine', 0.11, t + i * 0.045);
        });
        break;
      }
      case 'letter': {
        // Crisp parchment rustle + magical chime
        this._noiseBurst(0.24, 1800, 0.16, t);
        this._tone(1174, 1568, 0.25, 'sine', 0.12, t + 0.12);
        this._tone(1760, 2093, 0.35, 'triangle', 0.1, t + 0.2);
        break;
      }
      case 'hop': {
        this._tone(340, 740, 0.13, 'triangle', 0.2, t);
        break;
      }
      case 'double_hop': {
        this._tone(360, 760, 0.11, 'triangle', 0.18, t);
        this._tone(420, 880, 0.12, 'triangle', 0.2, t + 0.15);
        break;
      }
      case 'smug': {
        [587, 740, 880, 1174].forEach((f, i) => {
          this._tone(f, f * 1.01, 0.14, 'triangle', 0.13, t + i * 0.06);
        });
        break;
      }
      case 'shy': {
        this._tone(520, 440, 0.16, 'sine', 0.12, t);
        this._tone(620, 560, 0.2, 'sine', 0.1, t + 0.12);
        break;
      }
      case 'drool': {
        // Comical dreamy bubbles
        [440, 580, 720].forEach((f, i) => {
          this._tone(f, f * 1.45, 0.1, 'sine', 0.14, t + i * 0.09);
        });
        break;
      }
      case 'angry': {
        // Comical anime puff + boing impact
        this._tone(280, 110, 0.22, 'sawtooth', 0.16, t, 850);
        this._noiseBurst(0.14, 1100, 0.14, t);
        this._tone(520, 320, 0.15, 'square', 0.09, t + 0.05, 1200);
        break;
      }
      case 'shock': {
        // Dramatic visual novel thunder/shock sting
        this._tone(170, 52, 0.42, 'sawtooth', 0.26, t, 600);
        this._tone(920, 620, 0.28, 'square', 0.12, t, 1800);
        this._noiseBurst(0.22, 900, 0.2, t);
        break;
      }
      case 'harp': {
        // Gentle floral harp arpeggio for 岚音花 / 蔓音花
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this._tone(f, f, 0.48, 'triangle', 0.13, t + i * 0.065);
        });
        break;
      }
      case 'drumroll': {
        // Quick celebratory drumroll leading into reveal
        for (let i = 0; i < 10; i++) {
          this._noiseBurst(0.05, 500 + i * 40, 0.07 + i * 0.012, t + i * 0.065);
        }
        break;
      }
      case 'fanfare': {
        // Joyful Christmas ranking fanfare
        const notes = [
          [523, 0, 0.16], [659, 0.1, 0.16], [784, 0.2, 0.18],
          [1046, 0.32, 0.55], [784, 0.32, 0.55], [1318, 0.42, 0.65]
        ];
        notes.forEach(([f, dt, d]) => {
          this._tone(f, f * 1.005, d, 'triangle', 0.17, t + dt);
          this._tone(f * 2, f * 2, d * 0.7, 'sine', 0.07, t + dt);
        });
        this.playSfxDelayed('sparkle', 260);
        break;
      }
      case 'teary': {
        // Heartwarming emotional piano/chime shimmer
        [659, 784, 988, 1318].forEach((f, i) => {
          this._tone(f, f, 0.6, 'sine', 0.13, t + i * 0.1);
        });
        break;
      }
      case 'bell': {
        this._tone(1396, 1396, 0.5, 'sine', 0.15, t);
        this._tone(2793, 2793, 0.35, 'sine', 0.07, t);
        break;
      }
      case 'footsteps': {
        for (let i = 0; i < 4; i++) {
          this._noiseBurst(0.055, 650, 0.12, t + i * 0.12);
          this._tone(210, 140, 0.05, 'sine', 0.09, t + i * 0.12);
        }
        break;
      }
    }
  }

  playSfxDelayed(name, ms) {
    setTimeout(() => this.playSfx(name), ms);
  }

  _tone(fStart, fEnd, dur, type, vol, startTime, filterFreq = null) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fStart, startTime);
    if (fEnd !== fStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), startTime + dur);
    }

    let node = osc;
    if (filterFreq) {
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = filterFreq;
      node.connect(flt);
      node = flt;
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

    node.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.04);
  }

  _noiseBurst(dur, freq, vol, startTime) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = freq;
    flt.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + dur);

    src.connect(flt);
    flt.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }
}
