import type { App } from '../ui/app';
import type { Frame } from '../render/frame';
import type { Label } from '../render/labels';

export type Control =
  | { type: 'slider'; id: string; label: string; min: number; max: number; step: number; get(): number; set(v: number): void; format?(v: number): string }
  | { type: 'toggle'; id: string; label: string; get(): boolean; set(v: boolean): void }
  | { type: 'choice'; id: string; label: string; options: { value: string; label: string }[]; get(): string; set(v: string): void }
  | { type: 'date'; id: string; label: string; min: string; max: string; /** YYYY-MM-DD. */ get(): string; set(v: string): void }
  | { type: 'buttons'; id: string; label: string; actions: { id: string; label: string; run(): void }[] }
  | { type: 'readout'; id: string; label: string; value(): string };

export interface SceneDef {
  id: string;
  /** Position in the spec's question list, or null for extras. The list's own order is in index.ts. */
  q: number | null;
  /** Short name for the list. */
  title: string;
  question: string;
  /** The plain answer, one paragraph per entry. */
  answer: string[];
  /** Ways of looking at it; the first is where the scene opens. */
  views: { id: string; label: string; go(app: App, instant: boolean): void }[];
  /** Set options, time and rate. Runs before the first view. */
  setup(app: App): void;
  controls(app: App): Control[];
  /** Each view has its own controls: build them again when the view changes. Controls must then not change the view themselves. */
  perView?: true;
  /** Said when a link is copied, if the link carries something the visitor typed. */
  linkNote?: string;
  /** Runs every frame. */
  tick?(app: App, f: Frame): void;
  labels?(app: App, f: Frame): Label[];
}
