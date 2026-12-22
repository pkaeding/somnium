import { describe, expect, it } from 'vitest';
import { position } from '../src/core/ephemeris';
import { along, boost, kmS, launched, pathPoints, PROBES, probe, probeState } from '../src/core/probes';
import { KM_PER_AU, LIGHT_AU_PER_DAY } from '../src/core/units';
import { dist, len, type Vec3 } from '../src/core/vec';
import { BODY } from '../src/data/bodies';

const DAY = 86400000;
/** JPL samples that are not in our thinned table. */
const REFERENCE: [string, [number, number, number, number, number, number, number]][] = [
  ['v1', [266543954127, -1.091504, 0.0504997, -3.248633, -0.009024239, 5.025913e-05, -0.005647542]],
  ['v1', [310607953262, -5.992161, 0.1940719, -2.506691, -0.01036885, 0.0005373234, 0.007429215]],
  ['v1', [354671952396, -9.976063, 1.333419, 1.673027, -0.003261026, 0.006936265, 0.009573681]],
  ['v1', [736387142233, -17.29634, 28.83705, 39.72391, -0.001293083, 0.005904616, 0.008178975]],
  ['v1', [1529539128912, -28.55762, 81.79493, 113.0305, -0.001189855, 0.00569882, 0.007891662]],
  ['v2', [293241553603, -3.441111, 0.1007316, -3.598101, -0.006139569, -0.000298327, 4.648505e-05]],
  ['v2', [387849551744, -8.822377, 0.3540537, 4.634466, 0.002773603, -0.0002396776, 0.01128285]],
  ['v2', [482457549885, -4.835041, 0.0580824, 16.05424, 0.00407557, -0.0002825494, 0.009691312]],
  ['v2', [577065548027, 2.331602, 0.2848479, 25.58597, 0.007392777, 0.0003770282, 0.008184577]],
  ['v2', [1141862335423, 21.44016, -40.26564, 64.52469, 0.002491585, -0.006646314, 0.00555009]],
  ['nh', [1175299134861, -2.011829, 0.07828137, 5.304661, 0.002920276, 0.0004179059, 0.01222918]],
  ['nh', [1242691133729, 0.5949832, 0.3728983, 13.33554, 0.003419766, 0.0003513524, 0.009211388]],
  ['nh', [1310083132598, 3.227701, 0.6360682, 20.14535, 0.003326736, 0.0003265255, 0.008371]],
  ['nh', [1377475131466, 5.789032, 0.8851668, 26.50223, 0.003245783, 0.0003132955, 0.007968754]],
  ['nh', [1444867130334, 8.297993, 1.126356, 32.61761, 0.003187169, 0.0003075929, 0.007727823]],
  ['p10', [88819157619, 0.7510716, -0.08802731, 2.760586, 0.009569231, -8.4907e-05, 0.005370038]],
  ['p10', [125971156889, 4.016716, -0.04912361, 3.087565, 0.008331075, 0.0007367605, -0.009938213]],
  ['p10', [251078354431, 9.271935, 0.785396, -11.2727, 0.001692567, 0.0004780596, -0.008951079]],
  ['p10', [919814339152, 16.6593, 3.822822, -69.99635, 0.000771157, 0.0003634678, -0.007094351]],
  ['p10', [1588550327921, 22.39409, 6.575167, -123.7017, 0.0007295783, 0.0003499448, -0.006842057]],
  ['p11', [137548756662, 3.680079, -0.1312175, 1.471219, 0.007459514, 4.869696e-05, -0.003133204]],
  ['p11', [200188755431, 1.186574, 0.978404, -3.481517, -0.01058897, 0.001089243, -0.004946749]],
  ['p11', [262828754200, -5.866398, 0.8214465, -3.563122, -0.007774462, -0.0008938262, 0.002560405]],
  ['p11', [325468752970, -9.375174, 0.9950098, 0.200428, -0.0005694675, 0.002756106, 0.009581413]],
  ['p11', [1393977531189, 18.28317, 21.715, 83.7468, 0.002361709, 0.001435854, 0.005954361]],
];

describe('spacecraft leaving the solar system', () => {
  it('match NASA between the stored samples', () => {
    for (const [id, [ms, x, y, z, vx, vy, vz]] of REFERENCE) {
      const s = probeState(probe(id), ms)!;
      expect(dist(s.r, [x, y, z]), `${id} ${new Date(ms).toISOString()}`).toBeLessThan(0.004 + len([x, y, z]) * 0.0001);
      expect(Math.abs(kmS(s.v) - kmS([vx, vy, vz])), id).toBeLessThan(0.15);
    }
  });
  it('pass each planet at the published distance', () => {
    // km from the centre, NASA mission pages
    const want: [string, number, number][] = [['v1', 0, 349000], ['v1', 1, 184300], ['v2', 0, 721670], ['v2', 1, 161000], ['v2', 2, 107000], ['v2', 3, 29240], ['nh', 1, 13690]];
    for (const [id, k, km] of want) {
      const f = probe(id).flybys[k]!;
      expect((f.closest * KM_PER_AU) / km, `${id} ${f.planet}`).toBeCloseTo(1, 1);
    }
  });
  it('never go through a planet, and fly past where we draw it', () => {
    for (const p of PROBES) for (const f of p.flybys) {
      expect(f.closest * KM_PER_AU).toBeGreaterThan(BODY[f.planet].radiusKm);
      expect(dist(probeState(p, f.ms)!.r, position(f.planet, f.ms)) / f.closest).toBeCloseTo(1, 3);
    }
  });
  it('Jupiter speeds them up; Neptune slows Voyager 2', () => {
    for (const p of PROBES) { const [a, b] = boost(p, p.flybys[0]!); expect(b - a, p.name).toBeGreaterThan(2); }
    const [a, b] = boost(probe('v2'), probe('v2').flybys[3]!);
    expect(b).toBeLessThan(a);
  });
  it('Voyager 1 is about a light-day away at the end of 2026', () => {
    const ms = Date.UTC(2026, 11, 22);
    const s = probeState(probe('v1'), ms)!;
    expect(dist(s.r, position('earth', ms)) / LIGHT_AU_PER_DAY).toBeCloseTo(1, 1);
    expect(kmS(s.v)).toBeCloseTo(16.9, 0);
    for (const p of PROBES) expect(len(probeState(p, ms)!.r)).toBeLessThanOrEqual(len(s.r));
  });
  it('start at Earth, move smoothly, and carry on after the table ends', () => {
    for (const p of PROBES) {
      expect(probeState(p, launched(p) - DAY)).toBeNull();
      expect(dist(probeState(p, launched(p))!.r, position('earth', launched(p))), p.name).toBeLessThan(0.05);
      let last: Vec3 = probeState(p, launched(p))!.r;
      for (let t = launched(p) + DAY; t < launched(p) + 14 * 365 * DAY; t += DAY) {
        const { r } = probeState(p, t)!;
        expect(dist(r, last) * KM_PER_AU / 86400, `${p.name} ${new Date(t).toISOString()}`).toBeLessThan(50);
        last = r;
      }
      const end = p.sun.at(-1)![0];
      expect(dist(probeState(p, end + 1)!.r, along(p.sun, end - 1).r)).toBeLessThan(1e-5);
      expect(pathPoints(p).length).toBeLessThan(500);
    }
  });
});
