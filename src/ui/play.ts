let ctx: AudioContext | null = null;
let now: AudioBufferSourceNode | null = null;
export const RATE = 44100;
/** Play samples once, stopping whatever was playing. Only ever called from a click. */
export function play(samples: Float32Array<ArrayBuffer>): void {
  ctx ??= new AudioContext();
  void ctx.resume();
  hush();
  const b = ctx.createBuffer(1, samples.length, RATE);
  b.copyToChannel(samples, 0);
  now = ctx.createBufferSource();
  now.buffer = b;
  now.connect(ctx.destination);
  now.start();
}
export function hush(): void { try { now?.stop(); } catch { /* already over */ } now = null; }
