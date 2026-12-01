import { useState } from "react";
import { Download, Upload, Bell, Trash2 } from "lucide-react";
import { Modal, icons } from "./ui";
import { useDesk, edit } from "@/store";
import { type Profile, type Data, fresh, uid, dataSchema } from "@/types";
const presets = [
  [25, 5, 15],
  [50, 10, 20],
  [52, 17, 25],
  [90, 20, 30],
];
export function ProfileForm({
  profile,
  close,
}: {
  profile?: Profile;
  close: () => void;
}) {
  const d = useDesk((s) => s.data),
    [p, set] = useState<Profile>(
      () =>
        profile ?? {
          id: uid(),
          name: "",
          color: "#D97757",
          icon: "book",
          focus: 25,
          short: 5,
          long: 15,
          goal: 240,
        },
    );
  const patch = (v: Partial<Profile>) => set((p) => ({ ...p, ...v }));
  return (
    <Modal
      title={profile ? "Çalışma alanını düzenle" : "Yeni çalışma alanı"}
      close={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!p.name.trim()) return;
          const value = { ...p, name: p.name.trim() };
          edit((d) => {
            const c = d.clocks[p.id];
            return {
              ...d,
              selected: p.id,
              profiles: profile
                ? d.profiles.map((k) => (k.id === p.id ? value : k))
                : [...d.profiles, value],
              clocks: {
                ...d.clocks,
                [p.id]:
                  !c || (!c.end && !c.finished && c.left === c.total)
                    ? fresh(p, c?.phase, c)
                    : c,
              },
            };
          });
          close();
        }}
      >
        <label>
          Alan adı
          <input
            autoFocus
            required
            value={p.name}
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        <div className="between">
          <div className="swatches">
            {Object.entries(icons).map(([key, Icon]) => (
              <button
                type="button"
                aria-label={key}
                className={key === p.icon ? "active" : ""}
                key={key}
                onClick={() => patch({ icon: key as Profile["icon"] })}
              >
                <Icon />
              </button>
            ))}
          </div>
          <div className="swatches">
            {["#D97757", "#79A890", "#658ED1", "#C6923A"].map((color) => (
              <button
                type="button"
                aria-label={color}
                className={p.color === color ? "active" : ""}
                key={color}
                onClick={() => patch({ color })}
              >
                <i style={{ background: color }} />
              </button>
            ))}
          </div>
        </div>
        <label>
          Zamanlayıcı şablonu
          <select
            value={presets.findIndex(
              (x) => x[0] === p.focus && x[1] === p.short && x[2] === p.long,
            )}
            onChange={(e) => {
              const v = presets[+e.target.value];
              if (v) patch({ focus: v[0], short: v[1], long: v[2] });
              else patch({ focus: 30 });
            }}
          >
            {[
              "Klasik · 25/5",
              "Deep Work · 50/10",
              "52/17",
              "Ultradian · 90/20",
            ].map((v, i) => (
              <option value={i} key={v}>
                {v}
              </option>
            ))}
            <option value="-1">Özel süreler</option>
          </select>
        </label>
        <div className="pair">
          {(["focus", "short", "long"] as const).map((k, i) => (
            <label key={k}>
              {["Odak", "Kısa mola", "Uzun mola"][i]} (dk)
              <input
                type="number"
                min="1"
                max="1440"
                required
                value={p[k] || ""}
                onChange={(e) => patch({ [k]: +e.target.value })}
              />
            </label>
          ))}
        </div>
        <label>
          Günlük hedef (dk)
          <input
            type="number"
            min="1"
            max="1440"
            required
            value={p.goal || ""}
            onChange={(e) => patch({ goal: +e.target.value })}
          />
        </label>
        <div className="between">
          {profile && d.profiles.length > 1 && (
            <button
              className="danger"
              type="button"
              onClick={() => {
                if (
                  !confirm("Bu alan, görevleri ve oturum geçmişi silinsin mi?")
                )
                  return;
                edit((d) => {
                  const profiles = d.profiles.filter((k) => k.id !== p.id),
                    clocks = { ...d.clocks };
                  delete clocks[p.id];
                  return {
                    ...d,
                    profiles,
                    clocks,
                    selected: profiles[0].id,
                    tasks: d.tasks.filter((t) => t.workspace !== p.id),
                    sessions: d.sessions.filter((s) => s.workspace !== p.id),
                  };
                });
                close();
              }}
            >
              <Trash2 />
              Alanı sil
            </button>
          )}
          <button className="primary">Kaydet</button>
        </div>
      </form>
    </Modal>
  );
}
export function Settings({ close }: { close: () => void }) {
  const d = useDesk((s) => s.data),
    [msg, setMsg] = useState("");
  return (
    <Modal title="Ayarlar" close={close}>
      <div className="settings">
        {(
          [
            ["light", "Aydınlık tema"],
            ["autoBreak", "Molayı otomatik başlat"],
            ["autoFocus", "Sonraki oturumu otomatik başlat"],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type="checkbox"
              checked={d[key]}
              onChange={(e) => edit((d) => ({ ...d, [key]: e.target.checked }))}
            />
          </label>
        ))}
        <button
          onClick={async () => {
            try {
              const permission = await Notification.requestPermission();
              setMsg(
                permission === "granted"
                  ? "Bildirimler açık."
                  : "Bildirim izni verilmedi.",
              );
            } catch {
              setMsg("Bu tarayıcı bildirimleri desteklemiyor.");
            }
          }}
        >
          <Bell />
          Bildirim izni iste
        </button>
        <hr />
        <button
          onClick={() => {
            const a = document.createElement("a"),
              url = URL.createObjectURL(
                new Blob([JSON.stringify(d, null, 2)], {
                  type: "application/json",
                }),
              );
            a.href = url;
            a.download = "odak-yedek.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          <Download />
          JSON olarak dışa aktar
        </button>
        <label className="import">
          <Upload />
          JSON yedeği içe aktar
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const result: Data = dataSchema.parse(
                  JSON.parse(await file.text()),
                );
                if (confirm("Mevcut veriler bu yedekle değiştirilsin mi?")) {
                  edit(() => result);
                  setMsg("Yedek yüklendi.");
                }
              } catch {
                setMsg("Geçersiz yedek. Mevcut veriler korundu.");
              }
              e.target.value = "";
            }}
          />
        </label>
        <p role="status">{msg}</p>
      </div>
    </Modal>
  );
}
