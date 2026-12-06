import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, fill, useSite } from "@/site";
import { Shell, confetti } from "./shared";

/* ------------------------------------------------------------- Quiz */
export function Quiz() {
  const { config } = useSite();
  const c = config.quiz;
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = c.questions[idx];
  const finished = idx >= c.questions.length;

  const reset = () => { setIdx(0); setScore(0); setPicked(null); };
  const pick = (n: number) => {
    if (picked !== null || !q) return;
    setPicked(n);
    if (n === q.answer) setScore(s => s + 1);
  };
  const pct = c.questions.length ? (score / c.questions.length) * 100 : 0;
  const result = pct >= 80 ? c.resultHigh : pct >= 50 ? c.resultMid : c.resultLow;

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#10303b,#1b5a6b 55%,#1a2a4a)">
      <div className="ex-quiz">
        {finished || !q ? (
          <div className="ex-card ex-pop" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 54 }}>🏆</div>
            <h3 style={{ margin: "6px 0" }}>{score} / {c.questions.length}</h3>
            <p className="ex-note">{fill(result, config.general)}</p>
            <button type="button" className="ex-btn" onClick={reset}>{c.retryButton}</button>
          </div>
        ) : (
          <>
            <div className="ex-card"><strong>{idx + 1}/{c.questions.length}</strong> &nbsp;{fill(q.q, config.general)}</div>
            {[q.a, q.b, q.c, q.d].map((text, i) => {
              const n = i + 1;
              const cls = picked === null ? "" : n === q.answer ? " good" : n === picked ? " bad" : "";
              return text ? <button type="button" key={n} className={`ex-opt${cls}`} onClick={() => pick(n)}>{fill(text, config.general)}</button> : null;
            })}
            {picked !== null ? (
              <div className="ex-pop" style={{ textAlign: "center" }}>
                {q.note ? <p className="ex-note">{fill(q.note, config.general)}</p> : null}
                <button type="button" className="ex-btn ex-solid" onClick={() => { setIdx(idx + 1); setPicked(null); }}>{c.nextButton}</button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------ Catch hearts */
type Falling = { id: number; x: number; emoji: string; dur: number; size: number };

export function Hearts() {
  const { config } = useSite();
  const c = config.hearts;
  const [started, setStarted] = useState(false);
  const [caught, setCaught] = useState(0);
  const [items, setItems] = useState<Falling[]>([]);
  const won = caught >= c.goal;
  const speed = c.speed > 0 ? c.speed : 1;

  useEffect(() => {
    if (!started || won) return;
    const id = setInterval(() => {
      const emojis = c.emojis.length ? c.emojis : ["❤️"];
      setItems(prev => [
        ...prev.slice(-24),
        {
          id: Math.random(),
          x: Math.random() * 84 + 4,
          emoji: emojis[Math.floor(Math.random() * emojis.length)],
          dur: (3.2 + Math.random() * 2.6) / speed,
          size: 32 + Math.random() * 24,
        },
      ]);
    }, 650 / speed);
    return () => clearInterval(id);
  }, [started, won, speed, c.emojis]);

  useEffect(() => { if (won) confetti(); }, [won]);

  const goalText = fill(c.sub, config.general).replace("{goal}", String(c.goal));
  return (
    <Shell title={fill(c.title, config.general)} sub={goalText} bg="linear-gradient(160deg,#3b1020,#7a1f45 55%,#2a1034)" scroll={false}>
      <p style={{ font: "700 15px system-ui", margin: "0 0 8px" }}>❤ {Math.min(caught, c.goal)} / {c.goal}</p>
      <div className="ex-play-area">
        {!started ? (
          <div className="ex-center"><button type="button" className="ex-btn ex-solid" onClick={() => { setStarted(true); setCaught(0); setItems([]); }}>{c.startButton}</button></div>
        ) : won ? (
          <div className="ex-center ex-pop"><div><div style={{ fontSize: 60 }}>💞</div><p className="ex-note">{fill(c.win, config.general)}</p><button type="button" className="ex-btn" onClick={() => { setStarted(false); setCaught(0); setItems([]); }}>↻</button></div></div>
        ) : (
          items.map(it => (
            <button
              type="button"
              key={it.id}
              className="ex-fall"
              style={{ left: `${it.x}%`, fontSize: it.size, animationDuration: `${it.dur}s` }}
              onAnimationEnd={() => setItems(p => p.filter(x => x.id !== it.id))}
              onPointerDown={() => { setItems(p => p.filter(x => x.id !== it.id)); setCaught(n => n + 1); }}
              aria-label="heart"
            >{it.emoji}</button>
          ))
        )}
      </div>
    </Shell>
  );
}

/* ---------------------------------------------------- Treasure hunt */
export function Hunt() {
  const { config } = useSite();
  const c = config.hunt;
  const [step, setStep] = useState(0);
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const [reward, setReward] = useState("");
  const clue = c.clues[step];
  const finished = step >= c.clues.length;

  useEffect(() => { if (finished && c.clues.length) confetti(); }, [finished, c.clues.length]);

  const check = () => {
    if (!clue) return;
    if (value.trim().toLowerCase() === clue.answer.trim().toLowerCase()) {
      setReward(clue.reward);
      setWrong(false);
      setValue("");
      setStep(step + 1);
    } else {
      setWrong(true);
    }
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#2f2a10,#5b4a18 55%,#2a2212)">
      <div style={{ width: "min(520px,100%)", display: "grid", gap: 12, justifyItems: "center", textAlign: "center" }}>
        {reward && !finished ? <div className="ex-card ex-pop">{fill(reward, config.general)}</div> : null}
        {finished ? (
          <div className="ex-card ex-pop">
            <h3 style={{ margin: "0 0 8px", fontSize: 26 }}>{fill(c.finalTitle, config.general)}</h3>
            {c.finalImage ? <img src={c.finalImage} alt="" style={{ width: "100%", maxHeight: 240, objectFit: "cover", borderRadius: 12, marginBottom: 10 }} /> : null}
            <p className="ex-note">{fill(c.finalText, config.general)}</p>
            <button type="button" className="ex-btn" onClick={() => { setStep(0); setReward(""); }}>↻</button>
          </div>
        ) : clue ? (
          <>
            <div className="ex-card"><strong>🗝️ {step + 1}/{c.clues.length}</strong><p className="ex-note" style={{ margin: "6px 0 0" }}>{fill(clue.clue, config.general)}</p></div>
            <input
              className="ex-input"
              value={value}
              placeholder={c.placeholder}
              onChange={e => { setValue(e.target.value); setWrong(false); }}
              onKeyDown={e => { if (e.key === "Enter") check(); }}
              style={wrong ? { animation: "ex-shake .4s", borderColor: "#ff9db0" } : undefined}
            />
            {wrong ? <div style={{ color: "#ffb3c1", font: "600 14px system-ui" }}>{c.wrong}</div> : null}
            <button type="button" className="ex-btn ex-solid" onClick={check}>{c.checkButton}</button>
          </>
        ) : null}
      </div>
    </Shell>
  );
}

/* ---------------------------------------------------- Photo puzzle */
function shuffled(n: number) {
  const total = n * n;
  const tiles = Array.from({ length: total }, (_, i) => i); // last one = blank
  let blank = total - 1;
  let last = -1;
  for (let k = 0; k < n * n * 40; k++) {
    const r = Math.floor(blank / n);
    const col = blank % n;
    const moves: number[] = [];
    if (r > 0) moves.push(blank - n);
    if (r < n - 1) moves.push(blank + n);
    if (col > 0) moves.push(blank - 1);
    if (col < n - 1) moves.push(blank + 1);
    const options = moves.filter(m => m !== last);
    const m = options[Math.floor(Math.random() * options.length)];
    [tiles[blank], tiles[m]] = [tiles[m], tiles[blank]];
    last = blank;
    blank = m;
  }
  return tiles;
}

export function Puzzle() {
  const { config } = useSite();
  const c = config.puzzle;
  const n = Math.min(5, Math.max(2, Math.round(c.size) || 3));
  const [tiles, setTiles] = useState<number[]>(() => shuffled(n));
  useEffect(() => { setTiles(shuffled(n)); }, [n, c.image]);
  const solved = tiles.every((t, i) => t === i);
  const [celebrated, setCelebrated] = useState(false);
  useEffect(() => {
    if (solved && !celebrated) { confetti(); setCelebrated(true); }
    if (!solved) setCelebrated(false);
  }, [solved, celebrated]);

  const click = (pos: number) => {
    if (solved) return;
    const blank = tiles.indexOf(n * n - 1);
    const sameRow = Math.floor(pos / n) === Math.floor(blank / n);
    const sameCol = pos % n === blank % n;
    const adjacent = (sameRow && Math.abs(pos - blank) === 1) || (sameCol && Math.abs(pos - blank) === n);
    if (!adjacent) return;
    const next = [...tiles];
    [next[pos], next[blank]] = [next[blank], next[pos]];
    setTiles(next);
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#1c2a3b,#2f4a6b 55%,#1a1f3b)" scroll={false}>
      <div className="ex-puzzle" style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
        {tiles.map((t, pos) => {
          const isBlank = t === n * n - 1 && !solved;
          const row = Math.floor(t / n);
          const col = t % n;
          return (
            <button
              type="button"
              key={pos}
              className={`ex-tile${isBlank ? " blank" : ""}`}
              onClick={() => click(pos)}
              aria-label={`tile ${t + 1}`}
              style={{
                backgroundImage: `url(${c.image})`,
                backgroundSize: `${n * 100}% ${n * 100}%`,
                backgroundPosition: `${(col / (n - 1)) * 100}% ${(row / (n - 1)) * 100}%`,
              }}
            />
          );
        })}
      </div>
      <div style={{ marginTop: 14, textAlign: "center" }}>
        {solved ? <p className="ex-note ex-pop">{fill(c.win, config.general)}</p> : null}
        <button type="button" className="ex-btn" onClick={() => setTiles(shuffled(n))}>{c.shuffleButton}</button>
      </div>
    </Shell>
  );
}

/* ----------------------------------------- Our song (synced lyrics) */
export function Song() {
  const { config } = useSite();
  const c = config.song;
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [photo, setPhoto] = useState(0);
  const [error, setError] = useState(false);

  const lines = useMemo(() => [...c.lines].sort((a, b) => a.t - b.t), [c.lines]);
  let active = -1;
  lines.forEach((l, i) => { if (l.t <= time) active = i; });
  const prev = active > 0 ? lines[active - 1] : undefined;
  const next = active + 1 < lines.length ? lines[active + 1] : undefined;

  useEffect(() => {
    if (!playing || c.photos.length < 2) return;
    const id = setInterval(() => setPhoto(p => (p + 1) % c.photos.length), 4200);
    return () => clearInterval(id);
  }, [playing, c.photos.length]);

  const toggle = () => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setError(false)).catch(() => setError(true));
    else a.pause();
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={c.artist} bg="linear-gradient(160deg,#2b1040,#5a1f6b 55%,#1a1040)" scroll={false}>
      {c.photos.length ? <img key={photo} className="ex-cover" src={c.photos[photo % c.photos.length]} alt="" /> : null}
      <div style={{ width: "min(640px,100%)", marginTop: 12 }}>
        <div className="ex-lyric dim">{prev ? fill(prev.text, config.general) : " "}</div>
        <div className="ex-lyric" key={active}>{active >= 0 ? fill(lines[active].text, config.general) : "♪"}</div>
        <div className="ex-lyric dim">{next ? fill(next.text, config.general) : " "}</div>
      </div>
      <button type="button" className="ex-play" style={{ width: 64, height: 64, fontSize: 24 }} onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? "❚❚" : "▶"}</button>
      {error ? <div className="ex-locked" style={{ marginTop: 10 }}>The song file could not be played.</div> : null}
      <audio
        ref={audio}
        src={c.audio}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setTime(0); }}
        onError={() => setError(true)}
        onTimeUpdate={e => setTime(e.currentTarget.currentTime)}
      />
    </Shell>
  );
}

