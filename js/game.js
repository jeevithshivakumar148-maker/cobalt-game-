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
    this.targetCobalt = this.level.targetCobalt || 15;
    this.objectiveComplete = false;
    this.levelCompleted = false;
    this.level2Unlocked = this._loadLevel2Unlock();
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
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

    if (!this.started || this.levelCompleted) {
      this._updateCamera(dt);
      return;
    }

    this.runElapsed += dt;
    if (this._exitLockToastCooldown > 0) {
      this._exitLockToastCooldown = Math.max(0, this._exitLockToastCooldown - dt);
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

      // Extraction exit checkpoint check (requires cobalt >= targetCobalt)
      const gate = this.level.exitGate;
      if (gate) {
        const nearExit =
          this.player.x + this.player.w >= gate.x - 18 &&
          this.player.x <= gate.x + gate.w + 18 &&
          this.player.bottom >= gate.y;
        if (nearExit) {
          if (this.objectiveComplete) {
            this.completeLevel1();
            return;
          } else if (this._exitLockToastCooldown <= 0) {
            const need = Math.max(1, this.targetCobalt - this.cobalt);
            this.sound.playExitLocked();
            this._exitLockToastCooldown = 2.4;
            if (this.ui.onToast) {
              this.ui.onToast(`EXIT LOCKED · COLLECT ${need} MORE COBALT`, "warn");
            }
          }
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

    if (this.cobalt >= this.targetCobalt && !this.objectiveComplete) {
      this.objectiveComplete = true;
      this.sound.playObjectiveComplete();
      this.particles.spawnRing(this.player.centerX, this.player.centerY, "#3ee2a8", 12, 118, 0.72);
      this.particles.spawnBurst(this.player.centerX, this.player.centerY, 24, "#3ee2a8", 180, 35);
      if (this.ui.onToast) {
        this.ui.onToast("OBJECTIVE COMPLETE · EXIT GATE UNLOCKED!", "heal");
      }
    }

    if (this.cobalt >= this.totalCobalt && !this.allOreToastShown) {
      this.allOreToastShown = true;
      this.sound.playAllOreCollected();
      if (this.ui.onToast) this.ui.onToast(`ALL COBALT ORE COLLECTED (${this.cobalt}/${this.totalCobalt})!`, "heal");
    } else if (isRich && this.ui.onToast && this.cobalt !== this.targetCobalt) {
      this.ui.onToast(`RICH COBALT CLUSTER +${ore.value}`, "info");
    }

    this._emitHud();
    return true;
  }

  _loadLevel2Unlock() {
    try {
      return typeof localStorage !== "undefined" && localStorage.getItem("cobalt_level2_unlocked") === "true";
    } catch {
      return false;
    }
  }

  _saveLevel2Unlock() {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("cobalt_level2_unlocked", "true");
      }
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  completeLevel1() {
    if (this.levelCompleted) return;
    this.levelCompleted = true;
    this.level2Unlocked = true;
    this._saveLevel2Unlock();

    this.player.vx = 0;
    this.player.vy = 0;
    this.sound.playLevelComplete();
    this.particles.spawnRing(this.player.centerX, this.player.centerY, "#3ee2a8", 14, 150, 0.8);
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 34, "#8be0ff", 240, 120);
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 24, "#3ee2a8", 200, 90);

    if (this.ui.onLevelComplete) {
      this.ui.onLevelComplete({
        cobalt: this.cobalt,
        totalCobalt: this.totalCobalt,
        targetCobalt: this.targetCobalt,
        elapsed: this.runElapsed,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        allOre: this.cobalt >= this.totalCobalt,
        level2Unlocked: true,
      });
    }
    this._emitHud();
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
    this.targetCobalt = this.level.targetCobalt || 15;
    this.objectiveComplete = false;
    this.levelCompleted = false;
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
    this.allOreToastShown = false;
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1);
    if (this.ui.onLevelReset) this.ui.onLevelReset();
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
    const key = `${this.player.hp}|${this.activeCheckpoint.id}|${x}|${y}|${this.player.state}|${this.player.lastCollision}|${this.currentPhase}|${this.cobalt}|${this.objectiveComplete}`;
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
      targetCobalt: this.targetCobalt,
      objectiveComplete: this.objectiveComplete,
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
      objectiveComplete: this.objectiveComplete,
      cobalt: this.cobalt,
      targetCobalt: this.targetCobalt,
    });
  }

  destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this._handleResize);
    this.input.destroy();
  }
}
