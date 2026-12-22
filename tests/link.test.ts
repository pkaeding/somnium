import { describe, expect, it } from 'vitest';
import { find } from '../src/core/find';
import { decodeView, encodeView } from '../src/core/link';
import { DEEP, DEEP_SKY, deepTarget } from '../src/data/deepsky';
import type { View } from '../src/core/view';

const ms = Date.UTC(2027, 7, 2, 10, 6);
const trip = (view: View) => decodeView(`#${encodeView({ scene: 'perseids', ms, view }, false)}`);

describe('links to a view', () => {
  it.each<[string, View]>([
    ['a planet', { mode: 'orbit', target: { kind: 'body', id: 'saturn' }, yaw: 0.5, pitch: -0.2, dist: 0.01, fov: 50, pole: 'ecliptic', lockSun: true }],
    ['a star', { mode: 'orbit', target: { kind: 'point', name: 'Vega', pos: [123456.789, -9876543.21, 5], min: 0.01 }, yaw: 1, pitch: 0, dist: 3e9, fov: 50, pole: 'galactic', lockSun: false }],
    ['an eclipse', { mode: 'orbit', target: { kind: 'between', a: 'earth', b: 'moon', t: 0.5 }, yaw: 1, pitch: 0, dist: 0.003, fov: 50, pole: 'ecliptic', lockSun: true }],
    ['the ground', { mode: 'surface', site: { kind: 'body', body: 'mars', lat: -4.6, lon: 137.4 }, az: 250, alt: 20, fov: 75, track: 'earth' }],
    ['a sky held still', { mode: 'surface', site: { kind: 'body', body: 'earth', lat: 5, lon: 6, spinAt: ms - 1000 }, az: 250, alt: 20, fov: 75, track: undefined }],
    ['an exoplanet', { mode: 'surface', site: { kind: 'exo', system: 'trappist1', lat: 10, lon: -60 }, az: 1, alt: 20, fov: 75, track: undefined }],
  ])('round-trips %s', (_n, v) => expect(trip(v)).toEqual({ scene: 'perseids', ms, view: v }));

  it('round-trips every deep-sky object, with what is real about it', () => {
    for (const o of DEEP_SKY) {
      const target = deepTarget(o);
      const v: View = { mode: 'orbit', target, yaw: 1, pitch: 0.5, dist: Number(target.arrive!.dist.toPrecision(6)), fov: 50, pole: 'ecliptic', lockSun: false };
      expect(trip(v)?.view, o.id).toEqual(v);
    }
    expect(encodeView({ scene: 'x', ms, view: { mode: 'orbit', target: deepTarget(DEEP('orion')), yaw: 0, pitch: 0, dist: 1, fov: 50, pole: 'ecliptic', lockSun: false } }, false)).toContain('at=deep%2Corion');
  });
  it('never contains a real location', () => {
    const v: View = { mode: 'surface', site: { kind: 'body', body: 'earth', lat: 12.3456, lon: 65.4321 }, az: 0, alt: 10, fov: 60 };
    expect(encodeView({ scene: 'night-sky', ms, view: v }, true)).toBeNull();
    expect(encodeView({ scene: 'night-sky', ms, view: v }, false)).toContain('12.346');
  });
  it.each([
    '', '#scene=perseids', '#scene=<script>&t=2027-01-01T00:00:00&at=sun&cam=0,0,1,50',
    '#scene=a&t=9999-01-01T00:00:00&at=sun&cam=0,0,1,50', '#scene=a&t=2027-01-01T00:00:00&at=constructor&cam=0,0,1,50',
    '#scene=a&t=2027-01-01T00:00:00&at=sun&cam=0,0,NaN,50', '#scene=a&t=2027-01-01T00:00:00&at=sun&cam=0,0,-1,50',
    '#scene=a&t=2027-01-01T00:00:00&at=point,1,2,Infinity,1,x&cam=0,0,1,50', '#scene=a&t=2027-01-01T00:00:00&on=earth,95,0&look=0,0,50',
    '#scene=a&t=2027-01-01T00:00:00&on=exo-nowhere,5,0&look=0,0,50',
  ])('rejects %s', (h) => expect(decodeView(h)).toBeNull());
});

describe('search', () => {
  const items = [
    { name: 'Mars', kind: '', rank: 0 }, { name: 'The sky from Mars', kind: '', rank: 50 }, { name: 'Marsic', kind: '', rank: 24 },
    { name: 'Boötes', alt: 'Herdsman', kind: '', rank: 10 },
  ];
  it('puts exact matches first, then prefixes, then later words', () => expect(find(items, 'mars').map((x) => x.name)).toEqual(['Mars', 'Marsic', 'The sky from Mars']));
  it('ignores accents and searches English names', () => {
    expect(find(items, 'bootes')[0]!.name).toBe('Boötes');
    expect(find(items, 'herds')[0]!.name).toBe('Boötes');
  });
  it('returns nothing for blanks or nonsense', () => {
    expect(find(items, '  ')).toEqual([]);
    expect(find(items, 'zzz')).toEqual([]);
  });
});
