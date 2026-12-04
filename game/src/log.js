// ARUNIKA — discovery log: timestamped entries of what the survey found,
// rendered into the log panel and kept to the last 40 entries.

ARUNIKA.addLog = function addLog(text, kind) {
  const s = ARUNIKA.state;
  s.logEntries.push({
    time: ARUNIKA.formatClock(s.missionTime),
    text: text,
    kind: kind || 'info',
  });
  if (s.logEntries.length > 40) s.logEntries.splice(0, s.logEntries.length - 40);
  ARUNIKA.renderLogPanel();
};

ARUNIKA.renderLogPanel = function renderLogPanel() {
  const panel = document.getElementById('log-list');
  if (!panel) return;
  const s = ARUNIKA.state;
  const shown = s.logEntries.slice(-9);
  panel.innerHTML = shown.map(function entryHtml(e) {
    return '<div class="log-line log-' + e.kind + '"><span class="log-time">' + e.time +
      '</span> ' + e.text + '</div>';
  }).join('') || '<div class="log-line">Belum ada temuan. Terbang ke sebuah dunia dan tekan E untuk memindai.</div>';
};

ARUNIKA.renderChecklist = function renderChecklist() {
  const list = document.getElementById('checklist');
  if (!list) return;
  const s = ARUNIKA.state;
  const rows = ARUNIKA.allSurveyTargets().map(function rowHtml(w) {
    const done = !!s.surveyed[w.id];
    const mark = done ? '✓' : '○';
    return '<div class="check-row' + (done ? ' done' : '') + '"><span class="check-mark">' + mark +
      '</span><span class="check-name">' + w.name + '</span><span class="check-res">' +
      (done ? w.resource.toUpperCase() + ' +' + w.amount : 'belum dipindai') + '</span></div>';
  }).join('');
  list.innerHTML = rows +
    '<div class="check-total">Disurvei: ' + ARUNIKA.surveyedCount() + ' / ' +
    ARUNIKA.allSurveyTargets().length + ' dunia</div>';
};

ARUNIKA.renderHud = function renderHud() {
  const s = ARUNIKA.state;
  const set = function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  };
  set('hud-fuel', Math.floor(s.ship.fuel) + '%');
  set('hud-hull', Math.floor(s.ship.hull) + '%');
  set('hud-ore', String(s.cargo.ore));
  set('hud-crystal', String(s.cargo.crystal));
  set('hud-data', String(s.cargo.data));
  set('hud-credits', String(s.credits));
  set('hud-time', ARUNIKA.formatClock(s.missionTime));
  const fuelBar = document.getElementById('bar-fuel');
  if (fuelBar) fuelBar.style.width = s.ship.fuel + '%';
  const hullBar = document.getElementById('bar-hull');
  if (hullBar) hullBar.style.width = s.ship.hull + '%';
  const flare = document.getElementById('flare-banner');
  if (flare) {
    if (s.flare.phase === 'warn') {
      flare.textContent = '⚠ SUAR MATAHARI DALAM ' + Math.ceil(s.flare.timer) + ' DETIK — CARI BAYANGAN PLANET / DOK';
      flare.className = 'flare-banner warn';
    } else if (s.flare.phase === 'active') {
      flare.textContent = '☀ SUAR MATAHARI AKTIF — RADIASI MERUSAK LAMBUNG DI RUANG TERBUKA';
      flare.className = 'flare-banner active';
    } else {
      flare.textContent = '';
      flare.className = 'flare-banner';
    }
  }
  const banner = document.getElementById('flash-banner');
  if (banner) {
    banner.textContent = s.missionTime < s.bannerUntil ? s.banner : '';
  }
  ARUNIKA.renderActionButtons();
};

ARUNIKA.renderActionButtons = function renderActionButtons() {
  const s = ARUNIKA.state;
  const scanBtn = document.getElementById('btn-scan');
  const dockBtn = document.getElementById('btn-dock');
  const target = s.scan ? ARUNIKA.worldById(s.scan.targetId) : ARUNIKA.nearestScannable();
  if (scanBtn) {
    if (s.scan) {
      scanBtn.textContent = 'MEMINDAI ' + (target ? target.name : '') + '… ' + Math.floor(s.scan.progress * 100) + '%';
      scanBtn.disabled = true;
    } else if (target) {
      scanBtn.textContent = 'PINDAI ' + target.name.toUpperCase() + '  [E]';
      scanBtn.disabled = false;
    } else {
      scanBtn.textContent = 'PINDAI  [E]';
      scanBtn.disabled = true;
    }
  }
  if (dockBtn) {
    if (s.docked) {
      dockBtn.textContent = 'LEPAS DOK  [E]';
      dockBtn.disabled = false;
    } else if (ARUNIKA.nearestDockable()) {
      dockBtn.textContent = 'DOK DI PELABUHAN  [E]';
      dockBtn.disabled = false;
    } else {
      dockBtn.textContent = 'DOK  [E]';
      dockBtn.disabled = true;
    }
  }
};

ARUNIKA.flashBanner = function flashBanner(text) {
  const s = ARUNIKA.state;
  s.banner = text;
  s.bannerUntil = s.missionTime + 4;
};
