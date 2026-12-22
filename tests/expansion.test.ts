import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ageAt, apartSpeed, cosmicSpeed, medianRate, place, PLACES, spread, unpackGalaxies, yearsUntil } from '../src/core/expansion';
import { raDecToWorld } from '../src/core/frames';
import { len, norm, sub, type Vec3 } from '../src/core/vec';
import { SUPERNOVAE } from '../src/data/supernovae';

const file = readFileSync('public/data/galaxies.bin');
const map = unpackGalaxies(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const at = (i: number): Vec3 => [map.pos[i * 3]!, map.pos[i * 3 + 1]!, map.pos[i * 3 + 2]!];

describe('expanding universe', () => {
  it('unpacks about 43,000 galaxies, all in range', () => {
    expect(map.count).toBeGreaterThan(41000);
    expect(map.count).toBeLessThan(43600);
    for (let i = 0; i < map.count; i += 97) { expect(len(at(i))).toBeGreaterThan(19.9); expect(len(at(i))).toBeLessThan(850.1); }
  });
  it('has crowds where the famous clusters are', () => {
    for (const p of PLACES.slice(1)) {
      // Count along the line of sight, as clusters are smeared that way, against the opposite side of the sky.
      const near = (dir: Vec3) => { let n = 0; for (let i = 0; i < map.count; i++) { const q = at(i); const l = len(q); if (Math.abs(l - len(p.pos)) < 60 && (q[0] * dir[0] + q[1] * dir[1] + q[2] * dir[2]) / l > Math.cos(0.06)) n++; } return n; };
      const u = norm(p.pos);
      expect(near(u), p.name).toBeGreaterThan(20);
      expect(near(u), p.name).toBeGreaterThan(2 * near([-u[0], -u[1], -u[2]]));
    }
  });
  it('puts clusters at about their published distances', () => {
    expect(len(place('coma').pos)).toBeGreaterThan(310);
    expect(len(place('coma').pos)).toBeLessThan(350);
    expect(len(place('virgo').pos)).toBeGreaterThan(50);
    expect(len(place('virgo').pos)).toBeLessThan(75);
  });
  it('takes out our own motion', () => {
    expect(cosmicSpeed(raDecToWorld(167.94, -6.94), 0)).toBeCloseTo(369.8, 6);
    expect(cosmicSpeed(raDecToWorld(347.94, 6.94), 0)).toBeCloseTo(-369.8, 6);
  });
  it('looks the same from everywhere', () => {
    const [a, b, c] = [place('coma').pos, place('perseus').pos, place('home').pos];
    for (const s of [0.8, 1.4]) {
      // Whoever is held still, every gap grows by the same factor.
      expect(len(sub(spread(a, c, s), spread(b, c, s))) / len(sub(a, b))).toBeCloseTo(s, 9);
      expect(len(sub(spread(c, a, s), spread(b, a, s))) / len(sub(c, b))).toBeCloseTo(s, 9);
      expect(spread(a, a, s)).toEqual([...a]);
    }
    expect(apartSpeed(a, c)).toBeCloseTo(apartSpeed(c, a), 9);
  });
  it('knows its age', () => {
    expect(ageAt(1)).toBeGreaterThan(13);
    expect(ageAt(1)).toBeLessThan(14);
    expect(yearsUntil(1)).toBe(0);
    // Half its present size: light from redshift 1 left nearly 8 billion years ago.
    expect(yearsUntil(0.5)).toBeCloseTo(-7.7, 0);
  });
  it('sees farther supernovae leave faster, in proportion', () => {
    expect(SUPERNOVAE.length).toBeGreaterThan(500);
    const near = medianRate(SUPERNOVAE.filter(([d]) => d < 400), 200);
    const far = medianRate(SUPERNOVAE, 600);
    expect(near).toBeGreaterThan(20);
    expect(near).toBeLessThan(24);
    expect(Math.abs(far / near - 1)).toBeLessThan(0.05);
  });
});
