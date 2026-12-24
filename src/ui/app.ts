import { more } from '../data/more';
import { hush } from './play';
import { rateLabel } from '../core/clock';
import { altAz } from '../core/observer';
import { exoStarOffset, exoOrigin } from '../core/exo';
import { formatDistance, formatLightTime } from '../core/units';
import { add, dist, sub } from '../core/vec';
import { exoSystem, siteState, type TargetRef, type View } from '../core/view';
import { BODY } from '../data/bodies';
import { DEFAULT_OPTIONS, type Frame, type Options } from '../render/frame';
import type { Engine, Inset } from '../render/engine';
import { MAX_DIST } from '../render/engine';
import { SCENES, SECTIONS } from '../scenes';
import type { SceneDef } from '../scenes/types';
import { decodeView, encodeView } from '../core/link';
import { worldToRaDec } from '../core/frames';
import { bindControl, el } from './controls';
import { bindSearch } from './search';
import { CITIES, type Place } from '../data/places';

const RATES: { v: number; label: string }[] = [
  { v: -86400 * 30, label: '−1 month/s' }, { v: -86400, label: '−1 day/s' }, { v: -3600, label: '−1 hour/s' },
  { v: 0, label: 'paused' }, { v: 1, label: 'real time' }, { v: 60, label: '1 min/s' }, { v: 900, label: '15 min/s' }, { v: 3600, label: '1 hour/s' },
  { v: 6 * 3600, label: '6 hours/s' }, { v: 86400, label: '1 day/s' }, { v: 86400 * 5, label: '5 days/s' }, { v: 86400 * 30, label: '1 month/s' }, { v: 86400 * 365.25, label: '1 year/s' },
];

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** Month when a right ascension (degrees) is due south at 10 pm: the Sun is then 150 degrees west of it. */
export const bestMonth = (ra: number): string => MONTH_NAMES[Math.floor((((ra - 150 + 720) % 360) / 30 + 2.68) % 12)]!;

/** Ties scenes, engine and panels together. Scenes talk to this, never to the DOM. */
export interface Chart {
  title: string;
  /** What it shows, for those who cannot see it. */
  alt: string;
  /** Height wanted, px. It gets less on small screens. */
  height: number;
  /** Move the subject up into the space above. */
  lift: boolean;
  draw(canvas: HTMLCanvasElement): void;
}
export class App {
  scene: SceneDef | null = null;
  viewId = '';
  location: Place = CITIES[0]!;
  /** "Now", fixed when the page opened, so scenes are reproducible. */
  readonly today: number;
  private refreshers: (() => void)[] = [];
  private lastUi = 0;
  private picked: TargetRef | null = null;

