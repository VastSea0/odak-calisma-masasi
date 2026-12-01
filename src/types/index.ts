import { z } from "zod";
const id = z.string().min(1),
  minutes = z.number().int().min(1).max(1440);
export const phases = ["focus", "short", "long"] as const;
export type Phase = (typeof phases)[number];
const phase = z.enum(phases);
export const profileSchema = z.object({
  id,
  name: id,
  icon: z.enum(["book", "code", "read", "pen"]),
  color: z.string().regex(/^#[\da-f]{6}$/i),
  focus: minutes,
  short: minutes,
  long: minutes,
  goal: minutes,
});
const taskSchema = z.object({
  id,
  workspace: id,
  title: id,
  priority: z.enum(["Düşük", "Orta", "Yüksek"]),
  estimate: minutes,
  count: z.number().int().nonnegative(),
  done: z.boolean(),
  day: z.iso.date(),
  subs: z.array(z.object({ id, title: id, done: z.boolean() })),
});
const clockSchema = z.object({
  phase,
  total: z.number().positive(),
  left: z.number().nonnegative(),
  end: z.number().nullable(),
  finished: z.boolean(),
  cycle: z.number().int().nonnegative(),
  active: id.nullable(),
  credited: z.boolean(),
});
export const dataSchema = z
  .object({
    version: z.literal(1),
    profiles: z.array(profileSchema).min(1),
    selected: id,
    tasks: z.array(taskSchema),
    clocks: z.record(id, clockSchema),
    sessions: z.array(
      z.object({
        workspace: id,
        at: z.number(),
        seconds: z.number().nonnegative(),
        unit: z.boolean(),
      }),
    ),
    light: z.boolean(),
    autoBreak: z.boolean(),
    autoFocus: z.boolean(),
    sound: z.enum(["Kapalı", "Brown Noise", "Pink Noise", "White Noise"]),
    volume: z.number().min(0).max(1),
  })
  .refine(
    (d) =>
      d.profiles.some((p) => p.id === d.selected) &&
      d.profiles.every((p) => !!d.clocks[p.id]) &&
      new Set(d.profiles.map((p) => p.id)).size === d.profiles.length &&
      d.tasks.every((t) => d.profiles.some((p) => p.id === t.workspace)),
  );
export type Data = z.infer<typeof dataSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Clock = Data["clocks"][string];
export const uid = () => crypto.randomUUID();
export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function fresh(p: Profile, phase: Phase = "focus", old?: Clock): Clock {
  return {
    phase,
    total: p[phase] * 60,
    left: p[phase] * 60,
    end: null,
    finished: false,
    cycle: old?.cycle ?? 0,
    active: old?.active ?? null,
    credited: false,
  };
}
