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
