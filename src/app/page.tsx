"use client";
import { useEffect, useState, type CSSProperties } from "react";
import {
  PanelLeft,
  PanelsTopLeft,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Settings as Gear,
  Plus,
  ChevronRight,
  SlidersHorizontal,
  Menu,
  Command,
  SquareStack,
  Sun,
  Moon,
} from "lucide-react";
import {
  useDesk,
  edit,
  tick,
  toggle,
  changeClock,
  switchPhase,
  fmt,
  left,
} from "@/store";
import { fresh } from "@/types";
import { unlock, chime, ambience, volume } from "@/lib/audio";
import { ProfileIcon } from "@/components/ui";
import { ProfileForm, Settings } from "@/components/Preferences";
import { SidePanels, Timer } from "@/components/timer/Timer";
import { Tasks } from "@/components/tasks/Tasks";
import { Analytics } from "@/components/analytics/Analytics";
export default function Home() {
  const d = useDesk((s) => s.data),
    p = d.profiles.find((p) => p.id === d.selected)!,
    [view, setView] = useState("Çalışma masası"),
    [modal, setModal] = useState(""),
    [zen, setZen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [drawer, setDrawer] = useState(false),
    [ready, setReady] = useState(false),
    [, render] = useState(0);
  useEffect(() => {
    void useDesk.persist.rehydrate();
    setReady(true);
    const update = () => {
      tick((name) => {
        chime();
        if ("Notification" in window && Notification.permission === "granted")
          try {
            new Notification(name, { body: "Oturum süresi doldu." });
          } catch {}
      });
      render((x) => x + 1);
    };
    update();
    const timer = setInterval(update, 250);
    const sync = (e: StorageEvent) => {
      if (e.key === "odak-desk-v1" && e.newValue)
        void useDesk.persist.rehydrate();
    };
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  useEffect(() => {
    function start() {
      unlock();
      const d = useDesk.getState().data;
      ambience(d.sound, d.volume);
    }
    document.addEventListener("pointerdown", start, { once: true });
    return () => document.removeEventListener("pointerdown", start);
  }, []);
  useEffect(() => {
    ambience(d.sound, useDesk.getState().data.volume);
    return () => ambience("Kapalı", 0);
  }, [d.sound]);
  useEffect(() => volume(d.volume), [d.volume]);
  const display = fmt(left(d.clocks[p.id]));
  useEffect(() => {
    document.title = display + " • " + p.name;
  }, [display, p.name]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.repeat ||
        document.querySelector("dialog[open]") ||
        /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      )
        return;
      const k = e.key.toLowerCase();
      if (k === " " && (e.target as HTMLElement).closest("button")) return;
      if (k === " ") {
        e.preventDefault();
        unlock();
        toggle();
      }
      if (k === "r") changeClock((c, p) => fresh(p, c.phase, c));
      if (k === "s") switchPhase();
      if (k === "z") {
        setView("Çalışma masası");
        setZen((v) => !v);
      }
      if (k === "escape") {
        setZen(false);
        setDrawer(false);
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  function nav(v: string) {
    setView(v);
    setDrawer(false);
  }
  return (
    <div
      className={
        "app " +
        (d.light ? "light " : "") +
        (collapsed ? "collapsed " : "") +
        (zen ? "zen " : "") +
        (drawer ? "drawer" : "")
      }
      style={{ "--accent": p.color } as CSSProperties}
    >
      {drawer && (
        <button
          className="scrim"
          aria-label="Menüyü kapat"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside className="sidebar">
        <div className="brand">
          <div className="brandmark">
            {[0, 1, 2, 3].map((i) => (
              <i key={i} />
            ))}
          </div>
          <b>Odak</b>
          <button
            title="Menüyü daralt veya genişlet"
            onClick={() => {
              setCollapsed((v) => !v);
              setDrawer(false);
            }}
          >
            <PanelLeft size={17} />
          </button>
        </div>
        <div className="sidegroup">
          <div className="eyebrow">MENÜ</div>
          {[
            ["Çalışma masası", PanelsTopLeft],
            ["Günlük plan", CalendarDays],
            ["Analitik", ChartNoAxesColumnIncreasing],
          ].map(([v, I]) => {
            const Icon = I as typeof PanelLeft;
            return (
              <button
                title={String(v)}
                className={"nav " + (v === view ? "selected" : "")}
                key={String(v)}
                onClick={() => nav(String(v))}
              >
                <Icon />
                <span>{String(v)}</span>
              </button>
            );
          })}
        </div>
        <div className="sidegroup workgroup">
          <div className="eyebrow between">
            ÇALIŞMA ALANLARI
            <button title="Yeni çalışma alanı" onClick={() => setModal("new")}>
              <Plus size={15} />
            </button>
          </div>
          {d.profiles.map((k) => (
            <button
              key={k.id}
              title={k.name}
              className={"nav workspace " + (k.id === p.id ? "selws" : "")}
              onClick={() => {
                edit((d) => ({ ...d, selected: k.id }));
                nav("Çalışma masası");
              }}
            >
              <ProfileIcon p={k} />
              <span>{k.name}</span>
              {k.id === p.id && <i />}
            </button>
          ))}
        </div>
        <div className="sidebottom">
          <button
            className="nav"
            title="Ayarlar"
            onClick={() => setModal("settings")}
          >
            <Gear />
            <span>Ayarlar</span>
          </button>
          <div className="local">
            <i />
            Yerel çalışma alanı
          </div>
        </div>
      </aside>
      <main>
        <header>
          <div>
            <button
              className="mobilemenu"
              aria-label="Menüyü aç"
              onClick={() => setDrawer(true)}
            >
              <Menu />
            </button>
            <SquareStack />
            <span>Çalışma alanı</span>
            <ChevronRight size={13} />
            <strong>{view}</strong>
          </div>
          <button
            title="Temayı değiştir"
            onClick={() => edit((d) => ({ ...d, light: !d.light }))}
          >
            {d.light ? <Moon /> : <Sun />}
          </button>
        </header>
        <div className="content">
          <div className="intro">
            <div>
              <div className="eyebrow">
                <i className="accentdot" />
                {view === "Çalışma masası"
                  ? "AKTİF ÇALIŞMA ALANI"
                  : "ÇALIŞMA ALANI"}
              </div>
              <h1>{view === "Çalışma masası" ? p.name : view}</h1>
              <p>
                <CalendarDays size={15} />
                {ready
                  ? new Intl.DateTimeFormat("tr-TR", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      weekday: "long",
                    }).format(new Date())
                  : " "}
              </p>
            </div>
            {view === "Çalışma masası" && (
              <button className="outline" onClick={() => setModal("profile")}>
                <SlidersHorizontal size={15} />
                Alan ayarları
              </button>
            )}
          </div>
          {view === "Çalışma masası" ? (
            <>
              <div className="dashboard">
                <Timer p={p} zen={zen} onZen={() => setZen((v) => !v)} />
                <SidePanels p={p} />
              </div>
              <div className="deskTasks">
                <Tasks />
              </div>
            </>
          ) : view === "Analitik" ? (
            <Analytics />
          ) : (
            <Tasks plan />
          )}
          <footer>
            <Command size={13} />
            <span>Kısayollar</span>
            {[
              ["Space", "Başlat / duraklat"],
              ["R", "Sıfırla"],
              ["S", "Atla"],
              ["Z", "Zen modu"],
            ].map(([k, l]) => (
              <span key={k}>
                <kbd>{k}</kbd>
                {l}
              </span>
            ))}
          </footer>
        </div>
      </main>
      {(modal === "profile" || modal === "new") && (
        <ProfileForm
          profile={modal === "profile" ? p : undefined}
          close={() => setModal("")}
        />
      )}{" "}
      {modal === "settings" && <Settings close={() => setModal("")} />}
    </div>
  );
}
