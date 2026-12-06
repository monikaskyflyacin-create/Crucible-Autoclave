import { circleVsCircle, distance } from './collision.js';
import { CRUCIBLE_LEVELS } from './crucibleLevels.js';
import {
  checkHazardHits,
  createPlayer,
  createSlagOrbs,
  findOpenPosition,
  isPlayerOnHeatSink,
  updatePlayer,
  updateSlagOrbs,
} from './crucibleMechanics.js';

/**
 * Crucible Autoclave — 2D Top-Down Survival Game (Easy).
 */
export class CrucibleGame {
  constructor(canvasWidth, canvasHeight, playSound) {
    this.width = canvasWidth;
    this.height = canvasHeight;
    this.playSound = playSound;

    this.arenaBounds = {
      x: 40,
      y: 44,
      width: canvasWidth - 80,
      height: canvasHeight - 88,
    };

    this.levelIndex = 0;
    this.score = 0;

    this.droneImage = new Image();
    this.droneLoaded = false;
    this.droneImage.onload = () => {
      this.droneLoaded = true;
    };
    this.droneImage.src = 'assets/sprites/drone-sprite.svg';

    this.resetState();
  }

  resetState() {
    this.level = CRUCIBLE_LEVELS[this.levelIndex];
    this.player = createPlayer(this.level.playerSpawn.x, this.level.playerSpawn.y);
    this.slagOrbs = createSlagOrbs(
      this.level.slagCount,
      this.level.slagSpeed,
      this.arenaBounds,
      this.level.pillars,
      this.level.playerSpawn
    );

    this.timeRemaining = this.level.duration;
    this.chamberHeat = 15;
    this.ventTimer = 1.4;
    this.coolantTimer = 4.5;
    this.valveSpawnTimer = 0.8;

    this.vents = [];
    this.coolants = [];
    this.particles = [];
    this.valves = this.level.valveSpots.map((spot) => ({
      x: spot.x,
      y: spot.y,
      radius: 22,
      active: false,
      progress: 0,
    }));
    this._activateRandomValve();
  }

  startLevel(index) {
    this.levelIndex = Math.max(0, Math.min(index, CRUCIBLE_LEVELS.length - 1));
    if (index === 0) {
      this.score = 0;
    }
    this.resetState();
  }

  restartLevel() {
    this.resetState();
  }

  nextLevel() {
    if (this.levelIndex + 1 < CRUCIBLE_LEVELS.length) {
      this.startLevel(this.levelIndex + 1);
    }
  }

  _activateRandomValve() {
    const activeCount = this.valves.filter((v) => v.active).length;
    if (activeCount >= this.level.maxActiveValves) return;
    const inactive = this.valves.filter((v) => !v.active);
    if (inactive.length === 0) return;
    const chosen = inactive[Math.floor(Math.random() * inactive.length)];
    chosen.active = true;
    chosen.progress = 0;
  }

