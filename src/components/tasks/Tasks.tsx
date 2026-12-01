import { useState } from "react";
import {
  Plus,
  Check,
  ChevronDown,
  ChevronUp,
  ListTodo,
  Crosshair,
  Pencil,
  Trash2,
  Timer,
  CalendarDays,
} from "lucide-react";
import { edit, useDesk } from "@/store";
import { type Task, dayKey, uid } from "@/types";
import { Modal, ProfileIcon } from "../ui";
export function Tasks({ plan = false }: { plan?: boolean }) {
  const d = useDesk((s) => s.data),
    [day, setDay] = useState(dayKey()),
    [form, setForm] = useState<Task | null>(null),
    [expanded, setExpanded] = useState(""),
    [filter, setFilter] = useState("Tümü");
  const items = d.tasks.filter((t) =>
      plan ? t.day === day : t.workspace === d.selected,
    ),
    rows = items.filter(
      (t) => filter === "Tümü" || (filter === "Tamamlanan" ? t.done : !t.done),
    );
  function update(id: string, fn: (t: Task) => Task) {
    edit((d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? fn(t) : t)),
    }));
  }
  function reorder(t: Task, dir: number) {
    const other = rows[rows.indexOf(t) + dir];
    if (!other) return;
    edit((d) => {
      const tasks = [...d.tasks],
        a = tasks.findIndex((k) => k.id === t.id),
        b = tasks.findIndex((k) => k.id === other.id);
      [tasks[a], tasks[b]] = [tasks[b], tasks[a]];
      return { ...d, tasks };
    });
  }
  return (
    <section className="tasksection">
      <div className="taskhead">
        <h2>
          {plan ? <CalendarDays /> : <ListTodo />}
          {plan ? "Günlük plan" : "Görevler"} <small>{items.length}</small>
        </h2>
        <button
          className="outline"
          onClick={() =>
            setForm({
              id: uid(),
              workspace: d.selected,
              title: "",
              day: plan ? day : dayKey(),
              priority: "Orta",
              estimate: 1,
              count: 0,
              done: false,
              subs: [],
            })
          }
        >
          <Plus size={15} />
          Görev ekle
        </button>
      </div>
      <div className="taskfilters">
        {["Tümü", "Bekleyen", "Tamamlanan"].map((f) => (
          <button
            key={f}
            className={f === filter ? "chosen" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
        {plan && (
          <input
            aria-label="Plan tarihi"
            type="date"
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
        )}
      </div>
      {rows.length === 0 ? (
        <div className="empty">
          <div className="emptyicon">
            <ListTodo />
          </div>
          <div>
            <strong>
              {items.length ? "Bu filtrede görev yok" : "Henüz görev yok"}
            </strong>
            <p>
              {items.length
                ? "Diğer görevleri görmek için filtreyi değiştirin."
                : "Çalışmanı planlamak için ilk görevini ekle."}
            </p>
          </div>
        </div>
      ) : (
        rows.map((t) => {
          const p = d.profiles.find((p) => p.id === t.workspace)!;
          return (
            <div key={t.id} className="taskrow">
              <div className="rowmain">
                <button
                  className={"check " + (t.done ? "checked" : "")}
                  aria-label="Tamamlanma durumunu değiştir"
                  onClick={() => update(t.id, (t) => ({ ...t, done: !t.done }))}
                >
                  {t.done && <Check size={13} />}
                </button>
                <button
                  className={"tasktitle " + (t.done ? "done" : "")}
                  onClick={() => setExpanded(expanded === t.id ? "" : t.id)}
                >
                  {plan && <ProfileIcon p={p} size={15} />} {t.title}{" "}
                  <ChevronDown size={13} />
                </button>
                <small>{t.priority}</small>
                <small>
                  <Timer size={13} />
                  {t.count}/{t.estimate}
                </small>
                <button
                  title="Aktif görev seç"
                  className={d.clocks[p.id].active === t.id ? "accent" : ""}
                  onClick={() =>
                    edit((d) => ({
                      ...d,
                      clocks: {
                        ...d.clocks,
                        [p.id]: {
                          ...d.clocks[p.id],
                          active: d.clocks[p.id].active === t.id ? null : t.id,
                        },
                      },
                    }))
                  }
                >
                  <Crosshair size={16} />
                </button>
                {plan &&
                  [-1, 1].map((dir) => (
                    <button
                      key={dir}
                      title={dir < 0 ? "Yukarı taşı" : "Aşağı taşı"}
                      onClick={() => reorder(t, dir)}
                    >
                      {dir < 0 ? <ChevronUp /> : <ChevronDown />}
                    </button>
                  ))}
              </div>
              {expanded === t.id && (
                <div className="details">
                  {t.subs.map((s) => (
                    <label key={s.id}>
                      <input
                        type="checkbox"
                        checked={s.done}
                        onChange={() =>
                          update(t.id, (t) => ({
                            ...t,
                            subs: t.subs.map((k) =>
                              k.id === s.id ? { ...k, done: !k.done } : k,
                            ),
                          }))
                        }
                      />
                      {s.title}
                    </label>
                  ))}
                  <small>
                    {p.name} · {t.day}
                  </small>
                  <button onClick={() => setForm(t)}>
                    <Pencil />
                    Düzenle
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Görev silinsin mi?"))
                        edit((d) => ({
                          ...d,
                          tasks: d.tasks.filter((k) => k.id !== t.id),
                          clocks: {
                            ...d.clocks,
                            [p.id]: {
                              ...d.clocks[p.id],
                              active:
                                d.clocks[p.id].active === t.id
                                  ? null
                                  : d.clocks[p.id].active,
                            },
                          },
                        }));
                    }}
                  >
                    <Trash2 />
                    Sil
                  </button>
                </div>
              )}
            </div>
          );
        })
      )}
      {form && (
        <Modal
          title={
            d.tasks.some((t) => t.id === form.id)
              ? "Görevi düzenle"
              : "Yeni görev"
          }
          close={() => setForm(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                title = String(data.get("title")).trim();
              if (!title) return;
              const lines = String(data.get("subs"))
                  .split("\n")
                  .map((v) => v.trim())
                  .filter(Boolean),
                task = {
                  ...form,
                  title,
                  workspace: String(data.get("workspace")),
                  priority: data.get("priority") as Task["priority"],
                  estimate: Number(data.get("estimate")),
                  day: String(data.get("day")),
                  subs: lines.map((title, i) =>
                    form.subs[i]?.title === title
                      ? form.subs[i]
                      : { id: uid(), title, done: false },
                  ),
                };
              edit((d) => ({
                ...d,
                tasks: d.tasks.some((t) => t.id === task.id)
                  ? d.tasks.map((t) => (t.id === task.id ? task : t))
                  : [...d.tasks, task],
                clocks:
                  form.workspace !== task.workspace &&
                  d.clocks[form.workspace].active === task.id
                    ? {
                        ...d.clocks,
                        [form.workspace]: {
                          ...d.clocks[form.workspace],
                          active: null,
                        },
                      }
                    : d.clocks,
              }));
              setForm(null);
            }}
          >
            <label>
              Görev başlığı
              <input
                autoFocus
                required
                name="title"
                defaultValue={form.title}
              />
            </label>
            <label>
              Çalışma alanı
              <select name="workspace" defaultValue={form.workspace}>
                {d.profiles.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="pair">
              <label>
                Öncelik
                <select name="priority" defaultValue={form.priority}>
                  {["Düşük", "Orta", "Yüksek"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                Pomodoro sayısı
                <input
                  name="estimate"
                  type="number"
                  min="1"
                  max="1440"
                  required
                  defaultValue={form.estimate}
                />
              </label>
            </div>
            <label>
              Plan tarihi
              <input name="day" type="date" required defaultValue={form.day} />
            </label>
            <label>
              Alt görevler
              <textarea
                name="subs"
                placeholder="Her satıra bir alt görev"
                defaultValue={form.subs.map((s) => s.title).join("\n")}
              />
            </label>
            <button className="primary">Kaydet</button>
          </form>
        </Modal>
      )}
    </section>
  );
}
