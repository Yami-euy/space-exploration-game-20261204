// ARUNIKA — the star cluster: star, station, seven worlds, the lost ark
// and the asteroid belt. Positions are fixed so the map is learnable and
// the minimap always matches what the player sees.

ARUNIKA.STAR = { id: 'arunika', name: 'Bintang Arunika', x: 0, y: 0, radius: 150 };

ARUNIKA.STATION = {
  id: 'pelabuhan',
  name: 'Pelabuhan Arunika',
  x: -420,
  y: -260,
  radius: 52,
  blurb: 'Stasiun rumah. Isi bahan bakar, perbaiki lambung, jual muatan.',
};

ARUNIKA.PLANETS = [
  {
    id: 'krakatau', name: 'Krakatau Prime', kind: 'volcanic',
    x: 920, y: -720, radius: 72, color: '#e8641f', dark: '#7a2c08',
    resource: 'ore', amount: 42,
    blurb: 'Gunung berapi aktif. Bijih besi mengendap di aliran lava yang membeku.',
  },
  {
    id: 'banda', name: 'Banda Reef', kind: 'ocean',
    x: 1520, y: 320, radius: 64, color: '#1fa8a0', dark: '#0b4f4a',
    resource: 'crystal', amount: 30,
    blurb: 'Samudra dangkal bening. Kristal tumbuh seperti karang di laguna.',
  },
  {
    id: 'rajaampat', name: 'Raja Ampat Deep', kind: 'anomaly',
    x: -1240, y: 920, radius: 58, color: '#9b6ee8', dark: '#452a7d',
    resource: 'data', amount: 40,
    blurb: 'Anomali gravitasi berdenyut. Sinyal lama terperangkap di pusarannya.',
  },
  {
    id: 'komodo', name: 'Komodo Rock', kind: 'barren',
    x: -1620, y: -520, radius: 52, color: '#b08954', dark: '#5f4423',
    resource: 'ore', amount: 26,
    blurb: 'Batu tandus berangin. Reruntuhan kuno menandai bekas tambang.',
  },
  {
    id: 'toba', name: 'Toba Caldera', kind: 'ice',
    x: 620, y: 1320, radius: 66, color: '#bfe6f2', dark: '#5d8fa3',
    resource: 'crystal', amount: 35,
    blurb: 'Kaldera es raksasa. Kristal beku berkilau di bawah lapisan salju.',
  },
  {
    id: 'flores', name: 'Flores Ember', kind: 'lava',
    x: 1920, y: -1180, radius: 60, color: '#e83a2e', dark: '#6e130c',
    resource: 'crystal', amount: 25,
    blurb: 'Lautan lava yang retak. Kristal langka membeku di sela kerak.',
  },
  {
    id: 'sumbawa', name: 'Sumbawa Dust', kind: 'storm',
    x: -720, y: 1520, radius: 62, color: '#d8b25e', dark: '#7d6228',
    resource: 'data', amount: 35,
    blurb: 'Badai debu abadi. Arsip cuaca lama tersimpan di menara pengamat.',
  },
];

ARUNIKA.ARK = {
  id: 'bahtera', name: 'Bahtera Arunika', kind: 'ark',
  x: 1330, y: 1470, radius: 40, color: '#e8d9a0', dark: '#8a7a45',
  resource: 'data', amount: 50,
  blurb: 'Bahtera hilang dari ekspedisi pertama. Log kapten masih utuh di dalamnya.',
};

ARUNIKA.worldById = function worldById(id) {
  if (id === ARUNIKA.STATION.id) return ARUNIKA.STATION;
  if (id === ARUNIKA.ARK.id) return ARUNIKA.ARK;
  return ARUNIKA.PLANETS.find(function findPlanet(p) { return p.id === id; }) || null;
};

ARUNIKA.allSurveyTargets = function allSurveyTargets() {
  return ARUNIKA.PLANETS.concat([ARUNIKA.ARK]);
};

ARUNIKA.surveyedCount = function surveyedCount() {
  return ARUNIKA.allSurveyTargets().filter(function counted(w) {
    return ARUNIKA.state.surveyed[w.id];
  }).length;
};

ARUNIKA.missionComplete = function missionComplete() {
  return ARUNIKA.surveyedCount() === ARUNIKA.allSurveyTargets().length;
};

// The starfield: 420 stars placed once with the seeded generator.
ARUNIKA.buildStarfield = function buildStarfield() {
  const rand = ARUNIKA.mulberry32(20261204);
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    const angle = rand() * ARUNIKA.TAU;
    const radius = 200 + rand() * (ARUNIKA.WORLD_RADIUS + 700);
    stars.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      size: 0.6 + rand() * 1.9,
      twinkle: rand() * ARUNIKA.TAU,
      warm: rand() < 0.25,
    });
  }
  return stars;
};

// The asteroid belt: a ring of tumbling rocks between radii 1750 and 2150.
ARUNIKA.buildBelt = function buildBelt() {
  const rand = ARUNIKA.mulberry32(777);
  const rocks = [];
  for (let i = 0; i < 90; i += 1) {
    const angle = rand() * ARUNIKA.TAU;
    const radius = 1750 + rand() * 400;
    const size = 12 + rand() * 24;
    const points = [];
    const corners = 7 + Math.floor(rand() * 4);
    for (let c = 0; c < corners; c += 1) {
      points.push(0.7 + rand() * 0.5);
    }
    rocks.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      size: size,
      spin: (rand() - 0.5) * 0.4,
      angle: rand() * ARUNIKA.TAU,
      drift: (rand() - 0.5) * 6,
      points: points,
      shade: 90 + Math.floor(rand() * 60),
    });
  }
  return rocks;
};

ARUNIKA.STARS = ARUNIKA.buildStarfield();
ARUNIKA.BELT = ARUNIKA.buildBelt();
