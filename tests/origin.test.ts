import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayHours, impactAt, MOON_FIRST_KM, MOON_NOW_KM, monthDays, timesWider, unpackImpact } from '../src/core/origin';

const file = readFileSync('public/data/impact.bin');
const run = unpackImpact(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
const places = new Float32Array(run.count * 3);
const heat = new Float32Array(run.count);
const at = (hour: number) => {
  impactAt(run, hour, places, heat);
  return Array.from({ length: run.count }, (_, i) => ({ r: Math.hypot(places[i * 3]!, places[i * 3 + 1]!, places[i * 3 + 2]!), h: heat[i]!, iron: (run.kind[i]! & 1) > 0, theia: run.kind[i]! > 1 }));
};
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;

describe('the crash', () => {
  it('covers a day', () => {
    expect(run.hours[0]).toBe(0);
    expect(run.hours.at(-1)).toBeGreaterThan(23);
    for (let i = 1; i < run.hours.length; i++) expect(run.hours[i]!).toBeGreaterThan(run.hours[i - 1]!);
  });
  it('begins with two whole, cool worlds', () => {
    const b = at(0);
    for (const x of b) { if (x.theia) expect(x.r).toBeGreaterThan(2.5); else expect(x.r).toBeLessThan(1.1); }
    expect(mean(b.map((x) => x.h))).toBeLessThan(0.15);
  });
  it('ends with a hot Earth and a disc of rock, mostly Theia, with next to no iron', () => {
    const b = at(24);
    const disc = b.filter((x) => x.r > 2 && x.r < 20);
    expect(disc.length).toBeGreaterThan(60);
    expect(disc.filter((x) => x.iron).length / disc.length).toBeLessThan(0.05);
    expect(disc.filter((x) => x.theia).length / disc.length).toBeGreaterThan(0.5);
    expect(mean(b.map((x) => x.h))).toBeGreaterThan(mean(at(0).map((x) => x.h)) * 2);
  });
  it('passes exactly through what was recorded, and moves smoothly between', () => {
    const k = 12;
    at(run.hours[k]!);
    const n = run.count * 3;
    for (let i = 0; i < run.count; i += 37) expect(places[i * 3]!).toBeCloseTo(run.places[k * n + i * 3]! / 1000, 4);
    const a = Float32Array.from(places);
    at(run.hours[k]! + 0.001);
    for (let i = 0; i < n; i += 101) expect(Math.abs(places[i]! - a[i]!)).toBeLessThan(0.02);
  });
});
describe('the Moon moving off', () => {
  it('gives today’s day and month', () => {
    expect(dayHours(MOON_NOW_KM)).toBeCloseTo(24, 6);
    expect(monthDays(MOON_NOW_KM)).toBeCloseTo(27.3, 0);
    expect(timesWider(MOON_NOW_KM)).toBe(1);
  });
  it('gives short days and a huge Moon at first', () => {
    expect(dayHours(MOON_FIRST_KM)).toBeGreaterThan(4);
    expect(dayHours(MOON_FIRST_KM)).toBeLessThan(6);
    expect(timesWider(MOON_FIRST_KM)).toBeGreaterThan(18);
    let last = 0;
    for (let km = MOON_FIRST_KM; km <= MOON_NOW_KM; km += 10000) { expect(dayHours(km)).toBeGreaterThan(last); last = dayHours(km); }
  });
});
