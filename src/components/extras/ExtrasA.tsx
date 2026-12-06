import { useMemo, useRef, useState } from "react";
import { fill, useSite } from "@/site";
import { Locked, Shell, confetti, useLock } from "./shared";

/* ---------------------------------------------------------- Our story */
export function Story() {
  const { config } = useSite();
  const c = config.story;
  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#2b1330,#4a1d3f 55%,#1b1030)">
      <div className="ex-timeline">
        {c.items.map((it, i) => (
          <div className="ex-tl-item" key={i}>
            <div className="ex-tl-date">{it.date}</div>
            <h3>{fill(it.title, config.general)}</h3>
            <p>{fill(it.text, config.general)}</p>
            {it.image ? <img src={it.image} alt="" loading="lazy" /> : null}
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------ Voice message */
export function Voice() {
  const { config } = useSite();
  const c = config.voice;
  const lock = useLock(c.unlockLocal);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [pct, setPct] = useState(0);
  const [error, setError] = useState(false);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setError(false)).catch(() => setError(true));
    else a.pause();
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.note, config.general)} bg="linear-gradient(160deg,#10243b,#1d3b63 55%,#2a2050)" scroll={false}>
      {lock.locked ? (
        <Locked text={c.lockedText} when={lock.when} />
      ) : (
        <div className="ex-voice">
          {c.image ? <img src={c.image} alt="" /> : null}
          <div className={`ex-bars${playing ? " on" : ""}`} aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ animationDelay: `${(i % 8) * 0.11}s` }} />)}
          </div>
          <button type="button" className="ex-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? "❚❚" : "▶"}</button>
          <div className="ex-progress"><span style={{ width: `${pct}%` }} /></div>
          {error ? <div className="ex-locked">The audio file could not be played.</div> : null}
          {lock.adminNote ? <div className="ex-locked">Visitors can open this on {lock.when}</div> : null}
          <audio
            ref={audio}
            src={c.audio}
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => { setPlaying(false); setPct(0); }}
            onError={() => setError(true)}
            onTimeUpdate={e => { const a = e.currentTarget; if (a.duration) setPct((a.currentTime / a.duration) * 100); }}
          />
        </div>
      )}
    </Shell>
  );
}

/* ----------------------------------------------- Open-when letters */
function Envelope({ item, onOpen }: { item: { label: string; text: string; unlockLocal: string }; onOpen: () => void }) {
  const { config } = useSite();
  const lock = useLock(item.unlockLocal);
  return (
    <button type="button" className="ex-env" onClick={() => !lock.locked && onOpen()} style={lock.locked ? { filter: "grayscale(.6)", cursor: "not-allowed" } : undefined}>
      {fill(item.label, config.general)}
      {lock.locked ? <small>🔒 {config.letters.lockedText} {lock.when}</small> : lock.adminNote ? <small>(visitors: {lock.when})</small> : null}
    </button>
  );
}