/* ------------------------------------------------------- Wish jar */
type Lantern = { id: number; text: string; x: number; dur: number; delay: number };

export function Wishes() {
  const { config } = useSite();
  const c = config.wishes;
  const [lanterns, setLanterns] = useState<Lantern[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const make = useCallback((t: string, delay = 0): Lantern => ({ id: Math.random(), text: t, x: Math.random() * 78 + 4, dur: 14 + Math.random() * 8, delay }), []);

  useEffect(() => {
    let alive = true;
    api<{ wishes: { text: string }[] }>("/api/wishes")
      .then(r => { if (alive) setLanterns(r.wishes.slice(-10).map((w, i) => make(w.text, i * 2.2))); })
      .catch(() => { /* no wishes yet */ });
    return () => { alive = false; };
  }, [make]);

  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setMsg("");
    try {
      await api("/api/wish", { method: "POST", body: JSON.stringify({ text: t }) });
      setLanterns(p => [...p.slice(-12), make(t)]);
      setText("");
      setMsg(c.thanks);
      confetti(1600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not send");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ex-shell" style={{ background: "linear-gradient(180deg,#0d1030,#2a1a4a 60%,#4a2a4f)" }}>
      {lanterns.map(l => (
        <div key={l.id} className="ex-lantern" style={{ left: `${l.x}%`, animationDuration: `${l.dur}s`, animationDelay: `${l.delay}s` }}>{l.text}</div>
      ))}
      <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="transparent" scroll={false}>
        <div style={{ width: "min(460px,100%)", display: "grid", gap: 12, justifyItems: "center", marginTop: "auto", marginBottom: "auto" }}>
          <textarea
            className="ex-input"
            rows={3}
            maxLength={300}
            value={text}
            placeholder={c.placeholder}
            onChange={e => setText(e.target.value)}
          />
          <button type="button" className="ex-btn ex-solid" disabled={busy || !text.trim()} onClick={send}>{c.button}</button>
          {msg ? <div className="ex-pop" style={{ font: "600 14px system-ui" }}>{msg}</div> : null}
        </div>
      </Shell>
    </div>
  );
}

/* ------------------------------------------------------ Gift box */
export function Gift() {
  const { config } = useSite();
  const c = config.gift;
  const [step, setStep] = useState(0);
  const [wiggle, setWiggle] = useState(false);
  const total = c.layers.length;
  const opened = step > total;

  const tap = () => {
    if (opened) return;
    const next = step + 1;
    setStep(next);
    setWiggle(true);
    setTimeout(() => setWiggle(false), 520);
    if (next > total) confetti();
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#3b1a10,#7a3a1f 55%,#2a1230)">
      {opened ? (
        <div className="ex-card ex-pop" style={{ width: "min(480px,100%)", textAlign: "center" }}>
          <div style={{ fontSize: 56 }}>🎉</div>
          <h3 style={{ margin: "4px 0 8px", fontSize: 26 }}>{fill(c.finalTitle, config.general)}</h3>
          {c.finalImage ? <img src={c.finalImage} alt="" style={{ width: "100%", maxHeight: 260, objectFit: "cover", borderRadius: 12, marginBottom: 10 }} /> : null}
          <p className="ex-note">{fill(c.finalText, config.general)}</p>
          <button type="button" className="ex-btn" onClick={() => setStep(0)}>↻</button>
        </div>
      ) : (
        <>
          <button type="button" className={`ex-gift${wiggle ? " wiggle" : ""}`} onClick={tap} aria-label="Open the gift">🎁</button>
          {step > 0 ? <div key={step} className="ex-card ex-pop ex-note" style={{ width: "min(460px,100%)", textAlign: "center" }}>{fill(c.layers[step - 1].text, config.general)}</div> : null}
          <p style={{ opacity: 0.7, font: "13px system-ui", marginTop: 10 }}>{Math.min(step, total)} / {total}</p>
        </>
      )}
    </Shell>
  );
}

/* --------------------------------------------------------- Candles */
export function Candles() {
  const { config } = useSite();
  const c = config.candles;
  const count = Math.min(30, Math.max(1, Math.round(c.count || config.reveal.revealAge) || 1));
  const [out, setOut] = useState<boolean[]>(() => Array(count).fill(false));
  const [micOn, setMicOn] = useState(false);
  const [micError, setMicError] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const celebrated = useRef(false);

  useEffect(() => { setOut(Array(count).fill(false)); celebrated.current = false; }, [count]);

  const allOut = out.length > 0 && out.every(Boolean);
  useEffect(() => {
    if (allOut && !celebrated.current) {
      celebrated.current = true;
      confetti(3200);
      stopRef.current?.();
    }
    if (!allOut) celebrated.current = false;
  }, [allOut]);

  useEffect(() => () => { stopRef.current?.(); }, []);

  const blowAll = useCallback(() => setOut(o => o.map(() => true)), []);

  const startMic = async () => {
    setMicError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      let raf = 0;
      let loud = 0;
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i] - 128));
        loud = peak > 40 ? loud + 1 : 0;
        if (loud >= 4) { blowAll(); return; }
        raf = requestAnimationFrame(loop);
      };
      stopRef.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach(t => t.stop());
        void ctx.close();
        stopRef.current = null;
        setMicOn(false);
      };
      setMicOn(true);
      loop();
    } catch {
      setMicError("Microphone not available — just tap the flames or the Blow button.");
    }
  };

  return (
    <Shell title={fill(c.title, config.general)} sub={fill(c.sub, config.general)} bg="linear-gradient(160deg,#1a1030,#3a1f5a 55%,#2a1040)" scroll={false}>
      <div className="ex-cake">
        <div className="ex-candles">
          {out.map((isOut, i) => (
            <button
              type="button"
              key={i}
              className="ex-candle"
              aria-label={isOut ? "candle out" : "blow out candle"}
              onClick={() => setOut(o => o.map((v, j) => (j === i ? true : v)))}
            >
              <span className={`ex-flame${isOut ? " out" : ""}`} />
            </button>
          ))}
        </div>
        <div className="ex-cake-body" />
      </div>
      <div style={{ marginTop: 26, textAlign: "center", display: "grid", gap: 10, justifyItems: "center" }}>
        {allOut ? (
          <p className="ex-note ex-pop">{fill(c.win, config.general)}</p>
        ) : (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="ex-btn ex-solid" onClick={blowAll}>{c.blowButton}</button>
            {!micOn ? <button type="button" className="ex-btn" onClick={startMic}>{c.micButton}</button> : <span className="ex-locked">🎤 listening…</span>}
          </div>
        )}
        {allOut ? <button type="button" className="ex-btn" onClick={() => setOut(Array(count).fill(false))}>↻</button> : null}
        {micError ? <div style={{ font: "13px system-ui", opacity: 0.8 }}>{micError}</div> : null}
      </div>
    </Shell>
  );
}
