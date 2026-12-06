import { useEffect, useState, type ReactNode } from "react";
import { useSite, zonedDate } from "@/site";
import "@/extras.css";

/** Common full-screen frame used by every new section. */
export function Shell({ title, sub, bg, children, scroll = true }: { title: string; sub?: string; bg: string; children: ReactNode; scroll?: boolean }) {
  const { config } = useSite();
  return (
    <div className="ex-shell" style={{ background: bg, ["--ex-accent" as string]: config.theme.accent }}>
      <div className={`ex-inner${scroll ? " ex-scroll" : ""}`}>
        <header className="ex-head">
          <h2>{title}</h2>
          {sub ? <p>{sub}</p> : null}
        </header>
        {children}
      </div>
    </div>
  );
}

/** re-renders every `ms` so locked items open by themselves */
export function useNow(ms = 20000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** Locked for visitors until `unlockLocal`; the admin is never locked out. */
export function useLock(unlockLocal: string): { locked: boolean; adminNote?: boolean; when: string } {
  const { config, role } = useSite();
  const now = useNow();
  if (!unlockLocal) return { locked: false, when: "" };
  const at = zonedDate(unlockLocal, config.gate.tzOffset);
  if (Number.isNaN(at.getTime())) return { locked: false, when: "" };
  const future = at.getTime() > now;
  return {
    locked: future && role !== "admin",
    adminNote: future && role === "admin",
    when: at.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }),
  };
}

/** Small confetti burst on a temporary full-screen canvas. */
export function confetti(duration = 2600) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2500";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  const colors = ["#ff7aa2", "#ffd166", "#8ecae6", "#b8f2a8", "#c9a7ff", "#ffffff"];
  const parts = Array.from({ length: 140 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 120,
    y: canvas.height * 0.6,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 16 - 4,
    s: Math.random() * 7 + 4,
    r: Math.random() * 6,
    vr: (Math.random() - 0.5) * 0.4,
    c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const start = performance.now();
  const tick = (t: number) => {
    const age = t - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of parts) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - age / duration);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6);
      ctx.restore();
    }
    if (age < duration) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}

export function Locked({ text, when }: { text: string; when: string }) {
  return <div className="ex-locked">🔒 {text} <strong>{when}</strong></div>;
}
