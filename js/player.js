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
    const killY = level.killY || WORLD.KILL_Y;
    if (this.y > killY) {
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
