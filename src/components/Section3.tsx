import { useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  animate,
} from "framer-motion";
import { cn } from "@/utils/cn";
import { fill, useSite } from "@/site";

/* ---------------------------------------------------------------- notes */

type Note = { id: string; title: string; text: string; accent: string };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const randPoint = (w: number, h: number, m = 60) => ({
  x: rnd(m, Math.max(m + 1, w - m)),
  y: rnd(m, Math.max(m + 1, h - m)),
});

function Wing({ side, id, accent, flapMs }: { side: "left" | "right"; id: string; accent: string; flapMs: number }) {
  const gid = `${id}-grad-${side}`;
  const left = side === "left";
  return (
    <motion.svg
      viewBox="0 0 84 120"
      style={{
        position: "absolute",
        left: left ? undefined : "50%",
        right: left ? "50%" : undefined,
        top: 0,
        width: 42,
        height: 60,
        transformOrigin: left ? "100% 18%" : "0% 18%",
        overflow: "visible",
        transform: left ? "scaleX(-1)" : undefined,
      }}
      animate={{ rotateY: [10, 62, 10], rotateZ: [0, -4, 0] }}
      transition={{ duration: flapMs / 1000, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity={0.85} />
          <stop offset="100%" stopColor={accent} stopOpacity={0.42} />
        </linearGradient>
      </defs>
      <path
        d="M4 18 C 18 4, 44 2, 62 14 C 76 23, 78 40, 66 48 C 54 55, 34 52, 20 44 C 10 38, 3 28, 4 18 Z"
        fill={`url(#${gid})`}
        stroke={accent}
        strokeOpacity={0.35}
        strokeWidth={0.6}
      />
      <g stroke="rgba(15,12,10,0.32)" strokeWidth={0.7} fill="none" strokeLinecap="round">
        <path d="M6 20 C 24 16, 42 14, 60 17" />
        <path d="M6 22 C 22 24, 40 26, 58 28" />
        <path d="M8 30 C 22 32, 36 36, 50 42" />
      </g>
      <path
        d="M4 42 C 6 56, 16 70, 32 76 C 42 80, 50 74, 48 64 C 46 56, 36 52, 26 50 C 16 48, 6 46, 4 42 Z"
        fill={`url(#${gid})`}
        opacity={0.92}
        stroke={accent}
        strokeOpacity={0.3}
        strokeWidth={0.6}
      />
      <g stroke="rgba(15,12,10,0.28)" strokeWidth={0.6} fill="none" strokeLinecap="round">
        <path d="M8 46 C 18 52, 26 58, 34 66" />
        <path d="M6 44 C 14 50, 20 58, 24 68" />
      </g>
      <circle cx="30" cy="63" r="3.4" fill="none" stroke={accent} strokeOpacity={0.55} strokeWidth={0.7} />
      <circle cx="30" cy="63" r="1.2" fill={accent} fillOpacity={0.6} />
    </motion.svg>
  );
}

function Butterfly({ id, accent, flapMs }: { id: string; accent: string; flapMs: number }) {
  return (
    <div style={{ width: 60, height: 60, perspective: 320, position: "relative" }}>
      <Wing side="right" id={id} accent={accent} flapMs={flapMs} />
      <Wing side="left" id={id} accent={accent} flapMs={flapMs} />
      <div style={{ position: "absolute", left: "50%", top: "10%", width: 4, height: 8, borderRadius: "50%", background: "rgba(18,15,13,0.85)", transform: "translateX(-50%)" }} />
      <div style={{ position: "absolute", left: "50%", top: "17%", width: 3, height: 26, borderRadius: "40%", background: "linear-gradient(180deg, rgba(18,15,13,0.85), rgba(18,15,13,0.5))", transform: "translateX(-50%)" }} />
      <svg viewBox="0 0 40 24" style={{ position: "absolute", left: "50%", top: "-14%", width: 26, height: 16, transform: "translateX(-50%)", overflow: "visible" }}>
        <path d="M20 20 C 14 12, 8 8, 4 4" stroke="rgba(18,15,13,0.75)" strokeWidth={1} fill="none" strokeLinecap="round" />
        <path d="M20 20 C 26 12, 32 8, 36 4" stroke="rgba(18,15,13,0.75)" strokeWidth={1} fill="none" strokeLinecap="round" />
        <circle cx="4" cy="4" r="1.4" fill="rgba(18,15,13,0.8)" />
        <circle cx="36" cy="4" r="1.4" fill="rgba(18,15,13,0.8)" />
      </svg>
    </div>
  );
}

function pathBetween(a: { x: number; y: number }, b: { x: number; y: number }, bounds: { width: number; height: number }, margin = 40) {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const px = -dy;
  const len = Math.hypot(px, dx) || 1;
  const n = dist > 380 ? Math.round(rnd(4, 6)) : dist > 160 ? Math.round(rnd(2, 4)) : 1;
  const q = Math.random();
  const amp = q < 0.25 ? rnd(0.05, 0.1) : q < 0.7 ? rnd(0.12, 0.26) : rnd(0.28, 0.42);
  const alt = Math.random() < 0.5;
  const pts = [a];
  for (let i = 1; i < n; i++) {
    const d = i / n;
    const x = a.x + dx * d;
    const y = a.y + dy * d;
    const off = (alt ? (i % 2 === 0 ? 1 : -1) : 1) * rnd(0.6, 1) * amp * dist * Math.sin(Math.PI * d);
    pts.push({
      x: clamp(x + (px / len) * off, margin, bounds.width - margin),
      y: clamp(y + (dx / len) * off, margin, bounds.height - margin),
    });
  }
  pts.push(b);
  return pts;
}

function FlyingNote({ note, bounds, onOpen }: { note: Note; bounds: { width: number; height: number }; onOpen: (id: string) => void }) {
  const controls = useAnimationControls();
  const flapMs = useRef(rnd(260, 420)).current;
  const alive = useRef(true);
  const [hover, setHover] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    (async () => {
      let cur = randPoint(bounds.width, bounds.height);
      controls.set({ x: cur.x, y: cur.y, rotate: 0, opacity: 1 });
      while (!cancelled && alive.current) {
        const dest = randPoint(bounds.width, bounds.height);
        const pts = pathBetween(cur, dest, bounds);
        const speeds = pts.map(() => rnd(70, 130));
        const segs: number[] = [];
        for (let i = 1; i < pts.length; i++) segs.push(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
        const times = segs.map((s, i) => Math.max(0.35, s / speeds[i]));
        const sum = times.reduce((a, b) => a + b, 0);
        const duration = clamp(sum, 1.4, 7);
        let acc = 0;
        const tk = [0];
        for (const t of times) {
          acc += t;
          tk.push(acc / sum);
        }
        const rot = pts.map((p, i) => {
          if (i === 0 || i === pts.length - 1) return 0;
          const prev = pts[i - 1];
          const next = pts[i + 1] ?? p;
          const a1 = Math.atan2(p.y - prev.y, p.x - prev.x);
          const a2 = Math.atan2(next.y - p.y, next.x - p.x);
          return clamp(0.6 * (((a2 - a1) * 180) / Math.PI), -16, 16);
        });
        try {
          await controls.start({
            x: pts.map((p) => p.x),
            y: pts.map((p) => p.y),
            rotate: rot,
            transition: { duration, ease: "easeInOut", times: tk },
          });
        } catch {
          return;
        }
        cur = dest;
        if (cancelled || !alive.current) return;
        const r = Math.random();
        if (r < 0.22) {
          const k = Math.round(rnd(2, 4));
          for (let i = 0; i < k && !cancelled && alive.current; i++)
            await controls.start({ x: cur.x + rnd(-6, 6), y: cur.y + rnd(-6, 6), rotate: rnd(-4, 4), transition: { duration: rnd(0.3, 0.5), ease: "easeInOut" } });
        } else if (r < 0.47) {
          await controls.start({ opacity: 0, transition: { duration: rnd(0.5, 0.9), ease: "easeInOut" } });
          setHidden(true);
          const wait = Math.random() < 0.3 ? rnd(3200, 6500) : rnd(600, 2000);
          await new Promise((res) => setTimeout(res, wait));
          if (cancelled || !alive.current) return;
          const np = randPoint(bounds.width, bounds.height);
          controls.set({ x: np.x, y: np.y });
          cur = np;
          setHidden(false);
          await controls.start({ opacity: 1, transition: { duration: rnd(0.6, 1), ease: "easeOut" } });
        }
      }
    })();
    return () => {
      cancelled = true;
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);

  return (
    <motion.div
      layoutId={`note-${note.id}`}
      onClick={() => {
        alive.current = false;
        onOpen(note.id);
      }}
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      animate={controls}
      style={{ position: "absolute", top: 0, left: 0, pointerEvents: hidden ? "none" : "auto", cursor: "pointer", willChange: "transform" }}
      whileHover={{ scale: 1.12 }}
      whileTap={{ scale: 0.94 }}
    >
      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        style={{
          filter: hover ? "drop-shadow(0 2px 6px rgba(0,0,0,0.45))" : "drop-shadow(0 1px 3px rgba(0,0,0,0.3))",
          transition: "filter 0.3s ease",
        }}
      >
        <Butterfly id={note.id} accent={note.accent} flapMs={flapMs} />
      </motion.div>
    </motion.div>
  );
}

function NoteCard({ note, onClose }: { note: Note; onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onClose}
      style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(12,10,9,0.6)", backdropFilter: "blur(4px)", pointerEvents: "auto" }}
    >
      <motion.div
        layoutId={`note-${note.id}`}
        onClick={(e) => e.stopPropagation()}
        transition={{ type: "spring", stiffness: 240, damping: 26 }}
        style={{
          width: "min(380px, 88vw)",
          padding: "2.4rem 2.1rem 2rem",
          background: "#1E1A17",
          position: "relative",
          clipPath:
            "polygon(0% 1.5%,3% 0%,9% 1.2%,16% 0%,24% 1.4%,32% 0.2%,40% 1.1%,48% 0%,56% 1.3%,64% 0.1%,72% 1.2%,80% 0%,88% 1%,94% 0.2%,100% 1.4%,100% 98.5%,96% 100%,90% 98.7%,83% 100%,75% 98.6%,67% 100%,59% 98.8%,51% 100%,43% 98.7%,35% 100%,27% 98.6%,19% 100%,11% 98.8%,4% 100%,0% 98.6%)",
          boxShadow: "0 24px 60px -18px rgba(0,0,0,0.7)",
        }}
      >
        <svg style={{ position: "absolute", inset: 0, opacity: 0.05, mixBlendMode: "overlay", pointerEvents: "none" }} width="100%" height="100%">
          <filter id="fn-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#fn-grain)" />
        </svg>
        <div style={{ position: "absolute", top: "34%", left: 0, right: 0, height: 1, background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.08) 20%, rgba(255,255,255,0.08) 80%, transparent)", pointerEvents: "none" }} />
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.35 }} style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.1rem" }}>
            <span style={{ fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: "0.72rem", letterSpacing: "0.02em", color: note.accent }}>N°{note.title}</span>
            <span style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.12)" }} />
          </div>
          <p style={{ fontFamily: "'Newsreader', ui-serif, Georgia, serif", fontWeight: 400, fontSize: "1.2rem", lineHeight: 1.6, color: "#EDE6DA", margin: 0, letterSpacing: "0.005em" }}>{note.text}</p>
        </motion.div>
        <button
          onClick={onClose}
          aria-label="Close note"
          style={{ position: "absolute", top: 16, right: 18, border: "none", background: "transparent", color: "rgba(237,230,218,0.55)", cursor: "pointer", fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: "0.85rem", lineHeight: 1 }}
        >
          close
        </button>
      </motion.div>
    </motion.div>
  );
}

