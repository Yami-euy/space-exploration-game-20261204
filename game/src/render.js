// ARUNIKA — canvas rendering: the starfield, the star, each world's
// procedural surface, the belt, the station, the ship and the minimap.

ARUNIKA.VIEW_W = 1280;
ARUNIKA.VIEW_H = 800;

ARUNIKA.drawWorld = function drawWorld(ctx, now) {
  const s = ARUNIKA.state;
  const cam = s.camera;
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, ARUNIKA.VIEW_W, ARUNIKA.VIEW_H);

  // Nebula wash, fixed in world space so it parallaxes with the camera.
  ARUNIKA.drawNebula(ctx, cam);
  ARUNIKA.drawStars(ctx, cam, now);
  ARUNIKA.drawStar(ctx, cam, now);
  for (const rock of ARUNIKA.BELT) ARUNIKA.drawRock(ctx, cam, rock);
  ARUNIKA.drawStation(ctx, cam, now);
  for (const planet of ARUNIKA.PLANETS) ARUNIKA.drawPlanet(ctx, cam, planet, now);
  ARUNIKA.drawArk(ctx, cam, now);
  ARUNIKA.drawWaypoint(ctx, cam);
  ARUNIKA.drawParticles(ctx, cam);
  ARUNIKA.drawShip(ctx, cam, now);
  ARUNIKA.drawScanRing(ctx, cam, now);
  if (s.flare.phase === 'active' && !s.docked) ARUNIKA.drawFlareTint(ctx);
};

ARUNIKA.drawNebula = function drawNebula(ctx, cam) {
  const blobs = [
    { x: -900, y: 700, r: 900, color: 'rgba(80, 40, 140, 0.10)' },
    { x: 1400, y: -900, r: 800, color: 'rgba(20, 90, 120, 0.10)' },
    { x: 300, y: 1600, r: 700, color: 'rgba(140, 60, 40, 0.08)' },
    { x: -1600, y: -1200, r: 750, color: 'rgba(40, 100, 60, 0.08)' },
  ];
  for (const b of blobs) {
    const sx = b.x - cam.x;
    const sy = b.y - cam.y;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, b.r);
    g.addColorStop(0, b.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - b.r, sy - b.r, b.r * 2, b.r * 2);
  }
};

ARUNIKA.drawStars = function drawStars(ctx, cam, now) {
  for (const star of ARUNIKA.STARS) {
    const sx = star.x - cam.x;
    const sy = star.y - cam.y;
    if (sx < -10 || sx > ARUNIKA.VIEW_W + 10 || sy < -10 || sy > ARUNIKA.VIEW_H + 10) continue;
    const tw = 0.55 + 0.45 * Math.sin(now / 700 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffe6c0' : '#dfeaff';
    ctx.fillRect(sx, sy, star.size, star.size);
  }
  ctx.globalAlpha = 1;
};

ARUNIKA.drawStar = function drawStar(ctx, cam, now) {
  const star = ARUNIKA.STAR;
  const sx = star.x - cam.x;
  const sy = star.y - cam.y;
  const pulse = 1 + 0.03 * Math.sin(now / 900);
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 220, 130, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - star.radius * 3.2, sy - star.radius * 3.2, star.radius * 6.4, star.radius * 6.4);
  const body = ctx.createRadialGradient(sx - 30, sy - 30, 10, sx, sy, star.radius * pulse);
  body.addColorStop(0, '#fff7d6');
  body.addColorStop(0.55, '#ffd76a');
  body.addColorStop(1, '#ff9a2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, star.radius * pulse, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BINTANG ARUNIKA', sx, sy + star.radius + 24);
};

