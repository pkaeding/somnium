import { Constellation } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { CRITICAL_B, deflection, discShift, impactParameter, ISCO, orbitRate, orbitSeconds, PHOTON_SPHERE, schwarzschildAu, shadowAngle, stepPhoton, tracePhoton, weakDeflection } from '../src/core/blackhole';
import { closeness, CLUSTER_FIXES, fixClusters, kingDensity, sampleKing, sampleSpiral, skyFrame, smudgeVisibility, spiralArm } from '../src/core/deepsky';
import { raDecToWorld, worldToGalactocentric, worldToRaDec } from '../src/core/frames';
import { magFrom, starDistPc, starPos } from '../src/core/stars';
import { AU_PER_LY, DEG, KM_PER_AU, LY_PER_PC } from '../src/core/units';
import { addScaled, angle, cross, dot, len, sub } from '../src/core/vec';
import { DEEP, DEEP_SKY, deepPos, deepTarget } from '../src/data/deepsky';
import { loadCatalog } from './helpers';

describe('deep-sky catalogue', () => {
  it.each(DEEP_SKY.map((o) => [o.name, o] as const))('%s lies in its constellation, at its distance', (_, o) => {
    expect(Constellation(o.ra / 15, o.dec).symbol).toBe(o.con);
    const p = deepPos.get(o.id)!;
    expect(len(p) / AU_PER_LY / o.distLy).toBeCloseTo(1, 9);
    expect(worldToRaDec(p).ra).toBeCloseTo(o.ra, 6);
  });
  it('has unique ids and names, and says what is invented', () => {
    expect(new Set(DEEP_SKY.map((o) => o.id)).size).toBe(DEEP_SKY.length);
    expect(new Set(DEEP_SKY.map((o) => o.name)).size).toBe(DEEP_SKY.length);
    for (const o of DEEP_SKY) if (o.kind === 'nebula' || o.kind === 'galaxy') expect(deepTarget(o).note).toContain('the fine structure is illustrative');
  });
  it.each([['andromeda', 3.17, 0.4], ['lmc', 10.75, 1], ['orion', 65 / 60, 0.1], ['crab', 7 / 60, 0.03], ['helix', 25 / 60, 0.03], ['whirlpool', 11.2 / 60, 0.01], ['47-tuc', 30.9 / 60, 0.05]] as const)(
    '%s spans the right angle in our sky', (id, deg, tol) => {
      const o = DEEP(id);
      expect(Math.abs(o.sizeLy / o.distLy / DEG - deg)).toBeLessThan(tol);
    });
  it('puts Sagittarius A* at the middle of the galaxy model', () => {
    expect(len(worldToGalactocentric(deepPos.get('sgr-a')!))).toBeLessThan(0.03);
  });
  it('puts globular clusters off the disc and Andromeda far outside', () => {
    expect(Math.abs(worldToGalactocentric(deepPos.get('m13')!)[2])).toBeGreaterThan(4);
    expect(len(worldToGalactocentric(deepPos.get('andromeda')!))).toBeGreaterThan(700);
  });
  it('arrives from our side', () => {
    const t = deepTarget(DEEP('orion')).arrive!;
    const out = [Math.cos(t.pitch) * Math.cos(t.yaw), Math.sin(t.pitch), -Math.cos(t.pitch) * Math.sin(t.yaw)] as const;
    expect(angle(out, deepPos.get('orion')!) / DEG).toBeCloseTo(180, 4);
  });
});

