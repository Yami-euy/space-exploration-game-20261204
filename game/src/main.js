// ARUNIKA — the game loop and mission flow: title, playing, won, lost.
// Ties the modules together: physics steps, rendering draws, the HUD
// updates, and the win/lose conditions are checked here.

ARUNIKA.startMission = function startMission() {
  const s = ARUNIKA.state;
  s.screen = 'playing';
  s.startedAt = performance.now();
  ARUNIKA.audio.unlock();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  ARUNIKA.addLog('Misi dimulai. Survei 7 dunia dan temukan Bahtera Arunika.', 'info');
  ARUNIKA.addLog('Pelabuhan Arunika di dekat bintang — dok untuk isi bahan bakar.', 'info');
  ARUNIKA.renderChecklist();
};

ARUNIKA.restartMission = function restartMission() {
  const muted = ARUNIKA.state.muted;
  ARUNIKA.state = ARUNIKA.freshState();
  ARUNIKA.state.muted = muted;
  ARUNIKA.state.screen = 'playing';
  ARUNIKA.state.startedAt = performance.now();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('end-screen').classList.add('hidden');
  document.getElementById('log-list').innerHTML = '';
  ARUNIKA.addLog('Misi dimulai ulang. Survei 7 dunia dan temukan Bahtera Arunika.', 'info');
  ARUNIKA.renderChecklist();
  ARUNIKA.renderHud();
};

ARUNIKA.winMission = function winMission() {
  const s = ARUNIKA.state;
  s.screen = 'won';
  const timeBonus = Math.max(0, 3000 - Math.floor(s.missionTime) * 5);
  s.finalScore = s.credits + 500 * ARUNIKA.surveyedCount() + timeBonus;
  s.endReason = 'Seluruh gugus Arunika tersurvei. Bahtera Arunika ditemukan, ' +
    'log kapten kembali ke Pelabuhan. Misi selesai, Kapten!';
  ARUNIKA.audio.win();
  ARUNIKA.showEndScreen(true);
};

ARUNIKA.loseMission = function loseMission(reason) {
  const s = ARUNIKA.state;
  s.screen = 'lost';
  s.endReason = reason;
  ARUNIKA.audio.lose();
  ARUNIKA.audio.thrust(false);
  ARUNIKA.showEndScreen(false);
};

ARUNIKA.showEndScreen = function showEndScreen(won) {
  const s = ARUNIKA.state;
  const end = document.getElementById('end-screen');
  document.getElementById('end-title').textContent = won ? '★ MISI SELESAI ★' : '✕ MISI GAGAL ✕';
  document.getElementById('end-title').className = won ? 'end-title won' : 'end-title lost';
  document.getElementById('end-reason').textContent = s.endReason;
  document.getElementById('end-stats').textContent =
    'Skor: ' + s.finalScore + '  •  Kredit: ' + s.credits +
    '  •  Dunia tersurvei: ' + ARUNIKA.surveyedCount() + ' / ' + ARUNIKA.allSurveyTargets().length +
    '  •  Waktu: ' + ARUNIKA.formatClock(s.missionTime);
  document.getElementById('btn-again').classList.toggle('hidden', !won);
  document.getElementById('btn-retry').classList.toggle('hidden', won);
  end.classList.remove('hidden');
};

ARUNIKA.updateCamera = function updateCamera(dt) {
  const s = ARUNIKA.state;
  const wantX = s.ship.x - ARUNIKA.VIEW_W / 2;
  const wantY = s.ship.y - ARUNIKA.VIEW_H / 2;
  const k = 1 - Math.pow(0.001, dt);
  s.camera.x += (wantX - s.camera.x) * k;
  s.camera.y += (wantY - s.camera.y) * k;
};

ARUNIKA.step = function step(dt) {
  const s = ARUNIKA.state;
  if (s.screen !== 'playing') return;
  s.missionTime += dt;
  s.thrusting = false;
  if (s.docked) {
    ARUNIKA.serviceAtDock(dt);
  } else {
    ARUNIKA.steerShip(dt);
    ARUNIKA.resolveCollisions(dt);
    ARUNIKA.updateFlare(dt);
    if (s.scan) {
      s.scan.progress += dt / 2;
      if (s.scan.progress >= 1) ARUNIKA.finishScan();
    }
    // Stranded: no fuel, barely moving, far from the station.
    const speed = Math.hypot(s.ship.vx, s.ship.vy);
    if (s.ship.fuel <= 0 && speed < 8) {
      s.strandedTimer += dt;
      if (s.strandedTimer > 4) {
        ARUNIKA.loseMission('Bahan bakar habis dan kapal terdampar di ruang hampa. ' +
          'Rute pulang ke Pelabuhan Arunika terlalu jauh.');
        return;
      }
    } else {
      s.strandedTimer = 0;
    }
    if (s.ship.hull <= 0) {
      ARUNIKA.loseMission('Lambung kapal hancur. KRI Arunika-1 hilang di antara bintang.');
      return;
    }
  }
  ARUNIKA.updateBeltDrift(dt);
  ARUNIKA.updateParticles(dt);
  ARUNIKA.updateCamera(dt);
};

ARUNIKA.frame = function frame(now) {
  const dt = Math.min(0.05, (now - (ARUNIKA.lastNow || now)) / 1000 || 0.016);
  ARUNIKA.lastNow = now;
  ARUNIKA.step(dt);
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  if (ARUNIKA.state.screen === 'title') {
    // Attract view: slow drift around the station and the star.
    ARUNIKA.state.camera.x = -640 + Math.sin(now / 9000) * 220;
    ARUNIKA.state.camera.y = -400 + Math.cos(now / 11000) * 160;
  }
  ARUNIKA.drawWorld(ctx, now);
  ARUNIKA.drawMinimap();
  if (ARUNIKA.state.screen !== 'title') ARUNIKA.renderHud();
  ARUNIKA.audio.thrust(ARUNIKA.state.thrusting && ARUNIKA.state.screen === 'playing');
  requestAnimationFrame(ARUNIKA.frame);
};

ARUNIKA.boot = function boot() {
  const canvas = document.getElementById('game-canvas');
  canvas.width = ARUNIKA.VIEW_W;
  canvas.height = ARUNIKA.VIEW_H;
  ARUNIKA.bindInput();
  ARUNIKA.renderChecklist();
  ARUNIKA.renderLogPanel();
  ARUNIKA.renderHud();
  requestAnimationFrame(ARUNIKA.frame);
};

window.addEventListener('DOMContentLoaded', ARUNIKA.boot);
