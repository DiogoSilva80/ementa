import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { cancelAlert, prepareAlerts, ring, scheduleAlert } from './platform/notify';
import { uid } from './store';

export interface Timer { id: string; label: string; recipe: string; recipeId: string; servings: number; step: number; total: number; endAt: number; pausedLeft: number | null; alert: string | null; rung: boolean }

interface S { timers: Timer[]; start(t: Pick<Timer, 'label' | 'recipe' | 'recipeId' | 'servings' | 'step' | 'total'>): void; toggle(id: string): void; add(id: string, sec: number): void; remove(id: string): void }

export const left = (t: Timer, now: number) => Math.max(0, t.pausedLeft ?? Math.ceil((t.endAt - now) / 1000));

export const useTimers = create<S>((set, get) => {
  const patch = (id: string, p: Partial<Timer>) => set(s => ({ timers: s.timers.map(t => (t.id === id ? { ...t, ...p } : t)) }));
  const arm = async (id: string) => {
    const t = get().timers.find(x => x.id === id);
    if (!t) return;
    await cancelAlert(t.alert);
    const end = t.endAt;
    const alert = await scheduleAlert(`${t.label}: já passou`, t.recipe, (t.endAt - Date.now()) / 1000);
    const cur = get().timers.find(x => x.id === id);
    if (!cur || cur.pausedLeft !== null || cur.endAt !== end) await cancelAlert(alert); // mudou entretanto
    else patch(id, { alert });
  };
  return {
    timers: [],
    start: async t => { const id = uid(); set(s => ({ timers: [...s.timers, { ...t, id, endAt: Date.now() + t.total * 1000, pausedLeft: null, alert: null, rung: false }] })); await prepareAlerts(); arm(id); },
    toggle: id => {
      const t = get().timers.find(x => x.id === id);
      if (!t) return;
      if (t.pausedLeft !== null) { patch(id, { endAt: Date.now() + t.pausedLeft * 1000, pausedLeft: null }); arm(id); }
      else { patch(id, { pausedLeft: left(t, Date.now()), alert: null }); cancelAlert(t.alert); }
    },
    add: (id, sec) => {
      const t = get().timers.find(x => x.id === id);
      if (!t) return;
      const l = left(t, Date.now()) + sec;
      if (t.pausedLeft !== null) patch(id, { pausedLeft: l, total: t.total + sec });
      else { patch(id, { endAt: Date.now() + l * 1000, total: Math.max(t.total, l), rung: false }); arm(id); }
    },
    remove: id => { cancelAlert(get().timers.find(t => t.id === id)?.alert ?? null); set(s => ({ timers: s.timers.filter(t => t.id !== id) })); },
  };
});

/** Relógio partilhado pelos ecrãs que mostram temporizadores; também dá o toque quando um acaba. */
export function useNow() {
  const active = useTimers(s => s.timers.length > 0);
  const [now, set] = useState(Date.now());
  useEffect(() => {
    set(Date.now());
    if (!active) return;
    const h = setInterval(() => {
      const n = Date.now();
      set(n);
      const over = useTimers.getState().timers.filter(t => !t.rung && t.pausedLeft === null && t.endAt <= n);
      if (over.length) { ring(); useTimers.setState(s => ({ timers: s.timers.map(t => (over.some(o => o.id === t.id) ? { ...t, rung: true } : t)) })); }
    }, 500);
    return () => clearInterval(h);
  }, [active]);
  return now;
}
export const clock = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
