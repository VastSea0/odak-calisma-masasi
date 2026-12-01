import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Clock, Data, Profile, Phase, dayKey, fresh } from "@/types";
const profiles: Profile[] = [
  {
    id: "study",
    name: "Ders Çalışma",
    icon: "book",
    color: "#D97757",
    focus: 25,
    short: 5,
    long: 15,
    goal: 240,
  },
  {
    id: "code",
    name: "Yazılım & Derin Çalışma",
    icon: "code",
    color: "#79A890",
    focus: 50,
    short: 10,
    long: 20,
    goal: 240,
  },
  {
    id: "read",
    name: "Hızlı Tekrar / Okuma",
    icon: "read",
    color: "#658ED1",
    focus: 52,
    short: 17,
    long: 25,
    goal: 120,
  },
];
const initial: Data = {
  version: 1,
  profiles,
  selected: "study",
  clocks: Object.fromEntries(profiles.map((p) => [p.id, fresh(p)])),
  tasks: [],
  sessions: [],
  light: false,
  autoBreak: false,
  autoFocus: false,
  sound: "Kapalı",
  volume: 0.35,
};
type Store = { data: Data; edit: (fn: (d: Data) => Data) => void };
export const useDesk = create<Store>()(
  persist(
    (set) => ({
      data: initial,
      edit: (fn) => set((s) => ({ data: fn(s.data) })),
    }),
    { name: "odak-desk-v1", skipHydration: true },
  ),
);
export const edit = (fn: (d: Data) => Data) => useDesk.getState().edit(fn);
export const left = (c: Clock) =>
  c.end === null ? c.left : Math.max(0, (c.end - Date.now()) / 1000);
export const fmt = (v: number) =>
  [Math.floor(Math.ceil(v) / 60), Math.ceil(v) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
export function changeClock(fn: (c: Clock, p: Profile) => Clock) {
  edit((d) => ({
    ...d,
    clocks: {
      ...d.clocks,
      [d.selected]: fn(
        d.clocks[d.selected],
        d.profiles.find((p) => p.id === d.selected)!,
      ),
    },
  }));
}
export function nextPhase(c: Clock): Phase {
  return c.phase === "focus"
    ? c.cycle > 0 && c.cycle % 4 === 0
      ? "long"
      : "short"
    : "focus";
}
export const switchPhase = (phase?: Phase) =>
  changeClock((c, p) => fresh(p, phase ?? nextPhase(c), c));
export function toggle() {
  changeClock((c, p) => {
    if (c.finished) c = fresh(p, nextPhase(c), c);
    return c.end === null
      ? { ...c, end: Date.now() + c.left * 1000 }
      : { ...c, left: left(c), end: null };
  });
}
export function tick(notify: (s: string) => void) {
  const now = Date.now(),
    d = useDesk.getState().data;
  if (!Object.values(d.clocks).some((c) => c.end !== null && c.end <= now))
    return;
  const names: string[] = [];
  edit((d) => {
    const clocks = { ...d.clocks },
      sessions = [...d.sessions];
    let tasks = d.tasks;
    for (const p of d.profiles) {
      let c = clocks[p.id];
      if (c.end === null || c.end > now) continue;
      names.push(p.name);
      while (c.end !== null && c.end <= now) {
        const at: number = c.end,
          unit = !c.credited;
        if (c.phase === "focus") {
          sessions.push({ workspace: p.id, at, seconds: c.total, unit });
          if (unit) {
            tasks = tasks.map((t) =>
              t.id === c.active ? { ...t, count: t.count + 1 } : t,
            );
            c = { ...c, cycle: c.cycle + 1 };
          }
        }
        c = { ...c, finished: true, end: null, left: 0, credited: true };
        if (c.phase === "focus" ? d.autoBreak : d.autoFocus) {
          c = fresh(p, nextPhase(c), c);
          c.end = at + c.total * 1000;
        }
      }
      clocks[p.id] = c;
    }
    return { ...d, clocks, tasks, sessions };
  });
  names.forEach(notify);
}
export const extend = () =>
  changeClock((c) => ({
    ...c,
    finished: false,
    total: 300,
    left: 300,
    end: Date.now() + 300000,
  }));
export const todaySeconds = (d: Data, id: string) =>
  d.sessions
    .filter((s) => s.workspace === id && dayKey(new Date(s.at)) === dayKey())
    .reduce((a, b) => a + b.seconds, 0);
