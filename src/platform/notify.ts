let ctx: AudioContext | null = null;
export async function prepareAlerts() { try { ctx ??= new AudioContext(); await ctx.resume(); } catch {} }
export async function scheduleAlert(_title: string, _body: string, _seconds: number): Promise<string | null> { return null; }
export async function cancelAlert(_id: string | null) {}
/** Três toques curtos quando o temporizador acaba com a app aberta. */
export function ring() {
  if (!ctx) return;
  for (let i = 0; i < 3; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * .35;
    o.frequency.value = 880; g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .3);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .3);
  }
}