  constructor(readonly engine: Engine, readonly root: HTMLElement, today: number) {
    this.today = today;
    engine.clock.ms = today;
    engine.onFrame = (f) => this.frame(f);
    engine.onPick = (t) => this.select(t);
    engine.blocked = () => [...root.querySelectorAll('.panel')].filter((p) => (p as HTMLElement).offsetParent !== null).map((p) => p.getBoundingClientRect());
    this.buildList();
    this.buildTimebar();
    bindSearch(this, this.$('#search') as HTMLInputElement, this.$('#hits'));
    this.$('#share').addEventListener('click', () => void this.share());
    window.addEventListener('hashchange', () => this.fromHash(false));
    window.addEventListener('keydown', (e) => this.key(e));
    // Say what a control did straight away: on a slow computer the next frame can be seconds off.
    // Only on the event each kind acts on. Boxes and menus send others first, and a refresh then would undo the choice.
    for (const [t, kind] of [['input', '[type=range]'], ['change', 'input, select'], ['click', 'button']] as const) {
      this.$('#controls').addEventListener(t, (e) => { if ((e.target as HTMLElement).matches(kind)) this.refresh(); });
    }
    this.$('#card-close').addEventListener('click', () => this.fold('card-hidden'));
    this.$('#menu-toggle').addEventListener('click', () => this.fold('menu-open'));
    const credits = this.$('#credits') as HTMLDialogElement;
    this.$('#credits-open').addEventListener('click', () => {
      credits.showModal();
      const body = this.$('#credits-body');
      if (!body.childElementCount) import('./credits').then((m) => body.replaceChildren(...m.buildCredits())).catch(() => { body.textContent = 'The credits could not be loaded. Check your connection and try again.'; });
    });
    this.$('#credits-close').addEventListener('click', () => credits.close());
    credits.addEventListener('click', (e) => { if (e.target === credits) credits.close(); });
    this.$('#info-close').addEventListener('click', () => { this.picked = null; this.updateInfo(); });
  }
  /** Open or shut a panel, and tell screen readers which it is. */
  private fold(name: 'card-hidden' | 'menu-open', on?: boolean): void {
    this.root.classList.toggle(name, on);
    const hidden = this.root.classList.contains('card-hidden'), close = this.$('#card-close');
    close.textContent = hidden ? 'Explain' : '–';
    close.setAttribute('aria-label', hidden ? 'Explain' : 'Hide the explanation');
    close.setAttribute('aria-expanded', String(!hidden));
    this.$('#menu-toggle').setAttribute('aria-expanded', String(this.root.classList.contains('menu-open')));
  }
  /** For screen readers only. */
  private say(text: string): void { this.$('#said').textContent = text; }
  /** Open a scene someone chose, and start them at its question. */
  private choose(id: string): void { this.load(id); this.$('#question').focus({ preventScroll: true }); }
  $(sel: string): HTMLElement { return this.root.querySelector(sel) as HTMLElement; }

  // ---- used by scenes ----

