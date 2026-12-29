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
const oreTargetTick = document.getElementById("ore-target-tick");
const oreProgressbar = document.getElementById("ore-progressbar");
const objectiveStatus = document.getElementById("objective-status");
const tubesPanel = document.getElementById("tubes-panel");
const tubesCount = document.getElementById("tubes-count");
const tubesChips = document.getElementById("tubes-chips");
const tubesStatus = document.getElementById("tubes-status");
const chutesPanel = document.getElementById("chutes-panel");
const chuteACount = document.getElementById("chute-a-count");
const chuteAFill = document.getElementById("chute-a-fill");
const chuteBCount = document.getElementById("chute-b-count");
const chuteBFill = document.getElementById("chute-b-fill");
const completeOverlay = document.getElementById("complete-overlay");
const statCobalt = document.getElementById("stat-cobalt");
const statTarget = document.getElementById("stat-target");
const statTime = document.getElementById("stat-time");
const statHp = document.getElementById("stat-hp");
const masterBadge = document.getElementById("master-badge");
const startL2Badge = document.getElementById("start-l2-badge");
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
let tubesPopTimer = null;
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
  onPhaseChange: (phase, levelNumber = 1) => {
    if (levelNumber === 5) {
      if (phase >= 3) {
        stageKicker.textContent = "LEVEL 5 · PHASE 3";
        stageTitle.textContent = "COMBINED CHALLENGE";
      } else if (phase >= 2) {
        stageKicker.textContent = "LEVEL 5 · PHASE 2";
        stageTitle.textContent = "CORE RECONNECTION";
      } else {
        stageKicker.textContent = "LEVEL 5 · PHASE 1";
        stageTitle.textContent = "DEEPEST CHAMBER";
      }
    } else if (levelNumber === 4) {
      if (phase >= 4) {
        stageKicker.textContent = "LEVEL 4 · PHASE 4";
        stageTitle.textContent = "BALANCE ACHIEVED";
      } else if (phase >= 3) {
        stageKicker.textContent = "LEVEL 4 · PHASE 3";
        stageTitle.textContent = "MAGNETIC TREMORS";
      } else {
        stageKicker.textContent = "LEVEL 4 · PHASE 1";
        stageTitle.textContent = "COMPETING CHUTES";
      }
    } else if (levelNumber === 3) {
      if (phase >= 4) {
        stageKicker.textContent = "LEVEL 3 · PHASE 4";
        stageTitle.textContent = "SHAFT COMPLETED";
      } else if (phase >= 3) {
        stageKicker.textContent = "LEVEL 3 · PHASE 3";
        stageTitle.textContent = "HYPSOMETER ARRAYS";
      } else if (phase >= 2) {
        stageKicker.textContent = "LEVEL 3 · PHASE 2";
        stageTitle.textContent = "VERTICAL NAVIGATION";
      } else {
        stageKicker.textContent = "LEVEL 3 · PHASE 1";
        stageTitle.textContent = "DEEP VERTICAL SHAFT";
      }
    } else if (levelNumber === 2) {
      if (phase >= 4) {
        stageKicker.textContent = "LEVEL 2 · PHASE 4";
        stageTitle.textContent = "CALIBRATION COMPLETE";
      } else if (phase >= 3) {
        stageKicker.textContent = "LEVEL 2 · PHASE 3";
        stageTitle.textContent = "CALIBRATION CHALLENGE";
      } else if (phase >= 2) {
        stageKicker.textContent = "LEVEL 2 · PHASE 2";
        stageTitle.textContent = "BAROMETRIC ACTIVATION";
      } else {
        stageKicker.textContent = "LEVEL 2 · PHASE 1";
        stageTitle.textContent = "BAROMETRIC CHAMBER";
      }
    } else if (phase === 3) {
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
  onLevelComplete: ({ levelNumber = 1, isFinal = false, nextLevel = 2, cobalt, totalCobalt, targetCobalt, elapsed, hp, maxHp, allOre }) => {
    const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
    const secs = String(Math.floor(elapsed % 60)).padStart(2, "0");
    const titleEl = completeOverlay.querySelector(".complete-title");
    const unlockEl = document.getElementById("unlock-banner");
    const nextBtn = document.getElementById("btn-level2");
    const replayBtn = document.getElementById("btn-replay");
    if (titleEl) {
      titleEl.textContent = isFinal ? "ULTIMATE VICTORY!" : `LEVEL ${levelNumber} COMPLETED`;
    }
    if (unlockEl) {
      unlockEl.innerHTML = isFinal
        ? '<span class="unlock-dot"></span><span>ALL 5 LEVELS CONQUERED</span>'
        : `<span class="unlock-dot"></span><span>LEVEL ${nextLevel} UNLOCKED</span>`;
    }
    if (nextBtn) {
      nextBtn.dataset.nextLevel = nextLevel ? String(nextLevel) : "";
      nextBtn.classList.toggle("hidden", isFinal);
      nextBtn.textContent = isFinal ? "" : `ENTER LEVEL ${nextLevel} →`;
    }
    if (replayBtn) {
      replayBtn.textContent = isFinal ? "PLAY FROM LEVEL 1" : `PLAY LEVEL ${levelNumber} AGAIN`;
    }
    statCobalt.textContent = `${cobalt} / ${totalCobalt}`;
    statTarget.textContent = cobalt >= targetCobalt ? `TARGET: ${targetCobalt} MET` : `TARGET: ${targetCobalt}`;
    statTime.textContent = `${mins}:${secs}`;
    statHp.textContent = `${hp} / ${maxHp}`;
    masterBadge.classList.toggle("hidden", !allOre && !isFinal);
    startL2Badge.classList.remove("hidden");
    completeOverlay.classList.remove("hidden");
  },
  onLevelReset: () => {
    completeOverlay.classList.add("hidden");
  },
  onTubeActivated: () => {
    tubesPanel.classList.remove("pop");
    void tubesPanel.offsetWidth;
    tubesPanel.classList.add("pop");
    clearTimeout(tubesPopTimer);
    tubesPopTimer = setTimeout(() => tubesPanel.classList.remove("pop"), 220);
  },
  onHudUpdate: ({ hp, maxHp, checkpoint, x, y, state, collision, levelNumber, cobalt, totalCobalt, targetCobalt, objectiveComplete, barometricTubes, outputChutes, challengeTimer, challengeMistakes, calibrationComplete }) => {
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
    const target = targetCobalt || 15;
    const current = cobalt || 0;
    const orePct = Math.max(0, Math.min(100, (current / total) * 100));
    oreCount.textContent = `${current} / ${total}`;
    oreBarFill.style.width = `${orePct}%`;
    oreTargetTick.style.left = `${Math.min(100, (target / total) * 100)}%`;
    oreProgressbar.setAttribute("aria-valuemax", String(total));
    oreProgressbar.setAttribute("aria-valuenow", String(current));
    orePanel.classList.toggle("target-met", Boolean(objectiveComplete));
    orePanel.classList.toggle("complete", current >= total && total > 0);
    if (objectiveComplete) {
      objectiveStatus.textContent = "EXIT UNLOCKED · REACH GATE!";
    } else {
      const need = Math.max(0, target - current);
      objectiveStatus.textContent = `OBJECTIVE: ${need} MORE TO UNLOCK EXIT`;
    }

    if (levelNumber === 2 && barometricTubes) {
      tubesPanel.classList.remove("hidden");
      const activeCount = barometricTubes.filter((t) => t.activated).length;
      const totalTubes = barometricTubes.length;
      tubesCount.textContent = `${activeCount} / ${totalTubes}`;
      tubesPanel.classList.toggle("complete", Boolean(calibrationComplete) || activeCount >= totalTubes);
      const tLeft = Math.ceil(challengeTimer || 0);
      const faults = challengeMistakes || 0;
      tubesStatus.textContent = calibrationComplete || activeCount >= totalTubes
        ? "CALIBRATION COMPLETE · AIRLOCK OPEN!"
        : `TIME ${tLeft}s · FAULTS ${faults}/3 · PRESS [E]`;
      if (tubesChips.children.length !== totalTubes) {
        tubesChips.innerHTML = "";
        for (const t of barometricTubes) {
          const chip = document.createElement("span");
          chip.className = "tube-chip";
          chip.textContent = t.label.replace("BT-", "");
          tubesChips.appendChild(chip);
        }
      }
      barometricTubes.forEach((t, idx) => {
        if (tubesChips.children[idx]) {
          tubesChips.children[idx].classList.toggle("active", Boolean(t.activated));
        }
      });
    } else {
      tubesPanel.classList.add("hidden");
    }

    if (levelNumber === 4 && outputChutes && outputChutes.length >= 2) {
      chutesPanel.classList.remove("hidden");
      const [a, b] = outputChutes;
      chuteACount.textContent = `${a.deposited} / ${a.capacity}`;
      chuteAFill.style.width = `${Math.min(100, (a.deposited / a.capacity) * 100)}%`;
      chuteBCount.textContent = `${b.deposited} / ${b.capacity}`;
      chuteBFill.style.width = `${Math.min(100, (b.deposited / b.capacity) * 100)}%`;
    } else {
      chutesPanel.classList.add("hidden");
    }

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
document.getElementById("dbg-complete").addEventListener("click", () => {
  game.sound.unlock();
  if (!game.started) game.start();
  game.completeLevel1();
});
document.getElementById("btn-replay").addEventListener("click", () => {
  game.sound.unlock();
  if ((game.level.levelNumber || 1) >= 5 && game.levelCompleted) {
    game.loadLevel(1);
  } else {
    game.resetPhase();
  }
});
document.getElementById("btn-level2").addEventListener("click", (e) => {
  const next = parseInt(e.currentTarget.dataset.nextLevel || "2", 10);
  game.loadLevel(next);
});
document.getElementById("dbg-level2").addEventListener("click", () => {
  game.loadLevel2();
});
document.getElementById("dbg-level3").addEventListener("click", () => {
  game.loadLevel3();
});
document.getElementById("dbg-level4").addEventListener("click", () => {
  game.loadLevel4();
});
document.getElementById("dbg-level5").addEventListener("click", () => {
  game.loadLevel5();
});
btnHitboxes.addEventListener("click", toggleHitboxes);

if (game.level2Unlocked) {
  startL2Badge.classList.remove("hidden");
}

// Start the live animation loop immediately so the mine entrance glows behind the overlay
game.run();
