// Builds public/data/{stars.bin,velocities.bin,catalog.json} from raw catalogues.
// Raw files are cached in .cache/ (not committed); the outputs are committed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SOURCES = {
  '.cache/hygdata_v41.csv':
    'https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv',
  '.cache/skyculture_modern.json':
    'https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern/index.json',
};
mkdirSync('.cache', { recursive: true });
mkdirSync('public/data', { recursive: true });
for (const [file, url] of Object.entries(SOURCES)) {
  if (existsSync(file)) continue;
  console.log('fetching', url);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

function parseCsvLine(line) {
  const out = [];
  let cur = '', q = false;
  for (const c of line) {
    if (c === '"') q = !q;
    else if (c === ',' && !q) { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

const [head, ...lines] = readFileSync('.cache/hygdata_v41.csv', 'utf8').trim().split(/\r?\n/);
const cols = parseCsvLine(head);
let stars = lines.map((l) => Object.fromEntries(parseCsvLine(l).map((v, i) => [cols[i], v])));

// The Sun is drawn as a body, not a catalogue star.
stars = stars.filter((s) => s.proper !== 'Sol' && s.mag !== '');
stars.sort((a, b) => a.mag - b.mag || a.id - b.id);

const EPS = (23.4392911 * Math.PI) / 180;
const ce = Math.cos(EPS), se = Math.sin(EPS);
// J2000 equatorial -> world (ecliptic, Y up): see docs/SPEC.md
const toWorld = (x, y, z) => {
  const ey = ce * y + se * z, ez = -se * y + ce * z;
  return [x, ez, -ey];
};

const SPECT_BV = { O: -0.3, B: -0.15, A: 0.1, F: 0.4, G: 0.65, K: 1.1, M: 1.55, C: 2.2, W: -0.3 };
const bvOf = (s) => (s.ci !== '' ? +s.ci : (SPECT_BV[s.spect?.[0]] ?? 0.6));

// 16 bytes per star: float32 x,y,z (pc, world frame), int16 absmag*1000, int16 B-V*1000
const buf = Buffer.alloc(stars.length * 16);
stars.forEach((s, i) => {
  const [x, y, z] = toWorld(+s.x, +s.y, +s.z);
  buf.writeFloatLE(x, i * 16);
  buf.writeFloatLE(y, i * 16 + 4);
  buf.writeFloatLE(z, i * 16 + 8);
  buf.writeInt16LE(Math.round(Math.max(-32, Math.min(32, +s.absmag)) * 1000), i * 16 + 12);
  buf.writeInt16LE(Math.round(Math.max(-1, Math.min(6, bvOf(s))) * 1000), i * 16 + 14);
});
writeFileSync('public/data/stars.bin', buf);

// Space velocities (pc/yr, world frame) for the naked-eye prefix, for proper motion.
const nakedEye = stars.findIndex((s) => +s.mag > 6.5);
const vel = Buffer.alloc(nakedEye * 12);
for (let i = 0; i < nakedEye; i++) {
  const s = stars[i];
  const known = +s.dist < 100000;
  const v = toWorld(+s.vx, +s.vy, +s.vz);
  v.forEach((c, k) => vel.writeFloatLE(known ? c : 0, i * 12 + k * 4));
}
writeFileSync('public/data/velocities.bin', vel);

const byHip = new Map(stars.map((s, i) => [+s.hip, i]).filter(([h]) => h));
const culture = JSON.parse(readFileSync('.cache/skyculture_modern.json', 'utf8'));
const constellations = culture.constellations.map((c) => ({
  id: c.id.split(' ').pop(),
  name: c.common_name.native ?? c.common_name.english,
  english: c.common_name.english,
  lines: c.lines.map((l) => l.filter((h) => typeof h === 'number').map((h) => {
    const i = byHip.get(h);
    if (i === undefined) throw new Error(`HIP ${h} in ${c.id} is not in the catalogue`);
    return i;
  })),
}));

const GREEK = { Alp: 'α', Bet: 'β', Gam: 'γ', Del: 'δ', Eps: 'ε', Zet: 'ζ', Eta: 'η', The: 'θ', Iot: 'ι', Kap: 'κ', Lam: 'λ', Mu: 'μ', Nu: 'ν', Xi: 'ξ', Omi: 'ο', Pi: 'π', Rho: 'ρ', Sig: 'σ', Tau: 'τ', Ups: 'υ', Phi: 'φ', Chi: 'χ', Psi: 'ψ', Ome: 'ω' };
const named = [];
stars.forEach((s, i) => {
  let name = s.proper;
  if (!name && s.bayer && +s.mag < 5) {
    const [g, n] = s.bayer.split('-');
    if (GREEK[g]) name = `${GREEK[g]}${n ?? ''} ${s.con}`;
  }
  if (name) named.push([i, name, s.con, s.spect, s.proper ? 1 : 0]);
});

writeFileSync('public/data/catalog.json', JSON.stringify({ count: stars.length, nakedEye, constellations, named }));
console.log({ stars: stars.length, nakedEye, constellations: constellations.length, named: named.length });
