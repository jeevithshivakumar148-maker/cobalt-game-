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
    this.maxUnlockedLevel = this._loadMaxUnlockedLevel();
    this.level2Unlocked = this.maxUnlockedLevel >= 2;
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
    this.allOreToastShown = false;
    this.challengeTimer = 75;
    this.challengeMistakes = 0;
    this.calibrationComplete = false;
    this.tremorCooldown = 10;
    this.tremorActive = 0;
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

    // Always animate dust motes, moving lifts, barometric chamber systems & ambience
    this._updateMovingPlatforms(dt);
    this._updateChamberSystems(dt);
    this.particles.update(dt, this.level.width, this.level.height);

    if (!this.started || this.levelCompleted) {
      this._updateCamera(dt);
      return;
    }

    this.runElapsed += dt;
    if (this.level.levelNumber === 5) {
      const tubesOk = this.level.barometricTubes && this.level.barometricTubes.every((t) => t.activated);
      const hypsOk = this.level.hypsometerArrays && this.level.hypsometerArrays.every((h) => h.activated);
      const chutes = this.level.outputChutes || [];
      const chutesBalanced =
        chutes.length >= 2 &&
        chutes[0].deposited >= 1 &&
        chutes[1].deposited >= 1 &&
        Math.abs(chutes[0].deposited - chutes[1].deposited) <= 2;

      // Combined magnetic ore tremors inside Level 5
      if (!this.levelCompleted) {
        if (this.tremorActive > 0) {
          this.tremorActive = Math.max(0, this.tremorActive - dt);
          this.screenShake = Math.max(this.screenShake, 0.4);
          const dir = 1130 >= this.player.centerX ? 1 : -1;
          this.player.x += dir * 64 * dt;
        } else {
          this.tremorCooldown -= dt;
          if (this.tremorCooldown <= 0) {
            this.tremorCooldown = 11;
            this.tremorActive = 2.0;
            this.sound.playDrillStart();
            if (this.ui.onPhaseChange) this.ui.onPhaseChange(3, 5);
            if (this.ui.onToast) {
              this.ui.onToast("CORE MAGNETIC TREMOR · STABILIZE ALL SYSTEMS!", "warn");
            }
          }
        }
      }

      if (tubesOk && hypsOk && chutesBalanced && !this.objectiveComplete) {
        this.objectiveComplete = true;
        this.sound.playLevelComplete();
        if (this.ui.onPhaseChange) this.ui.onPhaseChange(3, 5);
        if (this.ui.onToast) {
          this.ui.onToast("CORE CHALLENGE COMPLETE · EXIT UNLOCKED!", "heal");
        }
      }
    }

    if (this.level.levelNumber === 4 && !this.levelCompleted) {
      if (this.tremorActive > 0) {
        this.tremorActive = Math.max(0, this.tremorActive - dt);
        this.screenShake = Math.max(this.screenShake, 0.35);
        // Magnetic pull gently toward the central extractor dais (x = 960)
        const dir = 960 >= this.player.centerX ? 1 : -1;
        this.player.x += dir * 68 * dt;
        if (Math.random() < 0.35) {
          this.particles.spawnDust(this.player.centerX, 120, 1, "rgba(139, 224, 255, 0.55)", 140);
        }
      } else {
        this.tremorCooldown -= dt;
        if (this.tremorCooldown <= 0) {
          const totalDep = this.level.outputChutes
            ? this.level.outputChutes.reduce((s, c) => s + c.deposited, 0)
            : 0;
          // Tremors accelerate as output pressure increases (12s down to 5s)
          this.tremorCooldown = Math.max(5, 12 - totalDep * 0.65);
          this.tremorActive = 2.2;
          this.sound.playDrillStart();
          this.screenShake = Math.max(this.screenShake, 0.85);
          if (this.ui.onPhaseChange) this.ui.onPhaseChange(3, 4);
          if (this.ui.onToast) {
            this.ui.onToast("MAGNETIC ORE TREMOR · HOLD POSITION!", "warn");
          }
        }
      }
    }
    if (this.level.levelNumber === 2 && !this.calibrationComplete && this.level.calibrationChallenge) {
      this.challengeTimer = Math.max(0, this.challengeTimer - dt);
      if (this.challengeTimer === 0 && !this.player.dead) {
        this.player.applyDamage(20, this.player.centerX, {
          onDamage: (dmg, hp) => this._onPlayerDamage(dmg, hp),
          onDefeat: () => this._onPlayerDefeat(),
        });
        this.challengeTimer = this.level.calibrationChallenge.timeLimit;
        if (this.ui.onToast) {
          this.ui.onToast("PRESSURE SURGE · TIMER RESET!", "warn");
        }
      }
    }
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

      // Interactive competing output chutes (Level 4 Phase 1)
      if (this.level.outputChutes && this.input.interactPressed) {
        for (const chute of this.level.outputChutes) {
          const dist = Math.hypot(this.player.centerX - chute.x, this.player.bottom - chute.y);
          if (dist < 90) {
            if (this.cobalt > 0 && chute.deposited < chute.capacity) {
              this.cobalt -= 1;
              chute.deposited += 1;
              this.sound.playCobaltPickup(true);
              this.particles.spawnBurst(chute.x, chute.y - 84, 14, chute.glow, 150, 50);
              this.particles.spawnFloatingText(chute.x, chute.y - 135, `+1 → ${chute.short}`, chute.glow);
              if (this.ui.onToast) {
                this.ui.onToast(`${chute.label}: ${chute.deposited}/${chute.capacity}`, "info");
              }
              // Phase 4: Check balance & completion between Chute A and Chute B
              const [ca, cb] = this.level.outputChutes;
              const diff = Math.abs(ca.deposited - cb.deposited);
              if (diff > 2) {
                this.screenShake = Math.max(this.screenShake, 0.45);
                this.sound.playExitLocked();
                if (this.ui.onToast) {
                  this.ui.onToast(`IMBALANCE (${ca.deposited} vs ${cb.deposited}) · KEEP WITHIN 2!`, "warn");
                }
              } else if (ca.deposited >= 5 && cb.deposited >= 5 && !this.objectiveComplete) {
                this.objectiveComplete = true;
                this.levelCompleted = true;
                this.sound.playLevelComplete();
                this.particles.spawnBurst(this.player.centerX, this.player.centerY, 32, "#3ee2a8", 220, 80);
                if (this.ui.onPhaseChange) this.ui.onPhaseChange(4, 4);
                if (this.ui.onToast) {
                  this.ui.onToast("BALANCED SUPPLY ACHIEVED · LEVEL 4 COMPLETE!", "heal");
                }
              }
              this._emitHud();
            } else if (this.cobalt <= 0 && this.ui.onToast) {
              this.sound.playExitLocked();
              this.ui.onToast("NO COBALT · COLLECT OR EXTRACT ORE FIRST", "warn");
            }
            break;
          }
        }
      }

      // Interactive cobalt-alloy hypsometer arrays (Level 3 Phase 3)
      if (this.level.hypsometerArrays && this.input.interactPressed) {
        for (const ha of this.level.hypsometerArrays) {
          const dist = Math.hypot(this.player.centerX - ha.x, this.player.bottom - ha.y);
          if (dist < 76) {
            ha.activated = true;
            this.sound.playConsoleBeep();
            this.particles.spawnRing(ha.x, ha.y - 48, "#3ee2a8", 10, 74, 0.55);
            this.particles.spawnFloatingText(ha.x, ha.y - 102, `${ha.elevation}m DEPTH`, "#96ffda");
            const count = this.level.hypsometerArrays.filter((h) => h.activated).length;
            const total = this.level.hypsometerArrays.length;
            if (this.ui.onToast) {
              this.ui.onToast(`${ha.label} ACTIVE · ELEVATION ${ha.elevation}m (${count}/${total})`, "heal");
            }
            if (this.ui.onPhaseChange && this.level.levelNumber === 3) {
              this.ui.onPhaseChange(count >= total ? 4 : 3, 3);
            }
            if (count >= total && !this.objectiveComplete) {
              this.objectiveComplete = true;
              this.sound.playObjectiveComplete();
              if (this.ui.onToast) {
                this.ui.onToast("ALL 4/4 HYPSOMETERS ONLINE · EXIT UNLOCKED!", "heal");
              }
            }
            this._emitHud();
            break;
          }
        }
      }

      // Interactive barometric tubes (Level 2 Phase 2)
      if (this.level.barometricTubes && this.input.interactPressed) {
        for (const tube of this.level.barometricTubes) {
          const dist = Math.hypot(this.player.centerX - tube.x, this.player.bottom - tube.bottomY);
          if (dist < 74) {
            this.activateBarometricTube(tube);
            break;
          }
        }
      }

      // Interactive mining equipment (Level 2 Phase 1)
      if (this.level.equipment && this.input.interactPressed) {
        for (const eq of this.level.equipment) {
          const dist = Math.hypot(this.player.centerX - eq.x, this.player.bottom - eq.y);
          if (dist < 76) {
            this.interactWithEquipment(eq);
            break;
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

      // Extraction exit checkpoint check (Level 1 only; Level 2 exit awaits Phase 2)
      const gate = this.level.exitGate;
      if (gate && this.level.levelNumber !== 2) {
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
      } else if (gate && this.level.levelNumber === 3) {
        const nearExit =
          this.player.x + this.player.w >= gate.x - 18 &&
          this.player.x <= gate.x + gate.w + 18 &&
          this.player.bottom >= gate.y;
        if (nearExit) {
          if (this.objectiveComplete && !this.levelCompleted) {
            this.levelCompleted = true;
            this.sound.playLevelComplete();
            this.particles.spawnBurst(this.player.centerX, this.player.centerY, 32, "#3ee2a8", 220, 90);
            if (this.ui.onPhaseChange) this.ui.onPhaseChange(4, 3);
            if (this.ui.onToast) {
              this.ui.onToast("LEVEL 3 COMPLETE · VERTICAL SHAFT MASTERED!", "heal");
            }
          } else if (this._exitLockToastCooldown <= 0) {
            const left = this.level.hypsometerArrays
              ? this.level.hypsometerArrays.filter((h) => !h.activated).length
              : 0;
            this.sound.playExitLocked();
            this._exitLockToastCooldown = 2.4;
            if (this.ui.onToast) {
              this.ui.onToast(`EXIT LOCKED · ACTIVATE ${left} MORE HYPSOMETER${left === 1 ? "" : "S"}`, "warn");
            }
          }
        }
      } else if (gate && this.level.levelNumber === 2) {
        const nearExit =
          this.player.x + this.player.w >= gate.x - 18 &&
          this.player.x <= gate.x + gate.w + 18 &&
          this.player.bottom >= gate.y;
        if (nearExit && this._exitLockToastCooldown <= 0) {
          this._exitLockToastCooldown = 2.4;
          if (this.ui.onToast) {
            this.ui.onToast("LEVEL 2 · PHASE 2 AIRLOCK SEALED", "info");
          }
        }
      }

      // Dynamic phase banner transition (Level 1 & Level 3 elevation zones)
      if (this.level.levelNumber === 3) {
        const tier = this.player.bottom >= 1650 ? 3 : this.player.bottom >= 880 ? 2 : 1;
        if (tier !== this.currentPhase) {
          this.currentPhase = tier;
          if (this.ui.onPhaseChange) this.ui.onPhaseChange(tier, 3);
          if (this.ui.onToast) {
            const names = { 1: "UPPER SHAFT RIM", 2: "VERTICAL ELEVATION TIER 2", 3: "DEEP ABYSS FLOOR" };
            this.ui.onToast(`LEVEL 3 · ${names[tier]}`, "info");
          }
        }
      } else if (this.level.levelNumber === 1 || !this.level.levelNumber) {
        const p3x = this.level.phase3StartX || 4430;
        const p2x = this.level.phase2StartX || 2400;
        const nextPhase = this.player.centerX >= p3x ? 3 : this.player.centerX >= p2x ? 2 : 1;
        if (nextPhase !== this.currentPhase) {
          this.currentPhase = nextPhase;
          if (this.ui.onPhaseChange) this.ui.onPhaseChange(nextPhase, 1);
          if (nextPhase === 2 && this.ui.onToast) {
            this.ui.onToast("PHASE 2 · DEEP GALLERY", "info");
          } else if (nextPhase === 3 && this.ui.onToast) {
            this.ui.onToast("PHASE 3 · COBALT VAULT", "info");
          }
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
    let sum = 0;
    if (this.level.cobaltOres) {
      sum += this.level.cobaltOres.reduce((s, o) => s + o.value, 0);
    }
    if (this.level.equipment) {
      for (const eq of this.level.equipment) {
        if (!eq.oreReward) continue;
        sum += eq.maxUses ? eq.maxUses * eq.oreReward : eq.oreReward;
      }
    }
    return sum;
  }

  activateBarometricTube(tube) {
    if (!tube) return false;
    if (tube.activated) {
      if (this.ui.onToast) {
        this.ui.onToast(`${tube.label} ALREADY ONLINE · ${tube.pressure.toFixed(2)} BAR`, "info");
      }
      return false;
    }

    // Enforce target pressure range before activation
    const minT = tube.minTarget !== undefined ? tube.minTarget : 0.55;
    const maxT = tube.maxTarget !== undefined ? tube.maxTarget : 0.78;
    if (tube.pressure < minT || tube.pressure > maxT) {
      const dir = tube.pressure < minT ? "LOW · USE DRILL/CONSOLE" : "HIGH · USE VALVE/CONSOLE";
      this.sound.playExitLocked();
      this.screenShake = Math.max(this.screenShake, 0.25);
      this.challengeMistakes += 1;
      const maxMistakes = (this.level.calibrationChallenge && this.level.calibrationChallenge.mistakesAllowed) || 3;
      this.particles.spawnFloatingText(
        tube.x,
        tube.bottomY - 128,
        `${tube.pressure.toFixed(2)} BAR OUT OF RANGE`,
        "#ff9e8f"
      );
      if (this.challengeMistakes >= maxMistakes) {
        this.challengeMistakes = 0;
        this.player.applyDamage(15, tube.x, {
          onDamage: (dmg, hp) => this._onPlayerDamage(dmg, hp),
          onDefeat: () => this._onPlayerDefeat(),
        });
        if (this.ui.onToast) {
          this.ui.onToast("CALIBRATION FAULT · -15 HP SURGE!", "warn");
        }
      } else if (this.ui.onToast) {
        this.ui.onToast(
          `${tube.label} ${dir} (${this.challengeMistakes}/${maxMistakes} faults)`,
          "warn"
        );
      }
      this._emitHud();
      return false;
    }

    tube.activated = true;
    tube.ventTimer = 1.1;
    const total = this.level.barometricTubes.length;
    const activeCount = this.level.barometricTubes.filter((t) => t.activated).length;
    const allDone = activeCount >= total;

    if (this.level.levelNumber === 2) {
      this.currentPhase = allDone ? 4 : activeCount >= 1 ? 3 : 2;
      if (this.ui.onPhaseChange) this.ui.onPhaseChange(this.currentPhase, 2);
    }

    if (allDone && !this.calibrationComplete) {
      this.calibrationComplete = true;
      this.sound.playLevelComplete();
    } else {
      this.sound.playTubeActivate(allDone);
    }
    this.particles.spawnRing(tube.x, tube.bottomY - 96, "#3ee2a8", 12, 84, 0.58);
    this.particles.spawnBurst(tube.x, tube.bottomY - 96, 18, "#8be0ff", 155, 45);
    this.particles.spawnFloatingText(tube.x, tube.bottomY - 128, `${tube.label} ONLINE`, "#96ffda");

    if (this.ui.onTubeActivated) {
      this.ui.onTubeActivated(tube, activeCount, total);
    }
    if (this.ui.onToast) {
      if (allDone) {
        this.ui.onToast(`ALL ${total}/${total} BAROMETRIC TUBES ONLINE!`, "heal");
      } else {
        this.ui.onToast(`${tube.label} ACTIVATED (${activeCount}/${total})`, "info");
      }
    }

    this._emitHud();
    return true;
  }

  _updateChamberSystems(dt) {
    // Animate barometric tube fluid pressure smoothing + high-pressure steam wisps
    if (this.level.barometricTubes) {
      for (const tube of this.level.barometricTubes) {
        tube.pressure += (tube.targetPressure - tube.pressure) * Math.min(1, dt * 2.4);
        if (tube.pressure > 0.8 || tube.ventTimer > 0) {
          tube.ventTimer = Math.max(0, tube.ventTimer - dt);
          if (Math.random() < (tube.ventTimer > 0 ? 0.45 : 0.08)) {
            this.particles.spawnDust(tube.x, tube.topY + 46, 1, "rgba(218, 236, 255, 0.36)", 44);
          }
        }
      }
    }

    // Animate interactive mining equipment
    if (this.level.equipment) {
      for (const eq of this.level.equipment) {
        if (eq.cooldown > 0) eq.cooldown = Math.max(0, eq.cooldown - dt);
        if (eq.type === "valve" && eq.venting) {
          eq.wheelAngle = (eq.wheelAngle || 0) + dt * 2.2;
          if (Math.random() < 0.25) {
            this.particles.spawnDust(eq.x, eq.y - 76, 1, "rgba(220, 240, 255, 0.42)", 65);
          }
        }
        if (eq.timer > 0) {
          eq.timer = Math.max(0, eq.timer - dt);
          if (eq.type === "drill") {
            if (Math.random() < 0.5) {
              this.particles.spawnDust(eq.x, eq.y - 12, 1, "rgba(139, 224, 255, 0.65)", 110);
            }
          } else if (eq.type === "crusher") {
            // Fast slam down, slow return up
            const p = eq.timer;
            eq.pistonOffset = p > 0.45 ? 30 : (p / 0.45) * 30;
          }
          if (eq.timer === 0) {
            eq.active = false;
            eq.pistonOffset = 0;
          }
        }
      }
    }
  }

  _adjustLinkedTubes(ids, delta, absolute = null) {
    if (!this.level.barometricTubes || !ids) return;
    for (const tube of this.level.barometricTubes) {
      if (!ids.includes(tube.id)) continue;
      if (absolute !== null) {
        tube.targetPressure = absolute;
      } else {
        tube.targetPressure = Math.max(0.18, Math.min(0.95, tube.targetPressure + delta));
      }
      if (delta < 0) tube.ventTimer = 1.4;
    }
  }

  _awardEquipmentOre(eq, amount, label) {
    this.cobalt += amount;
    this.sound.playCobaltPickup(amount > 1);
    this.particles.spawnBurst(eq.x, eq.y - eq.h * 0.55, 16, "#8be0ff", 160, 70);
    this.particles.spawnFloatingText(eq.x, eq.y - eq.h - 18, `+${amount} COBALT`, "#b8f2ff");
    if (this.ui.onOreCollected) this.ui.onOreCollected(this.cobalt, this.totalCobalt, amount);
    if (this.ui.onToast) this.ui.onToast(`${label} · +${amount} COBALT`, "info");
    if (this.cobalt >= this.targetCobalt && !this.objectiveComplete) {
      this.objectiveComplete = true;
      this.sound.playObjectiveComplete();
    }
    this._emitHud();
  }

  interactWithEquipment(eq) {
    if (!eq || eq.cooldown > 0) return false;

    if (eq.type === "drill") {
      if (eq.uses >= eq.maxUses) {
        if (this.ui.onToast) this.ui.onToast("DRILL SEAM DEPLETED", "warn");
        return false;
      }
      eq.uses += 1;
      eq.active = true;
      eq.timer = 0.75;
      eq.cooldown = 0.85;
      this.screenShake = Math.max(this.screenShake, 0.45);
      this.sound.playDrillStart();
      this._adjustLinkedTubes(eq.linkedTubes, 0.14);
      this._awardEquipmentOre(eq, eq.oreReward || 1, "CORE DRILL EXTRACTED");
      return true;
    }

    if (eq.type === "valve") {
      eq.venting = !eq.venting;
      eq.cooldown = 0.45;
      eq.wheelAngle = (eq.wheelAngle || 0) + 1.1;
      this.sound.playValveHiss();
      this.particles.spawnBurst(eq.x, eq.y - 78, 16, "rgba(218, 240, 255, 0.72)", 150, -60);
      this._adjustLinkedTubes(eq.linkedTubes, eq.venting ? -0.24 : 0.18);
      if (this.ui.onToast) {
        this.ui.onToast(eq.venting ? `${eq.label} OPEN · PRESSURE VENTING` : `${eq.label} SEALED`, "info");
      }
      return true;
    }

    if (eq.type === "crusher") {
      if (eq.uses >= eq.maxUses) {
        if (this.ui.onToast) this.ui.onToast("CRUSHER HOPPER EMPTY", "warn");
        return false;
      }
      eq.uses += 1;
      eq.active = true;
      eq.timer = 0.68;
      eq.cooldown = 0.78;
      eq.pistonOffset = 30;
      this.screenShake = Math.max(this.screenShake, 0.65);
      this.sound.playCrusherThud();
      this.particles.spawnDust(eq.x, eq.y - 26, 12, "rgba(182, 206, 232, 0.65)", 140);
      this._adjustLinkedTubes(eq.linkedTubes, 0.1);
      this._awardEquipmentOre(eq, eq.oreReward || 1, "ORE CRUSHED");
      return true;
    }

    if (eq.type === "console") {
      eq.cooldown = 0.65;
      const firstTime = !eq.equalized;
      eq.equalized = true;
      this.sound.playConsoleBeep();
      this._adjustLinkedTubes(eq.linkedTubes, 0, 0.62);
      if (this.level.equipment) {
        for (const other of this.level.equipment) {
          if (other.type === "valve") other.venting = false;
        }
      }
      this.particles.spawnRing(eq.x, eq.y - 62, "#3ee2a8", 10, 96, 0.58);
      if (firstTime) {
        this._awardEquipmentOre(eq, eq.oreReward || 2, "CHAMBER EQUALIZED (0.62 BAR)");
      } else if (this.ui.onToast) {
        this.ui.onToast("ALL BAROMETRIC TUBES EQUALIZED · 0.62 BAR", "heal");
      }
      return true;
    }

    return false;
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

  _loadMaxUnlockedLevel() {
    try {
      if (typeof localStorage === "undefined") return 1;
      const saved = parseInt(localStorage.getItem("cobalt_max_unlocked_level") || "1", 10);
      if (Number.isFinite(saved) && saved >= 1) return Math.min(5, saved);
      return localStorage.getItem("cobalt_level2_unlocked") === "true" ? 2 : 1;
    } catch {
      return 1;
    }
  }

  _unlockNextLevel(currentLevel) {
    const next = Math.min(5, (currentLevel || 1) + 1);
    if (next > this.maxUnlockedLevel) {
      this.maxUnlockedLevel = next;
    }
    this.level2Unlocked = this.maxUnlockedLevel >= 2;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("cobalt_max_unlocked_level", String(this.maxUnlockedLevel));
        if (this.level2Unlocked) localStorage.setItem("cobalt_level2_unlocked", "true");
      }
    } catch {
      // Ignore storage errors
    }
  }

  _loadLevel2Unlock() {
    return this._loadMaxUnlockedLevel() >= 2;
  }

  _saveLevel2Unlock() {
    this._unlockNextLevel(1);
  }

  completeCurrentLevel(levelNum = this.level.levelNumber || 1) {
    if (this.levelCompleted) return;
    this.levelCompleted = true;
    const isFinal = levelNum >= 5;
    if (!isFinal) {
      this._unlockNextLevel(levelNum);
    }

    this.player.vx = 0;
    this.player.vy = 0;
    this.sound.playLevelComplete();
    this.particles.spawnRing(this.player.centerX, this.player.centerY, "#3ee2a8", 14, 150, 0.8);
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 36, "#8be0ff", 240, 120);
    this.particles.spawnBurst(this.player.centerX, this.player.centerY, 26, "#3ee2a8", 200, 90);

    if (this.ui.onLevelComplete) {
      this.ui.onLevelComplete({
        levelNumber: levelNum,
        isFinal,
        nextLevel: isFinal ? null : levelNum + 1,
        cobalt: this.cobalt,
        totalCobalt: this.totalCobalt,
        targetCobalt: this.targetCobalt,
        elapsed: this.runElapsed,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        allOre: this.cobalt >= this.totalCobalt,
        level2Unlocked: this.maxUnlockedLevel >= 2,
      });
    }
    this._emitHud();
  }

  completeLevel1() {
    this.completeCurrentLevel(1);
  }

  loadLevel(levelNum) {
    if (levelNum === 2) return this.loadLevel2();
    if (levelNum === 3) return this.loadLevel3();
    if (levelNum === 4) return this.loadLevel4();
    if (levelNum === 5) return this.loadLevel5();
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
    this.calibrationComplete = false;
    this.particles.seedAmbientMotes(this.level.width, this.level.height, 165);
    this.player.resetAt(this.activeCheckpoint);
    this._snapCamera();
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, 1);
    if (this.ui.onToast) this.ui.onToast("LEVEL 1 · PHASE 1 — THE COBALT ENTRANCE", "info");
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

  loadLevel2() {
    this.sound.unlock();
    if (!this.started) this.start();
    this.level = createLevel2Phase1();
    this.activeCheckpoint = this.level.checkpoints[0];
    this.currentPhase = 1;
    this.cobalt = 0;
    this.totalCobalt = this._computeTotalCobalt();
    this.targetCobalt = this.level.targetCobalt || 10;
    this.objectiveComplete = false;
    this.levelCompleted = false;
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
    this.allOreToastShown = false;
    this.challengeTimer = (this.level.calibrationChallenge && this.level.calibrationChallenge.timeLimit) || 75;
    this.challengeMistakes = 0;
    this.calibrationComplete = false;
    this.particles.seedAmbientMotes(this.level.width, this.level.height, 96);
    this.player.resetAt(this.activeCheckpoint);
    this._snapCamera();
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, 2);
    if (this.ui.onToast) this.ui.onToast("LEVEL 2 · PHASE 1 — BAROMETRIC CHAMBER", "info");
    this.sound.playCheckpoint();
    this._emitHud();
  }

  loadLevel3() {
    this.sound.unlock();
    if (!this.started) this.start();
    this.level = createLevel3Phase1();
    this.activeCheckpoint = this.level.checkpoints[0];
    this.currentPhase = 1;
    this.cobalt = 0;
    this.totalCobalt = this._computeTotalCobalt();
    this.targetCobalt = this.level.targetCobalt || 12;
    this.objectiveComplete = false;
    this.levelCompleted = false;
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
    this.allOreToastShown = false;
    this.calibrationComplete = false;
    this.particles.seedAmbientMotes(this.level.width, this.level.height, 140);
    this.player.resetAt(this.activeCheckpoint);
    this._snapCamera();
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, 3);
    if (this.ui.onToast) this.ui.onToast("LEVEL 3 · PHASE 1 — DEEP VERTICAL SHAFT", "info");
    this.sound.playCheckpoint();
    this._emitHud();
  }

  loadLevel4() {
    this.sound.unlock();
    if (!this.started) this.start();
    this.level = createLevel4Phase1();
    this.activeCheckpoint = this.level.checkpoints[0];
    this.currentPhase = 1;
    this.cobalt = 0;
    this.totalCobalt = this._computeTotalCobalt();
    this.targetCobalt = this.level.targetCobalt || 10;
    this.objectiveComplete = false;
    this.levelCompleted = false;
    this.runElapsed = 0;
    this._exitLockToastCooldown = 0;
    this.allOreToastShown = false;
    this.calibrationComplete = false;
    this.particles.seedAmbientMotes(this.level.width, this.level.height, 100);
    this.player.resetAt(this.activeCheckpoint);
    this._snapCamera();
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, 4);
    if (this.ui.onToast) this.ui.onToast("LEVEL 4 · PHASE 1 — COMPETING OUTPUT CHUTES", "info");
    this.sound.playCheckpoint();
    this._emitHud();
  }

  loadLevel5() {
    this.sound.unlock();
    if (!this.started) this.start();
    this.level = createLevel5Phase1();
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
    this.calibrationComplete = false;
    this.particles.seedAmbientMotes(this.level.width, this.level.height, 130);
    this.player.resetAt(this.activeCheckpoint);
    this._snapCamera();
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, 5);
    if (this.ui.onToast) this.ui.onToast("LEVEL 5 · PHASE 1 — THE DEEPEST CHAMBER", "info");
    this.sound.playCheckpoint();
    this._emitHud();
  }

  resetPhase() {
    this.level =
      this.level.levelNumber === 5
        ? createLevel5Phase1()
        : this.level.levelNumber === 4
          ? createLevel4Phase1()
          : this.level.levelNumber === 3
            ? createLevel3Phase1()
            : this.level.levelNumber === 2
              ? createLevel2Phase1()
              : createLevel1Phase1();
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
    if (this.ui.onPhaseChange) this.ui.onPhaseChange(1, this.level.levelNumber || 1);
    if (this.ui.onLevelReset) this.ui.onLevelReset();
    this.respawnAtCheckpoint(
      this.level.levelNumber === 2 ? "LEVEL 2 RESET · CP-2-01 ACTIVE" : "LEVEL RESET · CP-01 ACTIVE"
    );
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
    const maxCamX = Math.max(0, this.level.width - this.renderer.viewW);
    const maxCamY = Math.max(0, (this.level.height || WORLD.HEIGHT) - this.renderer.viewH);
    const targetX = this.player.centerX + this.player.facing * CAMERA.LOOK_AHEAD_X - this.renderer.viewW * 0.5;
    const targetY = this.player.centerY - this.renderer.viewH * 0.5 - CAMERA.VERTICAL_OFFSET;
    this.camera.x = Math.max(0, Math.min(maxCamX, targetX));
    this.camera.y = Math.max(0, Math.min(maxCamY, targetY));
  }

  _updateCamera(dt) {
    const maxCamX = Math.max(0, this.level.width - this.renderer.viewW);
    const maxCamY = Math.max(0, (this.level.height || WORLD.HEIGHT) - this.renderer.viewH);

    const lookAhead = this.started ? this.player.facing * CAMERA.LOOK_AHEAD_X : 60;
    const targetX = Math.max(0, Math.min(maxCamX, this.player.centerX + lookAhead - this.renderer.viewW * 0.44));
    const targetY = Math.max(0, Math.min(maxCamY, this.player.centerY - this.renderer.viewH * 0.5 - CAMERA.VERTICAL_OFFSET));

    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * CAMERA.SMOOTH_X);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * CAMERA.SMOOTH_Y);
  }

  _emitHud() {
    if (!this.ui.onHudUpdate) return;
    const x = Math.round(this.player.centerX);
    const y = Math.round(this.player.bottom);
    const tubeState = this.level.barometricTubes
      ? this.level.barometricTubes.map((t) => (t.activated ? "1" : "0")).join("")
      : "";
    const chuteState = this.level.outputChutes
      ? this.level.outputChutes.map((c) => c.deposited).join(":")
      : "";
    const key = `${this.player.hp}|${this.activeCheckpoint.id}|${x}|${y}|${this.player.state}|${this.player.lastCollision}|${this.currentPhase}|${this.cobalt}|${this.objectiveComplete}|${this.level.levelNumber || 1}|${tubeState}|${chuteState}`;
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
      levelNumber: this.level.levelNumber || 1,
      cobalt: this.cobalt,
      totalCobalt: this.totalCobalt,
      targetCobalt: this.targetCobalt,
      objectiveComplete: this.objectiveComplete,
      barometricTubes: this.level.barometricTubes || null,
      outputChutes: this.level.outputChutes || null,
      challengeTimer: this.challengeTimer,
      challengeMistakes: this.challengeMistakes,
      calibrationComplete: this.calibrationComplete,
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
      objectiveComplete: this.level.levelNumber === 2 ? this.calibrationComplete : this.objectiveComplete,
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
