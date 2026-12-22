/** Exact views as URL text. Anything read back is untrusted, so it is checked field by field. */
import { isBodyId } from '../data/bodies';
import { DEEP_SKY, deepPos, deepTarget } from '../data/deepsky';
import { EXO_SYSTEMS } from '../data/exoplanets';
import { MAX_MS, MIN_MS } from './clock';
import type { Site, TargetRef, View } from './view';

export interface SharedView { scene: string; ms: number; view: View }

const r = (x: number, digits = 6): number => Number(x.toPrecision(digits));

/**
 * `hideEarthSite` must be true when the viewer has used their real location:
 * the link then leaves out where they are standing.
 */
export function encodeView(s: SharedView, hideEarthSite: boolean): string | null {
  const v = s.view;
  const p = new URLSearchParams({ scene: s.scene, t: new Date(s.ms).toISOString().slice(0, 19) });
  if (v.mode === 'orbit') {
    p.set('at', target(v.target));
    p.set('cam', [v.yaw, v.pitch, v.dist, v.fov].map((x) => r(x)).join(','));
    if (v.pole === 'galactic') p.set('pole', 'g');
    if (v.lockSun) p.set('lock', '1');
  } else {
    if (hideEarthSite && v.site.kind === 'body' && v.site.body === 'earth') return null;
    const where = v.site.kind === 'body' ? v.site.body : `exo-${v.site.system}`;
    p.set('on', [where, r(v.site.lat, 5), r(v.site.lon, 5)].join(','));
    p.set('look', [v.az, v.alt, v.fov].map((x) => r(x)).join(','));
    if (v.track) p.set('track', v.track);
    if (v.site.kind === 'body' && v.site.spinAt !== undefined) p.set('hold', String(Math.round(v.site.spinAt)));
  }
  return p.toString();
}
function target(t: TargetRef): string {
  if (t.kind === 'body') return t.id;
  if (t.kind === 'between') return `between,${t.a},${t.b},${r(t.t)}`;
  const deep = DEEP_SKY.find((o) => o.name === t.name && deepPos.get(o.id)!.every((x, i) => x === t.pos[i]));
  if (deep) return `deep,${deep.id}`;
  return `point,${t.pos.map((x) => r(x, 12)).join(',')},${r(t.min)},${t.name.replace(/,/g, ' ')}`;
}

const nums = (s: string | null, n: number): number[] | null => {
  const a = (s ?? '').split(',').map(Number);
  return s && a.length === n && a.every(Number.isFinite) ? a : null;
};
const within = (x: number, lo: number, hi: number): boolean => x >= lo && x <= hi;

export function decodeView(hash: string): SharedView | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const scene = p.get('scene') ?? '';
  const ms = Date.parse(`${p.get('t') ?? ''}Z`);
  if (!/^[a-z0-9-]{1,40}$/.test(scene) || !within(ms, MIN_MS, MAX_MS)) return null;
  const view = p.has('at') ? decodeOrbit(p) : p.has('on') ? decodeSurface(p) : null;
  return view && { scene, ms, view };
}
function decodeOrbit(p: URLSearchParams): View | null {
  const cam = nums(p.get('cam'), 4);
  const t = decodeTarget(p.get('at')!);
  if (!cam || !t) return null;
  const [yaw, pitch, dist, fov] = cam as [number, number, number, number];
  if (!within(pitch, -1.56, 1.56) || !within(dist, 1e-9, 4e11) || !within(fov, 0.01, 120)) return null;
  return { mode: 'orbit', target: t, yaw, pitch, dist, fov, pole: p.get('pole') === 'g' ? 'galactic' : 'ecliptic', lockSun: p.get('lock') === '1' };
}
function decodeTarget(s: string): TargetRef | null {
  if (isBodyId(s)) return { kind: 'body', id: s };
  const [kind, ...f] = s.split(',');
  if (kind === 'between') {
    const [a, b, t] = f;
    return a && b && isBodyId(a) && isBodyId(b) && within(Number(t), 0, 1) ? { kind: 'between', a, b, t: Number(t) } : null;
  }
  if (kind === 'deep') {
    const o = DEEP_SKY.find((x) => x.id === f[0]);
    return o ? deepTarget(o) : null;
  }
  if (kind !== 'point' || f.length !== 5) return null;
  const n = nums(f.slice(0, 4).join(','), 4);
  if (!n || !n.slice(0, 3).every((x) => Math.abs(x) < 1e12) || !within(n[3]!, 1e-9, 1e10)) return null;
  return { kind: 'point', name: f[4]!.slice(0, 60), pos: [n[0]!, n[1]!, n[2]!], min: n[3]! };
}
function decodeSurface(p: URLSearchParams): View | null {
  const [where, ...ll] = p.get('on')!.split(',');
  const at = nums(ll.join(','), 2);
  const look = nums(p.get('look'), 3);
  if (!where || !at || !look) return null;
  const [lat, lon] = at as [number, number];
  const [az, alt, fov] = look as [number, number, number];
  if (!within(lat, -90, 90) || !within(lon, -360, 360) || !within(alt, -90, 90) || !within(fov, 0.01, 120)) return null;
  let site: Site;
  if (where.startsWith('exo-') && EXO_SYSTEMS.some((s) => s.id === where.slice(4))) site = { kind: 'exo', system: where.slice(4), lat, lon };
  else if (isBodyId(where) && where !== 'sun') site = { kind: 'body', body: where, lat, lon };
  else return null;
  if (p.has('hold') && site.kind === 'body') {
    const hold = Number(p.get('hold'));
    if (!within(hold, MIN_MS, MAX_MS)) return null;
    site.spinAt = hold;
  }
  const track = p.get('track');
  return { mode: 'surface', site, az, alt, fov, track: track && isBodyId(track) ? track : undefined };
}
