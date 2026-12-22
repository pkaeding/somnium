/**
 * Large near-Earth asteroids, and the path of Apophis past Earth in 2029, from JPL. See docs/CREDITS.md.
 *   node scripts/build-asteroids.mjs <neo.json> <apophis.txt> public/data/asteroids.json
 * neo.json: SBDB query, group neo, H <= 18, fields full_name,epoch,e,a,i,om,w,ma,H,diameter,pha,moid.
 * apophis.txt: Horizons vectors of 2004 MN4 from Earth's centre, ecliptic J2000, km, every 30 minutes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
const [, , neo, path, out] = process.argv;
const { fields, data } = JSON.parse(readFileSync(neo, 'utf8'));
const EPOCH = 2461200.5, K = 0.9856076686; // degrees a day at 1 AU
const r = (v, d) => Number(Number(v).toFixed(d));
const rocks = data.map((row) => Object.fromEntries(fields.map((f, i) => [f, row[i]]))).filter((o) => Number(o.e) < 1).map((o) => {
  const a = Number(o.a), ma = (((Number(o.ma) + (K / a ** 1.5) * (EPOCH - Number(o.epoch))) % 360) + 360) % 360;
  return [r(o.e, 6), r(a, 6), r(o.i, 4), r(o.om, 4), r(o.w, 4), r(ma, 4)];
});
const text = readFileSync(path, 'utf8');
const rows = text.slice(text.indexOf('$$SOE') + 5, text.indexOf('$$EOE')).trim().split('\n').map((l) => l.split(','));
const t0 = Number(rows[0][0]);
writeFileSync(out, JSON.stringify({ epoch: EPOCH, rocks, apophis: { start: t0, stepDays: 1 / 48, km: rows.map((l) => l.slice(2, 5).map((v) => r(v, 0))) } }));
console.log(rocks.length, 'asteroids,', rows.length, 'points');
