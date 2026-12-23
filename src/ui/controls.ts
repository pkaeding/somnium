import type { Control } from '../scenes/types';

type Child = Node | string;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...children);
  return n;
}

/** Build a control's DOM. `refresh` pulls the current value back in, unless the user is holding it. */
export function bindControl(c: Control): { node: HTMLElement; refresh(): void } {
  const id = `ctl-${c.id}`;
  switch (c.type) {
    case 'slider': {
      const input = el('input', { type: 'range', id, min: String(c.min), max: String(c.max), step: String(c.step) });
      // Read out with the slider, so not announced by itself as it runs.
      const out = el('output', { for: id, 'aria-live': 'off' });
      let held = false;
      const show = () => {
        const t = c.format ? c.format(Number(input.value)) : input.value;
        if (out.textContent === t) return;
        out.textContent = t;
        input.setAttribute('aria-valuetext', t);
      };
      input.addEventListener('pointerdown', () => { held = true; });
      for (const ev of ['pointerup', 'pointercancel', 'blur']) input.addEventListener(ev, () => { held = false; });
      input.addEventListener('input', () => { c.set(Number(input.value)); show(); });
      const refresh = () => { if (!held) input.value = String(c.get()); show(); };
      refresh();
      return { node: el('div', { class: 'ctl ctl-slider' }, el('label', { for: id }, c.label), out, input), refresh };
    }
    case 'toggle': {
      const input = el('input', { type: 'checkbox', id });
      input.addEventListener('change', () => c.set(input.checked));
      const refresh = () => { input.checked = c.get(); };
      refresh();
      return { node: el('div', { class: 'ctl ctl-toggle' }, input, el('label', { for: id }, c.label)), refresh };
    }
    case 'choice': {
      const s = el('select', { id }, ...c.options.map((o) => el('option', { value: o.value }, o.label)));
      s.addEventListener('change', () => c.set(s.value));
      const refresh = () => { if (document.activeElement !== s) s.value = c.get(); };
      refresh();
      return { node: el('div', { class: 'ctl ctl-choice' }, el('label', { for: id }, c.label), s), refresh };
    }
    case 'date': {
      const input = el('input', { type: 'date', id, min: c.min, max: c.max });
      input.addEventListener('change', () => { if (input.value) c.set(input.value); });
      const refresh = () => { if (document.activeElement !== input) input.value = c.get(); };
      refresh();
      return { node: el('div', { class: 'ctl ctl-choice' }, el('label', { for: id }, c.label), input), refresh };
    }
    case 'buttons': {
      const row = el('div', { class: 'row' }, ...c.actions.map((a) => {
        const b = el('button', { type: 'button', id: `${id}-${a.id}` }, a.label);
        b.addEventListener('click', a.run);
        return b;
      }));
      if (c.label) { row.setAttribute('role', 'group'); row.setAttribute('aria-labelledby', `${id}-label`); }
      return { node: el('div', { class: 'ctl' }, ...(c.label ? [el('span', { class: 'lab', id: `${id}-label` }, c.label)] : []), row), refresh() {} };
    }
    case 'readout': {
      const v = el('dd', { id });
      const refresh = () => { const t = c.value(); if (v.textContent !== t) v.textContent = t; };
      refresh();
      return { node: el('dl', { class: 'ctl ctl-read' }, el('dt', {}, c.label), v), refresh };
    }
  }
}