  options(o: Partial<Options>): void { this.engine.options = { ...this.engine.options, ...o }; }
  time(ms: number): void { this.engine.clock.ms = ms; }
  /** Simulated seconds per second. Zero pauses. */
  rate(r: number): void {
    this.engine.clock.playing = r !== 0;
    if (r !== 0) this.engine.clock.rate = r;
  }
  go(v: View, instant: boolean): void { this.engine.go(v, { instant }); }
  inset(i: Inset | null): void { this.engine.inset = i; }
  resetEphemeris(): void { this.engine.invalidate(); }
  select(t: TargetRef): void {
    this.picked = t;
    if (this.engine.view.mode === 'orbit' || (t.kind === 'point' && t.arrive)) this.engine.focus(t);
    else if (t.kind === 'body') this.engine.view.track = t.id;
    this.updateInfo();
  }
  /** Travel to something from wherever you are, including from the ground. */
  visit(t: TargetRef): void {
    if (this.engine.view.mode === 'surface') {
      // Things too close together to orbit at life size are easier to find with their names on.
      this.options({ bodyNames: true, starNames: true, orbits: true, enlarge: 1 });
      this.inset(null);
    }
    this.options({ constellations: false, constellationNames: false, deepSky: true });
    this.viewId = '';
    this.picked = t;
    this.engine.focus(t);
    this.updateInfo();
  }
  /** Turn to face a constellation. On the ground it may be below the horizon, so do it from space. */
  showConstellation(k: number): void {
    this.options({ constellations: true, constellationNames: true, starNames: true, orbits: false, enlarge: 1, limitMag: 6 });
    this.inset(null);
    this.engine.constellations.use(null);
    this.engine.constellations.highlight = k;
    const d = this.engine.constellationCentre(k, [0, 0, 0]);
    this.viewId = '';
    // Stand near the Sun, just off to one side, looking outward.
    const pos = [d[0] * 1000, d[1] * 1000 + 30, d[2] * 1000] as const;
    const { ra, dec } = worldToRaDec(d);
    const name = this.engine.meta.constellations[k]!;
    this.engine.go({ mode: 'orbit', target: { kind: 'point', name: name.name, pos, min: 1 }, yaw: Math.atan2(d[2], -d[0]), pitch: Math.asin(-d[1]), dist: 1000, fov: 48 });
    this.toast(`${name.name}${name.english === name.name ? '' : `, ${name.english}`}. Best seen at 10 pm around ${bestMonth(ra)}${dec > 50 ? ', and up all year in the north' : dec < -50 ? ', and only from the south' : ''}.`);
  }
  /** Copy a link to exactly what is on screen. */
  async share(): Promise<void> {
    const q = encodeView({ scene: this.scene!.id, ms: this.engine.clock.ms, view: this.engine.view }, this.location.name === 'My location');
    if (!q) {
      this.toast('This view shows the sky from your location, so no link was made. Choose a city first.');
      return;
    }
    const url = `${location.origin}${location.pathname}${location.search}#${q}`;
    try {
      await navigator.clipboard.writeText(url);
      this.toast(this.scene!.linkNote ?? 'Link to this view copied.');
    } catch {
      history.replaceState(null, '', `#${q}`);
      this.toast('The browser blocked copying, so the link is in the address bar instead.');
    }
  }
  refreshView(): void { this.showView(this.viewId); }
  showView(id: string, instant = false): void {
    const v = this.scene?.views.find((x) => x.id === id) ?? this.scene?.views[0];
    if (!v) return;
    this.viewId = v.id;
    v.go(this, instant);
    if (this.engine.calm && this.engine.clock.rate > 60) this.engine.clock.playing = false;
    if (this.scene!.perView) this.buildControls(this.scene!);
    this.refresh();
  }
  formatDate(ms = this.engine.clock.ms): string {
    return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  /** Turn a surface view toward our Sun, wherever we are standing. */
  lookAtSun(): void { this.lookToward([0, 0, 0]); }
  /** Turn toward the star whose planet we are standing on. */
  lookAtHost(): void {
    const v = this.engine.view;
    if (v.mode !== 'surface' || v.site.kind !== 'exo') return;
    const s = exoSystem(v.site.system);
    this.lookToward(add(exoOrigin(s), exoStarOffset(s, 0, this.engine.clock.ms)));
  }
  private lookToward(p: readonly [number, number, number]): void {
    const v = this.engine.view;
    if (v.mode !== 'surface') return;
    const s = siteState(v.site, this.engine.clock.ms);
    const a = altAz(s, sub(p, s.eye));
    v.az = a.az;
    // Keep some ground in shot, even if the target is below it.
    v.alt = Math.max(24, Math.min(80, a.alt));
  }

  // ---- scenes ----

  load(id: string, opts: { instant?: boolean; view?: string } = {}): void {
    const s = SCENES.find((x) => x.id === id) ?? SCENES[0]!;
    const e = this.engine;
    this.scene = s;
    this.picked = null;
    // Every scene starts from the same clean state, so order of visiting never matters.
    e.options = { ...DEFAULT_OPTIONS };
    e.inset = null;
    e.spinOverride.clear();
    e.invalidate();
    e.stream.visible = false;
    e.neighbourhood.visible = false;
    e.lineup.visible = false;
    e.life.visible = false;
    e.satellites.visible = false;
    e.aurora.visible = false;
    this.eyepiece(false);
    this.chart(null);
    this.canvasFilter('');
    e.deepSky.glow = 1;
    e.skyline.visible = false;
    e.comets.comet = null;
    e.localGroup.visible = false;
    e.expansion.visible = false;
    e.impact.visible = false;
    e.skylight.visible = false;
    e.oldEarth.era = null;
    e.marsSea.on = false;
    e.asteroids.show = 'none';
    e.storm.visible = false;
    e.bubble.visible = false;
    e.made.visible = false;
    e.marks.marks = [];
    e.collision.visible = false;
    e.hunt.world = null;
    e.ripples.pair = null;
    e.stage.balls = [];
    e.web.visible = false;
    e.ending.visible = false;
    e.pulsar.visible = false;
    Object.assign(e.oceans, { moon: null, cut: true, spray: false });
    e.sundial.visible = false;
    e.rock.looks = [];
    e.sunFace.visible = false;
    e.airView.mode = 'none';
    e.motes.sets = [];
    e.seeing.visible = false;
    e.dinos.show = 'none';
    e.rainbow.mode = 'none';
    e.lens.visible = false;
    e.stars.twinkle = 0;
    e.darkNight.visible = false;
    Object.assign(e.whatIf, { swap: null, rings: false, another: false });
    hush();
    e.blackHoles.falling = false;
    e.blackHoles.turn = 0;
    e.maxDist = MAX_DIST;
    e.surface.hills = 1;
    e.surface.sea = false;
    e.neighbourhood.shellPc = 0;
    e.meteors.rate = 0;
    e.orbits.highlight = null;
    e.constellations.highlight = -1;
    e.shadows.caster = 'both';
    e.lines.clear();
    e.catalog.years = 0;
    e.constellations.use(null);
    e.constellations.highlight = -1;
    this.time(this.today);
    this.rate(1);
    s.setup(this);
    e.extraLabels = s.labels ? (f) => s.labels!(this, f) : null;
    if (location.hash !== `#scene=${s.id}`) history.replaceState(null, '', `#scene=${s.id}`);
    this.buildCard(s);
    this.showView(opts.view ?? s.views[0]!.id, opts.instant);
    this.updateInfo();
    this.fold('card-hidden', false);
    this.fold('menu-open', false);
    this.$('#card').scrollTop = 0;
    this.say(`${s.question} ${s.answer[0]}`);
    for (const b of this.root.querySelectorAll<HTMLElement>('#questions button')) {
      b.setAttribute('aria-current', String(b.dataset.scene === s.id));
      if (b.dataset.scene !== s.id) continue;
      b.closest('details')!.open = true;
      b.scrollIntoView({ block: 'nearest' });
    }
  }
  fromHash(instant: boolean): void {
    const id = new URLSearchParams(location.hash.slice(1)).get('scene');
    const shared = decodeView(location.hash);
    if (!shared && id && id === this.scene?.id) return;
    this.load(id ?? SCENES[0]!.id, { instant });
    if (shared) {
      this.time(shared.ms);
      this.rate(0);
      this.viewId = '';
      if (shared.view.mode === 'surface') this.options({ enlarge: 1, orbits: false });
      this.go(shared.view, instant);
      this.refresh();
    }
  }

  private buildList(): void {
    const list = this.$('#questions');
    for (const { name, scenes } of SECTIONS) {
      const items = scenes.map((s) => {
        const b = el('button', { type: 'button' }, s.title);
        b.dataset.scene = s.id;
        b.title = s.question;
        b.addEventListener('click', () => this.choose(s.id));
        return el('li', {}, b);
      });
      // Sharing a name means that opening one section closes the others.
      list.append(el('details', { name: 'sections' }, el('summary', {}, el('h2', {}, name)), el('ol', {}, ...items)));
    }
  }
  private buildCard(s: SceneDef): void {
    this.$('#question').textContent = s.question;
    this.$('#lead').textContent = s.answer[0]!;
    const rest = this.$('#answer');
    rest.hidden = s.answer.length < 2;
    rest.replaceChildren(...s.answer.slice(1).map((p) => el('p', {}, p)));
    const { words, links } = more(s.id);
    this.$('#words').replaceChildren(...words.flatMap((w) => [el('dt', {}, w.term), el('dd', {}, w.meaning)]));
    this.$('#links').replaceChildren(...links.map((l) => el('li', {}, el('a', { href: l.href, target: '_blank', rel: 'noopener' }, l.label), l.wikipedia ? ' (Wikipedia)' : '')));
    const views = this.$('#views');
    views.hidden = s.views.length < 2;
    views.replaceChildren(...s.views.map((v) => {
      const b = el('button', { type: 'button' }, v.label);
      b.dataset.view = v.id;
      b.addEventListener('click', () => this.showView(v.id));
      return b;
    }));
    this.buildControls(s);
    const i = SCENES.indexOf(s);
    const next = SCENES[(i + 1) % SCENES.length]!;
    const nb = this.$('#next') as HTMLButtonElement;
    nb.textContent = `Next: ${next.title}`;
    nb.onclick = () => this.choose(next.id);
  }
  private buildControls(s: SceneDef): void {
    const all = s.controls(this);
    // Nothing sets off by itself for someone who asked for less movement.
    if (this.engine.calm) for (const c of all) if (c.type === 'toggle' && c.id === 'run' && c.get()) c.set(false);
    const bound = all.map(bindControl);
    this.$('#controls').replaceChildren(...bound.map((b) => b.node));
    this.refreshers = bound.map((b) => b.refresh);
  }

  // ---- time bar ----

  private buildTimebar(): void {
    const rate = this.$('#rate') as HTMLInputElement;
    rate.max = String(RATES.length - 1);
    rate.addEventListener('input', () => { this.rate(RATES[Number(rate.value)]!.v); this.refresh(); });
    this.$('#play').addEventListener('click', () => this.togglePlay());
    this.$('#now').addEventListener('click', () => { this.time(Date.now()); this.rate(1); this.refresh(); });
    const date = this.$('#date') as HTMLInputElement;
    date.addEventListener('change', () => {
      const t = Date.parse(`${date.value}Z`);
      if (Number.isFinite(t)) this.time(t);
    });
    const sel = this.$('#place') as HTMLSelectElement;
    CITIES.forEach((c, i) => sel.append(el('option', { value: String(i) }, c.name)));
    sel.append(el('option', { value: 'me' }, 'Use my location'));
    sel.addEventListener('change', () => this.choosePlace(sel));
  }
  private choosePlace(sel: HTMLSelectElement): void {
    const set = (p: Place) => {
      this.location = p;
      const v = this.engine.view;
      if (v.mode === 'surface' && v.site.kind === 'body' && v.site.body === 'earth') this.refreshView();
    };
    if (sel.value !== 'me') { set(CITIES[Number(sel.value)]!); return; }
    // Stays in this page: never stored, logged or put in the URL.
    navigator.geolocation?.getCurrentPosition(
      (p) => set({ name: 'My location', lat: p.coords.latitude, lon: p.coords.longitude }),
      () => { sel.value = String(Math.max(0, CITIES.indexOf(this.location))); this.toast('Your browser did not share a location. Pick a city instead.'); },
    );
  }
  togglePlay(): void {
    this.engine.clock.playing = !this.engine.clock.playing;
    this.refresh();
  }
  toast(msg: string): void {
    this.say(msg);
    const t = this.$('#toast');
    t.textContent = msg;
    t.hidden = false;
    setTimeout(() => { t.hidden = true; }, 5000);
  }
  private key(e: KeyboardEvent): void {
    if ((e.target as HTMLElement).matches('input, select, textarea') || (e.target as HTMLElement).closest('dialog')) return;
    const k = 40;
    const act: Record<string, () => void> = {
      ' ': () => this.togglePlay(), ArrowLeft: () => this.engine.rotate(k, 0), ArrowRight: () => this.engine.rotate(-k, 0),
      ArrowUp: () => this.engine.rotate(0, k), ArrowDown: () => this.engine.rotate(0, -k),
      '+': () => this.engine.zoom(-0.25), '=': () => this.engine.zoom(-0.25), '-': () => this.engine.zoom(0.25),
      h: () => this.root.classList.toggle('ui-hidden'),
    };
    const on = e.target as HTMLElement;
    if (e.key === ' ' && on.matches('button, summary, a')) return;
    // In the panels, arrows scroll.
    if (e.key.startsWith('Arrow') && on.closest('#card, #menu')) return;
    if (e.key === 'Escape' && this.root.classList.contains('menu-open')) { this.fold('menu-open', false); this.$('#menu-toggle').focus(); return; }
    const f = act[e.key];
    if (f) { e.preventDefault(); f(); }
  }

  // ---- each frame ----

  private frame(f: Frame): void {
    this.scene?.tick?.(this, f);
    if (f.t - this.lastUi < 0.12) return;
    this.lastUi = f.t;
    this.refresh();
  }
  /** Centre the subject in the space between the panels. */
  /** Left and right edges of the sky the panels leave clear, px. */
  clearSpan(): [number, number] {
    const { width: w } = this.engine;
    const box = (s: string) => { const r = this.$(s).getBoundingClientRect(); return r.width ? r : null; };
    return !this.root.classList.contains('ui-hidden') && (this.engine.roomy || this.engine.sideways) ? [this.engine.roomy ? box('#menu')?.right ?? 0 : 0, box('#card')?.left ?? w] : [0, w];
  }

  // ---- a drawing beside the sky ----

  private chartLook: Chart | null = null;
  private chartDrawn = '';
  chart(look: Chart | null): void {
    this.chartLook = look;
    this.chartDrawn = '';
    this.$('#chart').hidden = !look;
    this.root.classList.toggle('lifted', !!look?.lift);
    if (!look) return;
    this.$('#chart-title').textContent = look.title;
    this.$('#chart canvas').setAttribute('aria-label', look.alt);
    this.placeChart();
  }
  /** Between the panels, above the time bar. On a phone, above the card. */
  private placeChart(): void {
    if (!this.chartLook) return;
    const { width: w, height: h } = this.engine;
    const box = (s: string) => { const r = this.$(s).getBoundingClientRect(); return r.width ? r : null; };
    const { lift, height: want } = this.chartLook;
    const fig = this.$('#chart');
    const roomy = this.engine.roomy, beside = roomy || this.engine.sideways;
    const left = roomy ? (box('#menu')?.right ?? 0) + 14 : 8;
    const right = beside ? (box('#card')?.left ?? w) - (roomy ? 14 : 8) : w - 8;
    const bottom = (beside ? box('#timebar')?.top : (box('#card') ?? box('#timebar'))?.top) ?? h;
    const top = roomy ? 70 : (box('#menu')?.bottom ?? 0) + 22;
    const height = Math.min(want, (bottom - top) * (!lift ? (roomy ? 0.94 : 1) : 0.5));
    const key = [left, right, bottom, height, w, h].map(Math.round).join();
    if (key === this.chartDrawn) return;
    this.chartDrawn = key;
    Object.assign(fig.style, { left: `${left}px`, width: `${right - left}px`, top: `${bottom - height - 12}px`, height: `${height}px` });
    this.chartLook.draw(fig.querySelector('canvas')!);
  }

  // ---- the round window of a telescope ----

  private lastEyepiece = '';
  eyepiece(on: boolean): void {
    this.$('#eyepiece').hidden = !on;
    this.lastEyepiece = '';
    if (on) this.eyepieceMoved();
  }
  /** Diameter that fits in the space the panels leave free, px. */
  eyepieceSize(): number {
    const { width: w, height: h, centre } = this.engine;
    const [x, y] = [(1 - Math.abs(centre.x)) * w, (1 - Math.abs(centre.y)) * h];
    const [menu, card] = ['#menu', '#card'].map((s) => this.$(s).getBoundingClientRect());
    const [from, to] = this.clearSpan(), free = card!.width > 0 && menu!.width > 0 ? to - from : w;
    return Math.max(120, Math.min(x, y, free) * 0.94);
  }
  /** Keep the window over the middle of the picture. True if its size changed. */
  eyepieceMoved(): boolean {
    const { width: w, height: h, centre } = this.engine;
    const d = this.eyepieceSize();
    const key = `${d.toFixed(1)}/${centre.x.toFixed(4)}/${centre.y.toFixed(4)}/${w}/${h}`;
    if (key === this.lastEyepiece) return false;
    this.lastEyepiece = key;
    const s = this.$('#eyepiece').style;
    s.setProperty('--x', `${((1 + centre.x) / 2) * w}px`);
    s.setProperty('--y', `${((1 - centre.y) / 2) * h}px`);
    s.setProperty('--r', `${d / 2}px`);
    return true;
  }
  /** Tint or dim the whole picture, but not the panels. */
  canvasFilter(css: string): void { this.root.querySelector<HTMLCanvasElement>('#sky')!.style.filter = css; }

  private recentre(): void {
    const w = this.engine.width;
    const h = this.engine.height;
    const shown = (s: string) => { const r = this.$(s).getBoundingClientRect(); return r.width ? r : null; };
    const card = shown('#card-body');
    const menu = shown('#questions');
    if (this.root.classList.contains('ui-hidden')) this.engine.centre = { x: 0, y: 0 };
    else if (this.engine.roomy || this.engine.sideways) this.engine.centre = { x: ((this.engine.roomy ? menu?.right ?? 0 : 0) + (card?.left ?? w)) / w - 1, y: 0.06 };
    else this.engine.centre = { x: 0, y: card ? 1 - card.top / h : 0.06 };
    this.placeChart();
    // The subject goes in what is left above it.
    if (this.chartLook?.lift && !this.root.classList.contains('ui-hidden')) this.engine.centre.y = 1 - (this.$('#chart').getBoundingClientRect().top + 20) / h;
  }
  refresh(): void {
    this.recentre();
    const c = this.engine.clock;
    for (const r of this.refreshers) r();
    const date = this.$('#date') as HTMLInputElement;
    if (document.activeElement !== date) date.value = new Date(c.ms).toISOString().slice(0, 16);
    const eff = c.playing ? c.rate : 0;
    let i = 0;
    RATES.forEach((r, k) => { if (Math.abs(r.v - eff) < Math.abs(RATES[i]!.v - eff)) i = k; });
    const rate = this.$('#rate') as HTMLInputElement;
    if (document.activeElement !== rate || !c.playing) rate.value = String(i);
    this.$('#rate-label').textContent = RATES[i]!.v === eff ? RATES[i]!.label : rateLabel(eff);
    this.$('#play').textContent = c.playing ? 'Pause' : 'Play';
    for (const b of this.root.querySelectorAll<HTMLElement>('#views button')) b.setAttribute('aria-pressed', String(b.dataset.view === this.viewId));
    // Say so whenever something is not drawn to scale.
    const o = this.engine.options;
    const notes: string[] = [];
    if (this.engine.view.mode === 'orbit') {
      if (o.enlarge > 1.01) notes.push(`Planets drawn ×${Number(o.enlarge.toPrecision(2))} too big`);
      if (o.moonScale > 1.01) notes.push(`the Moon ×${Math.round(o.enlarge * o.moonScale)}`);
      if (o.evened) notes.push('Sizes evened out: big stars are far bigger than this');
      if (o.tilt > 1.01) notes.push(`Orbit tilts ×${o.tilt.toFixed(1)}`);
    }
    if (this.engine.view.mode === 'surface' && o.sway > 1.01) notes.push(`Swaying of the stars ×${Math.round(o.sway).toLocaleString('en-US')}`);
    const badge = this.$('#scale-badge');
    badge.hidden = notes.length === 0;
    badge.textContent = notes.join(' · ');
    const ins = this.$('#inset');
    const on = this.engine.inset !== null && !this.engine.travelling;
    ins.hidden = !on;
    // The inset sits under the list of questions, which has to make room.
    this.$('#menu').style.maxHeight = this.engine.inset && this.engine.roomy ? `${this.engine.height - this.engine.insetRect().h - 60}px` : '';
    if (on) {
      const r = this.engine.insetRect();
      Object.assign(ins.style, { left: `${r.x}px`, bottom: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
      this.$('#inset-title').textContent = this.engine.inset!.title;
    }
    this.updateInfo();
  }
  private updateInfo(): void {
    const box = this.$('#info');
    box.hidden = !this.picked;
    if (!this.picked) return;
    const t = this.picked;
    const p = this.engine.positionOf(t);
    this.$('#info-name').textContent = t.kind === 'body' ? BODY[t.id].name : t.kind === 'point' ? t.name : '';
    this.$('#info-text').textContent = t.kind === 'body' ? BODY[t.id].blurb : (t.kind === 'point' && t.note) || 'A star. Its colour shows its temperature: red is cool, blue is hot.';
    const earth = this.engine.positionOf({ kind: 'body', id: 'earth' });
    const d = dist(p, earth);
    this.$('#info-dist').textContent = t.kind === 'body' && t.id === 'earth' ? '' : `${formatDistance(d)} from Earth. Its light takes ${formatLightTime(d)} to get here.`;
  }
}
