// Procedural Web Audio API sound effects (zero external assets)

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientStarted && this.ctx) {
      this.startAmbientHum();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  startAmbientHum() {
    if (!this.ctx || !this.master) return;
    this.ambientStarted = true;
    // Very subtle low subterranean drone
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = 54;

    filter.type = "lowpass";
    filter.frequency.value = 110;

    gain.gain.value = 0.06;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start();
  }

  playTone(freq, duration, type = "sine", volume = 0.25, slideTo = null, delay = 0) {
    if (this.muted || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playNoiseBurst(duration, cutoffFreq, volume = 0.12) {
    if (this.muted || !this.ctx || !this.master) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = cutoffFreq;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
  }

  playFootstep(surface = "stone", sprinting = false) {
    const base = surface === "wood" ? 310 : 620;
    const jitter = (Math.random() - 0.5) * 140;
    this.playNoiseBurst(0.055, base + jitter, sprinting ? 0.13 : 0.08);
  }

  playJump() {
    this.playTone(170, 0.14, "triangle", 0.18, 360);
    this.playNoiseBurst(0.07, 480, 0.07);
  }

  playLand(intensity = 0.5) {
    const vol = Math.min(0.24, 0.09 + intensity * 0.14);
    this.playTone(115, 0.11, "sine", vol, 48);
    this.playNoiseBurst(0.08, 320, vol * 0.75);
  }

  playHurt() {
    this.playTone(185, 0.18, "sawtooth", 0.22, 62);
    this.playNoiseBurst(0.14, 240, 0.22);
  }

  playDefeat() {
    this.playTone(220, 0.28, "sawtooth", 0.22, 95, 0);
    this.playTone(130, 0.48, "triangle", 0.24, 42, 0.18);
  }

  playHeal() {
    this.playTone(440, 0.16, "sine", 0.16, 520, 0);
    this.playTone(660, 0.22, "sine", 0.16, 740, 0.07);
    this.playTone(880, 0.28, "triangle", 0.12, 990, 0.14);
  }

  playCobaltPickup(isRich = false) {
    if (isRich) {
      this.playTone(587.33, 0.14, "sine", 0.16, 659.25, 0);
      this.playTone(880, 0.16, "triangle", 0.16, 987.77, 0.06);
      this.playTone(1174.66, 0.24, "sine", 0.15, 1318.5, 0.12);
      this.playTone(1567.98, 0.34, "triangle", 0.11, 1620, 0.19);
    } else {
      this.playTone(659.25, 0.11, "sine", 0.14, 783.99, 0);
      this.playTone(1046.5, 0.2, "triangle", 0.12, 1174.66, 0.06);
    }
  }

  playAllOreCollected() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.36, "triangle", 0.16, n * 1.01, i * 0.08);
    });
  }

  playObjectiveComplete() {
    this.playTone(440, 0.24, "triangle", 0.18, 440, 0);
    this.playTone(554.37, 0.26, "triangle", 0.18, 554.37, 0.09);
    this.playTone(659.25, 0.3, "sine", 0.18, 659.25, 0.18);
    this.playTone(880, 0.48, "sine", 0.18, 892, 0.28);
  }

  playExitLocked() {
    this.playTone(165, 0.12, "square", 0.12, 130, 0);
    this.playTone(140, 0.14, "square", 0.12, 110, 0.14);
  }

  playLevelComplete() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((n, i) => {
      this.playTone(n, 0.52, "triangle", 0.16, n * 1.005, i * 0.09);
    });
  }

  playCheckpoint() {
    this.playTone(392, 0.22, "triangle", 0.18, 392, 0);
    this.playTone(523.25, 0.26, "sine", 0.18, 523.25, 0.09);
    this.playTone(783.99, 0.42, "sine", 0.16, 800, 0.18);
  }

  playRespawn() {
    this.playTone(240, 0.26, "sine", 0.16, 520, 0);
    this.playTone(520, 0.34, "triangle", 0.14, 780, 0.1);
  }

  playDrillStart() {
    this.playTone(95, 0.24, "sawtooth", 0.14, 145, 0);
    this.playTone(122, 0.28, "square", 0.09, 88, 0.16);
    this.playNoiseBurst(0.28, 720, 0.16);
  }

  playValveHiss() {
    this.playTone(260, 0.09, "triangle", 0.14, 180, 0);
    this.playNoiseBurst(0.45, 2200, 0.15);
  }

  playCrusherThud() {
    this.playTone(150, 0.18, "sawtooth", 0.18, 44, 0.08);
    this.playTone(90, 0.24, "sine", 0.24, 34, 0.08);
    this.playNoiseBurst(0.22, 340, 0.2);
  }

  playConsoleBeep() {
    this.playTone(587.33, 0.12, "sine", 0.15, 587.33, 0);
    this.playTone(783.99, 0.14, "sine", 0.15, 783.99, 0.08);
    this.playTone(1046.5, 0.28, "triangle", 0.14, 1060, 0.16);
  }

  playTubeActivate(allDone = false) {
    this.playTone(392, 0.12, "sine", 0.16, 440, 0);
    this.playTone(587.33, 0.16, "triangle", 0.16, 659.25, 0.07);
    this.playTone(allDone ? 1046.5 : 880, allDone ? 0.42 : 0.26, "sine", 0.16, allDone ? 1174.66 : 900, 0.14);
  }
}
