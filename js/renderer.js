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
    const { level, player, particles, camera, time, screenShake, activeCheckpoint, showHitboxes, objectiveComplete, cobalt, targetCobalt } = state;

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

    const isChamber = level.theme === "chamber";

    // 1. Exterior dusk sky & distant mountains (Level 1 mine portal only)
    if (!isChamber) {
      this._drawExteriorBackdrop(ctx, camX, time);
    }

    // 2. Parallax cavern depth layers
    this._drawParallaxCavern(ctx, camX, camY);

    // World space pass
    ctx.save();
    ctx.translate(-camX, -camY);

    // 3. Back cavern wall & atmospheric tunnel / pressurized chamber gradient
    if (isChamber) {
      this._drawChamberBackdrop(ctx, level, time);
    } else {
      this._drawTunnelBackdrop(ctx, level, time);
      // 4. Mine entrance volumetric daylight god-rays
      this._drawEntranceRays(ctx, time);
    }

    // 5. Rear timber or steel chamber support frames
    for (const frame of level.timberFrames) {
      this._drawTimberFrame(ctx, frame, WORLD.GROUND_Y);
    }

    // 5b. Barometric tubes & overhead manifold pipes (Level 2 Phase 1 & 2)
    if (level.barometricTubes) {
      this._drawManifoldPipes(ctx, level.barometricTubes);
      for (const tube of level.barometricTubes) {
        const dist = Math.hypot(player.centerX - tube.x, player.bottom - tube.bottomY);
        this._drawBarometricTube(ctx, tube, time, dist < 74 && !player.dead);
      }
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

    // 10d. Two competing output chutes (Level 4 Phase 1)
    if (level.outputChutes) {
      for (const chute of level.outputChutes) {
        const dist = Math.hypot(player.centerX - chute.x, player.bottom - chute.y);
        this._drawOutputChute(ctx, chute, dist < 90 && !player.dead, time);
      }
    }

    // 10c. Cobalt-alloy hypsometer arrays (Level 3 Phase 3)
    if (level.hypsometerArrays) {
      for (const ha of level.hypsometerArrays) {
        const dist = Math.hypot(player.centerX - ha.x, player.bottom - ha.y);
        this._drawHypsometerArray(ctx, ha, dist < 76 && !player.dead, time);
      }
    }

    // 10b. Interactive mining equipment (Level 2 Phase 1)
    if (level.equipment) {
      for (const eq of level.equipment) {
        const dist = Math.hypot(player.centerX - eq.x, player.bottom - eq.y);
        this._drawEquipment(ctx, eq, dist < 76 && !player.dead, time);
      }
    }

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

    // 13. Extraction exit gate & checkpoint (locked until cobalt >= targetCobalt)
    const remaining = Math.max(0, (targetCobalt || 15) - (cobalt || 0));
    const exitDist = Math.abs(player.centerX - (level.exitGate.x + level.exitGate.w * 0.5));
    this._drawExitGate(ctx, level.exitGate, time, Boolean(objectiveComplete), remaining, exitDist < 120 && !player.dead);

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
    const topY = frame.isPortal ? 158 : frame.isSteel ? 112 : 122;
    const x = frame.x;
    const w = frame.w;

    if (frame.isSteel) {
      // Industrial steel I-beam chamber rib
      ctx.fillStyle = "#19222f";
      ctx.fillRect(x, topY, w, groundY - topY);
      ctx.fillStyle = "#2b394d";
      ctx.fillRect(x + 3, topY, w - 6, groundY - topY);
      ctx.fillStyle = "#485d79";
      ctx.fillRect(x + 4, topY, 3, groundY - topY);
      ctx.fillStyle = "#1d2633";
      ctx.fillRect(x - 10, topY, w + 20, 18);
      ctx.fillStyle = "#6e86a6";
      ctx.fillRect(x + 5, topY + 5, 3, 3);
      ctx.fillRect(x + w - 8, topY + 5, 3, 3);
      ctx.fillRect(x + 5, groundY - 22, 3, 3);
      ctx.fillRect(x + w - 8, groundY - 22, 3, 3);
      return;
    }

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
      if (p.surface === "steel") {
        // Steel grating catwalk
        ctx.fillStyle = "#1a2432";
        ctx.fillRect(p.x + 12, p.y + p.h, 6, 16);
        ctx.fillRect(p.x + p.w - 18, p.y + p.h, 6, 16);
        ctx.fillStyle = "#1e2a3b";
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = "#4c6788";
        ctx.fillRect(p.x + 1, p.y, p.w - 2, 3);
        ctx.fillStyle = "#2c3d54";
        for (let sx = p.x + 10; sx < p.x + p.w - 6; sx += 14) {
          ctx.fillRect(sx, p.y + 4, 6, p.h - 6);
        }
        ctx.fillStyle = "#f7b24b";
        ctx.fillRect(p.x + 2, p.y + p.h - 3, 14, 2);
        ctx.fillRect(p.x + p.w - 16, p.y + p.h - 3, 14, 2);
        continue;
      }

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

    // Interactive mining equipment zones (magenta/brass)
    if (level.equipment) {
      for (const eq of level.equipment) {
        ctx.strokeStyle = "rgba(247, 178, 75, 0.92)";
        ctx.fillStyle = "rgba(247, 178, 75, 0.10)";
        ctx.fillRect(eq.x - eq.w * 0.5, eq.y - eq.h, eq.w, eq.h);
        ctx.strokeRect(eq.x - eq.w * 0.5, eq.y - eq.h, eq.w, eq.h);
        ctx.fillStyle = "#ffd082";
        ctx.fillText(eq.type.toUpperCase(), eq.x - eq.w * 0.5 + 3, eq.y - eq.h - 4);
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

  _drawExitGate(ctx, gate, time, unlocked = false, remaining = 0, showPrompt = false) {
    const pulse = 0.65 + Math.sin(time * 3.1) * 0.3;

    // Steel bulkhead frame
    ctx.fillStyle = "#1d2633";
    ctx.fillRect(gate.x - 12, gate.y - 12, gate.w + 24, gate.h + 12);

    if (unlocked) {
      // Glowing emerald-cobalt extraction portal!
      const portalGlow = ctx.createRadialGradient(
        gate.x + gate.w * 0.5,
        gate.y + gate.h * 0.55,
        10,
        gate.x + gate.w * 0.5,
        gate.y + gate.h * 0.55,
        120
      );
      portalGlow.addColorStop(0, `rgba(62, 226, 168, ${(0.55 * pulse).toFixed(3)})`);
      portalGlow.addColorStop(0.55, `rgba(63, 162, 255, ${(0.22 * pulse).toFixed(3)})`);
      portalGlow.addColorStop(1, "rgba(62, 226, 168, 0)");
      ctx.fillStyle = portalGlow;
      ctx.beginPath();
      ctx.arc(gate.x + gate.w * 0.5, gate.y + gate.h * 0.55, 120, 0, Math.PI * 2);
      ctx.fill();

      const portalGrad = ctx.createLinearGradient(gate.x, gate.y, gate.x, gate.y + gate.h);
      portalGrad.addColorStop(0, "#123f3c");
      portalGrad.addColorStop(0.5, "#2de0a5");
      portalGrad.addColorStop(1, "#7ad3ff");
      ctx.fillStyle = portalGrad;
      ctx.fillRect(gate.x + 4, gate.y + 4, gate.w - 8, gate.h - 4);

      // Rising extraction energy chevrons
      ctx.strokeStyle = `rgba(235, 255, 248, ${(0.65 * pulse).toFixed(3)})`;
      ctx.lineWidth = 2;
      const offset = (time * 42) % 32;
      for (let cy = gate.y + gate.h - offset; cy > gate.y + 18; cy -= 32) {
        ctx.beginPath();
        ctx.moveTo(gate.x + 12, cy + 8);
        ctx.lineTo(gate.x + gate.w * 0.5, cy - 2);
        ctx.lineTo(gate.x + gate.w - 12, cy + 8);
        ctx.stroke();
      }
    } else {
      // Locked iron blast door
      ctx.fillStyle = "#2b3749";
      ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
      ctx.fillStyle = "#151d28";
      for (let by = gate.y + 24; by < gate.y + gate.h - 12; by += 26) {
        ctx.fillRect(gate.x + 6, by, gate.w - 12, 6);
      }
      // Dim red/amber lock bar
      ctx.fillStyle = `rgba(255, 110, 96, ${(0.62 * pulse).toFixed(3)})`;
      ctx.fillRect(gate.x + gate.w * 0.5 - 3, gate.y + 8, 6, gate.h - 16);
    }

    // Status plate above door
    ctx.fillStyle = "#0e1724";
    ctx.strokeStyle = unlocked ? "rgba(62, 226, 168, 0.85)" : "rgba(255, 148, 86, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.fillRect(gate.x - 42, gate.y - 50, gate.w + 84, 34);
    ctx.strokeRect(gate.x - 42, gate.y - 50, gate.w + 84, 34);

    ctx.textAlign = "center";
    ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = unlocked ? "#8af2ce" : "#ffd082";
    ctx.fillText(unlocked ? "EXIT UNLOCKED" : "EXIT LOCKED", gate.x + gate.w * 0.5, gate.y - 35);
    ctx.font = '600 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = unlocked ? "#d8fff1" : "#ff9b8f";
    ctx.fillText(unlocked ? "LEVEL 1 COMPLETE" : `NEED ${remaining} MORE ORE`, gate.x + gate.w * 0.5, gate.y - 22);

    // Floating interaction prompt when near
    if (showPrompt) {
      ctx.fillStyle = "rgba(8, 15, 25, 0.9)";
      ctx.strokeStyle = unlocked ? "rgba(62, 226, 168, 0.8)" : "rgba(255, 120, 100, 0.75)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(gate.x - 52, gate.y - 84, gate.w + 104, 24);
      ctx.strokeRect(gate.x - 52, gate.y - 84, gate.w + 104, 24);
      ctx.fillStyle = unlocked ? "#96ffda" : "#ffb0a4";
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText(unlocked ? "ENTER / [E] EXTRACT" : `COLLECT ${remaining} MORE COBALT`, gate.x + gate.w * 0.5, gate.y - 68);
    }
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

  _drawChamberBackdrop(ctx, level, time) {
    // Deep pressurized steel-slate chamber wall
    const bg = ctx.createLinearGradient(0, 110, 0, WORLD.GROUND_Y);
    bg.addColorStop(0, "#0b1420");
    bg.addColorStop(0.55, "#101c2d");
    bg.addColorStop(1, "#09111c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 108, level.width, WORLD.GROUND_Y - 108 + 20);

    // Subtle riveted wall plating grid
    ctx.strokeStyle = "rgba(122, 166, 214, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < level.width; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 112);
      ctx.lineTo(x, WORLD.GROUND_Y);
      ctx.stroke();
    }
    for (let y = 180; y < WORLD.GROUND_Y; y += 92) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(level.width, y);
      ctx.stroke();
    }

    // Soft teal-blue pressure atmosphere pools along floor
    for (let x = 320; x < level.width - 200; x += 480) {
      const pulse = 0.09 + Math.sin(time * 1.4 + x * 0.01) * 0.025;
      const pool = ctx.createRadialGradient(x, 340, 20, x, 340, 240);
      pool.addColorStop(0, `rgba(62, 200, 255, ${pulse.toFixed(3)})`);
      pool.addColorStop(1, "rgba(62, 200, 255, 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(x - 240, 120, 480, 440);
    }
  }

  _drawManifoldPipes(ctx, tubes) {
    if (!tubes || tubes.length === 0) return;
    const minX = tubes[0].x - 160;
    const maxX = tubes[tubes.length - 1].x + 210;

    // Upper horizontal brass-iron pressure manifold connecting all barometric tubes
    ctx.fillStyle = "#1c2635";
    ctx.fillRect(minX, 132, maxX - minX, 18);
    ctx.fillStyle = "#3f536e";
    ctx.fillRect(minX, 135, maxX - minX, 5);
    ctx.fillStyle = "#7a5c32";
    for (let x = minX + 40; x < maxX; x += 110) {
      ctx.fillRect(x, 129, 10, 24);
    }

    // Secondary lower brass return pipe
    ctx.fillStyle = "#261d14";
    ctx.fillRect(minX, 162, maxX - minX, 10);
    ctx.fillStyle = "#8a6838";
    ctx.fillRect(minX, 164, maxX - minX, 3);
  }

  _drawBarometricTube(ctx, tube, time, showPrompt = false) {
    const x = tube.x;
    const w = tube.width;
    const topY = tube.topY + 42;
    const botY = tube.bottomY - 58;
    const colH = botY - topY;
    const p = Math.max(0.1, Math.min(0.98, tube.pressure));
    const isHigh = p > 0.8;
    const isOptimal = p >= 0.55 && p <= 0.8;
    const wobble = Math.sin(time * (isHigh ? 9.5 : 2.6) + tube.basePhase) * (isHigh ? 0.025 : 0.01);
    const fillRatio = Math.max(0.08, Math.min(0.97, p + wobble));
    const fluidH = colH * fillRatio;
    const fluidTop = botY - fluidH;

    // Ambient tube glow color based on barometric pressure
    const glowRGB = isHigh ? "255, 110, 82" : isOptimal ? "63, 178, 255" : "62, 226, 168";
    const fluidTopCol = isHigh ? "#ffd0b0" : isOptimal ? "#b2f0ff" : "#b8ffe8";
    const fluidMidCol = isHigh ? "#ff5c48" : isOptimal ? "#2c9bff" : "#2ed6a0";
    const fluidBotCol = isHigh ? "#7a1d1f" : isOptimal ? "#0d3e8c" : "#0f5c4d";

    const aura = ctx.createRadialGradient(x, fluidTop + fluidH * 0.45, 8, x, fluidTop + fluidH * 0.45, w * 2.5);
    aura.addColorStop(0, `rgba(${glowRGB}, ${(isHigh ? 0.34 : 0.24).toFixed(3)})`);
    aura.addColorStop(1, `rgba(${glowRGB}, 0)`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(x, fluidTop + fluidH * 0.45, w * 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Ceiling & floor brass mounting sleeves
    ctx.fillStyle = "#5c4627";
    ctx.fillRect(x - w * 0.5 - 8, tube.topY, w + 16, 44);
    ctx.fillStyle = "#94723c";
    ctx.fillRect(x - w * 0.5 - 5, tube.topY + 4, w + 10, 6);

    // Base plinth housing the analog dial gauge
    ctx.fillStyle = "#1f2a3a";
    ctx.fillRect(x - w * 0.5 - 14, botY, w + 28, 58);
    ctx.fillStyle = "#6e542e";
    ctx.fillRect(x - w * 0.5 - 10, botY - 4, w + 20, 10);

    // Glass tube dark interior
    ctx.fillStyle = "rgba(8, 16, 26, 0.86)";
    ctx.fillRect(x - w * 0.5, topY, w, colH);

    // Mercury / cobalt barometric fluid column
    const fGrad = ctx.createLinearGradient(0, fluidTop, 0, botY);
    fGrad.addColorStop(0, fluidTopCol);
    fGrad.addColorStop(0.18, fluidMidCol);
    fGrad.addColorStop(1, fluidBotCol);
    ctx.fillStyle = fGrad;
    ctx.fillRect(x - w * 0.5 + 4, fluidTop, w - 8, fluidH);

    // Rising internal pressure bubbles
    ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
    for (let i = 0; i < 4; i++) {
      const cycle = (time * (0.45 + p * 0.7) + tube.basePhase + i * 0.27) % 1;
      const by = botY - 6 - cycle * Math.max(10, fluidH - 12);
      const bx = x + Math.sin(time * 3 + i * 2.1 + tube.basePhase) * (w * 0.22);
      ctx.beginPath();
      ctx.arc(bx, by, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }

    // Specular glass highlight streak & brass clamping rings
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(x - w * 0.5 + 6, topY + 2, 6, colH - 4);
    ctx.strokeStyle = "rgba(180, 224, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - w * 0.5, topY, w, colH);

    // Target pressure zone bracket drawn directly on the glass column
    const minT = tube.minTarget !== undefined ? tube.minTarget : 0.55;
    const maxT = tube.maxTarget !== undefined ? tube.maxTarget : 0.78;
    const inRange = p >= minT && p <= maxT;
    const zoneTopY = botY - colH * maxT;
    const zoneBotY = botY - colH * minT;
    ctx.fillStyle = inRange ? "rgba(62, 226, 168, 0.2)" : "rgba(247, 178, 75, 0.14)";
    ctx.fillRect(x - w * 0.5 - 5, zoneTopY, w + 10, zoneBotY - zoneTopY);
    ctx.strokeStyle = inRange ? "rgba(62, 226, 168, 0.9)" : "rgba(247, 178, 75, 0.8)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5 - 7, zoneTopY);
    ctx.lineTo(x + w * 0.5 + 7, zoneTopY);
    ctx.moveTo(x - w * 0.5 - 7, zoneBotY);
    ctx.lineTo(x + w * 0.5 + 7, zoneBotY);
    ctx.stroke();

    // Brass clamping rings + graduation ticks
    for (let frac = 0.2; frac <= 0.8; frac += 0.2) {
      const ry = botY - colH * frac;
      ctx.fillStyle = "rgba(220, 236, 255, 0.42)";
      ctx.fillRect(x - w * 0.5 - 3, ry, 8, 2);
      ctx.fillRect(x + w * 0.5 - 5, ry, 8, 2);
    }
    ctx.fillStyle = "#7a5e34";
    ctx.fillRect(x - w * 0.5 - 4, topY + colH * 0.33, w + 8, 6);
    ctx.fillRect(x - w * 0.5 - 4, topY + colH * 0.66, w + 8, 6);

    // Circular analog dial pressure gauge mounted on base
    const gy = botY + 26;
    ctx.fillStyle = "#121a24";
    ctx.beginPath();
    ctx.arc(x, gy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isHigh ? "#ff7b66" : "#a3824c";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Swinging needle
    const angle = Math.PI * 0.8 + p * Math.PI * 1.4;
    ctx.strokeStyle = isHigh ? "#ff5c48" : "#ffe08a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + Math.cos(angle) * 11, gy + Math.sin(angle) * 11);
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(x, gy, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Numeric tube label & live BAR reading
    ctx.textAlign = "center";
    ctx.font = '700 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = tube.activated ? "#8af2ce" : isHigh ? "#ff9e8f" : "#9ad8ff";
    ctx.fillText(`${tube.label} · ${p.toFixed(2)} BAR`, x, botY + 52);

    // Activated status ring/beacon on base plinth
    if (tube.activated) {
      ctx.fillStyle = "#3ee2a8";
      ctx.beginPath();
      ctx.arc(x + w * 0.5 + 8, botY + 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(62, 226, 168, 0.22)";
      ctx.fillRect(x - w * 0.5 - 6, topY + 2, w + 12, colH - 4);
    }

    // Floating interaction prompt when player approaches the tube
    if (showPrompt) {
      let text = `[E] ACTIVATE ${tube.label}`;
      let border = "rgba(62, 226, 168, 0.88)";
      let textCol = "#96ffda";
      if (tube.activated) {
        text = `${tube.label} ONLINE`;
      } else if (p < minT) {
        text = `LOW · RAISE TO ${minT.toFixed(2)}–${maxT.toFixed(2)}`;
        border = "rgba(247, 178, 75, 0.88)";
        textCol = "#ffd082";
      } else if (p > maxT) {
        text = `HIGH · VENT TO ${minT.toFixed(2)}–${maxT.toFixed(2)}`;
        border = "rgba(255, 79, 100, 0.9)";
        textCol = "#ff9ea9";
      } else {
        text = `[E] ACTIVATE ${tube.label} (OK)`;
      }
      const py = botY - 38;
      const boxW = Math.max(136, text.length * 6.8 + 18);
      ctx.fillStyle = "rgba(8, 15, 25, 0.92)";
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.4;
      ctx.fillRect(x - boxW * 0.5, py - 14, boxW, 22);
      ctx.strokeRect(x - boxW * 0.5, py - 14, boxW, 22);
      ctx.fillStyle = textCol;
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText(text, x, py + 1);
    }
  }

  _drawEquipment(ctx, eq, showPrompt, time) {
    const x = eq.x;
    const y = eq.y;
    const jitter = eq.active && eq.type === "drill" ? (Math.random() - 0.5) * 3 : 0;

    ctx.save();
    ctx.translate(x + jitter, y);

    if (eq.type === "drill") {
      // Heavy rotary cobalt core drill rig
      ctx.fillStyle = "#222f40";
      ctx.fillRect(-34, -18, 68, 18); // Base plate
      ctx.fillStyle = "#3a4f69";
      ctx.fillRect(-26, -110, 10, 94);
      ctx.fillRect(16, -110, 10, 94);
      ctx.fillRect(-30, -116, 60, 12);

      // Motor housing
      ctx.fillStyle = eq.active ? "#2d6cb5" : "#2b435e";
      ctx.fillRect(-20, -96, 40, 44);
      ctx.fillStyle = "#f0a943";
      ctx.fillRect(-20, -82, 40, 6);

      // Spinning auger drill bit
      const spin = eq.active ? Math.sin(time * 36) * 3 : 0;
      ctx.fillStyle = "#9fb4cc";
      ctx.beginPath();
      ctx.moveTo(-10 + spin * 0.3, -52);
      ctx.lineTo(10 - spin * 0.3, -52);
      ctx.lineTo(0, -10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = eq.active ? "#8be0ff" : "#3a4d63";
      ctx.lineWidth = 2;
      for (let ry = -46; ry < -18; ry += 8) {
        ctx.beginPath();
        ctx.moveTo(-8 + (ry + 46) * 0.14, ry);
        ctx.lineTo(8 - (ry + 46) * 0.14, ry + 3);
        ctx.stroke();
      }
      this._drawMachineDots(ctx, 0, -124, eq.uses, eq.maxUses);
    } else if (eq.type === "valve") {
      // Brass manifold pressure valve pedestal + spinning spoked wheel
      ctx.fillStyle = "#263345";
      ctx.fillRect(-10, -72, 20, 72);
      ctx.fillStyle = "#7a5e34";
      ctx.fillRect(-18, -76, 36, 10);
      ctx.save();
      ctx.translate(0, -48);
      ctx.rotate(eq.wheelAngle || 0);
      ctx.strokeStyle = eq.venting ? "#3ee2a8" : "#d94e4e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
      ctx.stroke();
      for (let a = 0; a < 4; a++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos((Math.PI * 0.5) * a) * 20, Math.sin((Math.PI * 0.5) * a) * 20);
        ctx.stroke();
      }
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (eq.type === "crusher") {
      // Hydraulic ore crusher press
      ctx.fillStyle = "#202b3a";
      ctx.fillRect(-40, -24, 80, 24);
      ctx.fillRect(-38, -110, 14, 88);
      ctx.fillRect(24, -110, 14, 88);
      ctx.fillRect(-42, -114, 84, 16);

      // Glowing raw ore inside hopper
      ctx.fillStyle = PALETTE.cobalt;
      ctx.fillRect(-14, -34, 28, 12);

      // Moving hydraulic piston
      const po = eq.pistonOffset || 0;
      ctx.fillStyle = "#5c708a";
      ctx.fillRect(-8, -98, 16, 26 + po);
      ctx.fillStyle = "#f0a943";
      ctx.fillRect(-26, -74 + po, 52, 16);
      ctx.fillStyle = "#283648";
      ctx.fillRect(-22, -62 + po, 44, 6);
      this._drawMachineDots(ctx, 0, -124, eq.uses, eq.maxUses);
    } else if (eq.type === "console") {
      // Illuminated atmospheric pressure control console
      ctx.fillStyle = "#1f2a3a";
      ctx.fillRect(-30, -48, 60, 48);
      ctx.fillStyle = "#2d3e54";
      ctx.beginPath();
      ctx.moveTo(-36, -48);
      ctx.lineTo(36, -48);
      ctx.lineTo(28, -76);
      ctx.lineTo(-28, -76);
      ctx.closePath();
      ctx.fill();

      // Glowing CRT oscilloscope screen
      ctx.fillStyle = eq.equalized ? "#0e2f2b" : "#0b1f33";
      ctx.fillRect(-22, -71, 44, 20);
      ctx.strokeStyle = eq.equalized ? "#3ee2a8" : "#5cc4ff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = -20; i <= 20; i += 4) {
        const wy = -61 + Math.sin(time * (eq.equalized ? 3 : 8) + i * 0.45) * (eq.equalized ? 3 : 6);
        if (i === -20) ctx.moveTo(i, wy);
        else ctx.lineTo(i, wy);
      }
      ctx.stroke();

      // Status LEDs
      ctx.fillStyle = eq.equalized ? "#3ee2a8" : "#f7b24b";
      ctx.fillRect(-20, -40, 8, 5);
      ctx.fillStyle = "#3fa2ff";
      ctx.fillRect(-6, -40, 8, 5);
    }

    // Small ground label
    ctx.textAlign = "center";
    ctx.font = '700 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#9eb8d6";
    ctx.fillText(eq.label, 0, -eq.h - 14);

    // Interactive prompt when player stands nearby
    if (showPrompt) {
      const done = eq.maxUses && eq.uses >= eq.maxUses;
      const label = done ? "DEPLETED" : eq.prompt;
      ctx.fillStyle = "rgba(8, 15, 25, 0.92)";
      ctx.strokeStyle = done ? "rgba(180, 195, 215, 0.45)" : "rgba(122, 211, 255, 0.85)";
      ctx.lineWidth = 1.3;
      ctx.fillRect(-62, -eq.h - 46, 124, 24);
      ctx.strokeRect(-62, -eq.h - 46, 124, 24);
      ctx.fillStyle = done ? "#8ea4c2" : "#e6f7ff";
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText(label, 0, -eq.h - 30);
    }

    ctx.restore();
  }

  _drawMachineDots(ctx, cx, y, uses, maxUses) {
    const gap = 12;
    const startX = cx - ((maxUses - 1) * gap) * 0.5;
    for (let i = 0; i < maxUses; i++) {
      ctx.fillStyle = i < maxUses - uses ? "#8be0ff" : "rgba(255,255,255,0.16)";
      ctx.beginPath();
      ctx.arc(startX + i * gap, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawOutputChute(ctx, chute, showPrompt, time) {
    const x = chute.x;
    const y = chute.y;
    const ratio = Math.max(0, Math.min(1, chute.deposited / chute.capacity));
    const pulse = 0.72 + Math.sin(time * 3.0) * 0.25;

    ctx.save();
    ctx.translate(x, y);

    // Tall vertical chute shaft connecting to ceiling
    ctx.fillStyle = "#182230";
    ctx.fillRect(-38, -448, 76, 360);
    ctx.fillStyle = "#2b3b50";
    ctx.fillRect(-30, -448, 60, 360);

    // Glowing vertical fill gauge bar
    const gH = 220;
    const gTop = -340;
    ctx.fillStyle = "rgba(8, 14, 24, 0.85)";
    ctx.fillRect(-10, gTop, 20, gH);
    const fillH = gH * ratio;
    ctx.fillStyle = chute.color;
    ctx.fillRect(-8, gTop + gH - fillH, 16, fillH);

    // Flared intake hopper at player height
    ctx.fillStyle = "#222f40";
    ctx.beginPath();
    ctx.moveTo(-58, -96);
    ctx.lineTo(58, -96);
    ctx.lineTo(40, -14);
    ctx.lineTo(-40, -14);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = chute.glow;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65 * pulse;
    ctx.strokeRect(-52, -92, 104, 8);
    ctx.globalAlpha = 1;

    // Base plate
    ctx.fillStyle = "#111924";
    ctx.fillRect(-46, -14, 92, 14);

    // Header plate
    ctx.textAlign = "center";
    ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = chute.glow;
    ctx.fillText(chute.label, 0, -124);
    ctx.font = '700 12px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = "#f2f7ff";
    ctx.fillText(`${chute.deposited} / ${chute.capacity}`, 0, -108);

    if (showPrompt) {
      const txt = `[E] FEED ${chute.short}`;
      ctx.fillStyle = "rgba(8, 15, 25, 0.92)";
      ctx.strokeStyle = chute.color;
      ctx.lineWidth = 1.4;
      ctx.fillRect(-62, -162, 124, 24);
      ctx.strokeRect(-62, -162, 124, 24);
      ctx.fillStyle = chute.glow;
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText(txt, 0, -146);
    }

    ctx.restore();
  }

  _drawHypsometerArray(ctx, ha, showPrompt, time) {
    const x = ha.x;
    const y = ha.y;
    const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;

    ctx.save();
    ctx.translate(x, y);

    // Cobalt-alloy base pedestal
    ctx.fillStyle = "#1c2a3d";
    ctx.fillRect(-18, -14, 36, 14);
    ctx.fillStyle = ha.activated ? "#3ee2a8" : "#3fa2ff";
    ctx.fillRect(-12, -16, 24, 3);

    // Twin alloy sensor masts
    ctx.fillStyle = "#3c5470";
    ctx.fillRect(-8, -76, 4, 62);
    ctx.fillRect(4, -76, 4, 62);
    ctx.fillStyle = "#7ea6cc";
    ctx.fillRect(-12, -82, 24, 8);

    // Glowing elevation crystal core
    ctx.fillStyle = ha.activated
      ? `rgba(62, 226, 168, ${(0.85 * pulse).toFixed(3)})`
      : `rgba(122, 211, 255, ${(0.65 * pulse).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(0, -48, 7, 0, Math.PI * 2);
    ctx.fill();

    // Label & elevation readout
    ctx.textAlign = "center";
    ctx.font = '700 9px ui-monospace, "Cascadia Mono", Consolas, monospace';
    ctx.fillStyle = ha.activated ? "#96ffda" : "#9ad8ff";
    ctx.fillText(ha.activated ? `${ha.label} · ${ha.elevation}m` : `${ha.label} · OFFLINE`, 0, -90);

    if (showPrompt) {
      const txt = ha.activated ? `ELEV ${ha.elevation}m` : `[E] READ ${ha.label}`;
      ctx.fillStyle = "rgba(8, 15, 25, 0.92)";
      ctx.strokeStyle = ha.activated ? "rgba(62, 226, 168, 0.85)" : "rgba(122, 211, 255, 0.85)";
      ctx.lineWidth = 1.3;
      ctx.fillRect(-56, -122, 112, 22);
      ctx.strokeRect(-56, -122, 112, 22);
      ctx.fillStyle = ha.activated ? "#96ffda" : "#e6f7ff";
      ctx.font = '700 10px ui-monospace, "Cascadia Mono", Consolas, monospace';
      ctx.fillText(txt, 0, -107);
    }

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