function FlyingNotes() {
  const { config } = useSite();
  const NOTES: Note[] = useMemo(
    () => config.notes.map((n, i) => ({ id: `n${i + 1}`, title: String(i + 1).padStart(2, "0"), text: fill(n.text, config.general), accent: n.accent })),
    [config.notes, config.general]
  );
  const ref = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ width: 1200, height: 800 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [epoch, setEpoch] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width > 0 && height > 0) setBounds({ width, height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const open = useMemo(() => NOTES.find((n) => n.id === openId) || null, [NOTES, openId]);

  return (
    <div ref={ref} style={{ position: "absolute", inset: 0, zIndex: 5, pointerEvents: "none" }}>
      {NOTES.map((n) =>
        n.id === openId ? null : <FlyingNote key={`${n.id}-${epoch}`} note={n} bounds={bounds} onOpen={setOpenId} />
      )}
      <AnimatePresence>
        {open && (
          <NoteCard
            key={open.id}
            note={open}
            onClose={() => {
              setOpenId(null);
              setEpoch((e) => e + 1);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------ draggable cards */

function TiltCard({ className, children }: { className?: string; children: React.ReactNode }) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const [constraints, setConstraints] = useState({ top: 0, left: 0, right: 0, bottom: 0 });
  const vx = useVelocity(mx);
  const vy = useVelocity(my);
  const spring = { stiffness: 100, damping: 20, mass: 0.5 };
  const rotateX = useSpring(useTransform(my, [-300, 300], [25, -25]), spring);
  const rotateY = useSpring(useTransform(mx, [-300, 300], [-25, 25]), spring);
  const opacity = useSpring(useTransform(mx, [-300, 0, 300], [0.8, 1, 0.8]), spring);
  const glare = useSpring(useTransform(mx, [-300, 0, 300], [0.2, 0, 0.2]), spring);

  useEffect(() => {
    const f = () =>
      setConstraints({
        top: -window.innerHeight / 2,
        left: -window.innerWidth / 2,
        right: window.innerWidth / 2,
        bottom: window.innerHeight / 2,
      });
    f();
    window.addEventListener("resize", f);
    return () => window.removeEventListener("resize", f);
  }, []);

  return (
    <motion.div
      ref={ref}
      drag
      dragConstraints={constraints}
      onDragStart={() => {
        document.body.style.cursor = "grabbing";
      }}
      onDragEnd={(_, info) => {
        document.body.style.cursor = "default";
        controls.start({ rotateX: 0, rotateY: 0, transition: { type: "spring", ...spring } });
        const a = vx.get();
        const b = vy.get();
        const bounce = Math.min(0.8, Math.sqrt(a * a + b * b) / 1000);
        const cfg = { duration: 0.8, ease: [0.2, 0, 0, 1] as [number, number, number, number], bounce, type: "spring" as const, stiffness: 50, damping: 15, mass: 0.8 };
        animate(info.point.x, info.point.x + 0.3 * a, cfg);
        animate(info.point.y, info.point.y + 0.3 * b, cfg);
      }}
      style={{ rotateX, rotateY, opacity, willChange: "transform" }}
      animate={controls}
      whileHover={{ scale: 1.02 }}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        mx.set(e.clientX - (r.left + r.width / 2));
        my.set(e.clientY - (r.top + r.height / 2));
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={cn(
        "relative max-sm:min-h-0 max-sm:w-auto min-h-60 w-52 overflow-hidden rounded-md bg-white max-sm:p-2 p-4 shadow-2xl transform-3d cursor-grab active:cursor-grabbing",
        className
      )}
    >
      {children}
      <motion.div style={{ opacity: glare }} className="pointer-events-none absolute inset-0 bg-white select-none mix-blend-overlay" />
    </motion.div>
  );
}

const POS = [
  "top-[6%] left-[8%] rotate-[-11deg] sm:top-[8%] sm:left-[8%] sm:right-auto sm:bottom-auto sm:rotate-[-8deg]",
  "top-[10%] left-[58%] rotate-[9deg] sm:top-[15%] sm:left-[35%] sm:right-auto sm:bottom-auto sm:rotate-[6deg]",
  "top-[20%] left-[30%] rotate-[4deg] sm:top-[10%] sm:right-[10%] sm:left-auto sm:bottom-auto sm:rotate-[-5deg]",
  "top-[33%] left-[5%] rotate-[-8deg] sm:top-[45%] sm:left-[12%] sm:right-auto sm:bottom-auto sm:rotate-[7deg]",
  "top-[38%] left-[60%] rotate-[12deg] sm:top-[50%] sm:left-[40%] sm:right-auto sm:bottom-auto sm:rotate-[-6deg]",
  "top-[50%] left-[24%] rotate-[-5deg] sm:top-[40%] sm:right-[12%] sm:left-auto sm:bottom-auto sm:rotate-[10deg]",
  "top-[57%] left-[58%] rotate-[8deg] sm:top-auto sm:bottom-[10%] sm:left-[18%] sm:right-auto sm:rotate-[-10deg]",
  "top-[66%] left-[8%] rotate-[-12deg] sm:top-auto sm:bottom-[12%] sm:left-[45%] sm:right-auto sm:rotate-[5deg]",
  "top-[74%] left-[36%] rotate-[6deg] sm:top-auto sm:bottom-[8%] sm:right-[15%] sm:left-auto sm:rotate-[-7deg]",
  "top-[80%] left-[62%] rotate-[-7deg] sm:top-[28%] sm:right-[22%] sm:left-auto sm:bottom-auto sm:rotate-[4deg]",
];

function PhotoScatter() {
  const { config } = useSite();
  const PHOTOS = config.polaroids;
  return (
    <div style={{ backgroundColor: config.polaroidBg }} className="[perspective:3000px] w-full h-full relative relative min-h-[100dvh] h-[100dvh] w-full overflow-hidden before:absolute before:inset-0 before:pointer-events-none before:bg-[linear-gradient(rgba(120,110,90,0.12)_1px,transparent_1px),linear-gradient(90deg,rgba(120,110,90,0.12)_1px,transparent_1px)] before:bg-[size:30px_30px] sm:before:bg-[size:40px_40px] after:absolute after:inset-0 after:pointer-events-none after:bg-[radial-gradient(circle,transparent_30%,rgba(0,0,0,0.08))]">
      {PHOTOS.map((p, i) => (
        <TiltCard
          key={`${i}-${p.src}`}
          className={`absolute ${POS[i % POS.length]} bg-white rounded-xl shadow-2xl max-sm:rounded-lg max-sm:shadow-lg max-sm:p-1.5 p-3 max-sm:w-fit max-sm:max-w-fit overflow-visible cursor-grab active:cursor-grabbing touch-none select-none z-10 hover:scale-[1.03]`}
        >
          <div className="relative overflow-visible">
            <img
              src={p.src}
              alt={p.caption}
              draggable={false}
              className="h-20 w-20 xs:h-24 xs:w-24 sm:h-56 sm:w-56 rounded-md sm:rounded-lg object-cover pointer-events-none select-none"
            />
            <div className="absolute -top-2 -right-2 sm:-top-7 sm:-right-7 text-base xs:text-lg sm:text-5xl z-50 pointer-events-none drop-shadow-md">❤️</div>
            <p
              className="mt-1 sm:mt-3 text-center text-neutral-700 text-xs xs:text-sm sm:text-3xl font-semibold pointer-events-none leading-tight"
              style={{ fontFamily: "'Caveat', cursive" }}
            >
              {p.caption}
            </p>
          </div>
        </TiltCard>
      ))}
      <div className="absolute top-14 left-6 sm:top-20 sm:left-20 text-3xl sm:text-5xl opacity-30 pointer-events-none">✿</div>
      <div className="absolute bottom-14 right-6 sm:bottom-20 sm:right-20 text-3xl sm:text-5xl opacity-30 pointer-events-none">♡</div>
      <div className="absolute top-[45%] right-[4%] text-2xl sm:text-4xl opacity-30 pointer-events-none">✨</div>
    </div>
  );
}

export default function Section3() {
  return (
    <>
      <FlyingNotes />
      <PhotoScatter />
    </>
  );
}
