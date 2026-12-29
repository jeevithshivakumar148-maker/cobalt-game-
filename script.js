// Cobalt Mine — Level 1 · Phase 1 (Single-file JavaScript bundle)
'use strict';

// --- src\constants.js ---
// Shared constants for Level 1 · Phase 1 (Cobalt Mine Entrance)

const WORLD = {
  WIDTH: 5260,
  HEIGHT: 720,
  GROUND_Y: 560,
  KILL_Y: 790,
  GRAVITY: 1540,
  MAX_FALL_SPEED: 880,
};

const PLAYER = {
  WIDTH: 30,
  HEIGHT: 56,
  CROUCH_HEIGHT: 36,
  WALK_SPEED: 255,
  SPRINT_SPEED: 375,
  GROUND_ACCEL: 2400,
  GROUND_DECEL: 2200,
  AIR_ACCEL: 1550,
  AIR_DECEL: 720,
  JUMP_VELOCITY: -640,
  JUMP_CUT_MULTIPLIER: 0.48,
  COYOTE_TIME: 0.12,
  JUMP_BUFFER: 0.12,
  MAX_HP: 100,
  INVULN_DURATION: 0.95,
  KNOCKBACK_X: 255,
  KNOCKBACK_Y: -320,
  RESPAWN_DELAY: 1.15,
};

const CAMERA = {
  LOOK_AHEAD_X: 95,
  SMOOTH_X: 6.5,
  SMOOTH_Y: 5.5,
  VERTICAL_OFFSET: 18,
};

const PALETTE = {
  skyTop: "#131f33",
  skyMid: "#24344d",
  skyHorizon: "#4b4b63",
  rockDark: "#0b111b",
  rockMid: "#151f2e",
  rockLight: "#213047",
  rockRim: "#2f4668",
  timberDark: "#2b1c12",
  timberMid: "#4d3221",
  timberLight: "#6f492e",
  iron: "#2a333f",
  ironLight: "#536275",
  cobaltDeep: "#1457a8",
  cobalt: "#3fa2ff",
  cobaltBright: "#8be0ff",
  lanternWarm: "#ffb65c",
  lanternCore: "#fff0c4",
  hazardRed: "#ff4860",
  hazardCore: "#ff9dab",
  healGreen: "#3ee2a8",
  healCore: "#c6ffe8",
};

// --- src\audio.js ---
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

  playCheckpoint() {
    this.playTone(392, 0.22, "triangle", 0.18, 392, 0);
    this.playTone(523.25, 0.26, "sine", 0.18, 523.25, 0.09);
    this.playTone(783.99, 0.42, "sine", 0.16, 800, 0.18);
  }

  playRespawn() {
    this.playTone(240, 0.26, "sine", 0.16, 520, 0);
    this.playTone(520, 0.34, "triangle", 0.14, 780, 0.1);
  }
}

// --- src\input.js ---
// Keyboard input manager with edge-triggered press/release tracking

const PREVENT_DEFAULT_CODES = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Space",
]);

class InputManager {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.released = new Set();
    this.anyKeyCallback = null;

    this._onKeyDown = (e) => {
      if (PREVENT_DEFAULT_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!this.down.has(e.code)) {
        this.pressed.add(e.code);
      }
      this.down.add(e.code);
      if (this.anyKeyCallback && !e.repeat) {
        this.anyKeyCallback(e.code);
      }
    };

    this._onKeyUp = (e) => {
      this.down.delete(e.code);
      this.released.add(e.code);
    };

    this._onBlur = () => {
      this.down.clear();
      this.pressed.clear();
      this.released.clear();
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  onAnyKey(cb) {
    this.anyKeyCallback = cb;
  }

  isDown(...codes) {
    return codes.some((c) => this.down.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  wasReleased(...codes) {
    return codes.some((c) => this.released.has(c));
  }

  get moveX() {
    const left = this.isDown("KeyA", "ArrowLeft") ? 1 : 0;
    const right = this.isDown("KeyD", "ArrowRight") ? 1 : 0;
    return right - left;
  }

  get crouch() {
    return this.isDown("KeyS", "ArrowDown");
  }

  get sprint() {
    return this.isDown("ShiftLeft", "ShiftRight");
  }

  get jumpPressed() {
    return this.wasPressed("Space", "KeyW", "ArrowUp");
  }

  get jumpHeld() {
    return this.isDown("Space", "KeyW", "ArrowUp");
  }

  get jumpReleased() {
    return this.wasReleased("Space", "KeyW", "ArrowUp");
  }

  get interactPressed() {
    return this.wasPressed("KeyE");
  }

  get respawnPressed() {
    return this.wasPressed("KeyR");
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }
}

// --- src\particles.js ---
// Lightweight particle & ambient dust mote system

class ParticleSystem {
  constructor() {
    this.particles = [];
    this.motes = [];
  }

  seedAmbientMotes(worldWidth, worldHeight, count = 72) {
    this.motes = [];
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: Math.random() * worldWidth,
        y: 80 + Math.random() * (worldHeight - 180),
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 11,
        size: 1 + Math.random() * 2.1,
        alpha: 0.16 + Math.random() * 0.42,
        phase: Math.random() * Math.PI * 2,
        cobalt: Math.random() < 0.34,
      });
    }
  }

