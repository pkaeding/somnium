import { find, type Findable } from '../core/find';
import { magFrom, starDistPc, UNKNOWN_DISTANCE_PC } from '../core/stars';
import { formatDistance, AU_PER_PC } from '../core/units';
import { BODIES } from '../data/bodies';
import { DEEP_SKY, deepTarget } from '../data/deepsky';
import { SMALL_GALAXIES, smallTarget } from '../data/localgroup';
import { EXO_SYSTEMS } from '../data/exoplanets';
import { EXO_TARGET } from '../render/engine';
import { more } from '../data/more';
import { NICKNAMES } from '../data/nicknames';
import { SCENES } from '../scenes';
import type { App } from './app';
import { el } from './controls';

interface Entry extends Findable { go(): void }

/** Everything you can jump to. Built once: the catalogue does not change. */
function entries(app: App): Entry[] {
  const { catalog, meta } = app.engine;
  const kinds = { star: 'our star', planet: 'planet', dwarf: 'dwarf planet', moon: 'moon' };
  return [
    ...SCENES.map((s) => ({ name: s.title, alt: s.question, also: NICKNAMES[s.id], text: [...s.answer, ...s.views.map((v) => v.label), ...more(s.id).words.flatMap((w) => [w.term, w.meaning])].join(' '), kind: 'question', rank: 50, go: () => app.load(s.id) })),
    ...BODIES.map((b) => ({ name: b.name, kind: kinds[b.kind], rank: 0, go: () => app.visit({ kind: 'body', id: b.id }) })),
    ...DEEP_SKY.map((o) => ({ name: o.name, kind: o.kind, rank: 5, go: () => app.visit(deepTarget(o)) })),
    ...SMALL_GALAXIES.map((s) => ({ name: s.name, kind: 'small galaxy', rank: 30, go: () => app.visit(smallTarget(s)) })),
    ...EXO_SYSTEMS.map((s) => ({ name: s.stars[0]!.name, kind: 'star with planets', rank: 6, go: () => app.visit(EXO_TARGET(s.id)) })),
    ...meta.constellations.map((c, k) => ({ name: c.name, alt: c.english, kind: 'constellation', rank: 10, go: () => app.showConstellation(k) })),
    ...meta.named.filter((s) => starDistPc(catalog, s.index) < UNKNOWN_DISTANCE_PC).map((s) => ({
      name: s.name, kind: `${formatDistance(starDistPc(catalog, s.index) * AU_PER_PC)}`,
      rank: 20 + magFrom(catalog, s.index, [0, 0, 0]), go: () => app.visit(app.engine.starTarget(s.index, s.name)),
    })),
  ];
}

export function bindSearch(app: App, input: HTMLInputElement, list: HTMLElement): void {
  let all: Entry[] | null = null;
  let hits: Entry[] = [];
  let at = 0;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const choose = (i: number) => {
    const h = hits[i];
    if (!h) return;
    input.value = '';
    input.blur();
    close();
    h.go();
  };
  const draw = () => {
    list.replaceChildren(...(hits.length
      ? hits.map((h, i) => {
        const li = el('li', { role: 'option', id: `hit-${i}`, 'aria-selected': String(i === at) }, el('span', {}, h.name), el('small', {}, h.kind));
        // pointerdown, because the input's blur would close the list before a click lands
        li.addEventListener('pointerdown', (e) => { e.preventDefault(); choose(i); });
        return li;
      })
      : [el('li', { class: 'none' }, 'Nothing by that name. Try a planet, a star, or a word like tides.')]));
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.setAttribute('aria-activedescendant', hits.length ? `hit-${at}` : '');
  };
  input.addEventListener('input', () => {
    all ??= entries(app);
    hits = find(all, input.value);
    at = 0;
    if (input.value.trim()) draw();
    else close();
  });
  input.addEventListener('blur', close);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (hits.length) { at = (at + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % hits.length; draw(); }
    } else if (e.key === 'Enter') choose(at);
    else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); }
  });
}
