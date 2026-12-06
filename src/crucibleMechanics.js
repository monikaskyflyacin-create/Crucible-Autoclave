import {
  circleVsCircle,
  circleVsRect,
  clampCircleToBounds,
  distance,
  resolveCircleRectOverlap,
} from './collision.js';

/**
 * Creates the player maintenance drone state.
 */
export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: 17,
    speed: 250,
    dashSpeed: 560,
    hp: 100,
    maxHp: 100,
    invulnTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    facingAngle: 0,
  };
}

/**
 * Updates player movement, dash ability, and pillar/wall collisions.
 */
export function updatePlayer(player, dt, input, arenaBounds, pillars) {
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (player.dashCooldown > 0) {
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  }

  const move = input.getMoveVector();
  if (move.x !== 0 || move.y !== 0) {
    player.facingAngle = Math.atan2(move.y, move.x);
  }

  const wantsDash = input.wasPressed('Space') || input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight');
  if (wantsDash && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    player.dashTimer = 0.18;
    player.dashCooldown = 1.3;
    if (move.x !== 0 || move.y !== 0) {
      player.dashDirX = move.x;
      player.dashDirY = move.y;
    } else {
      player.dashDirX = Math.cos(player.facingAngle);
      player.dashDirY = Math.sin(player.facingAngle);
    }
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.x += player.dashDirX * player.dashSpeed * dt;
    player.y += player.dashDirY * player.dashSpeed * dt;
  } else {
    player.x += move.x * player.speed * dt;
    player.y += move.y * player.speed * dt;
  }

  clampCircleToBounds(player, arenaBounds);
  for (const pillar of pillars) {
    resolveCircleRectOverlap(player, pillar);
  }
}

/**
 * Spawns bouncing molten slag orbs away from the player's starting position.
 */
export function createSlagOrbs(count, speed, arenaBounds, pillars, spawnPoint) {
  const orbs = [];
  for (let i = 0; i < count; i++) {
    let x = arenaBounds.x + 80;
    let y = arenaBounds.y + 80;
    for (let attempt = 0; attempt < 25; attempt++) {
      const candidateX = arenaBounds.x + 40 + Math.random() * (arenaBounds.width - 80);
      const candidateY = arenaBounds.y + 40 + Math.random() * (arenaBounds.height - 80);
      const farFromPlayer = distance(candidateX, candidateY, spawnPoint.x, spawnPoint.y) > 150;
      const hitsPillar = pillars.some((p) => circleVsRect({ x: candidateX, y: candidateY, radius: 16 }, p));
      if (farFromPlayer && !hitsPillar) {
        x = candidateX;
        y = candidateY;
        break;
      }
    }

    const angle = (Math.PI * 2 * i) / count + 0.45;
    orbs.push({
      x,
      y,
      radius: 14,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    });
  }
  return orbs;
}

/**
 * Moves slag orbs and bounces them cleanly off walls and pillars.
 */
export function updateSlagOrbs(orbs, dt, arenaBounds, pillars) {
  for (const orb of orbs) {
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;

    if (orb.x - orb.radius < arenaBounds.x) {
      orb.x = arenaBounds.x + orb.radius;
      orb.vx = Math.abs(orb.vx);
    } else if (orb.x + orb.radius > arenaBounds.x + arenaBounds.width) {
      orb.x = arenaBounds.x + arenaBounds.width - orb.radius;
      orb.vx = -Math.abs(orb.vx);
    }

    if (orb.y - orb.radius < arenaBounds.y) {
      orb.y = arenaBounds.y + orb.radius;
      orb.vy = Math.abs(orb.vy);
    } else if (orb.y + orb.radius > arenaBounds.y + arenaBounds.height) {
      orb.y = arenaBounds.y + arenaBounds.height - orb.radius;
      orb.vy = -Math.abs(orb.vy);
    }

    for (const pillar of pillars) {
      if (circleVsRect(orb, pillar)) {
        const prevX = orb.x - orb.vx * dt;
        const wasHorizontal = prevX + orb.radius <= pillar.x || prevX - orb.radius >= pillar.x + pillar.width;
        resolveCircleRectOverlap(orb, pillar);
        if (wasHorizontal) {
          orb.vx *= -1;
        } else {
          orb.vy *= -1;
        }
      }
    }
  }
}

/**
 * Finds a valid open position inside the chamber not overlapping pillars.
 */
export function findOpenPosition(arenaBounds, pillars, radius) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const x = arenaBounds.x + radius + 20 + Math.random() * (arenaBounds.width - (radius + 20) * 2);
    const y = arenaBounds.y + radius + 20 + Math.random() * (arenaBounds.height - (radius + 20) * 2);
    const blocked = pillars.some((p) => circleVsRect({ x, y, radius: radius + 10 }, p));
    if (!blocked) {
      return { x, y };
    }
  }
  return { x: arenaBounds.x + arenaBounds.width / 2, y: arenaBounds.y + arenaBounds.height / 2 };
}

/**
 * Applies damage to the player if not invulnerable or dashing.
 */
export function damagePlayer(player, amount) {
  if (player.invulnTimer > 0 || player.dashTimer > 0) {
    return false;
  }
  player.hp = Math.max(0, player.hp - amount);
  player.invulnTimer = 0.9;
  return true;
}

/**
 * Checks whether player overlaps any heat sink pad.
 */
export function isPlayerOnHeatSink(player, heatSinks) {
  return heatSinks.some((pad) => circleVsRect(player, pad));
}

/**
 * Checks whether player touches any active steam vent or bouncing slag orb.
 */
export function checkHazardHits(player, vents, orbs) {
  for (const vent of vents) {
    if (vent.phase === 'active' && circleVsCircle(player, vent)) {
      if (damagePlayer(player, 18)) return 'steam';
    }
  }
  for (const orb of orbs) {
    if (circleVsCircle(player, orb)) {
      if (damagePlayer(player, 14)) return 'slag';
    }
  }
  return null;
}