describe('which way galaxies are turned', () => {
  const frame = (id: string) => { const o = DEEP(id); return skyFrame(o.ra, o.dec, o.pa, o.incl, o.ccw); };
  const toward = (id: string, pa: number) => {
    // Unit vector in the disc whose place on the sky is at this position angle.
    const o = DEEP(id);
    const away = raDecToWorld(o.ra, o.dec);
    const sky = addScaled([0, 0, 0], raDecToWorld(o.ra, o.dec + 90), Math.cos(pa * DEG));
    const s = addScaled(sky, raDecToWorld(o.ra + 90, 0), Math.sin(pa * DEG));
    const z = frame(id)[2];
    return addScaled(s, away, -dot(s, z) / dot(away, z));
  };
  const away = (id: string) => { const o = DEEP(id); return raDecToWorld(o.ra, o.dec); };
  it('gives a right-handed set of unit axes', () => {
    for (const o of DEEP_SKY) {
      const [x, y, z] = skyFrame(o.ra, o.dec, o.pa, o.incl, o.ccw);
      for (const v of [x, y, z]) expect(len(v)).toBeCloseTo(1, 9);
      expect(dot(cross(x, y), z)).toBeCloseTo(1, 9);
    }
  });
  it('Andromeda: tilted 77 degrees, north-west side nearer, south-west side approaching', () => {
    const z = frame('andromeda')[2];
    expect(Math.acos(Math.abs(dot(z, away('andromeda')))) / DEG).toBeCloseTo(77, 6);
    expect(dot(toward('andromeda', 308), away('andromeda'))).toBeLessThan(0);
    const sw = toward('andromeda', 218);
    expect(dot(cross(z, sw), away('andromeda'))).toBeLessThan(0);
  });
  it('Large Magellanic Cloud: north-east side nearer', () => expect(dot(toward('lmc', 59), away('lmc'))).toBeLessThan(0));
  it('arms trail: farther out they lag behind the turn', () => {
    const s = DEEP('whirlpool').spiral!;
    const peak = (r: number) => {
      let best = 0;
      let at = 0;
      for (let a = 0; a < Math.PI; a += 0.005) { const v = spiralArm(r * Math.cos(a), r * Math.sin(a), s); if (v > best) { best = v; at = a; } }
      return at;
    };
    const d = peak(0.5) - peak(0.45);
    expect(Math.min(((d % Math.PI) + Math.PI) % Math.PI, Math.PI)).toBeGreaterThan(Math.PI / 2);
  });
  it('samples stay inside the disc, with young stars on the arms', () => {
    const s = DEEP('andromeda').spiral!;
    const g = sampleSpiral(4000, s);
    const arm = [0, 0];
    const n = [0, 0];
    for (let i = 0; i < 4000; i++) {
      const [x, y] = [g.position[i * 3]!, g.position[i * 3 + 1]!];
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(1);
      arm[g.young[i]!]! += spiralArm(x, y, s);
      n[g.young[i]!]!++;
    }
    expect(arm[1]! / n[1]!).toBeGreaterThan(1.3 * (arm[0]! / n[0]!));
  });
});

describe('what can be seen with the naked eye', () => {
  const vis = (id: string, limit: number) => { const o = DEEP(id); return smudgeVisibility(o.mag, o.sizeLy / 2 / o.distLy, limit); };
  it('shows the famous naked-eye objects in a dark sky and hides them in a city', () => {
    for (const id of ['lmc', 'smc', 'andromeda', 'orion', 'omega-cen', 'carina']) expect(vis(id, 6.5), id).toBeGreaterThan(0.15);
    for (const id of ['lmc', 'smc', 'andromeda', 'omega-cen']) expect(vis(id, 3), id).toBe(0);
  });
  it('hides what needs a telescope', () => {
    for (const id of ['crab', 'ring', 'helix', 'veil', 'rosette', 'whirlpool', 'm81', 'tarantula']) expect(vis(id, 6.5), id).toBeLessThan(0.02);
  });
  it('is a long exposure only close up', () => {
    expect(closeness(33)).toBe(0);
    expect(closeness(3)).toBe(1);
  });
});

describe('star clusters', () => {
  const halfLight = (id: string) => {
    const [rc, c] = DEEP(id).king!;
    const n = 20000;
    const p = sampleKing(n, rc, rc * 10 ** c, 3);
    const r = Array.from({ length: n }, (_, i) => Math.hypot(p[i * 3]!, p[i * 3 + 1]!)).sort((a, b) => a - b);
    expect(r[n - 1]!).toBeLessThanOrEqual(rc * 10 ** c * 1.0001);
    return { r, rc, rt: rc * 10 ** c, half: r[n / 2]! };
  };
  it.each(['omega-cen', '47-tuc', 'm13'])('%s: seen on the sky, the points follow King’s surface density', (id) => {
    const { r, rc, rt } = halfLight(id);
    // Integral of 2 pi x (1/sqrt(1+x^2) - 1/sqrt(1+t^2))^2, King (1962) eq. 18.
    const t = rt / rc;
    const k = Math.sqrt(1 + t * t);
    const inside = (x: number) => Math.log(1 + x * x) - (4 * (Math.sqrt(1 + x * x) - 1)) / k + (x * x) / (k * k);
    for (const q of [0.2, 0.5, 0.8]) expect(inside(r[Math.floor(q * r.length)]! / rc) / inside(t)).toBeCloseTo(q, 1);
  });
  it.each([['omega-cen', 5.0], ['m13', 1.69], ['m22', 3.36]] as const)('%s: half its light falls near Harris’s separately measured half-light radius', (id, want) => {
    expect(halfLight(id).half / want).toBeGreaterThan(0.75);
    expect(halfLight(id).half / want).toBeLessThan(1.35);
  });
  it('47 Tucanae comes out too compact, a known limit of the simple profile for very concentrated clusters', () => {
    const k = halfLight('47-tuc').half / 3.17;
    expect(k).toBeGreaterThan(0.55);
    expect(k).toBeLessThan(0.75);
  });
  it('King density falls outward to nothing at the edge', () => {
    expect(kingDensity(0.1, 1, 20)).toBeGreaterThan(kingDensity(1, 1, 20));
    expect(kingDensity(19.9, 1, 20)).toBeGreaterThan(0);
    expect(kingDensity(20, 1, 20)).toBe(0);
  });
  it('moves the Pleiades to 444 light-years without changing how they look from here', () => {
    const { catalog, find } = loadCatalog();
    const i = find('Alcyone');
    const before = { p: starPos(catalog, i), m: magFrom(catalog, i, [0, 0, 0]) };
    expect(fixClusters(catalog)).toBeGreaterThan(20);
    expect(Math.abs(starDistPc(catalog, i) * LY_PER_PC - 444)).toBeLessThan(CLUSTER_FIXES[0].depth);
    expect(magFrom(catalog, i, [0, 0, 0])).toBeCloseTo(before.m, 4);
    expect(angle(starPos(catalog, i), before.p)).toBeLessThan(1e-6);
    for (const n of ['Atlas', 'Electra', 'Maia', 'Merope', 'Taygeta']) {
      const p = starPos(catalog, find(n)).map((x) => (x * LY_PER_PC)) as unknown as [number, number, number];
      const c = deepPos.get('pleiades')!.map((x) => x / AU_PER_LY) as unknown as [number, number, number];
      expect(len(sub(p, c)), n).toBeLessThan(DEEP('pleiades').sizeLy / 2 + 2);
    }
  });
});

