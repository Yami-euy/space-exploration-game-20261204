// ARUNIKA — flight physics: thrust with inertia, autopilot steering,
// asteroid and planet collisions, fuel, solar flares and docking.

ARUNIKA.steerShip = function steerShip(dt) {
  const s = ARUNIKA.state;
  const ship = s.ship;
  const keys = s.keys;
  let thrustInput = 0;
  let turnInput = 0;
  if (keys.ArrowUp || keys.KeyW) thrustInput = 1;
  if (keys.ArrowLeft || keys.KeyA) turnInput -= 1;
  if (keys.ArrowRight || keys.KeyD) turnInput += 1;
  if (keys.ArrowDown || keys.KeyS) thrustInput = -0.5;

  const manual = thrustInput !== 0 || turnInput !== 0;
  if (manual) {
    s.autopilot = false;
    s.waypoint = null;
  }

  if (s.autopilot && s.waypoint) {
    ARUNIKA.autopilotSteer(dt, s.waypoint);
  } else if (manual) {
    ship.angle += turnInput * 2.6 * dt;
    if (thrustInput !== 0 && ship.fuel > 0) {
      ARUNIKA.applyThrust(dt, thrustInput);
    }
  }

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > ARUNIKA.MAX_SPEED) {
    ship.vx = (ship.vx / speed) * ARUNIKA.MAX_SPEED;
    ship.vy = (ship.vy / speed) * ARUNIKA.MAX_SPEED;
  }
  // Gentle drag so the ship eventually coasts to a stop.
  const drag = Math.pow(0.4, dt);
  ship.vx *= drag;
  ship.vy *= drag;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const edge = ARUNIKA.WORLD_RADIUS + 300;
  ship.x = ARUNIKA.clamp(ship.x, -edge, edge);
  ship.y = ARUNIKA.clamp(ship.y, -edge, edge);
};

ARUNIKA.applyThrust = function applyThrust(dt, power) {
  const s = ARUNIKA.state;
  const ship = s.ship;
  ship.vx += Math.cos(ship.angle) * ARUNIKA.THRUST * power * dt;
  ship.vy += Math.sin(ship.angle) * ARUNIKA.THRUST * power * dt;
  s.thrusting = true;
  s.ship.fuel = Math.max(0, s.ship.fuel - ARUNIKA.FUEL_DRAIN * dt);
  ARUNIKA.spawnExhaust();
};

ARUNIKA.autopilotSteer = function autopilotSteer(dt, target) {
  const s = ARUNIKA.state;
  const ship = s.ship;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - ship.angle;
  while (diff > Math.PI) diff -= ARUNIKA.TAU;
  while (diff < -Math.PI) diff += ARUNIKA.TAU;
  ship.angle += ARUNIKA.clamp(diff, -2.8 * dt, 2.8 * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  const cruise = ARUNIKA.clamp(dist * 0.55, 0, ARUNIKA.MAX_SPEED);
  const aligned = Math.abs(diff) < 0.5;
  if (dist > 60 && aligned && speed < cruise && ship.fuel > 0) {
    ARUNIKA.applyThrust(dt, 1);
  } else if (speed > cruise + 30) {
    // Brake: thrust backwards against the velocity.
    const brakeAngle = Math.atan2(-ship.vy, -ship.vx);
    let bd = brakeAngle - ship.angle;
    while (bd > Math.PI) bd -= ARUNIKA.TAU;
    while (bd < -Math.PI) bd += ARUNIKA.TAU;
    if (Math.abs(bd) < 0.9 && ship.fuel > 0) {
      ship.angle += ARUNIKA.clamp(bd, -2.8 * dt, 2.8 * dt);
      ARUNIKA.applyThrust(dt, 0.8);
    }
  }
  if (dist < 70) {
    s.waypoint = null;
    s.autopilot = false;
  }
};

ARUNIKA.spawnExhaust = function spawnExhaust() {
  const s = ARUNIKA.state;
  const ship = s.ship;
  const back = ship.angle + Math.PI;
  s.particles.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    life: 0.4,
    max: 0.4,
    size: 2.5,
    color: '#ffb347',
  });
  if (s.particles.length > 220) s.particles.splice(0, s.particles.length - 220);
};

ARUNIKA.updateParticles = function updateParticles(dt) {
  const s = ARUNIKA.state;
  for (let i = s.particles.length - 1; i >= 0; i -= 1) {
    const p = s.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) s.particles.splice(i, 1);
  }
};

