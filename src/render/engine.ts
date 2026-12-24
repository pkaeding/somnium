import * as THREE from 'three';
import { BODIES, BODY, type BodyId } from '../data/bodies';
import { EXO_SYSTEMS } from '../data/exoplanets';
import { SimClock } from '../core/clock';
import { sunCovered } from '../core/eclipse';
import type { Spin } from '../core/ephemeris';
import { position, spin } from '../core/ephemeris';
import { exoOrigin, exoStarOffset } from '../core/exo';
import { galactocentricToWorld, worldToGalactocentric } from '../core/frames';
import { ARMS, armRadius, LOCAL_ARM } from '../core/galaxy';
import { altAz } from '../core/observer';
import { skyLimitMag } from '../core/photometry';
import type { CatalogMeta, StarCatalog } from '../core/stars';
import { bvToKelvin, hasDistance, magFrom, starPos, starRadiusKm } from '../core/stars';
import { AU_PER_PC, kmToAu } from '../core/units';
import { add, dist, len, lerp, norm, scale, sub, type Vec3 } from '../core/vec';
import { blendPose, exoSystem, siteState, tripSeconds, viewPose, type OrbitView, type Pose, type TargetRef, type View } from '../core/view';
import { BodyLayer, moonsHidden, OrbitLayer, pendingTextures, shownPosition, shownRadius } from './bodies';
import { BlackHoleLayer } from './blackhole';
import { DeepSkyLayer } from './deepsky';
import { NeighbourhoodLayer } from './neighbourhood';
import { ShadowLayer, StreamLayer, SystemLayer } from './extras';
import { DEFAULT_OPTIONS, type Frame, type Layer, type Options, type Quality } from './frame';
import { GalaxyLayer } from './galaxy';
import { LabelLayer, type Label } from './labels';
import { LineLayer } from './lines';
import { LifeLayer } from './life';
import { AuroraLayer } from './aurora';
import { SatelliteLayer } from './satellites';
import { HuntLayer } from './hunt';
import { LineupLayer } from './lineup';
import { RipplesLayer } from './ripples';
import { StageLayer } from './stage';
import { PulsarLayer } from './pulsar';
import { OceansLayer } from './oceans';
import { RockLayer } from './rock';
import { SunFaceLayer } from './sunface';
import { AirViewLayer } from './airview';
import { DinosLayer } from './dinos';
import { MotesLayer } from './motes';
import { RainbowLayer } from './rainbow';
import { LensLayer } from './lens';
import { SeeingLayer } from './seeing';
import { SundialLayer } from './sundial';
import { EndingLayer } from './ending';
import { DarkNightLayer } from './darknight';
import { WebLayer } from './web';
import { WhatIfLayer } from './whatif';
import { CometLayer } from './comet';
import { SITE } from '../core/chicxulub';
import { StormLayer } from './storm';
import { BubbleLayer } from './bubble';
import { MadeLayer } from './made';
import { MarkLayer } from './marks';
import { CollisionLayer } from './collision';
import { AsteroidLayer } from './asteroids';
import { MarsSeaLayer } from './marssea';
import { OldEarthLayer } from './oldearth';
import { SkylightLayer } from './skylight';
import { ImpactLayer } from './impact';
import { ExpansionLayer } from './expansion';
import { LocalGroupLayer } from './localgroup';
import { SkylineLayer } from './skyline';
import { GuideLayer, hasSky, MeteorLayer, SurfaceLayer } from './sky';
import { ConstellationLayer, StarLayer } from './stars';

export interface Inset { view: View; title: string; /** Options that differ from the main view. */ options?: Partial<Options> }
interface Trip { from: Pose; t: number; seconds: number }
/** Far enough to hold the Milky Way and Andromeda in one view. */
export const MAX_DIST = 4e11;