describe('black holes', () => {
  it('sizes: 3 km for the Sun, 0.082 AU for Sagittarius A*', () => {
    expect(schwarzschildAu(1) * KM_PER_AU).toBeCloseTo(2.953, 3);
    expect(schwarzschildAu(4.15e6)).toBeCloseTo(0.082, 3);
  });
  it('light grazing the Sun bends by 1.75 arcseconds', () => {
    expect((weakDeflection(695700 / 2.95325) / DEG) * 3600).toBeCloseTo(1.75, 2);
  });
  it('the traced path matches Einstein’s 2 r_s / b far out, with the known next term', () => {
    for (const b of [50, 200, 1000]) expect(deflection(b)! / (2 / b + (15 * Math.PI) / 16 / b ** 2)).toBeCloseTo(1, 2);
    expect(deflection(1000)! / weakDeflection(1000)).toBeCloseTo(1, 2);
  });
  it('light is swallowed inside sqrt(27)/2 r_s and escapes outside', () => {
    expect(CRITICAL_B).toBeCloseTo(2.598, 3);
    expect(deflection(CRITICAL_B * 0.9995)).toBeNull();
    expect(deflection(CRITICAL_B * 1.0005)).toBeGreaterThan(Math.PI);
  });
  it('near the edge it bends as the strong-field formula says (Bozza 2002)', () => {
    for (const x of [0.001, 0.01]) expect(deflection(CRITICAL_B * (1 + x))!).toBeCloseTo(-Math.log(x) - 0.4002, 1);
  });
  it('the photon sphere is a circular path for light', () => {
    let [u, v] = [1 / PHOTON_SPHERE, 0];
    for (let i = 0; i < 60; i++) [u, v] = stepPhoton(u, v, 0.05);
    expect(1 / u).toBeCloseTo(PHOTON_SPHERE, 6);
  });
  it('the coarsest shader steps still agree with fine ones', () => {
    for (const b of [2.8, 4, 8, 30]) expect(tracePhoton(b, 24, true, 0.16)!).toBeCloseTo(tracePhoton(b, 24, true, 0.01)!, 2);
  });
  it('without much gravity a ray goes straight, whichever way it is looking', () => {
    // From distance D at angle psi, a straight line ends up psi short of half a turn about the hole.
    for (const psi of [0.3, 1.2]) expect(tracePhoton(impactParameter(1e5, psi), 1e5)!).toBeCloseTo(Math.PI - psi, 3);
    for (const psi of [2, 2.9]) expect(tracePhoton(impactParameter(1e5, psi), 1e5, false)!).toBeCloseTo(Math.PI - psi, 3);
  });
  it('the shadow fills half the sky at the photon sphere and shrinks with distance', () => {
    expect(shadowAngle(PHOTON_SPHERE) / DEG).toBeCloseTo(90, 3);
    expect(shadowAngle(1000)).toBeCloseTo(CRITICAL_B / 1000, 5);
    // What the Event Horizon Telescope saw: a shadow about 50 microarcseconds across.
    const D = (26700 * AU_PER_LY) / schwarzschildAu(4.15e6);
    expect((2 * shadowAngle(D) * 3.6e9) / DEG).toBeGreaterThan(48);
    expect((2 * shadowAngle(D) * 3.6e9) / DEG).toBeLessThan(55);
  });
  it('gas coming toward you is brighter; the innermost orbit takes about half an hour', () => {
    expect(discShift(ISCO, 3)).toBeGreaterThan(1);
    expect(discShift(ISCO, -3)).toBeLessThan(discShift(ISCO, 0));
    expect(discShift(ISCO, 0)).toBeCloseTo(Math.SQRT1_2, 6);
    expect(orbitSeconds(ISCO, 4.15e6) / 60).toBeCloseTo(31.4, 0);
    expect(orbitRate(ISCO) * 2 * Math.PI).toBeGreaterThan(0);
  });
});