ARUNIKA.drawPlanet = function drawPlanet(ctx, cam, planet, now) {
  const s = ARUNIKA.state;
  const sx = planet.x - cam.x;
  const sy = planet.y - cam.y;
  if (sx < -planet.radius - 90 || sx > ARUNIKA.VIEW_W + planet.radius + 90 ||
      sy < -planet.radius - 90 || sy > ARUNIKA.VIEW_H + planet.radius + 90) return;
  const surveyed = !!s.surveyed[planet.id];
  // Soft atmosphere halo.
  const halo = ctx.createRadialGradient(sx, sy, planet.radius * 0.8, sx, sy, planet.radius * 1.5);
  halo.addColorStop(0, planet.color + '44');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - planet.radius * 1.5, sy - planet.radius * 1.5, planet.radius * 3, planet.radius * 3);

  const body = ctx.createRadialGradient(
    sx - planet.radius * 0.35, sy - planet.radius * 0.35, planet.radius * 0.1,
    sx, sy, planet.radius);
  body.addColorStop(0, planet.color);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, planet.radius, 0, ARUNIKA.TAU);
  ctx.fill();
  ARUNIKA.drawPlanetSurface(ctx, sx, sy, planet, now);

  // Ring for the storm world and the anomaly world.
  if (planet.kind === 'storm' || planet.kind === 'anomaly') {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.4);
    ctx.strokeStyle = planet.kind === 'storm' ? 'rgba(216, 178, 94, 0.55)' : 'rgba(155, 110, 232, 0.6)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, planet.radius * 1.55, planet.radius * 0.42, 0, 0, ARUNIKA.TAU);
    ctx.stroke();
    ctx.restore();
  }

  // Surveyed marker.
  if (surveyed) {
    ctx.strokeStyle = '#7dff9b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + 12, 0, ARUNIKA.TAU);
    ctx.stroke();
  }
  // Scan-range hint when this planet is the nearest scannable one.
  const target = ARUNIKA.nearestScannable();
  if (target && target.id === planet.id && !s.scan) {
    ctx.strokeStyle = 'rgba(125, 255, 155, 0.5)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, planet.radius + ARUNIKA.SCAN_RANGE, 0, ARUNIKA.TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.name.toUpperCase(), sx, sy + planet.radius + 24);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = surveyed ? '#7dff9b' : '#ffd76a';
  ctx.fillText(surveyed ? '✓ TERSURVEI — ' + planet.resource.toUpperCase() + ' +' + planet.amount
    : 'tekan E dalam jangkauan untuk memindai', sx, sy + planet.radius + 44);
};

ARUNIKA.drawPlanetSurface = function drawPlanetSurface(ctx, sx, sy, planet, now) {
  const r = planet.radius;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, ARUNIKA.TAU);
  ctx.clip();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  if (planet.kind === 'volcanic' || planet.kind === 'lava') {
    // Lava cracks.
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 5; i += 1) {
      const y = sy - r * 0.6 + i * r * 0.3;
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.9, y);
      ctx.bezierCurveTo(sx - r * 0.3, y - 8, sx + r * 0.2, y + 10, sx + r * 0.9, y - 4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 210, 62, 0.5)';
    ctx.beginPath();
    ctx.arc(sx + r * 0.3, sy + r * 0.2, r * 0.22, 0, ARUNIKA.TAU);
    ctx.fill();
  } else if (planet.kind === 'ocean') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(sx - r * 0.4 + i * r * 0.25, sy - r * 0.3 + i * r * 0.28, r * 0.42, r * 0.13, -0.3, 0, ARUNIKA.TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20, 120, 90, 0.55)';
    ctx.beginPath();
    ctx.ellipse(sx + r * 0.1, sy + r * 0.35, r * 0.5, r * 0.2, 0.2, 0, ARUNIKA.TAU);
    ctx.fill();
  } else if (planet.kind === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx - r * 0.7 + i * r * 0.3, sy - r * 0.2);
      ctx.lineTo(sx - r * 0.5 + i * r * 0.3, sy + r * 0.5);
      ctx.lineTo(sx - r * 0.3 + i * r * 0.3, sy - r * 0.1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (planet.kind === 'anomaly') {
    const swirl = (now / 2400) % ARUNIKA.TAU;
    ctx.strokeStyle = 'rgba(230, 200, 255, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(sx, sy, r * (0.25 + i * 0.22), swirl + i, swirl + i + 3.6);
      ctx.stroke();
    }
  } else {
    // Barren / storm: crater dots and dust bands.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    const spots = [[-0.4, -0.3, 0.16], [0.3, 0.1, 0.2], [-0.1, 0.45, 0.13], [0.45, -0.35, 0.11]];
    for (const spot of spots) {
      ctx.beginPath();
      ctx.arc(sx + spot[0] * r, sy + spot[1] * r, spot[2] * r, 0, ARUNIKA.TAU);
      ctx.fill();
    }
    if (planet.kind === 'storm') {
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(sx, sy, r * (0.4 + i * 0.2), now / 3000 + i, now / 3000 + i + 2.2);
        ctx.stroke();
      }
    }
  }
  // Night side shading.
  const shade = ctx.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
};