export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(50, 1, 0.001, 1e15);
  readonly clock = new SimClock();
  options: Options = { ...DEFAULT_OPTIONS };
  view: View = { mode: 'orbit', target: { kind: 'body', id: 'sun' }, yaw: 0.6, pitch: 0.5, dist: 6, fov: 50 };
  inset: Inset | null = null;
  /** Replace a body's real rotation, for "what if" demonstrations. */
  readonly spinOverride = new Map<BodyId, (ms: number) => Spin>();
  readonly stars: StarLayer;
  readonly constellations: ConstellationLayer;
  readonly galaxy: GalaxyLayer;
  readonly bodies: BodyLayer;
  readonly orbits = new OrbitLayer();
  readonly guides = new GuideLayer();
  readonly surface = new SurfaceLayer();
  readonly localGroup = new LocalGroupLayer();
  readonly expansion = new ExpansionLayer();
  readonly impact = new ImpactLayer();
  readonly skylight = new SkylightLayer();
  readonly oldEarth: OldEarthLayer;
  readonly marsSea: MarsSeaLayer;
  readonly asteroids = new AsteroidLayer();
  readonly storm = new StormLayer();
  readonly bubble = new BubbleLayer();
  readonly made = new MadeLayer();
  readonly marks = new MarkLayer();
  readonly collision = new CollisionLayer();
  /** Someone has asked their computer for less movement: go straight to places instead of flying. */
  readonly calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** How far out the camera may go, AU. */
  maxDist = MAX_DIST;
  readonly skyline = new SkylineLayer();
  readonly lines = new LineLayer();
  readonly lineup: LineupLayer;
  readonly hunt: HuntLayer;
  readonly ripples: RipplesLayer;
  readonly stage: StageLayer;
  readonly web: WebLayer;
  readonly ending: EndingLayer;
  readonly pulsar: PulsarLayer;
  readonly oceans: OceansLayer;
  readonly rock: RockLayer;
  readonly sunFace: SunFaceLayer;
  readonly airView: AirViewLayer;
  readonly motes: MotesLayer;
  readonly seeing: SeeingLayer;
  readonly dinos: DinosLayer;
  readonly rainbow: RainbowLayer;
  readonly lens: LensLayer;
  readonly sundial: SundialLayer;
  readonly darkNight: DarkNightLayer;
  readonly whatIf: WhatIfLayer;
  readonly life: LifeLayer;
  readonly satellites: SatelliteLayer;
  readonly aurora: AuroraLayer;
  readonly comets: CometLayer;
  readonly shadows = new ShadowLayer();
  readonly stream: StreamLayer;
  readonly meteors = new MeteorLayer();
  readonly systems: SystemLayer;
  readonly neighbourhood: NeighbourhoodLayer;
  readonly deepSky: DeepSkyLayer;
  readonly blackHoles: BlackHoleLayer;
  readonly labels: LabelLayer;
  /** Extra labels supplied by the current scene. */
  extraLabels: ((f: Frame) => Label[]) | null = null;
  onFrame: ((f: Frame) => void) | null = null;
  onPick: ((t: TargetRef) => void) | null = null;
  /** Called when the user moves the camera by hand. */
  onUserMove: (() => void) | null = null;
  last: Frame | null = null;
  frames = 0;
  fps = 60;
  /** Lower the resolution automatically when frames are slow. */
  adaptive = true;

  private readonly layers: Layer[] = [];
  private trip: Trip | null = null;
  private siteFade = 1;
  private t = 0;
  private prev = 0;
  private dpr: number;
  private truePos = new Map<BodyId, Vec3>();
  private spins = new Map<BodyId, Spin>();
  private ephemMs = NaN;
  private lastSlowCheck = 0;
  /** Where the subject sits, as an offset from the middle in half-widths and half-heights. */
  centre = { x: 0, y: 0 };
  private shift = { x: 0, y: 0 };
  /** Screen areas (panels) labels should avoid. */
  blocked: () => DOMRect[] = () => [];

  constructor(readonly canvas: HTMLCanvasElement, labelRoot: HTMLElement, readonly catalog: StarCatalog, readonly meta: CatalogMeta, readonly quality: Quality) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000);
    this.renderer.autoClear = false;
    this.dpr = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.25 : 1);
    this.galaxy = this.layer(new GalaxyLayer(this.renderer, quality));
    this.stars = new StarLayer(catalog, quality);
    this.systems = this.layer(new SystemLayer(quality));
    this.layer(this.stars);
    this.constellations = this.layer(new ConstellationLayer(catalog, meta));
    this.bodies = this.layer(new BodyLayer(quality));
    this.oldEarth = new OldEarthLayer(quality, SITE.then);
    this.marsSea = new MarsSeaLayer(quality);
    this.stream = this.layer(new StreamLayer(quality));
    this.neighbourhood = this.layer(new NeighbourhoodLayer(catalog, meta.nakedEye));
    for (const l of [this.orbits, this.guides, this.lines, this.shadows, this.meteors, this.surface, this.skyline, this.localGroup, this.expansion, this.impact, this.skylight, this.oldEarth, this.marsSea, this.asteroids, this.storm, this.bubble, this.made, this.marks, this.collision]) this.layer(l);
    this.comets = this.layer(new CometLayer(quality));
    this.lineup = this.layer(new LineupLayer(quality));
    this.hunt = this.layer(new HuntLayer(quality));
    this.ripples = this.layer(new RipplesLayer());
    this.stage = this.layer(new StageLayer(quality));
    this.web = this.layer(new WebLayer(quality));
    this.ending = this.layer(new EndingLayer(quality));
    this.pulsar = this.layer(new PulsarLayer());
    this.oceans = this.layer(new OceansLayer(quality));
    this.rock = this.layer(new RockLayer(quality));
    this.sunFace = this.layer(new SunFaceLayer());
    this.airView = this.layer(new AirViewLayer(quality));
    this.motes = this.layer(new MotesLayer());
    this.seeing = this.layer(new SeeingLayer());
    this.dinos = this.layer(new DinosLayer());
    this.rainbow = this.layer(new RainbowLayer());
    this.lens = this.layer(new LensLayer());
    this.sundial = this.layer(new SundialLayer());
    this.darkNight = this.layer(new DarkNightLayer());
    this.whatIf = this.layer(new WhatIfLayer(quality));
    this.life = this.layer(new LifeLayer(quality));
    this.satellites = this.layer(new SatelliteLayer());
    this.aurora = this.layer(new AuroraLayer(quality));
    this.deepSky = this.layer(new DeepSkyLayer(this.renderer, catalog, quality));
    this.blackHoles = this.layer(new BlackHoleLayer(this.galaxy, quality));
    this.labels = new LabelLayer(labelRoot);
    this.bindInput();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement!);
    this.resize();
  }

  layer<T extends Layer & { object: THREE.Object3D }>(l: T): T {
    this.layers.push(l);
    this.scene.add(l.object);
    return l;
  }

  /** Canvas pixels per page pixel. */
  setResolution(r: number): void { this.dpr = r; this.resize(); }

  private resize(): void {
    const p = this.canvas.parentElement!;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(p.clientWidth, p.clientHeight, false);
  }
  get width(): number { return this.canvas.parentElement!.clientWidth; }
  /** A phone held sideways: the text goes beside the sky, not below it. The style sheet uses the same limits. */
  get sideways(): boolean { return this.height <= 500 && this.width >= 600; }
  /** Room for the menu, the sky and the text side by side. */
  get roomy(): boolean { return this.width > 900 && !this.sideways; }
  get height(): number { return this.canvas.parentElement!.clientHeight; }

  start(): void {
    this.renderer.setAnimationLoop((now) => {
      const dt = this.prev ? Math.min(0.1, (now - this.prev) / 1000) : 0.016;
      if (this.prev) this.adapt((now - this.prev) / 1000, now);
      this.prev = now;
      this.step(dt);
    });
  }

  private adapt(dt: number, now: number): void {
    if (dt > 0.5) return; // tab was hidden
    this.fps += (1 / Math.max(dt, 0.004) - this.fps) * 0.05;
    if (!this.adaptive || now - this.lastSlowCheck < 1500) return;
    this.lastSlowCheck = now;
    const max = Math.min(window.devicePixelRatio || 1, 2);
    const want = this.fps < 26 ? this.dpr * 0.82 : this.fps > 55 ? this.dpr * 1.08 : this.dpr;
    const next = Math.min(max, Math.max(0.55, want));
    if (Math.abs(next - this.dpr) > 0.03) { this.dpr = next; this.resize(); }
  }

  // ---- where things are ----

  private ephemeris(): void {
    if (this.ephemMs === this.clock.ms && this.spinOverride.size === 0) return;
    this.ephemMs = this.clock.ms;
    for (const b of BODIES) {
      const p = b.parent ? null : position(b.id, this.clock.ms);
      this.truePos.set(b.id, p ?? position(b.id, this.clock.ms));
      this.spins.set(b.id, this.spinOverride.get(b.id)?.(this.clock.ms) ?? spin(b.id, this.clock.ms));
    }
  }
  /** Forget cached positions, after changing `spinOverride`. */
  invalidate(): void { this.ephemMs = NaN; }
  /** Where a target is drawn, in AU. */
  positionOf = (t: TargetRef): Vec3 => {
    if (t.kind === 'point') return t.pos;
    if (t.kind === 'between') return lerp(this.positionOf({ kind: 'body', id: t.a }), this.positionOf({ kind: 'body', id: t.b }), t.t);
    this.ephemeris();
    const e = this.view.mode === 'surface' ? 1 : this.options.enlarge;
    return shownPosition(t.id, this.truePos, e, this.view.mode === 'surface' ? 1 : this.options.tilt);
  };
  minDistance(t: TargetRef): number {
    if (t.kind === 'between') return kmToAu(BODY[t.a].radiusKm) * 2;
    return t.kind === 'point' ? t.min : kmToAu(shownRadius(BODY[t.id], this.options.enlarge)) * 1.25;
  }
  starTarget(index: number, name?: string): TargetRef {
    const r = kmToAu(starRadiusKm(this.catalog.absMag[index]!, this.catalog.bv[index]!));
    return { kind: 'point', name: name ?? this.meta.named.find((n) => n.index === index)?.name ?? 'Star', pos: scale(starPos(this.catalog, index), AU_PER_PC), min: r * 1.4 };
  }
  starIndex(name: string): number {
    const s = this.meta.named.find((n) => n.name.toLowerCase() === name.toLowerCase());
    return s ? s.index : -1;
  }

  // ---- moving about ----

  /** Fly to a view. Any earlier trip is replaced from wherever the camera is now. */
  go(view: View, opts: { instant?: boolean; seconds?: number; ms?: number } = {}): void {
    let from: Pose | null = this.trip ? this.currentPose() : null;
    if (opts.ms !== undefined) {
      // Re-anchor at the new date first, so we do not leave from where Earth used to be.
      this.clock.ms = opts.ms;
      from = null;
    }
    from ??= viewPose(this.view, this.clock.ms, this.positionOf);
    this.view = view;
    this.deepSky.settled = false; // until it has looked at the new view
    this.syncVisited();
    if (opts.instant || this.calm) {
      this.trip = null;
      this.siteFade = 1;
      return;
    }
    const to = viewPose(view, this.clock.ms, this.positionOf);
    this.trip = { from, t: 0, seconds: opts.seconds ?? tripSeconds(from, to) };
    this.siteFade = 0;
  }
  get travelling(): boolean { return this.trip !== null; }
  /** Look at something from a sensible distance. */
  focus(t: TargetRef, distance?: number): void {
    const d = distance ?? (t.kind === 'body' ? kmToAu(shownRadius(BODY[t.id], this.options.enlarge)) * 5 : this.minDistance(t) * 4);
    const cur = this.view.mode === 'orbit' ? this.view : null;
    if (t.kind === 'point' && t.arrive) return this.go({ mode: 'orbit', target: t, ...t.arrive, fov: 50 });
    this.go({ mode: 'orbit', target: t, yaw: cur?.yaw ?? 0.6, pitch: cur?.pitch ?? 0.25, dist: d, fov: 50, pole: cur?.pole, lockSun: t.kind === 'body' && t.id !== 'sun' });
  }
  private syncVisited(): void {
    const v = this.view;
    this.systems.star = null;
    if (v.mode === 'orbit' && v.target.kind === 'point' && !v.target.arrive) {
      const name = v.target.name;
      const i = this.starIndex(name);
      if (i >= 0) this.systems.star = { pos: v.target.pos, radiusKm: starRadiusKm(this.catalog.absMag[i]!, this.catalog.bv[i]!), kelvin: bvToKelvin(this.catalog.bv[i]!) };
    }
  }
  private currentPose(): Pose {
    const p = viewPose(this.view, this.clock.ms, this.positionOf);
    return this.trip ? blendPose(this.trip.from, p, this.trip.t / this.trip.seconds) : p;
  }

  // ---- each frame ----

  step(dt: number): void {
    this.t += dt;
    this.clock.tick(dt);
    if (this.trip) {
      this.trip.t += dt;
      if (this.trip.t >= this.trip.seconds) this.trip = null;
    } else this.siteFade = Math.min(1, this.siteFade + dt / 0.9);

    const k = this.frames === 0 ? 1 : 1 - Math.exp(-dt * 6);
    this.shift.x += (this.centre.x - this.shift.x) * k;
    this.shift.y += (this.centre.y - this.shift.y) * k;
    const f = this.buildFrame(this.view, this.currentPose(), this.options, this.width, this.height, dt, this.trip !== null, this.shift);
    this.last = f;
    this.renderer.setRenderTarget(null);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this.width, this.height);
    this.renderer.clear();
    this.draw(f);
    this.showLabels(f);
    this.onFrame?.(f);
    if (this.inset && !this.trip) this.drawInset(dt);
    this.frames++;
  }
  private draw(f: Frame): void {
    this.stars.hideNear(this.systems.hide.pos, this.systems.hide.r);
    for (const l of this.layers) l.update(f);
    this.renderer.render(this.scene, this.camera);
  }
  /** Where the inset sits, in CSS pixels from the bottom left. The UI frames the same rectangle. */
  insetRect(): { x: number; y: number; w: number; h: number } {
    // Bottom left, under the list of questions, clear of the subject. Top right on narrow screens, below the menu and its own caption.
    if (this.sideways) return { x: 8, y: 92, w: 110, h: 110 };
    if (this.width <= 900) { const s = Math.round(Math.min(150, this.width * 0.4)); return { x: this.width - s - 8, y: this.height - s - 112, w: s, h: s }; }
    const s = Math.round(Math.max(170, Math.min(300, this.height - 590)));
    return { x: 16, y: 16, w: s, h: s };
  }
  private drawInset(dt: number): void {
    const { x, y, w, h } = this.insetRect();
    const o = { ...this.options, enlarge: 1, moonScale: 1, tilt: 1, ...this.inset!.options };
    this.ephemeris(); // the scene may have moved the clock since the main view was drawn
    const pose = viewPose(this.inset!.view, this.clock.ms, (t) => (t.kind === 'body' ? this.truePos.get(t.id)! : this.positionOf(t)));
    const f = this.buildFrame(this.inset!.view, pose, o, w, h, dt, false);
    this.renderer.setViewport(x, y, w, h);
    this.renderer.setScissor(x, y, w, h);
    this.renderer.setScissorTest(true);
    this.renderer.clear();
    this.draw(f);
    this.renderer.setScissorTest(false);
  }

  private buildFrame(view: View, pose: Pose, o: Options, width: number, height: number, dt: number, moving: boolean, shift = { x: 0, y: 0 }): Frame {
    this.ephemeris();
    const enlarge = view.mode === 'surface' && !moving ? 1 : o.enlarge;
    const options = enlarge === o.enlarge ? o : { ...o, enlarge, moonScale: 1, tilt: 1 };
    const pos = new Map<BodyId, Vec3>();
    for (const b of BODIES) pos.set(b.id, shownPosition(b.id, this.truePos, options.enlarge, options.tilt));

    // Portrait screens would crop the sides, so widen the vertical angle instead.
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = aspect >= 1 ? pose.fov : (Math.atan(Math.tan((pose.fov * Math.PI) / 360) / aspect) * 360) / Math.PI;
    this.camera.updateProjectionMatrix();
    this.camera.projectionMatrix.elements[8] = -shift.x;
    this.camera.projectionMatrix.elements[9] = -shift.y;
    this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
    const z = scale(pose.forward, -1);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...z), new THREE.Vector3(), new THREE.Vector3(...pose.up));
    this.camera.quaternion.setFromRotationMatrix(m);
    this.camera.updateMatrixWorld();

    let site: Frame['site'] = null;
    let limitMag = o.limitMag;
    if (view.mode === 'surface' && !moving) {
      const state = siteState(view.site, this.clock.ms);
      let sun: Vec3 = [0, 0, 0];
      let covered = 0;
      let air = true;
      if (view.site.kind === 'exo') {
        const s = exoSystem(view.site.system);
        sun = add(exoOrigin(s), exoStarOffset(s, 0, this.clock.ms));
      } else {
        air = hasSky(view.site.body);
        if (view.site.body === 'earth') covered = sunCovered(state.eye, this.truePos.get('moon')!, kmToAu(BODY.moon.radiusKm));
        if (view.site.body === 'moon') covered = sunCovered(state.eye, this.truePos.get('earth')!, kmToAu(BODY.earth.radiusKm));
      }
      const sunDir = norm(sub(sun, state.eye));
      const sunAlt = altAz(state, sunDir).alt;
      site = { site: view.site, state, sunAlt, sunDir, covered };
      if (air && o.atmosphere) limitMag += (skyLimitMag(sunAlt, covered, o.limitMag) - limitMag) * this.siteFade;
    }
    // Zooming in is like picking up a telescope: fainter stars appear.
    limitMag = o.reach ?? limitMag + Math.min(3.5, Math.max(0, 5 * Math.log10(50 / pose.fov)) * 0.6);
    return {
      ms: this.clock.ms, dt, t: this.t, view, pose, eye: pose.eye,
      eyePc: scale(pose.eye, (view.mode === 'surface' ? o.sway : 1) / AU_PER_PC), eyeGc: worldToGalactocentric(pose.eye), sunDist: len(pose.eye),
      camera: this.camera, width, height, pixelRatio: this.dpr, options, pos, spin: this.spins, site, limitMag, arrival: this.siteFade,
      radPerPx: (2 * Math.tan((this.camera.fov * Math.PI) / 360)) / height,
    };
  }
  private showLabels(f: Frame): void {
    const out: Label[] = this.extraLabels?.(f) ?? [];
    const o = f.options;
    const up = f.site?.state.up;
    const above = (d: Vec3) => !up || !o.ground || d[0] * up[0] + d[1] * up[1] + d[2] * up[2] > 0.01 * Math.hypot(...d);
    const body = (id: BodyId) => ({ kind: 'body', id }) as const;
    if (o.bodyNames && f.sunDist < 20000) {
      for (const b of BODIES) {
        if (f.site?.site.kind === 'body' && f.site.site.body === b.id) continue;
        if (b.kind === 'moon' && (moonsHidden(o.enlarge) || dist(f.pos.get(b.id)!, f.pos.get(b.parent!)!) / dist(f.eye, f.pos.get(b.id)!) < 26 * f.radPerPx)) continue;
        if ((o.only && !o.only.includes(b.id)) || (b.id === 'sun' && f.site && f.site.covered > 0.9)) continue;
        const d = sub(f.pos.get(b.id)!, f.eye);
        if (!above(d)) continue;
        const px = this.bodies.pxRadius.get(b.id)!;
        if (px > f.height * 0.45) continue;
        out.push({ key: b.id, text: b.name, dir: d, kind: 'body', priority: b.kind === 'moon' ? 60 : b.id === 'sun' ? 95 : 90, offset: Math.max(7, px + 5), onPick: () => this.onPick?.(body(b.id)) });
      }
    }
    if (o.bodyNames) {
      for (const l of this.systems.labels) {
        const d = sub(l.pos, f.eye);
        if (this.systems.object.visible && above(d)) out.push({ key: `x-${l.name}`, text: l.name, dir: d, kind: 'body', priority: l.star ? 95 : 80, offset: 9 });
      }
    }
    if (!this.life.visible && f.sunDist > 3000 && f.sunDist < 3e9) {
      out.push({ key: 'sun-far', text: f.sunDist > 5e8 ? 'You are here' : 'Sun', dir: scale(f.eye, -1), kind: 'place', priority: 99, offset: 8, onPick: () => this.onPick?.(body('sun')) });
    }
    const starsFade = f.limitMag > 3;
    if (o.constellationNames && starsFade && len(f.eyePc) < 400) {
      this.meta.constellations.forEach((c, k) => {
        const d = this.constellationCentre(k, f.eyePc);
        if (above(d)) out.push({ key: `c-${c.id}`, text: c.name, dir: d, kind: 'constellation', priority: 55 + c.lines.length * 0.1 });
      });
    }
    if (o.starNames && f.options.stars) {
      for (const s of this.meta.named) {
        if (!s.proper) continue;
        const m = magFrom(this.catalog, s.index, f.eyePc);
        if (m > Math.min(f.limitMag - 2.4, 3.2 + Math.log2(50 / f.pose.fov))) continue;
        const d = sub(starPos(this.catalog, s.index), f.eyePc);
        if (len(d) < 0.01 || !above(d)) continue;
        out.push({ key: `s-${s.index}`, text: s.name, dir: d, kind: 'star', priority: 50 - m, offset: 6, onPick: hasDistance(this.catalog, s.index) ? () => this.onPick?.(this.starTarget(s.index, s.name)) : undefined });
      }
    }
    if (f.site) {
      const s = f.site.state;
      const north = f.site.site.kind === 'body' && f.site.site.spinAt === undefined;
      if (north) for (const [t, d] of [['N', s.north], ['S', scale(s.north, -1)], ['E', s.east], ['W', scale(s.east, -1)]] as const) out.push({ key: `az-${t}`, text: t, dir: d, kind: 'compass', priority: 100, offset: 10 });
    }
    const pick = (t: TargetRef) => this.onPick?.(t);
    if (!this.blackHoles.active) out.push(...this.deepSky.labels(f, above, pick));
    out.push(...this.blackHoles.labels(f, pick));
    if (o.armNames && Math.abs(f.eyeGc[2]) > 4 && len(f.eyeGc) < 90) {
      for (const a of [...ARMS, LOCAL_ARM]) {
        const phi = a === LOCAL_ARM ? Math.PI + 0.45 : a.name.startsWith('Perseus') ? 2.3 : a.name.startsWith('Norma') ? 2.7 : a.name.startsWith('Sagittarius') ? 3.9 : 4.2;
        const r = armRadius(a.r, phi);
        out.push({ key: `arm-${a.name}`, text: a.name, dir: sub(galactocentricToWorld([r * Math.cos(phi), r * Math.sin(phi), 0]), f.eye), kind: 'line', priority: 30 });
      }
      out.push({ key: 'gc', text: 'Galactic centre', dir: sub(galactocentricToWorld([0, 0, 0]), f.eye), kind: 'place', priority: 70, offset: 10 });
    }
    const discs = BODIES.flatMap((b) => {
      const r = this.bodies.pxRadius.get(b.id)!;
      const p = this.bodies.globes.get(b.id)!.visible && r > 12 ? this.project(sub(f.pos.get(b.id)!, f.eye)) : null;
      return p ? [{ ...p, r }] : [];
    });
    this.labels.show(out, this.camera, this.width, this.height, this.blocked(), discs);
  }
  /** Middle of a constellation as seen from a viewpoint (pc). */
  constellationCentre(k: number, eyePc: Vec3): Vec3 {
    let c: Vec3 = [0, 0, 0];
    for (const i of new Set(this.meta.constellations[k]!.lines.flat())) c = add(c, norm(sub(starPos(this.catalog, i), eyePc)));
    return norm(c);
  }

  // ---- input ----

  private bindInput(): void {
    const c = this.canvas;
    const ptr = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    c.addEventListener('pointerdown', (e) => {
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      c.setPointerCapture(e.pointerId);
      moved = 0;
    });
    c.addEventListener('pointermove', (e) => {
      const p = ptr.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (ptr.size === 1) this.rotate(dx, dy);
      else if (ptr.size === 2) {
        const [a, b] = [...ptr.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.zoom(Math.log(pinch / d));
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      ptr.delete(e.pointerId);
      pinch = 0;
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoom(Math.max(-0.6, Math.min(0.6, e.deltaY * (e.deltaMode ? 0.04 : 0.0016))));
    }, { passive: false });
    c.addEventListener('dblclick', (e) => {
      if (moved > 8) return;
      const r = c.getBoundingClientRect();
      const t = this.pick(e.clientX - r.left, e.clientY - r.top);
      if (t) this.onPick?.(t);
    });
  }
  /** Drag by pixels. */
  rotate(dx: number, dy: number): void {
    this.interrupt();
    const v = this.view;
    const k = (2 * Math.tan((v.fov * Math.PI) / 360)) / this.height;
    if (v.mode === 'surface') {
      if (v.track) {
        const s = siteState(v.site, this.clock.ms);
        Object.assign(v, altAz(s, sub(this.positionOf({ kind: 'body', id: v.track }), s.eye)));
        v.track = undefined;
      }
      v.az = (v.az - (dx * k * 57.3) / Math.max(0.2, Math.cos((v.alt * Math.PI) / 180)) + 360) % 360;
      v.alt = Math.max(-89, Math.min(89, v.alt + dy * k * 57.3));
    } else {
      v.yaw -= dx * 0.005;
      v.pitch = Math.max(-1.55, Math.min(1.55, v.pitch + dy * 0.005));
    }
    this.onUserMove?.();
  }
  /** Zoom by a log amount; positive is out. */
  zoom(d: number): void {
    this.interrupt();
    const v = this.view;
    if (v.mode === 'surface') v.fov = Math.max(0.3, Math.min(110, v.fov * Math.exp(d)));
    else {
      const min = this.minDistance(v.target);
      // Zoom the gap to the surface, so you slow down as you approach.
      v.dist = Math.min(this.maxDist, Math.max(min * 1.0001, min + (v.dist - min) * Math.exp(d * 1.6) + (d > 0 ? min * 0.02 : 0)));
    }
    this.onUserMove?.();
  }
  /** Grabbing the camera mid-flight ends the trip where it is, as an orbit about the destination. */
  private interrupt(): void {
    if (!this.trip) return;
    const v = this.view;
    if (v.mode === 'orbit') {
      const pose = this.currentPose();
      const rel = sub(pose.eye, this.positionOf(v.target));
      const d = Math.max(this.minDistance(v.target), len(rel));
      const next: OrbitView = { ...v, dist: d, pole: 'ecliptic', lockSun: false, pitch: Math.asin(rel[1] / len(rel)), yaw: Math.atan2(-rel[2], rel[0]) };
      this.view = next;
    }
    this.trip = null;
  }
  pick(x: number, y: number): TargetRef | null {
    const f = this.last;
    if (!f) return null;
    const v = new THREE.Vector3((x / f.width) * 2 - 1, 1 - (y / f.height) * 2, 0.5);
    // Our own unprojection: the camera's depth range is far too large for the usual one.
    const h = Math.tan((this.camera.fov * Math.PI) / 360);
    const ray = new THREE.Vector3((v.x - this.shift.x) * h * this.camera.aspect, (v.y - this.shift.y) * h, -1).normalize().applyQuaternion(this.camera.quaternion);
    let best: TargetRef | null = null;
    let score = 16;
    const off = (d: Vec3) => ray.angleTo(new THREE.Vector3(...norm(d))) / f.radPerPx;
    if (f.sunDist < 20000) for (const b of BODIES) {
      const s = off(sub(f.pos.get(b.id)!, f.eye)) - this.bodies.pxRadius.get(b.id)!;
      if (s < score) { score = Math.max(s, 0) - (b.kind === 'moon' ? 0 : 0.5); best = { kind: 'body', id: b.id }; }
    }
    if (best) return best;
    for (const s of this.meta.named) {
      if (!hasDistance(this.catalog, s.index) || magFrom(this.catalog, s.index, f.eyePc) > f.limitMag) continue;
      const d = off(sub(starPos(this.catalog, s.index), f.eyePc));
      if (d < score) { score = d; best = this.starTarget(s.index, s.name); }
    }
    return best ?? this.localGroup.pick(off, f.eye) ?? this.deepSky.pick(f, off);
  }
  /** Screen position of a world direction, or null if behind. For tests. */
  project(dir: Vec3): { x: number; y: number } | null {
    const v = new THREE.Vector3(...norm(dir)).transformDirection(this.camera.matrixWorldInverse);
    if (v.z >= 0) return null;
    const k = this.height / 2 / (Math.tan((this.camera.fov * Math.PI) / 360) * -v.z);
    return { x: (this.width / 2) * (1 + this.shift.x) + v.x * k, y: (this.height / 2) * (1 - this.shift.y) - v.y * k };
  }
  /** Nothing left to load or bake: the picture is final. */
  get settled(): boolean {
    return !this.trip && this.siteFade >= 1 && this.galaxy.settled && this.deepSky.settled && this.expansion.settled && this.impact.settled && this.skylight.settled && this.asteroids.settled && this.collision.settled && pendingTextures.count === 0;
  }
}
export const EXO_TARGET = (id: string): TargetRef => {
  const s = EXO_SYSTEMS.find((x) => x.id === id)!;
  return { kind: 'point', name: s.stars[0]!.name, pos: exoOrigin(s), min: kmToAu(s.stars[0]!.radius * 695700) * 1.4 };
};