  spawnDust(x, y, count = 6, color = "rgba(182, 198, 222, 0.55)", spread = 90) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * spread,
        vy: -25 - Math.random() * 75,
        gravity: 210,
        size: 2 + Math.random() * 3.5,
        life: 0.32 + Math.random() * 0.28,
        maxLife: 0.6,
        color,
        glow: false,
      });
    }
  }

  spawnBurst(x, y, count = 16, color = "#8be0ff", speed = 175, gravity = 160) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const mag = speed * (0.45 + Math.random() * 0.75);
      const maxLife = 0.35 + Math.random() * 0.42;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 25,
        gravity,
        size: 2 + Math.random() * 3.2,
        life: maxLife,
        maxLife,
        color,
        glow: true,
      });
    }
  }

  spawnRing(x, y, color = "#7ad3ff", startRadius = 10, endRadius = 96, duration = 0.58) {
    this.particles.push({
      type: "ring",
      x,
      y,
      color,
      startRadius,
      endRadius,
      life: duration,
      maxLife: duration,
    });
  }

  spawnFloatingText(x, y, text, color = "#fff") {
    this.particles.push({
      type: "text",
      x,
      y,
      vy: -42,
      text,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  update(dt, worldWidth, worldHeight) {
    for (let i = this.motes.length - 1; i >= 0; i--) {
      const m = this.motes[i];
      m.phase += dt * 1.4;
      m.x += (m.vx + Math.sin(m.phase) * 6) * dt;
      m.y += m.vy * dt;
      if (m.y < 60) {
        m.y = worldHeight - 100;
        m.x = Math.random() * worldWidth;
      }
      if (m.x < 0) m.x += worldWidth;
      if (m.x > worldWidth) m.x -= worldWidth;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.type === "ring") continue;
      if (p.type === "text") {
        p.y += p.vy * dt;
        p.vy *= 0.96;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.97;
    }
  }

  render(ctx) {
    // Ambient floating dust motes
    for (const m of this.motes) {
      const pulse = 0.72 + Math.sin(m.phase * 1.6) * 0.28;
      ctx.fillStyle = m.cobalt
        ? `rgba(122, 211, 255, ${(m.alpha * pulse).toFixed(3)})`
        : `rgba(255, 224, 178, ${(m.alpha * pulse * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Active FX particles
    for (const p of this.particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      if (p.type === "ring") {
        const radius = p.startRadius + (p.endRadius - p.startRadius) * (1 - ratio);
        ctx.save();
        ctx.globalAlpha = ratio * 0.85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * ratio + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        continue;
      }

      if (p.type === "text") {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ratio * 1.5);
        ctx.font = '700 13px ui-monospace, "Cascadia Mono", Consolas, monospace';
        ctx.textAlign = "center";
        ctx.fillStyle = "#060b12";
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
        continue;
      }

      ctx.save();
      ctx.globalAlpha = ratio;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + ratio * 0.6), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// --- src\level.js ---
// Level 1 · Phase 1 & Phase 2 — The Cobalt Mine Entrance & Deep Gallery

function createLevel1Phase1() {
  const g = WORLD.GROUND_Y;

  return {
    id: "lvl1-p1-p3",
    name: "Level 1 · Phases 1–3 — Cobalt Mine",
    phase2StartX: 2400,
    phase3StartX: 4430,
    width: WORLD.WIDTH,
    height: WORLD.HEIGHT,

    // Solid terrain blocks (floor slabs, elevated rock ledges, floating stone slabs, crates, beams, ceiling & walls)
    solids: [
      // --- PHASE 1: MINE ENTRANCE ---
      // Main exterior + mine entrance floor up to the shallow maintenance pit
      { x: 0, y: g, w: 1210, h: 260, surface: "stone", kind: "ground" },
      // Floor across after the maintenance pit up to Phase 2 Gap A
      { x: 1365, y: g, w: 1305, h: 260, surface: "stone", kind: "ground" },

      // Left boundary cliff wall (above the portal entrance apron)
      { x: -80, y: 0, w: 110, h: g, surface: "stone", kind: "wall" },
      // Low rocky step just inside the tunnel for jump feel testing
      { x: 850, y: g - 48, w: 150, h: 48, surface: "stone", kind: "ledge" },
      // Timber supply crate stack on far side of Phase 1 pit
      { x: 1620, y: g - 56, w: 68, h: 56, surface: "wood", kind: "crate" },
      { x: 1692, y: g - 38, w: 48, h: 38, surface: "wood", kind: "crate" },

      // --- PHASE 2: DEEP GALLERY (PLATFORMS, GAPS & OBSTACLES) ---
      // Obstacle barricade crate right after CP-02 before Gap A
      { x: 2580, y: g - 42, w: 44, h: 42, surface: "wood", kind: "crate" },

      // Island platform between Gap A (2670..2820) and Gap B (3105..3530)
      { x: 2820, y: g, w: 285, h: 260, surface: "stone", kind: "ground" },
      // Low overhead rock beam (crouch under with S/Down OR jump over via wooden step)
      { x: 2900, y: g - 118, w: 130, h: 72, surface: "stone", kind: "beam" },

      // Floating stone platforms across Gap B (Twin Chasm: 3105..3530)
      { x: 3180, y: g - 52, w: 110, h: 32, surface: "stone", kind: "floating" },
      { x: 3355, y: g - 104, w: 115, h: 32, surface: "stone", kind: "floating" },

      // Mid-gallery deck between Gap B (3105..3530) and Gap C (3845..4235)
      { x: 3530, y: g, w: 315, h: 260, surface: "stone", kind: "ground" },
      // Stepped timber crate obstacle trio with fault crystals between crates 1 & 2
      { x: 3600, y: g - 38, w: 46, h: 38, surface: "wood", kind: "crate" },
      { x: 3688, y: g - 68, w: 50, h: 68, surface: "wood", kind: "crate" },
      { x: 3778, y: g - 38, w: 46, h: 38, surface: "wood", kind: "crate" },

      // Finish deck of Phase 2 extending into Phase 3 Cobalt Vein Vault
      { x: 4235, y: g, w: 1030, h: 260, surface: "stone", kind: "ground" },
      // Raised obsidian ore dais inside Phase 3 Cobalt Vault
      { x: 4800, y: g - 52, w: 220, h: 52, surface: "stone", kind: "ledge" },
      // Right boundary rock & end-of-level bulkhead frame
      { x: 5180, y: 0, w: 160, h: g + 40, surface: "stone", kind: "wall" },

      // Continuous rock ceiling once inside the mine (portal mouth is open on the left x < 340)
      { x: 350, y: 0, w: 4920, h: 124, surface: "stone", kind: "ceiling" },
      // Sloped-look stepped stone arch right over the entrance mouth
      { x: 290, y: 0, w: 90, h: 166, surface: "stone", kind: "ceiling" },
      { x: 240, y: 0, w: 72, h: 118, surface: "stone", kind: "ceiling" },
      { x: 195, y: 0, w: 58, h: 80, surface: "stone", kind: "ceiling" },
    ],

    // One-way wooden catwalks & scaffolding (jump up from below, press S/Down + Space to drop through)
    oneWayPlatforms: [
      // Phase 1 catwalks
      { x: 640, y: g - 102, w: 175, h: 18, surface: "wood" },
      { x: 960, y: g - 132, w: 205, h: 18, surface: "wood" },
      { x: 1215, y: g - 84, w: 145, h: 18, surface: "wood" }, // Timber bridge option over Phase 1 pit
      { x: 1460, y: g - 104, w: 175, h: 18, surface: "wood" },
      { x: 1875, y: g - 102, w: 210, h: 18, surface: "wood" },
      { x: 2140, y: g - 172, w: 145, h: 18, surface: "wood" },

      // Phase 2 scaffolding & alternate high paths
      { x: 2838, y: g - 76, w: 54, h: 16, surface: "wood" }, // Step up onto the overhead rock beam
      { x: 3855, y: g - 122, w: 96, h: 18, surface: "wood" }, // High route entry across Gap C
      { x: 4118, y: g - 122, w: 104, h: 18, surface: "wood" }, // High route exit across Gap C
    ],

    // Moving mining lift platforms (carry the player smoothly!)
    movingPlatforms: [
      // Horizontal lower shuttle across Gap C
      {
        id: "lift-h1",
        x: 3875,
        y: g - 28,
        w: 112,
        h: 20,
        startX: 3875,
        endX: 4075,
        startY: g - 28,
        endY: g - 28,
        speed: 0.95,
        phase: 0,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "x",
      },
      // Vertical upper elevator in middle of Gap C
      {
        id: "lift-v1",
        x: 3985,
        y: g - 122,
        w: 96,
        h: 18,
        startX: 3985,
        endX: 3985,
        startY: g - 165,
        endY: g - 58,
        speed: 1.15,
        phase: 1.4,
        dx: 0,
        dy: 0,
        surface: "wood",
        axis: "y",
      },
    ],

    // Chasm gaps (used to render deep abyss gradient & warning edge markers)
    gaps: [
      { x1: 1210, x2: 1365, label: "PIT" },
      { x1: 2670, x2: 2820, label: "GAP A" },
      { x1: 3105, x2: 3530, label: "GAP B" },
      { x1: 3845, x2: 4235, label: "GAP C" },
    ],

    // Checkpoints (CP-01 active at start; CP-02 activates when entering Phase 2)
    checkpoints: [
      {
        id: "CP-01",
        label: "Mine Entrance",
        x: 420,
        y: g,
        active: true,
        isStarting: true,
        pulse: 0,
        activationFlash: 1,
      },
      {
        id: "CP-02",
        label: "Deep Gallery",
        x: 2495,
        y: g,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
      {
        id: "CP-03",
        label: "Cobalt Vault",
        x: 4520,
        y: g,
        active: false,
        isStarting: false,
        pulse: 0,
        activationFlash: 0,
      },
    ],

    // Collectible Cobalt Ores scattered across Phases 1, 2 & 3 (18 nodes = 30 total cobalt)
    cobaltOres: [
      // Phase 1 — Mine Entrance (8 nodes, 12 cobalt)
      { id: "ore-1", x: 560, y: g - 34, baseY: g - 34, value: 1, collected: false, phase: 0.2 },
      { id: "ore-2", x: 728, y: g - 140, baseY: g - 140, value: 1, collected: false, phase: 1.0 },
      { id: "ore-3", x: 925, y: g - 84, baseY: g - 84, value: 1, collected: false, phase: 1.7 },
      { id: "ore-4", x: 1125, y: g - 172, baseY: g - 172, value: 3, collected: false, phase: 2.3 },
      { id: "ore-5", x: 1288, y: g - 122, baseY: g - 122, value: 1, collected: false, phase: 0.8 },
      { id: "ore-6", x: 1548, y: g - 142, baseY: g - 142, value: 1, collected: false, phase: 2.9 },
      { id: "ore-7", x: 1654, y: g - 94, baseY: g - 94, value: 1, collected: false, phase: 3.4 },
      { id: "ore-8", x: 1980, y: g - 140, baseY: g - 140, value: 3, collected: false, phase: 1.5 },

      // Phase 2 — Deep Gallery Platforms, Gaps & Obstacles (8 nodes, 12 cobalt)
      { id: "ore-9", x: 2602, y: g - 80, baseY: g - 80, value: 1, collected: false, phase: 0.5 },
      { id: "ore-10", x: 2745, y: g - 108, baseY: g - 108, value: 1, collected: false, phase: 1.9 },
      { id: "ore-11", x: 2965, y: g - 158, baseY: g - 158, value: 3, collected: false, phase: 2.6 },
      { id: "ore-12", x: 3235, y: g - 90, baseY: g - 90, value: 1, collected: false, phase: 3.8 },
      { id: "ore-13", x: 3713, y: g - 106, baseY: g - 106, value: 1, collected: false, phase: 0.9 },
      { id: "ore-14", x: 3975, y: g - 68, baseY: g - 68, value: 1, collected: false, phase: 1.4 },
      { id: "ore-15", x: 4033, y: g - 208, baseY: g - 208, value: 3, collected: false, phase: 2.1 },
      { id: "ore-16", x: 4330, y: g - 104, baseY: g - 104, value: 1, collected: false, phase: 3.0 },

      // Phase 3 — Cobalt Vein Vault (2 rich nodes, 6 cobalt)
      { id: "ore-17", x: 4700, y: g - 44, baseY: g - 44, value: 3, collected: false, phase: 0.6 },
      { id: "ore-18", x: 4910, y: g - 98, baseY: g - 98, value: 3, collected: false, phase: 1.8 },
    ],

    // In-world hazards
    hazards: [
      { x: 1035, y: g - 28, w: 96, h: 28, damage: 25, kind: "fault_crystals" },
      { x: 1965, y: g - 28, w: 112, h: 28, damage: 25, kind: "fault_crystals" },
      // Phase 2 obstacle hazard tucked between Crate 1 and Crate 2 on mid-gallery deck
      { x: 3646, y: g - 24, w: 42, h: 24, damage: 25, kind: "fault_crystals" },
    ],

    // Vitality / bio-crystal heal pickups
    pickups: [
      {
        id: "heal-1",
        x: 1062,
        y: g - 172,
        baseY: g - 172,
        heal: 35,
        collected: false,
        phase: 0.4,
      },
      {
        id: "heal-2",
        x: 2212,
        y: g - 212,
        baseY: g - 212,
        heal: 50,
        collected: false,
        phase: 2.1,
      },
      {
        id: "heal-3",
        x: 3412,
        y: g - 144,
        baseY: g - 144,
        heal: 35,
        collected: false,
        phase: 1.2,
      },
      {
        id: "heal-4",
        x: 4330,
        y: g - 44,
        baseY: g - 44,
        heal: 50,
        collected: false,
        phase: 3.1,
      },
    ],

    // Structural timber support beams spanning tunnel depth
    timberFrames: [
      { x: 318, w: 28, isPortal: true },
      { x: 585, w: 22 },
      { x: 865, w: 22 },
      { x: 1185, w: 22 },
      { x: 1410, w: 22 },
      { x: 1755, w: 22 },
      { x: 2095, w: 22 },
      { x: 2375, w: 22 },
      { x: 2635, w: 22 },
      { x: 3060, w: 22 },
      { x: 3555, w: 22 },
      { x: 3825, w: 22 },
      { x: 4255, w: 22 },
      { x: 4415, w: 22 },
      { x: 4715, w: 22 },
      { x: 5055, w: 22 },
    ],

    // Hanging oil lanterns with gentle pendulum sway
    lanterns: [
      { x: 332, y: 205, cordLen: 52, phase: 0.2, radius: 195 },
      { x: 596, y: 124, cordLen: 90, phase: 1.5, radius: 185 },
      { x: 876, y: 124, cordLen: 104, phase: 2.8, radius: 180 },
      { x: 1196, y: 124, cordLen: 92, phase: 0.9, radius: 190 },
      { x: 1421, y: 124, cordLen: 108, phase: 3.4, radius: 185 },
      { x: 1766, y: 124, cordLen: 96, phase: 2.1, radius: 180 },
      { x: 2106, y: 124, cordLen: 104, phase: 4.0, radius: 190 },
      { x: 2386, y: 124, cordLen: 82, phase: 1.1, radius: 190 },
      { x: 2646, y: 124, cordLen: 94, phase: 2.3, radius: 185 },
      { x: 3071, y: 124, cordLen: 100, phase: 0.7, radius: 195 },
      { x: 3330, y: 124, cordLen: 88, phase: 3.1, radius: 205 },
      { x: 3566, y: 124, cordLen: 96, phase: 1.9, radius: 185 },
      { x: 3836, y: 124, cordLen: 92, phase: 4.2, radius: 195 },
      { x: 4035, y: 124, cordLen: 74, phase: 2.6, radius: 210 },
      { x: 4266, y: 124, cordLen: 92, phase: 0.5, radius: 190 },
      { x: 4726, y: 124, cordLen: 84, phase: 1.6, radius: 215 },
      { x: 5066, y: 124, cordLen: 88, phase: 3.2, radius: 205 },
    ],

    // Decorative glowing cobalt ore crystal veins embedded in walls/ceiling/floor
    cobaltClusters: [
      { x: 505, y: g, scale: 0.95, angle: -0.18, onCeiling: false },
      { x: 742, y: 124, scale: 0.85, angle: 0.22, onCeiling: true },
      { x: 930, y: g - 48, scale: 0.72, angle: 0.14, onCeiling: false },
      { x: 1265, y: 124, scale: 1.05, angle: -0.1, onCeiling: true },
      { x: 1545, y: g, scale: 1.1, angle: -0.12, onCeiling: false },
      { x: 1845, y: 124, scale: 0.9, angle: 0.16, onCeiling: true },
      { x: 2195, y: g, scale: 1.25, angle: 0.08, onCeiling: false },
      { x: 2335, y: 124, scale: 1.0, angle: -0.22, onCeiling: true },
      { x: 2740, y: 124, scale: 1.0, angle: 0.15, onCeiling: true },
      { x: 2965, y: g - 118, scale: 0.85, angle: -0.12, onCeiling: false },
      { x: 3260, y: 124, scale: 1.2, angle: -0.16, onCeiling: true },
      { x: 3440, y: 124, scale: 0.9, angle: 0.22, onCeiling: true },
      { x: 3740, y: 124, scale: 1.05, angle: -0.08, onCeiling: true },
      { x: 4035, y: 124, scale: 1.15, angle: 0.1, onCeiling: true },
      { x: 4385, y: g, scale: 1.2, angle: -0.14, onCeiling: false },
      { x: 4820, y: g - 52, scale: 1.35, angle: -0.16, onCeiling: false },
      { x: 4995, y: g - 52, scale: 1.4, angle: 0.14, onCeiling: false },
      { x: 4910, y: 124, scale: 1.35, angle: 0.05, onCeiling: true },
    ],

    // Hanging stalactites along ceiling
    stalactites: [
      { x: 465, w: 30, h: 64 },
      { x: 530, w: 18, h: 38 },
      { x: 690, w: 36, h: 72 },
      { x: 795, w: 22, h: 48 },
      { x: 1015, w: 34, h: 68 },
      { x: 1085, w: 20, h: 40 },
      { x: 1310, w: 42, h: 82 },
      { x: 1500, w: 26, h: 52 },
      { x: 1640, w: 38, h: 76 },
      { x: 1895, w: 30, h: 62 },
      { x: 2010, w: 24, h: 46 },
      { x: 2250, w: 44, h: 86 },
      { x: 2560, w: 30, h: 58 },
      { x: 2780, w: 38, h: 74 },
      { x: 3175, w: 34, h: 66 },
      { x: 3390, w: 44, h: 88 },
      { x: 3655, w: 28, h: 56 },
      { x: 3930, w: 36, h: 72 },
      { x: 4165, w: 40, h: 78 },
      { x: 4350, w: 26, h: 52 },
    ],

    // Rail tracks & minecarts
    railSegments: [
      { x1: 110, x2: 1205, y: g },
      { x1: 1372, x2: 2664, y: g },
      { x1: 2824, x2: 3100, y: g },
      { x1: 3534, x2: 3840, y: g },
      { x1: 4240, x2: 4780, y: g },
      { x1: 5030, x2: 5165, y: g },
    ],
    minecarts: [
      { x: 710, y: g, loaded: true, angle: 0 },
      { x: 1790, y: g, loaded: true, angle: 0 },
      { x: 2875, y: g, loaded: false, angle: 0 },
      { x: 4620, y: g, loaded: true, angle: 0 },
    ],

    // Signage & environmental storytelling props
    signs: [
      { x: 215, y: g, title: "SECTOR 01", sub: "COBALT SHAFT" },
      { x: 1152, y: g, title: "CAUTION", sub: "FAULT SHAFT AHEAD" },
      { x: 2628, y: g, title: "GAP A", sub: "JUMP OR FALL" },
      { x: 2862, y: g, title: "LOW BEAM", sub: "CROUCH [S] / JUMP" },
      { x: 3560, y: g, title: "CAUTION", sub: "OBSTACLE RUN" },
      { x: 3826, y: g, title: "MOVING LIFT", sub: "GAP C CROSSING" },
      { x: 4680, y: g, title: "COBALT VAULT", sub: "COLLECT ALL ORE" },
    ],

    // Open transition archways between phases
    phaseArches: [
      {
        x: 2395,
        y: g - 178,
        w: 58,
        h: 178,
        label: "PHASE 2",
        sub: "DEEP GALLERY",
      },
      {
        x: 4430,
        y: g - 178,
        w: 58,
        h: 178,
        label: "PHASE 3",
        sub: "COBALT VAULT",
      },
    ],

    // Sealed end-of-level bulkhead door at far right
    exitGate: {
      x: 5142,
      y: g - 168,
      w: 52,
      h: 168,
      label: "LVL 1 END",
      sub: "EXTRACTION",
    },

    // Player spawn directly beside the starting checkpoint inside the mine mouth
    spawn: {
      x: 420 - 15,
      y: g - 56,
    },
  };
}

// --- src\player.js ---
// Player character: movement physics, platforming feel, health system, and procedural animation

class Player {
  constructor(x, y) {
    this.w = PLAYER.WIDTH;
    this.h = PLAYER.HEIGHT;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Movement state
    this.grounded = false;
    this.currentSurface = "stone";
    this.standingPlatform = null;
    this.lastCollision = "ground";
    this.crouching = false;
    this.sprinting = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;

    // Health system
    this.maxHp = PLAYER.MAX_HP;
    this.hp = PLAYER.MAX_HP;
    this.invulnTimer = 0;
    this.hurtFlashTimer = 0;
    this.dead = false;
    this.respawnTimer = 0;

    // Animation & juice
    this.animTime = 0;
    this.walkCycle = 0;
    this.stepTimer = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.state = "idle";
    this.headlampAngle = 0;
  }

  get centerX() {
    return this.x + this.w * 0.5;
  }

  get centerY() {
    return this.y + this.h * 0.5;
  }

  get bottom() {
    return this.y + this.h;
  }

  resetAt(checkpoint) {
    this.h = PLAYER.HEIGHT;
    this.x = checkpoint.x - this.w * 0.5;
    this.y = checkpoint.y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = true;
    this.standingPlatform = null;
    this.lastCollision = "ground";
    this.crouching = false;
    this.sprinting = false;
    this.hp = this.maxHp;
    this.dead = false;
    this.respawnTimer = 0;
    this.invulnTimer = 0.6;
    this.hurtFlashTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;
    this.scaleX = 0.85;
    this.scaleY = 1.18;
    this.state = "idle";
  }

  applyDamage(amount, sourceX = null, callbacks = {}) {
    if (this.dead || this.invulnTimer > 0) return false;

    const dmg = Math.max(0, Math.round(amount));
    if (dmg <= 0) return false;

    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = PLAYER.INVULN_DURATION;
    this.hurtFlashTimer = 0.22;
    this.scaleX = 1.24;
    this.scaleY = 0.78;

    // Knockback away from hazard
    if (sourceX !== null) {
      const dir = this.centerX >= sourceX ? 1 : -1;
      this.vx = dir * PLAYER.KNOCKBACK_X;
      this.vy = PLAYER.KNOCKBACK_Y;
      this.grounded = false;
    }

    if (callbacks.onDamage) {
      callbacks.onDamage(dmg, this.hp);
    }

    if (this.hp <= 0) {
      this.dead = true;
      this.respawnTimer = PLAYER.RESPAWN_DELAY;
      this.vx = 0;
      this.vy = 0;
      this.state = "dead";
      if (callbacks.onDefeat) {
        callbacks.onDefeat();
      }
    }
    return true;
  }

  heal(amount, callbacks = {}) {
    if (this.dead || this.hp >= this.maxHp) return false;
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(amount));
    const gained = this.hp - before;
    if (gained > 0 && callbacks.onHeal) {
      callbacks.onHeal(gained, this.hp);
    }
    return gained > 0;
  }

  update(dt, input, level, callbacks = {}) {
    this.animTime += dt;

    // Smoothly return squash-and-stretch to 1
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 14);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 14);

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);

    if (this.dead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0 && callbacks.onRespawnReady) {
        callbacks.onRespawnReady();
      }
      return;
    }

    // Carry player smoothly if riding a moving mining lift
    if (this.grounded && this.standingPlatform) {
      this.x += this.standingPlatform.dx || 0;
      this.y += this.standingPlatform.dy || 0;
    }

    const moveInput = input.moveX;
    let wantsCrouch = input.crouch && this.grounded;
    // Prevent standing up directly inside a low ceiling beam
    if (!wantsCrouch && this.crouching && !this.canStandUp(level)) {
      wantsCrouch = true;
    }
    const targetH = wantsCrouch ? PLAYER.CROUCH_HEIGHT : PLAYER.HEIGHT;

    // Adjust feet position cleanly when crouching/standing
    if (targetH !== this.h) {
      const bottom = this.bottom;
      this.h = targetH;
      this.y = bottom - this.h;
    }
    this.crouching = wantsCrouch;

    if (moveInput !== 0) {
      this.facing = moveInput;
    }

    // One-way platform drop-through when pressing S/Down + Space or tapping S/Down quickly on a wood catwalk
    if (this.grounded && input.crouch && input.jumpPressed) {
      if (this.isStandingOnOneWay(level)) {
        this.dropThroughTimer = 0.24;
        this.grounded = false;
        this.y += 4;
        this.vy = 80;
      }
    }

    // Coyote time & jump buffering
    if (this.grounded) {
      this.coyoteTimer = PLAYER.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed && !input.crouch) {
      this.jumpBufferTimer = PLAYER.JUMP_BUFFER;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Horizontal acceleration & friction
    this.sprinting = input.sprint && !this.crouching && moveInput !== 0;
    const maxSpeed = this.crouching
      ? PLAYER.WALK_SPEED * 0.48
      : this.sprinting
        ? PLAYER.SPRINT_SPEED
        : PLAYER.WALK_SPEED;

    const targetVx = moveInput * maxSpeed;
    const accel = this.grounded
      ? (moveInput !== 0 ? PLAYER.GROUND_ACCEL : PLAYER.GROUND_DECEL)
      : (moveInput !== 0 ? PLAYER.AIR_ACCEL : PLAYER.AIR_DECEL);

    if (this.vx < targetVx) {
      this.vx = Math.min(targetVx, this.vx + accel * dt);
    } else if (this.vx > targetVx) {
      this.vx = Math.max(targetVx, this.vx - accel * dt);
    }

    // Execute buffered jump if within coyote window
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vy = PLAYER.JUMP_VELOCITY;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.scaleX = 0.82;
      this.scaleY = 1.22;
      if (callbacks.onJump) callbacks.onJump(this.centerX, this.bottom);
    }

    // Variable jump height (short hop when releasing jump early)
    if (input.jumpReleased && this.vy < -140) {
      this.vy *= PLAYER.JUMP_CUT_MULTIPLIER;
    }

    // Gravity
    this.vy = Math.min(WORLD.MAX_FALL_SPEED, this.vy + WORLD.GRAVITY * dt);

    // Horizontal move & solid collision
    this.sideHit = null;
    this.x += this.vx * dt;
    this.resolveHorizontal(level);

    // Vertical move & solid + one-way + moving platform collision
    const wasGrounded = this.grounded;
    const prevBottom = this.bottom;
    const prevVy = this.vy;
    const prevPlatform = this.standingPlatform;
    this.y += this.vy * dt;
    this.grounded = false;
    this.standingPlatform = null;
    this.resolveVertical(level, prevBottom, prevPlatform);
    if (this.sideHit) {
      this.lastCollision = this.sideHit;
    }

    // Landing feedback
    if (!wasGrounded && this.grounded) {
      const intensity = Math.min(1, Math.max(0, (prevVy - 160) / 680));
      if (intensity > 0.08) {
        this.scaleX = 1 + intensity * 0.24;
        this.scaleY = 1 - intensity * 0.22;
        if (callbacks.onLand) callbacks.onLand(this.centerX, this.bottom, intensity, this.currentSurface);
      }
    }

    // Kill plane (shaft pit fall)
    if (this.y > WORLD.KILL_Y) {
      this.applyDamage(this.maxHp, null, callbacks);
    }

    // Animation state & footsteps
    if (!this.grounded) {
      this.state = this.vy < 0 ? "jump" : "fall";
      this.stepTimer = 0.08;
    } else if (this.crouching) {
      this.state = Math.abs(this.vx) > 20 ? "crouch_walk" : "crouch";
      if (Math.abs(this.vx) > 20) {
        this.walkCycle += dt * 7;
      }
    } else if (Math.abs(this.vx) > 18) {
      this.state = this.sprinting ? "sprint" : "walk";
      const speedRatio = Math.abs(this.vx) / PLAYER.WALK_SPEED;
      this.walkCycle += dt * (this.sprinting ? 14.5 : 10.5) * Math.max(0.55, speedRatio);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = this.sprinting ? 0.24 : 0.34;
        if (callbacks.onFootstep) {
          callbacks.onFootstep(this.centerX, this.bottom, this.currentSurface, this.sprinting);
        }
      }
    } else {
      this.state = "idle";
      this.stepTimer = 0.1;
    }

    // Subtle headlamp pitch follows vertical velocity & crouch
    const targetLampAngle = this.crouching ? 0.18 : Math.max(-0.28, Math.min(0.28, this.vy * 0.00055));
    this.headlampAngle += (targetLampAngle - this.headlampAngle) * Math.min(1, dt * 10);
  }

  canStandUp(level) {
    const standRect = {
      x: this.x + 1,
      y: this.bottom - PLAYER.HEIGHT,
      w: this.w - 2,
      h: PLAYER.HEIGHT - this.h,
    };
    for (const s of level.solids) {
      if (
        standRect.x < s.x + s.w &&
        standRect.x + standRect.w > s.x &&
        standRect.y < s.y + s.h &&
        standRect.y + standRect.h > s.y
      ) {
        return false;
      }
    }
    return true;
  }

  isStandingOnOneWay(level) {
    const footY = this.bottom;
    for (const p of level.oneWayPlatforms) {
      const overlapX = this.x + this.w > p.x + 2 && this.x < p.x + p.w - 2;
      if (overlapX && Math.abs(footY - p.y) <= 6) {
        return true;
      }
    }
    if (level.movingPlatforms) {
      for (const mp of level.movingPlatforms) {
        const overlapX = this.x + this.w > mp.x + 2 && this.x < mp.x + mp.w - 2;
        if (overlapX && Math.abs(footY - mp.y) <= 8) {
          return true;
        }
      }
    }
    return false;
  }

  resolveHorizontal(level) {
    // Clamp to world left/right
    if (this.x < 30) {
      this.x = 30;
      this.vx = 0;
      this.sideHit = "wall";
    }
    for (const s of level.solids) {
      if (!this.overlaps(s)) continue;
      if (this.vx > 0) {
        this.x = s.x - this.w;
        this.vx = 0;
        this.sideHit = s.kind || "wall";
      } else if (this.vx < 0) {
        this.x = s.x + s.w;
        this.vx = 0;
        this.sideHit = s.kind || "wall";
      }
    }
  }

  resolveVertical(level, prevBottom, prevPlatform = null) {
    // Solid geometry (ground slabs, ledges, crates, pillars, floating stone slabs, beams, ceilings)
    for (const s of level.solids) {
      if (!this.overlaps(s)) continue;
      if (this.vy >= 0) {
        this.y = s.y - this.h;
        this.vy = 0;
        this.grounded = true;
        this.standingPlatform = null;
        this.currentSurface = s.surface || "stone";
        this.lastCollision = s.kind || "ground";
      } else {
        this.y = s.y + s.h;
        this.vy = 0;
        this.lastCollision = "ceiling";
      }
    }

    // One-way catwalk platforms
    if (this.vy >= 0 && this.dropThroughTimer <= 0) {
      for (const p of level.oneWayPlatforms) {
        const overlapX = this.x + this.w > p.x + 2 && this.x < p.x + p.w - 2;
        if (overlapX && prevBottom <= p.y + 8 && this.bottom >= p.y) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.grounded = true;
          this.standingPlatform = null;
          this.currentSurface = p.surface || "wood";
          this.lastCollision = "oneway";
        }
      }
    }

    // Moving mining lift platforms (one-way top with carry-tracking)
    if (level.movingPlatforms && this.vy >= 0 && this.dropThroughTimer <= 0) {
      for (const mp of level.movingPlatforms) {
        const overlapX = this.x + this.w > mp.x + 2 && this.x < mp.x + mp.w - 2;
        const tolerance = prevPlatform === mp ? 14 : 9;
        if (overlapX && prevBottom <= mp.y + tolerance + Math.max(0, -(mp.dy || 0)) && this.bottom >= mp.y - (prevPlatform === mp ? 4 : 0)) {
          this.y = mp.y - this.h;
          this.vy = 0;
          this.grounded = true;
          this.standingPlatform = mp;
          this.currentSurface = mp.surface || "wood";
          this.lastCollision = "moving";
        }
      }
    }
  }

  overlaps(rect) {
    return (
      this.x < rect.x + rect.w &&
      this.x + this.w > rect.x &&
      this.y < rect.y + rect.h &&
      this.y + this.h > rect.y
    );
  }
}

// --- src\renderer.js ---
// Layered atmospheric 2D Canvas renderer for the Cobalt Mine Entrance

class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.viewW = 1280;
    this.viewH = 720;
    this.scale = 1;
    this.dpr = 1;

    // Deterministic stone specks so textures never shimmer
    this.rockSpecs = this._generateRockSpecks(420);
  }

  _generateRockSpecks(count) {
    const specs = [];
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      specs.push({
        x: rand() * WORLD.WIDTH,
        y: rand() * WORLD.HEIGHT,
        w: 6 + rand() * 34,
        h: 3 + rand() * 14,
        shade: rand() > 0.5 ? "rgba(255,255,255,0.032)" : "rgba(0,0,0,0.16)",
      });
    }
    return specs;
  }

  resize(width, height) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(height * this.dpr));
    // Keep vertical world height (~720) nicely framed across viewports
    this.scale = Math.max(0.75, height / WORLD.HEIGHT);
    this.viewW = width / this.scale;
    this.viewH = height / this.scale;
  }

  render(state) {
    const { ctx } = this;
    const { level, player, particles, camera, time, screenShake, activeCheckpoint, showHitboxes } = state;

    ctx.save();
    ctx.setTransform(this.dpr * this.scale, 0, 0, this.dpr * this.scale, 0, 0);

    // Background base fill
    ctx.fillStyle = PALETTE.rockDark;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Camera transform + subtle screen shake
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 14 : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake * 12 : 0;
    const camX = Math.round(camera.x + shakeX);
    const camY = Math.round(camera.y + shakeY);

    // 1. Exterior dusk sky & distant mountains (visible through the mine portal)
    this._drawExteriorBackdrop(ctx, camX, time);

    // 2. Parallax cavern depth layers
    this._drawParallaxCavern(ctx, camX, camY);

    // World space pass
    ctx.save();
    ctx.translate(-camX, -camY);

    // 3. Back cavern wall & atmospheric tunnel gradient
    this._drawTunnelBackdrop(ctx, level, time);

    // 4. Mine entrance volumetric daylight god-rays
    this._drawEntranceRays(ctx, time);

    // 5. Rear timber support frames
    for (const frame of level.timberFrames) {
      this._drawTimberFrame(ctx, frame, WORLD.GROUND_Y);
    }

    // 6. Mine rail tracks & sleepers
    this._drawRails(ctx, level.railSegments);

    // 7. Decorative signage
    for (const sign of level.signs) {
      this._drawSign(ctx, sign);
    }

    // 8. Cobalt ore crystal clusters (glowing veins)
    for (const c of level.cobaltClusters) {
      this._drawCobaltCluster(ctx, c, time);
    }

    // 9. Minecarts
    for (const cart of level.minecarts) {
      this._drawMinecart(ctx, cart, time);
    }

    // 10. Solid rock terrain, pillars, floating slabs, beams & crates
    this._drawSolids(ctx, level.solids, level.stalactites);

    // 11. Abyss glow & warning strips under every chasm gap
    if (level.gaps) {
      for (const gap of level.gaps) {
        this._drawPitDepth(ctx, gap.x1, gap.x2, WORLD.GROUND_Y, time);
      }
    }

    // 12. One-way wooden catwalk platforms
    this._drawOneWayPlatforms(ctx, level.oneWayPlatforms);

    // 12b. Moving mining lift platforms (Phase 2)
    if (level.movingPlatforms) {
      this._drawMovingPlatforms(ctx, level.movingPlatforms);
    }

    // 12c. Open phase transition archways (Phase 2 & Phase 3)
    if (level.phaseArches) {
      for (const arch of level.phaseArches) {
        this._drawPhaseArch(ctx, arch, time);
      }
    } else if (level.phaseArch) {
      this._drawPhaseArch(ctx, level.phaseArch, time);
    }

    // 13. Sealed end-of-level bulkhead exit gate
    this._drawExitGate(ctx, level.exitGate, time);

    // 14. Hazards (unstable crimson fault crystals)
    for (const h of level.hazards) {
      this._drawHazard(ctx, h, time);
    }

    // 15. Vitality heal crystal pickups
    for (const p of level.pickups) {
      if (!p.collected) {
        this._drawHealPickup(ctx, p, time);
      }
    }

    // 15b. Collectible Cobalt Ores
    if (level.cobaltOres) {
      for (const ore of level.cobaltOres) {
        if (!ore.collected) {
          this._drawCobaltOrePickup(ctx, ore, time);
        }
      }
    }

    // 16. Starting Checkpoint Beacon
    for (const cp of level.checkpoints) {
      const isCurrent = activeCheckpoint && activeCheckpoint.id === cp.id;
      const dist = Math.hypot(player.centerX - cp.x, player.bottom - cp.y);
      this._drawCheckpoint(ctx, cp, isCurrent, dist < 88 && !player.dead, time);
    }

    // 17. Player Character (plus headlamp cone)
    this._drawPlayerHeadlamp(ctx, player);
    this._drawPlayer(ctx, player, time);

    // 18. Hanging oil lanterns (foreground glow + chains)
    for (const l of level.lanterns) {
      this._drawLantern(ctx, l, time);
    }

    // 19. Particles & dust motes
    particles.render(ctx);

    // 19b. Optional collision hitbox overlay for verifying jumping, landing & obstacles
    if (showHitboxes) {
      this._drawHitboxes(ctx, level, player);
    }

    ctx.restore();

    // 20. Subtle vignette for cinematic mine depth
    this._drawVignette(ctx, player);

    ctx.restore();
  }

  _drawExteriorBackdrop(ctx, camX, time) {
    // Only draw sky gradient behind the left mine entrance opening
    const skyWidth = Math.max(0, 480 - camX * 0.45);
    if (skyWidth <= 0) return;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, this.viewH * 0.85);
    skyGrad.addColorStop(0, PALETTE.skyTop);
    skyGrad.addColorStop(0.55, PALETTE.skyMid);
    skyGrad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, Math.min(this.viewW, skyWidth + 140), this.viewH);

    // Soft pale twilight moon behind cliff clouds
    const moonX = 112 - camX * 0.08;
    const moonY = 128;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 6, moonX, moonY, 120);
    moonGlow.addColorStop(0, "rgba(218, 232, 255, 0.42)");
    moonGlow.addColorStop(1, "rgba(218, 232, 255, 0)");
    ctx.fillStyle = moonGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(232, 242, 255, 0.85)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 18, 0, Math.PI * 2);
    ctx.fill();

    // Distant mountain ridge silhouette
    ctx.fillStyle = "#182436";
    ctx.beginPath();
    ctx.moveTo(0, this.viewH);
    const pOffset = -camX * 0.14;
    ctx.lineTo(0, 355);
    ctx.lineTo(120 + pOffset, 290);
    ctx.lineTo(240 + pOffset, 345);
    ctx.lineTo(380 + pOffset, 265);
    ctx.lineTo(540 + pOffset, 360);
    ctx.lineTo(620, this.viewH);
    ctx.closePath();
    ctx.fill();

    // Subtle mist drifting across the mouth
    ctx.fillStyle = "rgba(182, 206, 238, 0.06)";
    const mistX = Math.sin(time * 0.25) * 28;
    ctx.fillRect(-40 + mistX, 420, 460, 120);
  }

  _drawParallaxCavern(ctx, camX, camY) {
    // Mid-far rocky arches inside the cavern
    ctx.fillStyle = "#0e1622";
    const startX = 280 - camX * 0.35;
    for (let i = 0; i < 20; i++) {
      const px = startX + i * 240;
      const py = 95 - camY * 0.25;
      ctx.beginPath();
      ctx.moveTo(px - 28, py);
      ctx.lineTo(px + 28, py);
      ctx.lineTo(px + 42, this.viewH);
      ctx.lineTo(px - 42, this.viewH);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawTunnelBackdrop(ctx, level, time) {
    // Interior cavern shadow wall beginning at x = 260
    const tunnelGrad = ctx.createLinearGradient(230, 0, 560, 0);
    tunnelGrad.addColorStop(0, "rgba(11, 17, 27, 0)");
    tunnelGrad.addColorStop(0.35, "rgba(11, 17, 27, 0.88)");
    tunnelGrad.addColorStop(1, "rgba(10, 16, 26, 0.98)");
    ctx.fillStyle = tunnelGrad;
    ctx.fillRect(230, 110, level.width - 230, WORLD.GROUND_Y + 40);

    // Subtle rocky strata streaks across back wall
    for (const s of this.rockSpecs) {
      if (s.x < 300 || s.y < 120 || s.y > WORLD.GROUND_Y) continue;
      ctx.fillStyle = s.shade;
      ctx.fillRect(s.x, s.y, s.w, s.h);
    }

    // Subtle distant cobalt glow near far bulkhead
    const glow = 0.14 + Math.sin(time * 2.1) * 0.03;
    const endX = level.exitGate ? level.exitGate.x + 10 : level.width - 100;
    const endGlow = ctx.createRadialGradient(endX, WORLD.GROUND_Y - 88, 12, endX, WORLD.GROUND_Y - 88, 220);
    endGlow.addColorStop(0, `rgba(63, 162, 255, ${glow.toFixed(3)})`);
    endGlow.addColorStop(1, "rgba(63, 162, 255, 0)");
    ctx.fillStyle = endGlow;
    ctx.fillRect(endX - 220, 260, 320, 320);
  }

  _drawEntranceRays(ctx, time) {
    const pulse = 0.85 + Math.sin(time * 0.9) * 0.12;
    ctx.save();
    const rayGrad = ctx.createLinearGradient(180, 120, 560, WORLD.GROUND_Y);
    rayGrad.addColorStop(0, `rgba(182, 214, 255, ${(0.16 * pulse).toFixed(3)})`);
    rayGrad.addColorStop(0.55, `rgba(148, 194, 245, ${(0.07 * pulse).toFixed(3)})`);
    rayGrad.addColorStop(1, "rgba(148, 194, 245, 0)");
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(220, 130);
    ctx.lineTo(355, 165);
    ctx.lineTo(595, WORLD.GROUND_Y);
    ctx.lineTo(300, WORLD.GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawTimberFrame(ctx, frame, groundY) {
    const topY = frame.isPortal ? 158 : 122;
    const x = frame.x;
    const w = frame.w;

    // Main vertical timber posts (behind front wall layer)
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(x, topY, w, groundY - topY);
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(x + 3, topY, w - 8, groundY - topY);
    ctx.fillStyle = PALETTE.timberLight;
    ctx.fillRect(x + 4, topY, 3, groundY - topY);

    // Cross header beam
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(x - 16, topY - 4, w + 32, frame.isPortal ? 28 : 22);
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(x - 14, topY - 1, w + 28, frame.isPortal ? 20 : 14);

    // Diagonal brace
    ctx.strokeStyle = PALETTE.timberMid;
    ctx.lineWidth = frame.isPortal ? 11 : 8;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, topY + 62);
    ctx.lineTo(x + w + 46, topY + 12);
    ctx.stroke();

    // Iron bracket bolts
    ctx.fillStyle = PALETTE.ironLight;
    ctx.fillRect(x + 5, topY + 5, 4, 4);
    ctx.fillRect(x + w - 9, topY + 5, 4, 4);
    ctx.fillRect(x + 5, groundY - 18, 4, 4);
    ctx.fillRect(x + w - 9, groundY - 18, 4, 4);
  }

  _drawRails(ctx, segments) {
    for (const r of segments) {
      // Wooden rail sleepers
      ctx.fillStyle = PALETTE.timberDark;
      for (let x = r.x1; x < r.x2; x += 28) {
        ctx.fillRect(x, r.y - 4, 14, 5);
      }
      // Steel rail bed
      ctx.fillStyle = PALETTE.iron;
      ctx.fillRect(r.x1, r.y - 7, r.x2 - r.x1, 4);
      ctx.fillStyle = PALETTE.ironLight;
      ctx.fillRect(r.x1, r.y - 7, r.x2 - r.x1, 1.5);
    }
  }

  _drawSign(ctx, sign) {
    const px = sign.x;
    const py = sign.y;
    // Wooden post
    ctx.fillStyle = PALETTE.timberDark;
    ctx.fillRect(px - 4, py - 94, 8, 94);
    ctx.fillStyle = PALETTE.timberMid;
    ctx.fillRect(px - 2, py - 92, 3, 90);

    // Sign board
    const bw = 114;
    const bh = 42;
    const bx = px - bw * 0.5;
    const by = py - 106;
    ctx.fillStyle = "#1c2430";
    ctx.strokeStyle = sign.title === "CAUTION" ? "#e5a33b" : "#6a86aa";
    ctx.lineWidth = 2;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);

    ctx.textAlign = "center";
    ctx.font = '700 11px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = sign.title === "CAUTION" ? "#ffbe55" : "#8fd6ff";
    ctx.fillText(sign.title, px, by + 17);
    ctx.font = '600 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#b8c7dc";
    ctx.fillText(sign.sub, px, by + 32);
  }

  _drawCobaltCluster(ctx, cluster, time) {
    const { x, y, scale, angle, onCeiling } = cluster;
    const pulse = 0.78 + Math.sin(time * 2.4 + x * 0.02) * 0.22;

    ctx.save();
    ctx.translate(x, y);
    if (onCeiling) ctx.scale(1, -1);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Soft ambient blue crystal glow
    const glow = ctx.createRadialGradient(0, -18, 2, 0, -18, 62);
    glow.addColorStop(0, `rgba(63, 162, 255, ${(0.32 * pulse).toFixed(3)})`);
    glow.addColorStop(1, "rgba(63, 162, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -18, 62, 0, Math.PI * 2);
    ctx.fill();

    // Three angular crystal shards
    const shards = [
      { ox: -12, h: 28, w: 9, tilt: -0.35 },
      { ox: 0, h: 42, w: 12, tilt: 0.04 },
      { ox: 13, h: 24, w: 8, tilt: 0.36 },
    ];
    for (const s of shards) {
      ctx.save();
      ctx.translate(s.ox, 2);
      ctx.rotate(s.tilt);
      const grad = ctx.createLinearGradient(0, 0, 0, -s.h);
      grad.addColorStop(0, PALETTE.cobaltDeep);
      grad.addColorStop(0.65, PALETTE.cobalt);
      grad.addColorStop(1, PALETTE.cobaltBright);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-s.w * 0.5, 0);
      ctx.lineTo(-s.w * 0.35, -s.h * 0.74);
      ctx.lineTo(0, -s.h);
      ctx.lineTo(s.w * 0.42, -s.h * 0.68);
      ctx.lineTo(s.w * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      // Highlight facet
      ctx.fillStyle = `rgba(220, 246, 255, ${(0.36 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(-s.w * 0.18, -2);
      ctx.lineTo(-s.w * 0.08, -s.h * 0.72);
      ctx.lineTo(0, -s.h);
      ctx.lineTo(s.w * 0.14, -s.h * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawMinecart(ctx, cart, time) {
    const x = cart.x;
    const y = cart.y - 7; // sit on rails
    ctx.save();
    ctx.translate(x, y);

    // Raw cobalt ore heap inside the cart
    if (cart.loaded) {
      const glow = 0.25 + Math.sin(time * 2.2 + x * 0.05) * 0.08;
      const g = ctx.createRadialGradient(0, -48, 4, 0, -48, 54);
      g.addColorStop(0, `rgba(63, 162, 255, ${glow.toFixed(3)})`);
      g.addColorStop(1, "rgba(63, 162, 255, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -48, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#1d2a3d";
      ctx.beginPath();
      ctx.moveTo(-30, -38);
      ctx.lineTo(-16, -54);
      ctx.lineTo(6, -58);
      ctx.lineTo(24, -49);
      ctx.lineTo(32, -38);
      ctx.closePath();
      ctx.fill();

      // Cobalt glint facets
      ctx.fillStyle = PALETTE.cobalt;
      ctx.beginPath();
      ctx.moveTo(-18, -44);
      ctx.lineTo(-9, -56);
      ctx.lineTo(-2, -46);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.cobaltBright;
      ctx.beginPath();
      ctx.moveTo(4, -48);
      ctx.lineTo(13, -61);
      ctx.lineTo(19, -46);
      ctx.closePath();
      ctx.fill();
    }

    // Iron cart bucket
    ctx.fillStyle = "#2b3544";
    ctx.beginPath();
    ctx.moveTo(-38, -42);
    ctx.lineTo(38, -42);
    ctx.lineTo(30, -14);
    ctx.lineTo(-30, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#56687f";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Ribbing & rim
    ctx.fillStyle = "#48596e";
    ctx.fillRect(-40, -45, 80, 5);
    ctx.fillStyle = "#1e2632";
    ctx.fillRect(-14, -40, 4, 26);
    ctx.fillRect(10, -40, 4, 26);

    // Wheels
    for (const wx of [-22, 22]) {
      ctx.fillStyle = "#1b212a";
      ctx.beginPath();
      ctx.arc(wx, -9, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#6c7f96";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = "#8da3be";
      ctx.beginPath();
      ctx.arc(wx, -9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawSolids(ctx, solids, stalactites) {
    // Stalactites hanging from ceiling
    for (const st of stalactites) {
      ctx.fillStyle = PALETTE.rockMid;
      ctx.beginPath();
      ctx.moveTo(st.x - st.w * 0.5, 120);
      ctx.lineTo(st.x + st.w * 0.5, 120);
      ctx.lineTo(st.x + 2, 120 + st.h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = PALETTE.rockLight;
      ctx.beginPath();
      ctx.moveTo(st.x - st.w * 0.5, 120);
      ctx.lineTo(st.x - 2, 120);
      ctx.lineTo(st.x + 2, 120 + st.h);
      ctx.closePath();
      ctx.fill();
    }

    for (const s of solids) {
      if (s.kind === "crate") {
        // Wooden supply crate
        ctx.fillStyle = PALETTE.timberDark;
        ctx.fillRect(s.x, s.y, s.w, s.h);
        ctx.fillStyle = PALETTE.timberMid;
        ctx.fillRect(s.x + 4, s.y + 4, s.w - 8, s.h - 8);
        ctx.strokeStyle = PALETTE.timberDark;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s.x + 5, s.y + 5);
        ctx.lineTo(s.x + s.w - 5, s.y + s.h - 5);
        ctx.stroke();
        ctx.strokeStyle = PALETTE.timberLight;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
        continue;
      }

      // Stone terrain
      const grad = ctx.createLinearGradient(s.x, s.y, s.x, s.y + Math.min(s.h, 140));
      grad.addColorStop(0, PALETTE.rockLight);
      grad.addColorStop(0.28, PALETTE.rockMid);
      grad.addColorStop(1, PALETTE.rockDark);
      ctx.fillStyle = grad;
      ctx.fillRect(s.x, s.y, s.w, s.h);

      // Crisp top highlight rim on walkable floors, ledges, floating slabs & overhead beams
      if (s.kind === "ground" || s.kind === "ledge" || s.kind === "floating" || s.kind === "beam") {
        ctx.fillStyle = PALETTE.rockRim;
        ctx.fillRect(s.x, s.y, s.w, 5);
        ctx.fillStyle = "rgba(139, 224, 255, 0.18)";
        ctx.fillRect(s.x, s.y, s.w, 2);

        // Flagstone cracks
        ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
        for (let cx = s.x + 28; cx < s.x + s.w - 16; cx += 62) {
          ctx.fillRect(cx, s.y + 6, 2, Math.min(14, s.h - 10));
        }
      }

      // Bottom edge bevel + warning trim on suspended floating slabs & crouch beams
      if (s.kind === "floating" || s.kind === "beam") {
        ctx.fillStyle = PALETTE.rockDark;
        ctx.fillRect(s.x, s.y + s.h - 6, s.w, 6);
        ctx.fillStyle = s.kind === "beam" ? "rgba(247, 178, 75, 0.55)" : "rgba(122, 211, 255, 0.25)";
        ctx.fillRect(s.x + 2, s.y + s.h - 3, s.w - 4, 2);
        ctx.strokeStyle = "rgba(0, 0, 0, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(s.x, s.y, s.w, s.h);
      }

      // Bottom edge contour on ceiling masses
      if (s.kind === "ceiling") {
        ctx.fillStyle = PALETTE.rockDark;
        ctx.fillRect(s.x, s.y + s.h - 8, s.w, 8);
        ctx.fillStyle = PALETTE.rockRim;
        ctx.fillRect(s.x, s.y + s.h - 2, s.w, 2);
      }
    }
  }

  _drawPitDepth(ctx, x1, x2, groundY, time) {
    const grad = ctx.createLinearGradient(0, groundY, 0, groundY + 180);
    grad.addColorStop(0, "rgba(6, 10, 18, 0.2)");
    grad.addColorStop(0.7, "rgba(4, 7, 14, 0.92)");
    grad.addColorStop(1, "rgba(255, 72, 96, 0.18)");
    ctx.fillStyle = grad;
    ctx.fillRect(x1, groundY, x2 - x1, 220);

    // Subtle warning chevron strip on pit ledges
    const pulse = 0.55 + Math.sin(time * 4) * 0.25;
    ctx.fillStyle = `rgba(255, 180, 60, ${pulse.toFixed(3)})`;
    ctx.fillRect(x1 - 14, groundY, 14, 5);
    ctx.fillRect(x2, groundY, 14, 5);
  }

  _drawOneWayPlatforms(ctx, platforms) {
    for (const p of platforms) {
      // Support brackets underneath
      ctx.fillStyle = PALETTE.timberDark;
      ctx.fillRect(p.x + 12, p.y + p.h, 8, 18);
      ctx.fillRect(p.x + p.w - 20, p.y + p.h, 8, 18);

      // Catwalk deck
      ctx.fillStyle = PALETTE.timberDark;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = PALETTE.timberMid;
      ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, p.h - 6);
      ctx.fillStyle = PALETTE.timberLight;
      ctx.fillRect(p.x + 2, p.y, p.w - 4, 3);

      // Plank seams
      ctx.fillStyle = PALETTE.timberDark;
      for (let sx = p.x + 28; sx < p.x + p.w - 10; sx += 28) {
        ctx.fillRect(sx, p.y, 2, p.h);
      }

      // Iron corner brackets
      ctx.fillStyle = PALETTE.ironLight;
      ctx.fillRect(p.x + 4, p.y + 5, 4, 4);
      ctx.fillRect(p.x + p.w - 8, p.y + 5, 4, 4);
    }
  }

  _drawMovingPlatforms(ctx, platforms) {
    for (const mp of platforms) {
      // Guide rail / cable track showing travel range
      ctx.save();
      ctx.strokeStyle = "rgba(122, 211, 255, 0.28)";
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (mp.axis === "x") {
        ctx.moveTo(mp.startX + 10, mp.y + mp.h * 0.5);
        ctx.lineTo(mp.endX + mp.w - 10, mp.y + mp.h * 0.5);
      } else {
        ctx.moveTo(mp.x + mp.w * 0.5, mp.startY);
        ctx.lineTo(mp.x + mp.w * 0.5, mp.endY + mp.h);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Iron cable to ceiling for vertical lift
      if (mp.axis === "y") {
        ctx.fillStyle = "#48596e";
        ctx.fillRect(mp.x + mp.w * 0.5 - 2, 124, 4, mp.y - 124);
      }

      // Steel-trimmed lift deck
      ctx.fillStyle = "#1b2634";
      ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
      ctx.fillStyle = "#4f6f94";
      ctx.fillRect(mp.x + 2, mp.y, mp.w - 4, 4);
      ctx.fillStyle = PALETTE.timberMid;
      ctx.fillRect(mp.x + 4, mp.y + 4, mp.w - 8, mp.h - 8);

      // Animated-style amber industrial edge markers
      ctx.fillStyle = "#f7b24b";
      ctx.fillRect(mp.x + 3, mp.y + mp.h - 4, 12, 3);
      ctx.fillRect(mp.x + mp.w - 15, mp.y + mp.h - 4, 12, 3);

      // Corner rivets
      ctx.fillStyle = "#9ec4ec";
      ctx.fillRect(mp.x + 5, mp.y + 6, 3, 3);
      ctx.fillRect(mp.x + mp.w - 8, mp.y + 6, 3, 3);
    }
  }

  _drawPhaseArch(ctx, arch, time) {
    const pulse = 0.72 + Math.sin(time * 2.4) * 0.25;
    // Open archway steel pillars
    ctx.fillStyle = "#222d3d";
    ctx.fillRect(arch.x - 10, arch.y, 12, arch.h);
    ctx.fillRect(arch.x + arch.w - 2, arch.y, 12, arch.h);
    ctx.fillStyle = "#314258";
    ctx.fillRect(arch.x - 12, arch.y - 10, arch.w + 24, 14);

    // Overhead illuminated sign plate
    ctx.fillStyle = "#0e1724";
    ctx.strokeStyle = `rgba(122, 211, 255, ${(0.55 * pulse).toFixed(3)})`;
    ctx.lineWidth = 1.5;
    ctx.fillRect(arch.x - 24, arch.y - 46, arch.w + 48, 32);
    ctx.strokeRect(arch.x - 24, arch.y - 46, arch.w + 48, 32);

    ctx.textAlign = "center";
    ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#8be0ff";
    ctx.fillText(arch.label, arch.x + arch.w * 0.5, arch.y - 32);
    ctx.font = '600 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#3ee2a8";
    ctx.fillText(arch.sub, arch.x + arch.w * 0.5, arch.y - 20);
  }

  _drawHitboxes(ctx, level, player) {
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.font = '700 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.textAlign = "left";

    // Solid terrain & obstacles (blue)
    for (const s of level.solids) {
      ctx.strokeStyle = s.kind === "crate" || s.kind === "beam" || s.kind === "floating"
        ? "rgba(96, 196, 255, 0.95)"
        : "rgba(96, 158, 255, 0.65)";
      ctx.fillStyle = "rgba(63, 162, 255, 0.08)";
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      if (s.kind === "crate" || s.kind === "beam" || s.kind === "floating") {
        ctx.fillStyle = "#9ad8ff";
        ctx.fillText(s.kind.toUpperCase(), s.x + 3, s.y + 10);
      }
    }

    // One-way catwalks (amber)
    for (const p of level.oneWayPlatforms) {
      ctx.strokeStyle = "rgba(247, 178, 75, 0.95)";
      ctx.fillStyle = "rgba(247, 178, 75, 0.14)";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = "#ffd082";
      ctx.fillText("1-WAY", p.x + 3, p.y - 3);
    }

    // Moving platforms (cyan)
    if (level.movingPlatforms) {
      for (const mp of level.movingPlatforms) {
        ctx.strokeStyle = "rgba(62, 226, 168, 0.95)";
        ctx.fillStyle = "rgba(62, 226, 168, 0.16)";
        ctx.fillRect(mp.x, mp.y, mp.w, mp.h);
        ctx.strokeRect(mp.x, mp.y, mp.w, mp.h);
        ctx.fillStyle = "#8af2ce";
        ctx.fillText("LIFT", mp.x + 3, mp.y - 3);
      }
    }

    // Hazards (red)
    for (const h of level.hazards) {
      ctx.strokeStyle = "rgba(255, 79, 100, 0.95)";
      ctx.fillStyle = "rgba(255, 79, 100, 0.2)";
      ctx.fillRect(h.x, h.y, h.w, h.h);
      ctx.strokeRect(h.x, h.y, h.w, h.h);
    }

    // Collectible Cobalt Ore pickup radii (bright cyan circles)
    if (level.cobaltOres) {
      for (const ore of level.cobaltOres) {
        if (ore.collected) continue;
        const radius = ore.value > 1 ? 34 : 28;
        ctx.strokeStyle = "rgba(139, 224, 255, 0.9)";
        ctx.fillStyle = "rgba(63, 162, 255, 0.12)";
        ctx.beginPath();
        ctx.arc(ore.x, ore.baseY, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#c4f0ff";
        ctx.fillText(`ORE+${ore.value}`, ore.x - 16, ore.baseY - radius - 3);
      }
    }

    // Player collision AABB + grounded sensor strip
    ctx.strokeStyle = "#fff066";
    ctx.fillStyle = "rgba(255, 240, 102, 0.14)";
    ctx.fillRect(player.x, player.y, player.w, player.h);
    ctx.strokeRect(player.x, player.y, player.w, player.h);
    ctx.fillStyle = player.grounded ? "#3ee2a8" : "#ff6b7d";
    ctx.fillRect(player.x + 2, player.bottom - 2, player.w - 4, 3);
    ctx.fillStyle = "#fff066";
    ctx.fillText(
      `${player.grounded ? "GROUND" : "AIR"}:${player.lastCollision}`,
      player.x - 10,
      player.y - 5
    );

    ctx.restore();
  }

  _drawExitGate(ctx, gate, time) {
    const pulse = 0.65 + Math.sin(time * 2.5) * 0.3;

    // Steel frame
    ctx.fillStyle = "#1d2633";
    ctx.fillRect(gate.x - 10, gate.y - 12, gate.w + 20, gate.h + 12);
    ctx.fillStyle = "#2b3749";
    ctx.fillRect(gate.x, gate.y, gate.w, gate.h);

    // Hazard diagonal bar
    ctx.fillStyle = "#151d28";
    for (let by = gate.y + 24; by < gate.y + gate.h - 12; by += 26) {
      ctx.fillRect(gate.x + 6, by, gate.w - 12, 6);
    }

    // Glowing cobalt seam behind sealed bulkhead
    ctx.fillStyle = `rgba(122, 211, 255, ${(0.55 * pulse).toFixed(3)})`;
    ctx.fillRect(gate.x + gate.w * 0.5 - 2, gate.y + 6, 4, gate.h - 12);

    // Status plate above door
    ctx.fillStyle = "#101824";
    ctx.strokeStyle = "rgba(122, 211, 255, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(gate.x - 28, gate.y - 48, gate.w + 56, 32);
    ctx.strokeRect(gate.x - 28, gate.y - 48, gate.w + 56, 32);

    ctx.textAlign = "center";
    ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#8be0ff";
    ctx.fillText(gate.label, gate.x + gate.w * 0.5, gate.y - 34);
    ctx.font = '600 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#f7b24b";
    ctx.fillText(gate.sub, gate.x + gate.w * 0.5, gate.y - 22);
  }

  _drawHazard(ctx, h, time) {
    const pulse = 0.72 + Math.sin(time * 5.2 + h.x * 0.04) * 0.28;

    // Danger glow pool
    const g = ctx.createRadialGradient(
      h.x + h.w * 0.5,
      h.y + h.h * 0.5,
      6,
      h.x + h.w * 0.5,
      h.y + h.h * 0.5,
      h.w * 0.85
    );
    g.addColorStop(0, `rgba(255, 72, 96, ${(0.36 * pulse).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 72, 96, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(h.x + h.w * 0.5, h.y + h.h * 0.5, h.w * 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Jagged crimson fault-crystal spikes
    const count = Math.floor(h.w / 16);
    for (let i = 0; i < count; i++) {
      const sx = h.x + i * 16 + 8;
      const sh = i % 2 === 0 ? h.h : h.h * 0.74;
      const grad = ctx.createLinearGradient(sx, h.y + h.h, sx, h.y + h.h - sh);
      grad.addColorStop(0, "#701427");
      grad.addColorStop(0.6, PALETTE.hazardRed);
      grad.addColorStop(1, PALETTE.hazardCore);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(sx - 8, h.y + h.h);
      ctx.lineTo(sx, h.y + h.h - sh);
      ctx.lineTo(sx + 8, h.y + h.h);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawCobaltOrePickup(ctx, ore, time) {
    const isRich = ore.value > 1;
    const bob = Math.sin(time * (isRich ? 2.8 : 3.4) + ore.phase) * (isRich ? 6 : 4.5);
    const py = ore.baseY + bob;
    const pulse = 0.78 + Math.sin(time * 4.2 + ore.phase * 2) * 0.22;

    ctx.save();
    ctx.translate(ore.x, py);

    // Outer radiant cobalt glow
    const glowR = isRich ? 46 : 32;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
    glow.addColorStop(0, `rgba(122, 211, 255, ${(isRich ? 0.68 : 0.52) * pulse})`);
    glow.addColorStop(0.5, `rgba(63, 162, 255, ${(isRich ? 0.26 : 0.16) * pulse})`);
    glow.addColorStop(1, "rgba(63, 162, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    if (isRich) {
      // Rich triple-shard cobalt ore cluster (+3)
      const shards = [
        { ox: -10, oy: 3, h: 20, w: 9, tilt: -0.34 },
        { ox: 0, oy: -2, h: 29, w: 12, tilt: 0 },
        { ox: 10, oy: 4, h: 19, w: 9, tilt: 0.34 },
      ];
      for (const s of shards) {
        ctx.save();
        ctx.translate(s.ox, s.oy + 10);
        ctx.rotate(s.tilt);
        const grad = ctx.createLinearGradient(0, 0, 0, -s.h);
        grad.addColorStop(0, PALETTE.cobaltDeep);
        grad.addColorStop(0.55, PALETTE.cobalt);
        grad.addColorStop(1, "#e8faff");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-s.w * 0.5, 0);
        ctx.lineTo(-s.w * 0.4, -s.h * 0.68);
        ctx.lineTo(0, -s.h);
        ctx.lineTo(s.w * 0.4, -s.h * 0.68);
        ctx.lineTo(s.w * 0.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Subtle value tag
      ctx.textAlign = "center";
      ctx.font = '700 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillStyle = "#dcf6ff";
      ctx.fillText(`+${ore.value}`, 0, -24);
    } else {
      // Single faceted cobalt crystal chunk (+1)
      ctx.rotate(Math.sin(time * 2.1 + ore.phase) * 0.16);
      const grad = ctx.createLinearGradient(0, -14, 0, 14);
      grad.addColorStop(0, "#d8f6ff");
      grad.addColorStop(0.45, PALETTE.cobaltBright);
      grad.addColorStop(1, PALETTE.cobaltDeep);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(10, -4);
      ctx.lineTo(7, 11);
      ctx.lineTo(0, 14);
      ctx.lineTo(-7, 11);
      ctx.lineTo(-10, -4);
      ctx.closePath();
      ctx.fill();

      // Inner crystal highlight facet
      ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(4, -3);
      ctx.lineTo(0, 7);
      ctx.lineTo(-4, -3);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  _drawHealPickup(ctx, p, time) {
    const bob = Math.sin(time * 3.1 + p.phase) * 5;
    const py = p.baseY + bob;

    ctx.save();
    ctx.translate(p.x, py);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    glow.addColorStop(0, "rgba(62, 226, 168, 0.5)");
    glow.addColorStop(1, "rgba(62, 226, 168, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    // Rotating emerald diamond crystal
    ctx.rotate(Math.sin(time * 1.8 + p.phase) * 0.14);
    ctx.fillStyle = PALETTE.healGreen;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = PALETTE.healCore;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(4, -1);
    ctx.lineTo(0, 5);
    ctx.lineTo(-4, -1);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  _drawCheckpoint(ctx, cp, isActive, showPrompt, time) {
    const x = cp.x;
    const y = cp.y;
    const pulse = 0.72 + Math.sin(time * 3.2) * 0.28;

    // Ground anchor plate
    ctx.fillStyle = "#202b3a";
    ctx.fillRect(x - 32, y - 6, 64, 6);
    ctx.fillStyle = isActive ? PALETTE.cobalt : "#54677d";
    ctx.fillRect(x - 24, y - 8, 48, 3);

    // Pylon pedestal
    ctx.fillStyle = "#1f2938";
    ctx.fillRect(x - 8, y - 82, 16, 76);
    ctx.fillStyle = "#3a4b63";
    ctx.fillRect(x - 5, y - 80, 4, 72);

    // Cradle arms
    ctx.strokeStyle = "#4d627d";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 74);
    ctx.lineTo(x - 16, y - 92);
    ctx.lineTo(x - 6, y - 98);
    ctx.moveTo(x + 16, y - 74);
    ctx.lineTo(x + 16, y - 92);
    ctx.lineTo(x + 6, y - 98);
    ctx.stroke();

    // Floating cobalt relay crystal
    const crystalY = y - 102 + Math.sin(time * 2.8) * 3.5;
    if (isActive) {
      const glow = ctx.createRadialGradient(x, crystalY, 4, x, crystalY, 74);
      glow.addColorStop(0, `rgba(122, 211, 255, ${(0.55 * pulse).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(63, 162, 255, ${(0.18 * pulse).toFixed(3)})`);
      glow.addColorStop(1, "rgba(63, 162, 255, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, crystalY, 74, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rising beacon light column
      const colGrad = ctx.createLinearGradient(x, y - 8, x, y - 190);
      colGrad.addColorStop(0, `rgba(122, 211, 255, ${(0.18 * pulse).toFixed(3)})`);
      colGrad.addColorStop(1, "rgba(122, 211, 255, 0)");
      ctx.fillStyle = colGrad;
      ctx.fillRect(x - 18, y - 190, 36, 182);
    }

    ctx.save();
    ctx.translate(x, crystalY);
    ctx.fillStyle = isActive ? PALETTE.cobalt : "#4c5c70";
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();

    if (isActive) {
      ctx.fillStyle = "#e3f7ff";
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(4.5, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-4.5, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Small diegetic tag
    ctx.textAlign = "center";
    ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = isActive ? "#8be0ff" : "#8094ad";
    ctx.fillText(cp.id, x, y - 130);

    // Interactive prompt when nearby
    if (showPrompt) {
      ctx.fillStyle = "rgba(8, 15, 25, 0.85)";
      ctx.strokeStyle = "rgba(122, 211, 255, 0.65)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(x - 52, y - 166, 104, 22);
      ctx.strokeRect(x - 52, y - 166, 104, 22);
      ctx.fillStyle = "#e8f6ff";
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText("[E] SYNC SPAWN", x, y - 151);
    }
  }

  _drawPlayerHeadlamp(ctx, player) {
    if (player.dead) return;
    const originX = player.centerX + player.facing * 8;
    const originY = player.y + (player.crouching ? 10 : 12);
    const len = 235;
    const spread = 66;
    const dy = Math.sin(player.headlampAngle) * len;

    ctx.save();
    const grad = ctx.createLinearGradient(
      originX,
      originY,
      originX + player.facing * len,
      originY + dy
    );
    grad.addColorStop(0, "rgba(255, 244, 204, 0.28)");
    grad.addColorStop(0.45, "rgba(255, 228, 168, 0.10)");
    grad.addColorStop(1, "rgba(255, 228, 168, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(originX, originY - 3);
    ctx.lineTo(originX + player.facing * len, originY + dy - spread);
    ctx.lineTo(originX + player.facing * len, originY + dy + spread);
    ctx.lineTo(originX, originY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawPlayer(ctx, player, time) {
    if (player.dead) return;

    // Flicker during invulnerability frames
    if (player.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0 && player.hurtFlashTimer <= 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this._drawPlayerBody(ctx, player, time);
      ctx.restore();
      return;
    }

    this._drawPlayerBody(ctx, player, time);
  }

  _drawPlayerBody(ctx, player, time) {
    const cx = player.centerX;
    const bottom = player.bottom;
    const f = player.facing;
    const isMoving = Math.abs(player.vx) > 18 && player.grounded;
    const breathe = Math.sin(time * 3.2) * 1.4;
    const swing = isMoving ? Math.sin(player.walkCycle) : 0;
    const lean = player.sprinting ? 0.14 : isMoving ? 0.06 : 0;
    const flashWhite = player.hurtFlashTimer > 0;

    // Ground contact shadow
    if (player.grounded) {
      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.beginPath();
      ctx.ellipse(cx, bottom + 1, player.crouching ? 16 : 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, bottom);
    ctx.scale(f * player.scaleX, player.scaleY);
    ctx.rotate(lean);

    const crouchOffset = player.crouching ? 14 : 0;

    // Back leg
    ctx.strokeStyle = flashWhite ? "#fff" : "#1c2635";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2, -18 + crouchOffset * 0.4);
    ctx.lineTo(-2 - swing * 10, -4);
    ctx.stroke();

    // Front leg
    ctx.strokeStyle = flashWhite ? "#fff" : "#29384e";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(2, -18 + crouchOffset * 0.4);
    ctx.lineTo(2 + swing * 10, -4);
    ctx.stroke();

    // Boots
    ctx.fillStyle = flashWhite ? "#fff" : "#101620";
    ctx.fillRect(-5 - swing * 10, -5, 10, 5);
    ctx.fillRect(-1 + swing * 10, -5, 10, 5);

    // Mining pack on back with glowing HP core battery strip
    ctx.fillStyle = flashWhite ? "#fff" : "#232e3f";
    ctx.fillRect(-14, -40 + crouchOffset + breathe * 0.5, 9, 20);
    const hpRatio = Math.max(0, player.hp / player.maxHp);
    const coreColor = hpRatio > 0.6 ? PALETTE.cobaltBright : hpRatio > 0.3 ? "#f7b24b" : "#ff4f64";
    ctx.fillStyle = flashWhite ? "#fff" : coreColor;
    const barH = Math.max(2, Math.round(14 * hpRatio));
    ctx.fillRect(-12, -23 + crouchOffset - barH, 4, barH);

    // Torso jacket (cobalt-accented miner rig)
    ctx.fillStyle = flashWhite ? "#fff" : "#2b4f78";
    ctx.beginPath();
    ctx.roundRect(-9, -41 + crouchOffset + breathe * 0.5, 18, 25 - crouchOffset * 0.35, 5);
    ctx.fill();

    // High-vis harness stripe
    ctx.fillStyle = flashWhite ? "#fff" : "#f0a943";
    ctx.fillRect(-9, -31 + crouchOffset + breathe * 0.5, 18, 3);
    ctx.fillRect(1, -40 + crouchOffset + breathe * 0.5, 3, 21 - crouchOffset * 0.3);

    // Front swinging arm
    ctx.strokeStyle = flashWhite ? "#fff" : "#3a6596";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -35 + crouchOffset + breathe * 0.5);
    ctx.lineTo(-swing * 8 + 4, -20 + crouchOffset + breathe * 0.5);
    ctx.stroke();

    // Head
    const headY = -48 + crouchOffset + breathe * 0.7;
    ctx.fillStyle = flashWhite ? "#fff" : "#e5c2a3";
    ctx.beginPath();
    ctx.arc(1, headY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Visor / eye
    ctx.fillStyle = flashWhite ? "#ff4f64" : "#0e1726";
    ctx.fillRect(4, headY - 2, 4, 3);

    // Hard hat helmet
    ctx.fillStyle = flashWhite ? "#fff" : "#f2b84b";
    ctx.beginPath();
    ctx.arc(0, headY - 2, 9.5, Math.PI, 0, false);
    ctx.fill();
    ctx.fillRect(-10, headY - 3, 22, 3.5);

    // Headlamp lens on helmet front
    ctx.fillStyle = "#fff6cf";
    ctx.shadowColor = "#ffd97a";
    ctx.shadowBlur = 10;
    ctx.fillRect(7, headY - 8, 4, 4);
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  _drawLantern(ctx, lantern, time) {
    const sway = Math.sin(time * 1.45 + lantern.phase) * 0.08;
    const endX = lantern.x + Math.sin(sway) * lantern.cordLen;
    const endY = lantern.y + Math.cos(sway) * lantern.cordLen;
    const flicker = 0.92 + Math.sin(time * 9.5 + lantern.phase * 3) * 0.06;

    // Hanging chain
    ctx.strokeStyle = "#3f4c5e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lantern.x, lantern.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Warm radial lantern pool
    const grad = ctx.createRadialGradient(endX, endY + 8, 4, endX, endY + 8, lantern.radius * flicker);
    grad.addColorStop(0, "rgba(255, 198, 112, 0.30)");
    grad.addColorStop(0.45, "rgba(255, 158, 72, 0.11)");
    grad.addColorStop(1, "rgba(255, 140, 48, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(endX, endY + 8, lantern.radius * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Lantern housing
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(-sway);
    ctx.fillStyle = "#1c232d";
    ctx.fillRect(-6, 0, 12, 4);
    ctx.fillRect(-5, 14, 10, 4);
    ctx.fillStyle = PALETTE.lanternWarm;
    ctx.fillRect(-4, 4, 8, 10);
    ctx.fillStyle = PALETTE.lanternCore;
    ctx.fillRect(-2, 6, 4, 6);
    ctx.restore();
  }

  _drawVignette(ctx, player) {
    const vig = ctx.createRadialGradient(
      this.viewW * 0.5,
      this.viewH * 0.5,
      this.viewH * 0.36,
      this.viewW * 0.5,
      this.viewH * 0.5,
      this.viewW * 0.68
    );
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(4, 7, 13, 0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    // Subtle red edge pulse when low health
    const hpRatio = player.hp / player.maxHp;
    if (hpRatio <= 0.35 && !player.dead) {
      const intensity = (0.35 - hpRatio) * 0.85;
      const dmgVig = ctx.createRadialGradient(
        this.viewW * 0.5,
        this.viewH * 0.5,
        this.viewH * 0.28,
        this.viewW * 0.5,
        this.viewH * 0.5,
        this.viewW * 0.62
      );
      dmgVig.addColorStop(0, "rgba(255, 48, 72, 0)");
      dmgVig.addColorStop(1, `rgba(220, 32, 58, ${intensity.toFixed(3)})`);
      ctx.fillStyle = dmgVig;
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }
}

// --- src\game.js ---
// Main game loop & state coordinator for Level 1 · Phase 1

class CobaltGame {
  constructor(canvas, uiCallbacks) {
    this.canvas = canvas;
    this.ui = uiCallbacks;

    this.sound = new SoundEngine();
    this.input = new InputManager();
    this.particles = new ParticleSystem();
    this.renderer = new GameRenderer(canvas);

    this.level = createLevel1Phase1();
    this.activeCheckpoint = this.level.checkpoints[0];
    this.player = new Player(this.level.spawn.x, this.level.spawn.y);
    this.player.resetAt(this.activeCheckpoint);

    this.particles.seedAmbientMotes(this.level.width, this.level.height, 165);

    this.started = false;
    this.showHitboxes = false;
    this.currentPhase = 1;
    this.cobalt = 0;
    this.totalCobalt = this._computeTotalCobalt();
    this.allOreToastShown = false;
    this.time = 0;
    this.hitstopTimer = 0;
    this.screenShake = 0;
    this.rafId = null;
    this.lastFrame = 0;

    this.camera = { x: 0, y: 0 };
    this._snapCamera();

    this.input.onAnyKey((code) => {
      if (!this.started && (code === "Enter" || code === "Space" || code === "KeyA" || code === "KeyD" || code === "ArrowRight" || code === "ArrowLeft")) {
        this.start();
        return;
      }
      if (code === "KeyM" && this.ui.onToggleAudioShortcut) {
        this.ui.onToggleAudioShortcut();
      }
      if (code === "KeyT" && this.ui.onToggleDebugShortcut) {
        this.ui.onToggleDebugShortcut();
      }
      if (code === "KeyH" && this.ui.onToggleHitboxShortcut) {
        this.ui.onToggleHitboxShortcut();
      }
    });

    this._handleResize = () => {
      this.renderer.resize(window.innerWidth, window.innerHeight);
      this._snapCamera();
    };
    window.addEventListener("resize", this._handleResize);
    this._handleResize();

    this._emitHud();
  }

  start() {
    this.sound.unlock();
    if (this.started) return;
    this.started = true;
    this.particles.spawnRing(this.activeCheckpoint.x, this.activeCheckpoint.y - 102, "#7ad3ff", 14, 108, 0.7);
    this.particles.spawnBurst(this.activeCheckpoint.x, this.activeCheckpoint.y - 102, 18, "#8be0ff", 150, 40);
    this.sound.playCheckpoint();
    if (this.ui.onStart) this.ui.onStart();
    if (this.ui.onToast) this.ui.onToast("CHECKPOINT CP-01 ACTIVE · MINE ENTRANCE", "info");
    this._emitHud();
  }

  run() {
    this.lastFrame = performance.now();
    const tick = (now) => {
      const rawDt = (now - this.lastFrame) / 1000;
      this.lastFrame = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      this.update(dt);
      this.render();
      this.input.endFrame();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  update(dt) {
    this.time += dt;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 2.8);
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    // Always animate dust motes, moving lifts & checkpoint ambience
    this._updateMovingPlatforms(dt);
    this.particles.update(dt, this.level.width, this.level.height);

    if (!this.started) {
      this._updateCamera(dt);
      return;
    }

    // Quick respawn shortcut
    if (this.input.respawnPressed && !this.player.dead) {
      this.respawnAtCheckpoint("REPOSITIONED AT CHECKPOINT");
    }

    // Update player physics & interactions
    this.player.update(dt, this.input, this.level, {
      onJump: (x, y) => {
        this.sound.playJump();
        this.particles.spawnDust(x, y, 7, "rgba(182, 200, 224, 0.55)", 95);
      },
      onLand: (x, y, intensity, surface) => {
        this.sound.playLand(intensity);
        const dustColor = surface === "wood"
          ? "rgba(166, 128, 92, 0.55)"
          : "rgba(162, 184, 210, 0.52)";
        this.particles.spawnDust(x, y, Math.round(5 + intensity * 6), dustColor, 120);
        if (intensity > 0.72) {
          this.screenShake = Math.max(this.screenShake, 0.35);
        }
      },
      onFootstep: (x, y, surface, sprinting) => {
        this.sound.playFootstep(surface, sprinting);
        if (sprinting) {
          this.particles.spawnDust(x, y, 2, "rgba(162, 184, 210, 0.4)", 55);
        }
      },
      onDamage: (dmg, hp) => this._onPlayerDamage(dmg, hp),
      onDefeat: () => this._onPlayerDefeat(),
      onRespawnReady: () => this.respawnAtCheckpoint("CHECKPOINT RESTORED · FULL VITALITY"),
    });

    // Check hazards
    if (!this.player.dead) {
      for (const h of this.level.hazards) {
        if (this.player.overlaps(h)) {
          this.player.applyDamage(h.damage, h.x + h.w * 0.5, {
            onDamage: (dmg, hp) => this._onPlayerDamage(dmg, hp),
            onDefeat: () => this._onPlayerDefeat(),
          });
        }
      }

      // Check vitality crystal pickups
      for (const p of this.level.pickups) {
        if (p.collected) continue;
        const dist = Math.hypot(this.player.centerX - p.x, this.player.centerY - p.baseY);
        if (dist < 30 && this.player.hp < this.player.maxHp) {
          const healed = this.player.heal(p.heal, {
            onHeal: (gained) => {
              p.collected = true;
              this.sound.playHeal();
              this.particles.spawnBurst(p.x, p.baseY, 16, "#3ee2a8", 145, 60);
              this.particles.spawnFloatingText(p.x, p.baseY - 14, `+${gained} HP`, "#7ef5ca");
              if (this.ui.onToast) this.ui.onToast(`VITALITY RESTORED +${gained}`, "heal");
              this._emitHud();
            },
          });
          if (healed) break;
        }
      }

      // Check collectible Cobalt Ores (update player resource counter!)
      if (this.level.cobaltOres) {
        for (const ore of this.level.cobaltOres) {
          if (ore.collected) continue;
          const radius = ore.value > 1 ? 36 : 30;
          const dist = Math.hypot(this.player.centerX - ore.x, this.player.centerY - ore.baseY);
          if (dist < radius) {
            this.collectOre(ore);
          }
        }
      }

      // Checkpoints: auto-activate when walking across OR manual re-sync with E
      for (const cp of this.level.checkpoints) {
        const dist = Math.hypot(this.player.centerX - cp.x, this.player.bottom - cp.y);
        if (!cp.active && dist < 56) {
          this.activateCheckpoint(cp);
        } else if (dist < 88 && this.input.interactPressed) {
          this.activateCheckpoint(cp);
        }
      }

      // Dynamic Phase 1 / Phase 2 / Phase 3 banner transition
      const p3x = this.level.phase3StartX || 4430;
      const p2x = this.level.phase2StartX || 2400;
      const nextPhase = this.player.centerX >= p3x ? 3 : this.player.centerX >= p2x ? 2 : 1;
      if (nextPhase !== this.currentPhase) {
        this.currentPhase = nextPhase;
        if (this.ui.onPhaseChange) this.ui.onPhaseChange(nextPhase);
        if (nextPhase === 2 && this.ui.onToast) {
          this.ui.onToast("PHASE 2 · DEEP GALLERY", "info");
        } else if (nextPhase === 3 && this.ui.onToast) {
          this.ui.onToast("PHASE 3 · COBALT VAULT", "info");
        }
      }
    }

    this._updateCamera(dt);
    this._emitHud();
  }

  activateCheckpoint(cp) {
    this.activeCheckpoint = cp;
    cp.active = true;
    this.player.heal(this.player.maxHp);
    this.sound.playCheckpoint();
    this.particles.spawnRing(cp.x, cp.y - 102, "#7ad3ff", 12, 112, 0.65);
    this.particles.spawnBurst(cp.x, cp.y - 102, 20, "#8be0ff", 160, 40);
    this.particles.spawnFloatingText(cp.x, cp.y - 135, "CHECKPOINT SAVED", "#8be0ff");
    if (this.ui.onToast) this.ui.onToast(`${cp.id} SYNCED · ${cp.label.toUpperCase()}`, "info");
    this._emitHud();
  }

  respawnAtCheckpoint(toastText = "CHECKPOINT RESTORED") {
    this.player.resetAt(this.activeCheckpoint);
    // Restore phase pickups on respawn so the player can test health again
    for (const p of this.level.pickups) {
      p.collected = false;
    }
    this.sound.playRespawn();
    this.particles.spawnRing(this.activeCheckpoint.x, this.activeCheckpoint.y - 36, "#7ad3ff", 10, 96, 0.55);
    this.particles.spawnBurst(this.activeCheckpoint.x, this.activeCheckpoint.y - 36, 18, "#8be0ff", 145, 30);
    if (this.ui.onRespawnOverlay) this.ui.onRespawnOverlay(false);
    if (this.ui.onToast) this.ui.onToast(toastText, "info");
    this._emitHud();
  }

  _updateMovingPlatforms(dt) {
    if (!this.level.movingPlatforms) return;
    for (const mp of this.level.movingPlatforms) {
      const prevX = mp.x;
      const prevY = mp.y;
      const t = 0.5 - 0.5 * Math.cos(this.time * mp.speed + mp.phase);
      mp.x = mp.startX + (mp.endX - mp.startX) * t;
      mp.y = mp.startY + (mp.endY - mp.startY) * t;
      mp.dx = mp.x - prevX;
      mp.dy = mp.y - prevY;
    }
  }

  toggleHitboxes() {
    this.showHitboxes = !this.showHitboxes;
    return this.showHitboxes;
  }

  goToPhase2() {
    this.sound.unlock();
    if (!this.started) this.start();
    const cp2 = this.level.checkpoints[1];
    if (!cp2) return;
    this.activateCheckpoint(cp2);
    this.player.resetAt(cp2);
    this.currentPhase = 2;
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(2);
    this._snapCamera();
    this._emitHud();
  }

  _computeTotalCobalt() {
    if (!this.level.cobaltOres) return 0;
    return this.level.cobaltOres.reduce((sum, o) => sum + o.value, 0);
  }

  collectOre(ore) {
    if (ore.collected) return false;
    ore.collected = true;
    const isRich = ore.value > 1;
    this.cobalt += ore.value;

    this.sound.playCobaltPickup(isRich);
    this.particles.spawnBurst(ore.x, ore.baseY, isRich ? 24 : 14, isRich ? "#b8f2ff" : "#5cc4ff", isRich ? 190 : 145, 55);
    this.particles.spawnRing(ore.x, ore.baseY, isRich ? "#9beeff" : "#3fa2ff", 8, isRich ? 72 : 48, 0.45);
    this.particles.spawnFloatingText(
      ore.x,
      ore.baseY - 16,
      `+${ore.value} COBALT`,
      isRich ? "#e2fbff" : "#8be0ff"
    );

    if (this.ui.onOreCollected) {
      this.ui.onOreCollected(this.cobalt, this.totalCobalt, ore.value);
    }

    if (this.cobalt >= this.totalCobalt && !this.allOreToastShown) {
      this.allOreToastShown = true;
      this.sound.playAllOreCollected();
      if (this.ui.onToast) this.ui.onToast(`ALL COBALT ORE COLLECTED (${this.cobalt}/${this.totalCobalt})!`, "heal");
    } else if (isRich && this.ui.onToast) {
      this.ui.onToast(`RICH COBALT CLUSTER +${ore.value}`, "info");
    }

    this._emitHud();
    return true;
  }

  goToPhase3() {
    this.sound.unlock();
    if (!this.started) this.start();
    const cp3 = this.level.checkpoints[2];
    if (!cp3) return;
    this.activateCheckpoint(cp3);
    this.player.resetAt(cp3);
    this.currentPhase = 3;
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(3);
    this._snapCamera();
    this._emitHud();
  }

  resetPhase() {
    this.level = createLevel1Phase1();
    this.activeCheckpoint = this.level.checkpoints[0];
    this.currentPhase = 1;
    this.cobalt = 0;
    this.totalCobalt = this._computeTotalCobalt();
    this.allOreToastShown = false;
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1);
    this.respawnAtCheckpoint("LEVEL RESET · CP-01 ACTIVE");
  }

  testDamage(amount = 25) {
    this.sound.unlock();
    if (!this.started) this.start();
    this.player.invulnTimer = 0;
    this.player.applyDamage(amount, this.player.centerX + 20, {
      onDamage: (dmg, hp) => this._onPlayerDamage(dmg, hp),
      onDefeat: () => this._onPlayerDefeat(),
    });
  }

  testHeal(amount = 25) {
    this.sound.unlock();
    if (!this.started) this.start();
    const healed = this.player.heal(amount, {
      onHeal: (gained) => {
        this.sound.playHeal();
        this.particles.spawnBurst(this.player.centerX, this.player.centerY, 14, "#3ee2a8", 130, 50);
        this.particles.spawnFloatingText(this.player.centerX, this.player.y - 10, `+${gained} HP`, "#7ef5ca");
        if (this.ui.onToast) this.ui.onToast(`VITALITY RESTORED +${gained}`, "heal");
        this._emitHud();
      },
    });
    if (!healed && this.ui.onToast) {
      this.ui.onToast("VITALITY ALREADY FULL", "info");
    }
  }

  _onPlayerDamage(dmg, hp) {
    this.sound.playHurt();
    this.hitstopTimer = 0.055;
    this.screenShake = Math.max(this.screenShake, 0.8);
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 14, "#ff5c72", 180, 260);
    this.particles.spawnFloatingText(this.player.centerX, this.player.y - 10, `-${dmg} HP`, "#ff8a99");
    if (hp > 0 && this.ui.onToast) {
      this.ui.onToast(`DAMAGE TAKEN -${dmg} HP`, "warn");
    }
    this._emitHud();
  }

  _onPlayerDefeat() {
    this.sound.playDefeat();
    this.screenShake = 1.0;
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 28, "#ff4860", 220, 180);
    this.particles.spawnRing(this.player.centerX, this.player.centerY, "#ff4860", 10, 90, 0.55);
    if (this.ui.onRespawnOverlay) {
      this.ui.onRespawnOverlay(true, `${this.activeCheckpoint.id} · ${this.activeCheckpoint.label}`);
    }
    this._emitHud();
  }

  _snapCamera() {
    const targetX = this.player.centerX + this.player.facing * CAMERA.LOOK_AHEAD_X - this.renderer.viewW * 0.5;
    const targetY = this.player.centerY - this.renderer.viewH * 0.58 - CAMERA.VERTICAL_OFFSET;
    this.camera.x = Math.max(0, Math.min(Math.max(0, this.level.width - this.renderer.viewW), targetX));
    this.camera.y = Math.max(0, Math.min(Math.max(0, WORLD.HEIGHT - this.renderer.viewH), targetY));
  }

  _updateCamera(dt) {
    const maxCamX = Math.max(0, this.level.width - this.renderer.viewW);
    const maxCamY = Math.max(0, WORLD.HEIGHT - this.renderer.viewH);

    const lookAhead = this.started ? this.player.facing * CAMERA.LOOK_AHEAD_X : 60;
    const targetX = Math.max(0, Math.min(maxCamX, this.player.centerX + lookAhead - this.renderer.viewW * 0.44));
    const targetY = Math.max(0, Math.min(maxCamY, this.player.centerY - this.renderer.viewH * 0.58 - CAMERA.VERTICAL_OFFSET));

    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * CAMERA.SMOOTH_X);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * CAMERA.SMOOTH_Y);
  }

  _emitHud() {
    if (!this.ui.onHudUpdate) return;
    const x = Math.round(this.player.centerX);
    const y = Math.round(this.player.bottom);
    const key = `${this.player.hp}|${this.activeCheckpoint.id}|${x}|${y}|${this.player.state}|${this.player.lastCollision}|${this.currentPhase}|${this.cobalt}`;
    if (this._lastHudKey === key) return;
    this._lastHudKey = key;
    this.ui.onHudUpdate({
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      checkpoint: this.activeCheckpoint,
      x,
      y,
      state: this.player.state,
      collision: this.player.lastCollision,
      phase: this.currentPhase,
      cobalt: this.cobalt,
      totalCobalt: this.totalCobalt,
    });
  }

  render() {
    this.renderer.render({
      level: this.level,
      player: this.player,
      particles: this.particles,
      camera: this.camera,
      time: this.time,
      screenShake: this.screenShake,
      activeCheckpoint: this.activeCheckpoint,
      showHitboxes: this.showHitboxes,
    });
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this._handleResize);
    this.input.destroy();
  }
}

// --- src\main.js ---
// Entry point binding DOM HUD overlays to CobaltGame

const canvas = document.getElementById("game-canvas");
const hud = document.getElementById("hud");
const controlsBar = document.getElementById("controls-bar");
const startOverlay = document.getElementById("start-overlay");
const respawnOverlay = document.getElementById("respawn-overlay");
const respawnSub = document.getElementById("respawn-sub");
const toastEl = document.getElementById("toast");

const hpText = document.getElementById("hp-text");
const hpBarFill = document.getElementById("hp-bar-fill");
const hpBarDamage = document.getElementById("hp-bar-damage");
const hpProgressbar = document.getElementById("hp-progressbar");
const hpPips = document.getElementById("hp-pips");
const cpLabel = document.getElementById("checkpoint-label");
const orePanel = document.getElementById("ore-panel");
const oreCount = document.getElementById("ore-count");
const oreBarFill = document.getElementById("ore-bar-fill");
const oreProgressbar = document.getElementById("ore-progressbar");
const stageKicker = document.getElementById("stage-kicker");
const stageTitle = document.getElementById("stage-title");
const debugPanel = document.getElementById("debug-panel");
const dbgMeta = document.getElementById("dbg-meta");
const btnHitboxes = document.getElementById("dbg-hitboxes");

const btnStart = document.getElementById("btn-start");
const btnAudio = document.getElementById("btn-audio");
const btnDebug = document.getElementById("btn-debug");
const btnRespawn = document.getElementById("btn-respawn");

// Build 5 discrete vitality pips (20 HP each)
const PIP_COUNT = 5;
const pipEls = [];
for (let i = 0; i < PIP_COUNT; i++) {
  const el = document.createElement("span");
  el.className = "health-pip filled";
  hpPips.appendChild(el);
  pipEls.push(el);
}

let toastTimer = null;
let orePopTimer = null;
function showToast(message, kind = "info") {
  toastEl.textContent = message;
  toastEl.className = "toast";
  if (kind === "warn") toastEl.classList.add("warn");
  if (kind === "heal") toastEl.classList.add("heal");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2100);
}

const game = new CobaltGame(canvas, {
  onStart: () => {
    startOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    controlsBar.classList.remove("hidden");
  },
  onToast: showToast,
  onRespawnOverlay: (visible, subtitle) => {
    if (visible) {
      respawnSub.textContent = subtitle || "CP-01 · Mine Entrance";
      respawnOverlay.classList.remove("hidden");
    } else {
      respawnOverlay.classList.add("hidden");
    }
  },
  onPhaseChange: (phase) => {
    if (phase === 3) {
      stageKicker.textContent = "LEVEL 1 · PHASE 3";
      stageTitle.textContent = "COBALT VEIN VAULT";
    } else if (phase === 2) {
      stageKicker.textContent = "LEVEL 1 · PHASE 2";
      stageTitle.textContent = "PLATFORMS & OBSTACLES";
    } else {
      stageKicker.textContent = "LEVEL 1 · PHASE 1";
      stageTitle.textContent = "THE COBALT ENTRANCE";
    }
  },
  onOreCollected: () => {
    orePanel.classList.remove("pop");
    // Trigger CSS pop bounce cleanly
    void orePanel.offsetWidth;
    orePanel.classList.add("pop");
    clearTimeout(orePopTimer);
    orePopTimer = setTimeout(() => orePanel.classList.remove("pop"), 220);
  },
  onHudUpdate: ({ hp, maxHp, checkpoint, x, y, state, collision, cobalt, totalCobalt }) => {
    const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    hpText.textContent = `${hp} / ${maxHp}`;
    hpBarFill.style.width = `${pct}%`;
    hpBarDamage.style.width = `${pct}%`;
    hpProgressbar.setAttribute("aria-valuenow", String(hp));

    hpBarFill.classList.toggle("low", pct <= 30);
    hpBarFill.classList.toggle("mid", pct > 30 && pct <= 60);

    const filledCount = Math.ceil((hp / maxHp) * PIP_COUNT);
    pipEls.forEach((pip, idx) => {
      pip.classList.toggle("filled", idx < filledCount);
      pip.classList.toggle("low", idx < filledCount && pct <= 30);
    });

    if (checkpoint) {
      cpLabel.textContent = `${checkpoint.id} · ${checkpoint.label.toUpperCase()} ACTIVE`;
    }
    const total = totalCobalt || 30;
    const current = cobalt || 0;
    const orePct = Math.max(0, Math.min(100, (current / total) * 100));
    oreCount.textContent = `${current} / ${total}`;
    oreBarFill.style.width = `${orePct}%`;
    oreProgressbar.setAttribute("aria-valuemax", String(total));
    oreProgressbar.setAttribute("aria-valuenow", String(current));
    orePanel.classList.toggle("complete", current >= total && total > 0);

    dbgMeta.textContent = `POS ${x}, ${y} · ${state} · COL ${collision || "none"} · ORE ${current}/${total}`;
  },
  onToggleAudioShortcut: () => toggleAudio(),
  onToggleDebugShortcut: () => toggleDebug(),
  onToggleHitboxShortcut: () => toggleHitboxes(),
});

function toggleHitboxes() {
  const on = game.toggleHitboxes();
  btnHitboxes.textContent = on ? "HITBOXES: ON" : "HITBOXES: OFF";
  btnHitboxes.classList.toggle("active", on);
}

function toggleAudio() {
  game.sound.unlock();
  const muted = game.sound.toggleMute();
  btnAudio.textContent = muted ? "SFX OFF" : "SFX ON";
  btnAudio.classList.toggle("active", muted);
}

function toggleDebug() {
  const hidden = debugPanel.classList.toggle("hidden");
  btnDebug.classList.toggle("active", !hidden);
}

btnStart.addEventListener("click", () => game.start());
btnAudio.addEventListener("click", toggleAudio);
btnDebug.addEventListener("click", toggleDebug);
btnRespawn.addEventListener("click", () => {
  game.sound.unlock();
  game.respawnAtCheckpoint("RETURNED TO CHECKPOINT");
});

document.getElementById("dbg-dmg-25").addEventListener("click", () => game.testDamage(25));
document.getElementById("dbg-heal-25").addEventListener("click", () => game.testHeal(25));
document.getElementById("dbg-kill").addEventListener("click", () => game.testDamage(100));
document.getElementById("dbg-reset").addEventListener("click", () => game.resetPhase());
document.getElementById("dbg-p2").addEventListener("click", () => game.goToPhase2());
document.getElementById("dbg-p3").addEventListener("click", () => game.goToPhase3());
btnHitboxes.addEventListener("click", toggleHitboxes);

// Start the live animation loop immediately so the mine entrance glows behind the overlay
game.run();

