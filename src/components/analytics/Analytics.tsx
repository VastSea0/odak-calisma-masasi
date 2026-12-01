import { useState } from "react";
import { useDesk } from "@/store";
import { dayKey } from "@/types";
export function Analytics() {
  const d = useDesk((s) => s.data),
    [id, setId] = useState("all"),
    [range, setRange] = useState("Haftalık"),
    [year, setYear] = useState(false),
    now = new Date(),
    start = new Date();
  start.setHours(0, 0, 0, 0);
  if (range === "Haftalık")
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  if (range === "Aylık") start.setDate(1);
  const data = d.sessions.filter((s) => id === "all" || s.workspace === id),
    rows = data.filter((s) => s.at >= +start && s.at <= +now),
    total = rows.reduce((a, b) => a + b.seconds, 0),
    days = new Map<string, number>();
  for (const s of data) {
    const k = dayKey(new Date(s.at));
    days.set(k, (days.get(k) ?? 0) + s.seconds);
  }
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return (
    <div className="analytics">
      <div className="between">
        <div className="tabs">
          {["Günlük", "Haftalık", "Aylık"].map((k) => (
            <button
              key={k}
              className={range === k ? "on" : ""}
              onClick={() => setRange(k)}
            >
              {k}
            </button>
          ))}
        </div>
        <select
          aria-label="Çalışma alanı filtresi"
          value={id}
          onChange={(e) => setId(e.target.value)}
        >
          <option value="all">Tüm alanlar</option>
          {d.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="statsgrid">
        {[
          ["Odak süresi", Math.floor(total / 60) + " dk"],
          ["Tamamlanan oturum", rows.filter((s) => s.unit).length],
          ["Günlük seri", streak + " gün"],
        ].map(([k, v]) => (
          <div className="card" key={k}>
            <small>{k}</small>
            <h2>{v}</h2>
          </div>
        ))}
      </div>
      <section className="card">
        <h2>Alanlara göre dağılım</h2>
        {d.profiles
          .filter((p) => id === "all" || p.id === id)
          .map((p) => {
            const v = rows
              .filter((s) => s.workspace === p.id)
              .reduce((a, b) => a + b.seconds, 0);
            return (
              <div key={p.id}>
                <div className="between">
                  <span>{p.name}</span>
                  <small>{Math.floor(v / 60)} dk</small>
                </div>
                <div className="bar">
                  <i
                    style={{
                      width: (total ? (v / total) * 100 : 0) + "%",
                      background: p.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
      </section>
      <section className="card">
        <div className="between">
          <h2>Odaklanma ısı haritası</h2>
          <select
            aria-label="Harita aralığı"
            value={year ? "year" : "month"}
            onChange={(e) => setYear(e.target.value === "year")}
          >
            <option value="month">Son 30 gün</option>
            <option value="year">Son 365 gün</option>
          </select>
        </div>
        <div className="heatwrap">
          <div className="heat">
            {Array.from({ length: year ? 365 : 30 }, (_, i) => {
              const dt = new Date();
              dt.setDate(dt.getDate() - (year ? 364 : 29) + i);
              const key = dayKey(dt),
                v = days.get(key) ?? 0;
              return (
                <i
                  key={key}
                  title={key + " · " + Math.floor(v / 60) + " dk"}
                  style={
                    v
                      ? {
                          background: "var(--accent)",
                          opacity: Math.min(1, 0.3 + v / 14400),
                        }
                      : {}
                  }
                />
              );
            })}
          </div>
        </div>
        <small>{dayKey(now)} itibarıyla</small>
      </section>
    </div>
  );
}