ARUNIKA.drawRock = function drawRock(ctx, cam, rock) {
  const sx = rock.x - cam.x;
  const sy = rock.y - cam.y;
  if (sx < -60 || sx > ARUNIKA.VIEW_W + 60 || sy < -60 || sy > ARUNIKA.VIEW_H + 60) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rock.angle);
  ctx.fillStyle = 'rgb(' + rock.shade + ',' + (rock.shade - 8) + ',' + (rock.shade - 20) + ')';
  ctx.beginPath();
  const n = rock.points.length;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * ARUNIKA.TAU;
    const rr = rock.size * rock.points[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
};

ARUNIKA.drawStation = function drawStation(ctx, cam, now) {
  const st = ARUNIKA.STATION;
  const sx = st.x - cam.x;
  const sy = st.y - cam.y;
  const spin = now / 4000;
  ctx.save();
  ctx.translate(sx, sy);
  // Docking ring.
  ctx.strokeStyle = '#8fd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius + 14, 0, ARUNIKA.TAU);
  ctx.stroke();
  ctx.rotate(spin);
  for (let i = 0; i < 3; i += 1) {
    ctx.rotate((ARUNIKA.TAU / 3));
    ctx.fillStyle = '#c8d8e8';
    ctx.fillRect(-6, -st.radius - 10, 12, 20);
  }
  ctx.restore();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#e8f2fa';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.fillStyle = '#2a6ea8';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PELABUHAN ARUNIKA', sx, sy + st.radius + 40);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = ARUNIKA.state.docked ? '#7dff9b' : '#ffd76a';
  ctx.fillText(ARUNIKA.state.docked ? '● TERDOK — BAHAN BAKAR & LAMBUNG DIPULIHKAN'
    : 'dok di sini untuk isi bahan bakar & jual muatan', sx, sy + st.radius + 60);
};

ARUNIKA.drawArk = function drawArk(ctx, cam, now) {
  const ark = ARUNIKA.ARK;
  const s = ARUNIKA.state;
  const sx = ark.x - cam.x;
  const sy = ark.y - cam.y;
  const bob = Math.sin(now / 1200) * 4;
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.rotate(-0.35 + Math.sin(now / 3000) * 0.05);
  ctx.fillStyle = '#d8c890';
  ctx.beginPath();
  ctx.moveTo(-34, -10);
  ctx.lineTo(26, -14);
  ctx.lineTo(40, 0);
  ctx.lineTo(26, 12);
  ctx.lineTo(-30, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a7a45';
  ctx.fillRect(-18, -16, 22, 8);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(8, 0, 5, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.restore();
  // Blinking beacon so the lost ark can be found in the belt.
  const blink = (Math.sin(now / 350) + 1) / 2;
  ctx.fillStyle = 'rgba(255, 220, 120, ' + (0.35 + 0.65 * blink) + ')';
  ctx.beginPath();
  ctx.arc(sx, sy + bob - 22, 4 + 3 * blink, 0, ARUNIKA.TAU);
  ctx.fill();
  if (!s.surveyed[ark.id]) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('? SINYAL TAK DIKENAL', sx, sy + bob + 34);
  } else {
    ctx.fillStyle = '#7dff9b';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ BAHTERA ARUNIKA DITEMUKAN', sx, sy + bob + 34);
  }
};

ARUNIKA.drawWaypoint = function drawWaypoint(ctx, cam) {
  const s = ARUNIKA.state;
  if (!s.waypoint) return;
  const sx = s.waypoint.x - cam.x;
  const sy = s.waypoint.y - cam.y;
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.7)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(s.ship.x - cam.x, s.ship.y - cam.y);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, ARUNIKA.TAU);
  ctx.stroke();
};

