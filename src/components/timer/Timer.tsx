import {
  Timer as TimerIcon,
  Maximize,
  Minimize,
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Target,
  AudioLines,
  Volume2,
  MousePointer2,
} from "lucide-react";
import {
  useDesk,
  changeClock,
  fmt,
  left,
  toggle,
  switchPhase,
  extend,
  todaySeconds,
  edit,
} from "@/store";
import { fresh, phases, type Profile, type Data, dayKey } from "@/types";
import { unlock } from "@/lib/audio";
export const labels = { focus: "Odak", short: "Kısa mola", long: "Uzun mola" };
export function Timer({
  p,
  zen,
  onZen,
}: {
  p: Profile;
  zen: boolean;
  onZen: () => void;
}) {
  const d = useDesk((s) => s.data),
    c = d.clocks[p.id],
    v = left(c),
    task = d.tasks.find((t) => t.id === c.active),
    ratio = 1 - v / c.total;
  return (
    <section className="timer card">
      <div className="panelhead">
        <span>
          <TimerIcon />
          Zamanlayıcı
        </span>
        <button className="quiet" onClick={onZen}>
          {zen ? <Minimize /> : <Maximize />} {zen ? "Çık" : "Zen modu"}{" "}
          <kbd>Z</kbd>
        </button>
      </div>
      <div className="timerbody">
        <div className="tabs">
          {phases.map((ph) => (
            <button
              key={ph}
              className={c.phase === ph ? "on" : ""}
              onClick={() => switchPhase(ph)}
            >
              {labels[ph]}
            </button>
          ))}
        </div>
        <div className="digits">{fmt(v)}</div>
        <div className="ruler" aria-hidden="true">
          {Array.from({ length: 61 }, (_, i) => (
            <i
              className={i % 5 === 0 ? "tall" : ""}
              style={{
                background: i / 60 <= ratio ? "var(--accent)" : undefined,
              }}
              key={i}
            />
          ))}
        </div>
        <div
          className="progressline"
          role="progressbar"
          aria-label="Aşama ilerlemesi"
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <i style={{ width: ratio * 100 + "%" }} />
        </div>
        <div className="rulerlabels">
          <span>00:00</span>
          <span>{fmt(c.total)}</span>
        </div>
        <div className="controls">
          <button
            className="square"
            title="Sıfırla (R)"
            onClick={() => changeClock((c, p) => fresh(p, c.phase, c))}
          >
            <RotateCcw />
          </button>
          <button
            className="primary start"
            onClick={() => {
              unlock();
              toggle();
            }}
          >
            {c.end ? <Pause /> : <Play fill="currentColor" />}
            {c.end
              ? "Duraklat"
              : c.finished
                ? "Devam et"
                : c.left < c.total
                  ? "Sürdür"
                  : "Başlat"}
            <kbd>Space</kbd>
          </button>
          <button
            className="square"
            title="Aşamayı atla (S)"
            onClick={() => switchPhase()}
          >
            <SkipForward />
          </button>
        </div>
        {c.finished && (
          <button className="textbtn" onClick={extend}>
            +5 dk uzat
          </button>
        )}
      </div>
      <div className="timerfoot">
        <span>
          <MousePointer2 /> {task?.title ?? "Aktif görev seçilmedi"}
        </span>
        <span className="sessiondots">
          {[0, 1, 2, 3].map((n) => (
            <i className={n === c.cycle % 4 ? "current" : ""} key={n} />
          ))}
          <small>{(c.cycle % 4) + 1} / 4</small>
        </span>
      </div>
    </section>
  );
}
export function SidePanels({ p }: { p: Profile }) {
  const d = useDesk((s) => s.data),
    secs = todaySeconds(d, p.id),
    pct = Math.min(100, Math.round((secs / 60 / p.goal) * 100)),
    count = d.sessions.filter(
      (s) =>
        s.unit && s.workspace === p.id && dayKey(new Date(s.at)) === dayKey(),
    ).length;
  return (
    <aside className="panels">
      <section className="card metric">
        <div className="panelhead">
          <span>
            <Target />
            Günlük hedef
          </span>
          <small>Bugün</small>
        </div>
        <div className="metricnumber">
          {Math.floor(secs / 60)} <small>/ {p.goal} dk</small>
        </div>
        <div className="segments">
          {Array.from({ length: 40 }, (_, i) => (
            <i
              key={i}
              style={{
                background: i * 2.5 < pct ? "var(--accent)" : undefined,
              }}
            />
          ))}
        </div>
        <div className="between">
          <small>{count} oturum</small>
          <small>%{pct}</small>
        </div>
      </section>
      <section className="card ambient">
        <div className="panelhead">
          <span>
            <AudioLines />
            Ortam sesi
          </span>
          <i className={"signal " + (d.sound !== "Kapalı" ? "live" : "")} />
        </div>
        <div className="wave" aria-hidden="true">
          {Array.from({ length: 86 }, (_, i) => (
            <i
              key={i}
              style={{
                height:
                  4 +
                  Math.abs(Math.sin(i * 1.9) * Math.cos(i * 0.16)) * 30 +
                  "px",
              }}
            />
          ))}
        </div>
        <div className="soundline">
          <select
            aria-label="Ortam sesi"
            value={d.sound}
            onChange={(e) => {
              unlock();
              edit((d) => ({ ...d, sound: e.target.value as Data["sound"] }));
            }}
          >
            {["Kapalı", "Brown Noise", "Pink Noise", "White Noise"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <Volume2 />
          <input
            aria-label="Ses seviyesi"
            type="range"
            min="0"
            max="1"
            step=".01"
            value={d.volume}
            onChange={(e) => edit((d) => ({ ...d, volume: +e.target.value }))}
          />
        </div>
      </section>
    </aside>
  );
}