export function Letters() {
  const { config } = useSite();
  const c = config.letters;
  const [open, setOpen] = useState<number | null>(null);
  const item = open !== null ? c.items[open] : undefined;
  return (
    <div className="ex-shell" style={{ position: "relative", height: "100%" }}>
      <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#3b1c1c,#6b2c3a 55%,#2d1a33)">
        <div className="ex-env-grid">
          {c.items.map((it, i) => <Envelope key={i} item={it} onOpen={() => setOpen(i)} />)}
        </div>
      </Shell>
      {item ? (
        <div className="ex-modal" onClick={() => setOpen(null)}>
          <div className="ex-paper ex-pop" onClick={e => e.stopPropagation()}>
            <h3>{fill(item.label, config.general)}</h3>
            <p>{fill(item.text, config.general)}</p>
            <button type="button" onClick={() => setOpen(null)}>Close ♥</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------ Reasons I love you */
export function Jar() {
  const { config } = useSite();
  const c = config.jar;
  const [bag, setBag] = useState<number[]>([]);
  const [current, setCurrent] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const total = c.reasons.length;

  const draw = () => {
    if (!total) return;
    const remaining = c.reasons.map((_, i) => i).filter(i => !bag.includes(i));
    if (!remaining.length) { setDone(true); setCurrent(null); return; }
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    setBag([...bag, pick]);
    setCurrent(c.reasons[pick]);
    setDone(false);
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#1f3a2e,#2f5a4a 55%,#16303a)" scroll={false}>
      <button type="button" className="ex-jar" onClick={draw} aria-label="Take a reason from the jar">🫙</button>
      <div className="ex-slip">
        {current ? <div key={bag.length} className="ex-card ex-pop ex-note">“{fill(current, config.general)}”</div> : null}
        {done ? <div className="ex-card ex-pop ex-note">{fill(c.emptyText, config.general)}</div> : null}
        <p style={{ opacity: 0.7, font: "13px system-ui", textAlign: "center", marginTop: 10 }}>{bag.length} / {total}</p>
      </div>
    </Shell>
  );
}

/* ---------------------------------------------------- Inside jokes */
export function Jokes() {
  const { config } = useSite();
  const c = config.jokes;
  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#3a2a10,#6b4a1c 55%,#33200f)">
      <div className="ex-jokes">
        {c.items.map((it, i) => (
          <div className="ex-card ex-joke" key={i}>
            {it.image ? <img src={it.image} alt="" loading="lazy" /> : null}
            <h3>{fill(it.title, config.general)}</h3>
            <p>{fill(it.text, config.general)}</p>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ----------------------------------------------------------- Stars */
export function Stars() {
  const { config } = useSite();
  const c = config.stars;
  const stars = useMemo(
    () => Array.from({ length: 90 }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      s: Math.random() * 2.6 + 1,
      d: Math.random() * 3,
    })),
    []
  );
  return (
    <div className="ex-shell" style={{ background: "radial-gradient(ellipse at 50% 120%,#25306b,#0a0d24 70%)" }}>
      {stars.map((st, i) => (
        <span key={i} className="ex-star" style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s, height: st.s, animationDelay: `${st.d}s` }} />
      ))}
      <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="transparent" scroll={false}>
        {c.image ? <img className="ex-sky-img" src={c.image} alt="" /> : <div style={{ fontSize: 90 }} aria-hidden="true">✨</div>}
        <p className="ex-note" style={{ textAlign: "center", marginTop: 18, maxWidth: 520 }}>{fill(c.caption, config.general)}</p>
        <p style={{ opacity: 0.7, font: "700 13px system-ui", letterSpacing: ".15em", textTransform: "uppercase" }}>{c.date}</p>
      </Shell>
    </div>
  );
}

/* -------------------------------------------------------- Promises */
export function Promises() {
  const { config } = useSite();
  const c = config.promises;
  const [ticked, setTicked] = useState<number[]>([]);
  const [signed, setSigned] = useState(false);
  const all = c.items.length > 0 && ticked.length === c.items.length;
  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#2a1b3f,#4b2a6b 55%,#1e1b3b)">
      <div style={{ width: "min(560px,100%)", display: "grid", gap: 10 }}>
        {c.items.map((t, i) => {
          const on = ticked.includes(i);
          return (
            <button type="button" key={i} className={`ex-promise${on ? " on" : ""}`} onClick={() => setTicked(on ? ticked.filter(x => x !== i) : [...ticked, i])}>
              <span className="ex-tick">{on ? "✓" : ""}</span>
              <span>{fill(t, config.general)}</span>
            </button>
          );
        })}
        <div style={{ textAlign: "center", marginTop: 12 }}>
          {signed ? (
            <div className="ex-pop">
              <div className="ex-sign">{c.from}</div>
              <div style={{ opacity: 0.75, font: "13px system-ui" }}>{c.signedText} · {new Date().toLocaleDateString(undefined, { dateStyle: "long" })}</div>
            </div>
          ) : (
            <button type="button" className="ex-btn ex-solid" disabled={!all} onClick={() => { setSigned(true); confetti(); }}>{c.signButton}</button>
          )}
        </div>
      </div>
    </Shell>
  );
}