ARUNIKA.drawParticles = function drawParticles(ctx, cam) {
  const s = ARUNIKA.state;
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, ARUNIKA.TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

ARUNIKA.drawShip = function drawShip(ctx, cam, now) {
  const s = ARUNIKA.state;
  const ship = s.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (s.thrusting) {
    const flick = 14 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept surveyor silhouette, amber with a teal stripe.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2ec4b6';
  ctx.fillRect(-4, -3, 12, 6);
  ctx.fillStyle = '#dff6ff';
  ctx.beginPath();
  ctx.arc(8, 0, 3.5, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.restore();
  if (s.docked) return;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KRI ARUNIKA-1', sx, sy - 26);
};

ARUNIKA.drawScanRing = function drawScanRing(ctx, cam, now) {
  const s = ARUNIKA.state;
  if (!s.scan) return;
  const target = ARUNIKA.worldById(s.scan.targetId);
  if (!target) return;
  const sx = target.x - cam.x;
  const sy = target.y - cam.y;
  const sweep = s.scan.progress * ARUNIKA.TAU;
  ctx.strokeStyle = '#7dff9b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(sx, sy, target.radius + 22, -Math.PI / 2, -Math.PI / 2 + sweep);
  ctx.stroke();
  ctx.fillStyle = '#7dff9b';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEMINDAI… ' + Math.floor(s.scan.progress * 100) + '%', sx, sy - target.radius - 30);
};

ARUNIKA.drawFlareTint = function drawFlareTint(ctx) {
  const g = ctx.createRadialGradient(640, 400, 100, 640, 400, 800);
  g.addColorStop(0, 'rgba(255, 120, 40, 0.05)');
  g.addColorStop(1, 'rgba(255, 120, 40, 0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARUNIKA.VIEW_W, ARUNIKA.VIEW_H);
};

// Minimap: whole cluster shrunk into a small canvas, ship as a bright dot.
ARUNIKA.drawMinimap = function drawMinimap() {
  const canvas = document.getElementById('minimap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const scale = W / (ARUNIKA.WORLD_RADIUS * 2 + 600);
  const toMap = function toMap(x, y) {
    return { x: W / 2 + x * scale, y: H / 2 + y * scale };
  };
  ctx.fillStyle = 'rgba(4, 8, 18, 0.85)';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 1900 * scale, 0, ARUNIKA.TAU);
  ctx.stroke();
  const star = toMap(ARUNIKA.STAR.x, ARUNIKA.STAR.y);
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(star.x, star.y, 5, 0, ARUNIKA.TAU);
  ctx.fill();
  for (const planet of ARUNIKA.PLANETS) {
    const p = toMap(planet.x, planet.y);
    ctx.fillStyle = ARUNIKA.state.surveyed[planet.id] ? '#7dff9b' : planet.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, ARUNIKA.TAU);
    ctx.fill();
  }
  const ark = toMap(ARUNIKA.ARK.x, ARUNIKA.ARK.y);
  ctx.fillStyle = ARUNIKA.state.surveyed[ARUNIKA.ARK.id] ? '#7dff9b' : '#ffe9a8';
  ctx.fillRect(ark.x - 3, ark.y - 3, 6, 6);
  const st = toMap(ARUNIKA.STATION.x, ARUNIKA.STATION.y);
  ctx.strokeStyle = '#8fd8ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(st.x - 4, st.y - 4, 8, 8);
  const ship = toMap(ARUNIKA.state.ship.x, ARUNIKA.state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 3.5, 0, ARUNIKA.TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeRect(ship.x - 6, ship.y - 6, 12, 12);
};
