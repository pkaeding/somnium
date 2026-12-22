import { describe, expect, it } from 'vitest';
import { CRITICAL_B, shadowAngle } from '../src/core/blackhole';
import { apparent, appearsAt, fallRay, fallShadow, lampShift, rsSeconds, seenAt, stretch, tearAt, timeLeft, traceFall } from '../src/core/fall';

const DEG = 180 / Math.PI;
describe('falling into a black hole', () => {
  it('keeps the light path equation on both sides of the horizon', () => {
    for (const r of [20, 3, 1.2, 1, 0.6, 0.2]) for (const psi of [1.7, 2.2, 2.9]) {
      const { b, v } = fallRay(r, psi)!, u = 1 / r;
      expect(v * v).toBeCloseTo(1 / (b * b) - u * u + u ** 3, 6);
    }
  });
  it('sees a black disc of 42 degrees at the horizon, growing to half the sky at the centre', () => {
    expect(fallShadow(1) * DEG).toBeCloseTo(2 * Math.atan(1 / CRITICAL_B) * DEG, 6);
    expect(fallShadow(1) * DEG).toBeCloseTo(42.1, 1);
    expect(fallShadow(1e-5) * DEG).toBeGreaterThan(87); expect(fallShadow(1e-5) * DEG).toBeLessThan(90);
    for (let r = 30, last = 0; r > 0.01; r *= 0.9) { const s = fallShadow(r); expect(s).toBeGreaterThan(last); last = s; }
  });
  it('matches a hoverer’s disc, squeezed by the faller’s speed', () => {
    for (const r of [30, 6, 2, 1.55, 1.45, 1.1]) {
      // Someone rushing toward the hole sees the hoverer's angles drawn in ahead of them.
      const beta = Math.sqrt(1 / r), c = Math.cos(shadowAngle(r));
      expect(Math.cos(fallShadow(r)), String(r)).toBeCloseTo((c + beta) / (1 + beta * c), 6);
    }
  });
  it('traces light to the sky outside that disc and to nothing inside it', () => {
    for (const r of [12, 2, 1.2, 1, 0.5, 0.15]) for (const h of [0.02, 0.16]) {
      const s = fallShadow(r);
      expect(traceFall(r, s + 0.02, h), `${r} ${h}`).not.toBeNull(); expect(traceFall(r, s - 0.02, h), `${r} ${h}`).toBeNull();
      // The shader's coarse steps land in the same place.
      expect(Math.abs(traceFall(r, s + 0.4, h)! - traceFall(r, s + 0.4, 0.002)!), `${r} ${h}`).toBeLessThan(0.02);
    }
  });
  it('times the fall: 27 seconds from the horizon of the galaxy’s own black hole', () => {
    expect(timeLeft(1) * rsSeconds(4.15e6)).toBeCloseTo(27.3, 0);
    expect(timeLeft(1) * rsSeconds(6.5e9) / 3600).toBeCloseTo(11.9, 0);
  });
  it('never shows the faller crossing, from outside', () => {
    expect(seenAt(1.0001, 50)).toBeGreaterThan(seenAt(1.01, 50)); expect(seenAt(1 + 1e-9, 50) - seenAt(1 + 1e-6, 50)).toBeCloseTo(2 * Math.log(1000), 3);
    expect(appearsAt(0, 8)).toBeCloseTo(8, 5); expect(appearsAt(seenAt(2, 100) - seenAt(8, 100), 8)).toBeCloseTo(2, 5);
    expect(appearsAt(60, 8)).toBeGreaterThan(1); expect(appearsAt(60, 8)).toBeLessThan(1.0001);
    expect(lampShift(4, 0)).toBeCloseTo(0.5, 6); expect(lampShift(1.0001, 0)).toBeLessThan(1e-4);
  });
  it('tears you apart far outside a small hole but deep inside a big one', () => {
    expect(tearAt(10)).toBeGreaterThan(100); expect(tearAt(4.15e6)).toBeLessThan(0.03); expect(stretch(tearAt(10), 10)).toBeCloseTo(10, 6);
    // Earth's own pull, as a check: 2 G M L / R^3 is about 6e-7 g.
    const suns = 3.003e-6; expect(stretch(6371 / (suns * 2.95325), suns)).toBeCloseTo(6.3e-7, 7);
  });
  it('places things straight ahead of the eye where they are, and lifts what is behind the hole', () => {
    // Far to the side of a distant hole, light runs nearly straight.
    const p = apparent(400, 100, 1.2), x = 100 * Math.sin(1.2), z = 400 - 100 * Math.cos(1.2);
    expect(p.psi).toBeCloseTo(Math.atan2(x, z), 2);
    expect(apparent(20, 5, 2.6).psi).toBeGreaterThan(Math.atan2(5 * Math.sin(2.6), 20 - 5 * Math.cos(2.6)));
  });
});
