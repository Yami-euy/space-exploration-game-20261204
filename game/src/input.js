// ARUNIKA — keyboard and mouse input: thrust, autopilot waypoints by
// clicking a world, scan and dock on E or on the on-screen buttons.

ARUNIKA.screenToWorld = function screenToWorld(sx, sy) {
  const s = ARUNIKA.state;
  return { x: s.camera.x + sx, y: s.camera.y + sy };
};

ARUNIKA.worldToScreen = function worldToScreen(wx, wy) {
  const s = ARUNIKA.state;
  return { x: wx - s.camera.x, y: wy - s.camera.y };
};

ARUNIKA.pickBodyAt = function pickBodyAt(wx, wy) {
  const bodies = [ARUNIKA.STATION].concat(ARUNIKA.PLANETS, [ARUNIKA.ARK]);
  for (const body of bodies) {
    if (ARUNIKA.distance(wx, wy, body.x, body.y) < body.radius + 30) return body;
  }
  return null;
};

ARUNIKA.handleCanvasClick = function handleCanvasClick(sx, sy) {
  const s = ARUNIKA.state;
  if (s.screen !== 'playing' || s.docked) return;
  const world = ARUNIKA.screenToWorld(sx, sy);
  const body = ARUNIKA.pickBodyAt(world.x, world.y);
  if (body) {
    s.waypoint = { x: body.x, y: body.y, targetId: body.id };
    s.selectedId = body.id;
    s.autopilot = true;
    const label = body.id === ARUNIKA.STATION.id ? 'Pelabuhan Arunika' : body.name;
    ARUNIKA.addLog('Autopilot: menuju ' + label + '.', 'info');
    ARUNIKA.audio.blip();
  } else {
    s.waypoint = { x: world.x, y: world.y, targetId: null };
    s.selectedId = null;
    s.autopilot = true;
  }
};

ARUNIKA.tryScan = function tryScan() {
  const s = ARUNIKA.state;
  if (s.screen !== 'playing' || s.docked || s.scan) return;
  const target = ARUNIKA.nearestScannable();
  if (!target) return;
  s.scan = { targetId: target.id, progress: 0 };
  ARUNIKA.addLog('Memindai ' + target.name + '…', 'info');
  ARUNIKA.audio.scanStart();
};

ARUNIKA.finishScan = function finishScan() {
  const s = ARUNIKA.state;
  const target = ARUNIKA.worldById(s.scan.targetId);
  s.scan = null;
  if (!target) return;
  s.surveyed[target.id] = true;
  s.cargo[target.resource] += target.amount;
  const found = target.id === ARUNIKA.ARK.id
    ? 'BAHTERA ARUNIKA DITEMUKAN! ' + target.blurb
    : target.name + ' tersurvei: +' + target.amount + ' ' + target.resource.toUpperCase() + '. ' + target.blurb;
  ARUNIKA.addLog(found, 'find');
  ARUNIKA.audio.chime();
  ARUNIKA.renderChecklist();
  if (ARUNIKA.missionComplete()) ARUNIKA.winMission();
};

ARUNIKA.tryDock = function tryDock() {
  const s = ARUNIKA.state;
  if (s.screen !== 'playing') return;
  if (s.docked) {
    ARUNIKA.undock();
    return;
  }
  const station = ARUNIKA.nearestDockable();
  if (!station) return;
  s.docked = true;
  s.ship.vx = 0;
  s.ship.vy = 0;
  s.ship.x = station.x + station.radius + 30;
  s.ship.y = station.y;
  s.waypoint = null;
  s.autopilot = false;
  ARUNIKA.addLog('Terdok di Pelabuhan Arunika. Bahan bakar & lambung dipulihkan.', 'info');
  ARUNIKA.audio.dock();
};

ARUNIKA.undock = function undock() {
  const s = ARUNIKA.state;
  if (!s.docked) return;
  s.docked = false;
  s.ship.x = ARUNIKA.STATION.x + ARUNIKA.STATION.radius + 60;
  s.ship.y = ARUNIKA.STATION.y + 40;
  s.ship.vx = 40;
  s.ship.vy = 0;
  ARUNIKA.addLog('Lepas dok. Selamat terbang, Kapten.', 'info');
};

ARUNIKA.serviceAtDock = function serviceAtDock(dt) {
  const s = ARUNIKA.state;
  if (!s.docked) return;
  s.ship.fuel = Math.min(100, s.ship.fuel + 40 * dt);
  s.ship.hull = Math.min(100, s.ship.hull + 12 * dt);
  const sold = s.cargo.ore * ARUNIKA.PRICES.ore +
    s.cargo.crystal * ARUNIKA.PRICES.crystal +
    s.cargo.data * ARUNIKA.PRICES.data;
  if (sold > 0) {
    s.credits += sold;
    ARUNIKA.addLog('Muatan dijual di pelabuhan: +' + sold + ' kredit.', 'info');
    s.cargo.ore = 0;
    s.cargo.crystal = 0;
    s.cargo.data = 0;
    ARUNIKA.audio.chime();
  }
};

ARUNIKA.bindInput = function bindInput() {
  const s = ARUNIKA.state;
  const canvas = document.getElementById('game-canvas');
  window.addEventListener('keydown', function onKeyDown(ev) {
    if (ev.repeat) return;
    s.keys[ev.code] = true;
    if (ev.code === 'KeyE') {
      if (s.docked || ARUNIKA.nearestDockable()) ARUNIKA.tryDock();
      else ARUNIKA.tryScan();
    }
    if (ev.code === 'KeyM') ARUNIKA.toggleMute();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(ev.code)) {
      ev.preventDefault();
    }
  });
  window.addEventListener('keyup', function onKeyUp(ev) {
    s.keys[ev.code] = false;
  });
  canvas.addEventListener('click', function onCanvasClick(ev) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = ARUNIKA.VIEW_W / rect.width;
    const scaleY = ARUNIKA.VIEW_H / rect.height;
    ARUNIKA.handleCanvasClick(
      (ev.clientX - rect.left) * scaleX,
      (ev.clientY - rect.top) * scaleY);
  });
  canvas.addEventListener('mousemove', function onMouseMove(ev) {
    const rect = canvas.getBoundingClientRect();
    s.mouse.x = (ev.clientX - rect.left) * (ARUNIKA.VIEW_W / rect.width);
    s.mouse.y = (ev.clientY - rect.top) * (ARUNIKA.VIEW_H / rect.height);
  });
  const wire = function wireButton(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  wire('btn-scan', ARUNIKA.tryScan);
  wire('btn-dock', ARUNIKA.tryDock);
  wire('btn-mute', ARUNIKA.toggleMute);
  wire('btn-restart', ARUNIKA.restartMission);
  wire('btn-start', ARUNIKA.startMission);
  wire('btn-again', ARUNIKA.restartMission);
  wire('btn-retry', ARUNIKA.restartMission);
};