ARUNIKA.resolveCollisions = function resolveCollisions(dt) {
  const s = ARUNIKA.state;
  const ship = s.ship;
  // Planets and the star: soft bounce, small hull scrape on a hard hit.
  const solids = ARUNIKA.PLANETS.concat([ARUNIKA.STAR, ARUNIKA.ARK]);
  for (const body of solids) {
    const d = ARUNIKA.distance(ship.x, ship.y, body.x, body.y);
    const min = body.radius + 14;
    if (d < min && d > 0.01) {
      const nx = (ship.x - body.x) / d;
      const ny = (ship.y - body.y) / d;
      const into = ship.vx * nx + ship.vy * ny;
      ship.x = body.x + nx * min;
      ship.y = body.y + ny * min;
      if (into < 0) {
        ship.vx -= 1.6 * into * nx;
        ship.vy -= 1.6 * into * ny;
        if (into < -90) {
          ship.hull = Math.max(0, ship.hull - 6);
          ARUNIKA.addLog('Lambung tergores ' + body.name + ' (-6).', 'warn');
          ARUNIKA.audio.thud();
        }
      }
    }
  }
  // Asteroids: a bump costs hull and knocks the ship away.
  for (const rock of ARUNIKA.BELT) {
    const d = ARUNIKA.distance(ship.x, ship.y, rock.x, rock.y);
    const min = rock.size + 13;
    if (d < min && d > 0.01) {
      const nx = (ship.x - rock.x) / d;
      const ny = (ship.y - rock.y) / d;
      const speed = Math.hypot(ship.vx, ship.vy);
      ship.x = rock.x + nx * min;
      ship.y = rock.y + ny * min;
      ship.vx = nx * Math.max(60, speed * 0.5);
      ship.vy = ny * Math.max(60, speed * 0.5);
      ship.hull = Math.max(0, ship.hull - 8);
      ARUNIKA.addLog('Menabrak asteroid di sabuk! Lambung -8.', 'warn');
      ARUNIKA.audio.thud();
      ARUNIKA.flashBanner('TABRAKAN ASTEROID — LAMBUNG -8');
    }
  }
};

ARUNIKA.updateBeltDrift = function updateBeltDrift(dt) {
  for (const rock of ARUNIKA.BELT) {
    rock.angle += rock.spin * dt;
    const r = Math.hypot(rock.x, rock.y);
    const a = Math.atan2(rock.y, rock.x) + (rock.drift * dt) / Math.max(1, r);
    rock.x = Math.cos(a) * r;
    rock.y = Math.sin(a) * r;
  }
};

ARUNIKA.shipInShadow = function shipInShadow() {
  const s = ARUNIKA.state;
  for (const body of ARUNIKA.PLANETS) {
    const d = ARUNIKA.distance(s.ship.x, s.ship.y, body.x, body.y);
    if (d > body.radius + 170) continue;
    // Behind the planet means the planet sits between ship and star.
    const toShip = { x: s.ship.x - body.x, y: s.ship.y - body.y };
    const toStar = { x: ARUNIKA.STAR.x - body.x, y: ARUNIKA.STAR.y - body.y };
    const dot = toShip.x * toStar.x + toShip.y * toStar.y;
    if (dot < 0) return true;
  }
  return false;
};

ARUNIKA.updateFlare = function updateFlare(dt) {
  const s = ARUNIKA.state;
  const flare = s.flare;
  flare.timer -= dt;
  if (flare.phase === 'calm' && flare.timer <= 0) {
    flare.phase = 'warn';
    flare.timer = ARUNIKA.FLARE_WARN;
    ARUNIKA.flashBanner('PERINGATAN: SUAR MATAHARI — CARI BAYANGAN PLANET ATAU DOK');
    ARUNIKA.audio.alarm();
    ARUNIKA.addLog('Peringatan suar matahari. Cari bayangan planet atau dok di stasiun.', 'warn');
  } else if (flare.phase === 'warn' && flare.timer <= 0) {
    flare.phase = 'active';
    flare.timer = ARUNIKA.FLARE_LENGTH;
    ARUNIKA.addLog('Suar matahari aktif! Radiasi menggerus lambung di ruang terbuka.', 'warn');
  } else if (flare.phase === 'active') {
    if (!s.docked && !ARUNIKA.shipInShadow()) {
      s.ship.hull = Math.max(0, s.ship.hull - 1.6 * dt);
    }
    if (flare.timer <= 0) {
      flare.phase = 'calm';
      flare.timer = ARUNIKA.FLARE_PERIOD;
      ARUNIKA.addLog('Suar matahari mereda. Ruang kembali aman.', 'info');
    }
  }
};

ARUNIKA.nearestDockable = function nearestDockable() {
  const s = ARUNIKA.state;
  const d = ARUNIKA.distance(s.ship.x, s.ship.y, ARUNIKA.STATION.x, ARUNIKA.STATION.y);
  const speed = Math.hypot(s.ship.vx, s.ship.vy);
  if (d < ARUNIKA.DOCK_RANGE && speed < 90) return ARUNIKA.STATION;
  return null;
};

ARUNIKA.nearestScannable = function nearestScannable() {
  const s = ARUNIKA.state;
  let best = null;
  let bestDist = Infinity;
  for (const world of ARUNIKA.allSurveyTargets()) {
    if (s.surveyed[world.id]) continue;
    const d = ARUNIKA.distance(s.ship.x, s.ship.y, world.x, world.y) - world.radius;
    if (d < ARUNIKA.SCAN_RANGE && d < bestDist) {
      best = world;
      bestDist = d;
    }
  }
  return best;
};