  _spawnParticles(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        radius: 2 + Math.random() * 3,
        color,
      });
    }
  }

  update(dt, input) {
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    updatePlayer(this.player, dt, input, this.arenaBounds, this.level.pillars);
    updateSlagOrbs(this.slagOrbs, dt, this.arenaBounds, this.level.pillars);

    // Thermal build-up and heat sink cooling
    const onSink = isPlayerOnHeatSink(this.player, this.level.heatSinks);
    if (onSink) {
      this.chamberHeat = Math.max(0, this.chamberHeat - 14 * dt);
    } else {
      this.chamberHeat = Math.min(100, this.chamberHeat + this.level.heatRate * dt);
    }

    if (this.chamberHeat >= 100) {
      this.player.hp = Math.max(0, this.player.hp - 7 * dt);
    }

    // Relief valve interaction (stand near or press E)
    this.valveSpawnTimer -= dt;
    if (this.valveSpawnTimer <= 0) {
      this._activateRandomValve();
      this.valveSpawnTimer = 2.6;
    }

    const pressedInteract = input.wasPressed('KeyE');
    for (const valve of this.valves) {
      if (!valve.active) continue;
      const near = distance(this.player.x, this.player.y, valve.x, valve.y) <= valve.radius + this.player.radius + 10;
      if (near) {
        valve.progress += dt / 0.75;
        if (pressedInteract) {
          valve.progress += 0.55;
        }
        if (valve.progress >= 1) {
          valve.active = false;
          valve.progress = 0;
          this.chamberHeat = Math.max(0, this.chamberHeat - 34);
          this.score += 150;
          this.playSound('vent');
          this._spawnParticles(valve.x, valve.y, '#67e8f9', 18);
        }
      } else {
        valve.progress = Math.max(0, valve.progress - dt * 0.5);
      }
    }

    // Steam vents lifecycle
    this.ventTimer -= dt;
    if (this.ventTimer <= 0) {
      const pos = findOpenPosition(this.arenaBounds, this.level.pillars, this.level.ventRadius);
      this.vents.push({
        x: pos.x,
        y: pos.y,
        radius: this.level.ventRadius,
        phase: 'telegraph',
        timer: 1.35,
        duration: 1.35,
      });
      this.ventTimer = this.level.ventInterval;
    }

    for (let i = this.vents.length - 1; i >= 0; i--) {
      const vent = this.vents[i];
      vent.timer -= dt;
      if (vent.phase === 'telegraph' && vent.timer <= 0) {
        vent.phase = 'active';
        vent.timer = 1.0;
        vent.duration = 1.0;
        this.playSound('vent');
        this._spawnParticles(vent.x, vent.y, '#fdba74', 14);
      } else if (vent.phase === 'active' && vent.timer <= 0) {
        this.vents.splice(i, 1);
      }
    }

    // Coolant cell pickups
    this.coolantTimer -= dt;
    if (this.coolantTimer <= 0 && this.coolants.length < 2) {
      const pos = findOpenPosition(this.arenaBounds, this.level.pillars, 16);
      this.coolants.push({ x: pos.x, y: pos.y, radius: 14, pulse: 0 });
      this.coolantTimer = this.level.coolantInterval;
    }

    for (let i = this.coolants.length - 1; i >= 0; i--) {
      const cell = this.coolants[i];
      cell.pulse += dt * 4;
      if (circleVsCircle(this.player, cell)) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 20);
        this.chamberHeat = Math.max(0, this.chamberHeat - 18);
        this.score += 100;
        this.playSound('chime');
        this._spawnParticles(cell.x, cell.y, '#38bdf8', 14);
        this.coolants.splice(i, 1);
      }
    }

    // Hazard damage checks
    const hitSource = checkHazardHits(this.player, this.vents, this.slagOrbs);
    if (hitSource) {
      this._spawnParticles(this.player.x, this.player.y, '#f87171', 16);
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Win / Lose evaluation
    if (this.player.hp <= 0) {
      return {
        type: 'game_over',
        title: 'Suit Integrity Lost',
        message: 'Thermal hazards overwhelmed the maintenance drone.',
        stats: [
          { label: 'Shift', value: `${this.level.id}/${CRUCIBLE_LEVELS.length}` },
          { label: 'Score', value: `${this.score}` },
        ],
      };
    }

    if (this.timeRemaining <= 0) {
      this.score += Math.round(this.player.hp * 2);
      const isFinal = this.levelIndex === CRUCIBLE_LEVELS.length - 1;
      if (isFinal) {
        return {
          type: 'victory',
          title: 'Autoclave Stabilized',
          message: 'You survived all 3 thermal sterilization shifts!',
          stats: [
            { label: 'Final Score', value: `${this.score}` },
            { label: 'Suit HP', value: `${Math.ceil(this.player.hp)}%` },
          ],
        };
      }
      return {
        type: 'level_complete',
        title: `${this.level.name} Cleared`,
        message: 'Chamber pressure stabilized. Prepare for the next sterilization cycle.',
        stats: [
          { label: 'Score', value: `${this.score}` },
          { label: 'Suit HP', value: `${Math.ceil(this.player.hp)}%` },
        ],
      };
    }

    return null;
  }

  getHUDData() {
    return {
      gameTitle: 'Crucible Autoclave',
      levelLabel: this.level.name,
      stats: [
        { label: 'Integrity', value: `${Math.ceil(this.player.hp)}%` },
        { label: 'Heat', value: `${Math.round(this.chamberHeat)}%` },
        { label: 'Time', value: `${this.timeRemaining.toFixed(1)}s` },
        { label: 'Score', value: `${this.score}` },
      ],
      hint: 'WASD / Arrows: Move | Space: Dash | Stand on glowing Amber Valves (or press E) to vent Heat | Collect Blue Coolant',
    };
  }

  render(ctx) {
    // Background steel casing
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, this.width, this.height);

    // Arena floor
    const b = this.arenaBounds;
    ctx.fillStyle = '#1b1918';
    ctx.fillRect(b.x, b.y, b.width, b.height);

    // Floor grate grid
    ctx.strokeStyle = 'rgba(251, 146, 60, 0.08)';
    ctx.lineWidth = 1;
    for (let x = b.x; x <= b.x + b.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x, b.y + b.height);
      ctx.stroke();
    }
    for (let y = b.y; y <= b.y + b.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + b.width, y);
      ctx.stroke();
    }

    // Overheat border glow
    if (this.chamberHeat > 70) {
      const alpha = ((this.chamberHeat - 70) / 30) * 0.35;
      ctx.strokeStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(b.x + 7, b.y + 7, b.width - 14, b.height - 14);
    }

    // Chamber wall frame
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x, b.y, b.width, b.height);

    // Heat Sink pads
    for (const pad of this.level.heatSinks) {
      ctx.fillStyle = 'rgba(14, 116, 144, 0.32)';
      ctx.fillRect(pad.x, pad.y, pad.width, pad.height);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.strokeRect(pad.x, pad.y, pad.width, pad.height);
      ctx.fillStyle = '#a5f3fc';
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HEAT SINK', pad.x + pad.width / 2, pad.y + pad.height / 2 + 4);
    }

    // Steam vents
    for (const vent of this.vents) {
      ctx.save();
      if (vent.phase === 'telegraph') {
        const progress = 1 - vent.timer / vent.duration;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.beginPath();
        ctx.arc(vent.x, vent.y, vent.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(vent.x, vent.y, vent.radius * progress, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const grad = ctx.createRadialGradient(vent.x, vent.y, 4, vent.x, vent.y, vent.radius);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.5, 'rgba(251, 146, 60, 0.78)');
        grad.addColorStop(1, 'rgba(234, 88, 12, 0.12)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(vent.x, vent.y, vent.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Relief valves
    for (const valve of this.valves) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(valve.x, valve.y, valve.radius, 0, Math.PI * 2);
      ctx.fillStyle = valve.active ? 'rgba(245, 158, 11, 0.25)' : 'rgba(51, 65, 85, 0.45)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = valve.active ? '#fbbf24' : '#475569';
      ctx.stroke();

      // Valve cross spokes
      ctx.strokeStyle = valve.active ? '#fef08a' : '#64748b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(valve.x - 10, valve.y);
      ctx.lineTo(valve.x + 10, valve.y);
      ctx.moveTo(valve.x, valve.y - 10);
      ctx.lineTo(valve.x, valve.y + 10);
      ctx.stroke();

      if (valve.active && valve.progress > 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(
          valve.x,
          valve.y,
          valve.radius + 6,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * Math.min(1, valve.progress)
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    // Steel pillars
    for (const pillar of this.level.pillars) {
      ctx.fillStyle = '#293241';
      ctx.fillRect(pillar.x, pillar.y, pillar.width, pillar.height);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(pillar.x, pillar.y, pillar.width, pillar.height);
    }

    // Coolant pickups
    for (const cell of this.coolants) {
      const bob = Math.sin(cell.pulse) * 2.5;
      ctx.save();
      ctx.fillStyle = '#0ea5e9';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(cell.x, cell.y + bob, cell.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(cell.x - 2, cell.y + bob - 6, 4, 12);
      ctx.fillRect(cell.x - 6, cell.y + bob - 2, 12, 4);
      ctx.restore();
    }

    // Molten slag orbs
    for (const orb of this.slagOrbs) {
      ctx.save();
      const grad = ctx.createRadialGradient(orb.x - 3, orb.y - 3, 2, orb.x, orb.y, orb.radius);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.55, '#f97316');
      grad.addColorStop(1, '#991b1b');
      ctx.fillStyle = grad;
      ctx.shadowColor = '#f97316';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Player drone
    this._renderPlayer(ctx);

    // Top-left & top-right chamber bars
    this._renderChamberBars(ctx);
  }

  _renderPlayer(ctx) {
    const p = this.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.facingAngle);

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    if (p.dashTimer > 0) {
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.droneLoaded) {
      const size = p.radius * 2.4;
      ctx.drawImage(this.droneImage, -size / 2, -size / 2, size, size);
    } else {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(6, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _renderChamberBars(ctx) {
    // Health bar (top-left above arena)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(40, 14, 210, 16);
    const hpRatio = Math.max(0, this.player.hp / this.player.maxHp);
    ctx.fillStyle = hpRatio > 0.35 ? '#34d399' : '#f87171';
    ctx.fillRect(42, 16, 206 * hpRatio, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`SUIT HP: ${Math.ceil(this.player.hp)}%`, 48, 26);

    // Heat bar (top-right above arena)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(this.width - 250, 14, 210, 16);
    const heatRatio = Math.max(0, Math.min(1, this.chamberHeat / 100));
    ctx.fillStyle = heatRatio > 0.75 ? '#ef4444' : '#f59e0b';
    ctx.fillRect(this.width - 248, 16, 206 * heatRatio, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.textAlign = 'right';
    ctx.fillText(`HEAT: ${Math.round(this.chamberHeat)}%`, this.width - 48, 26);
  }
}
