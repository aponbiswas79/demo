import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { fill, useSite } from "@/site";

/* ----------------------------- section 5: scroll-zoom photo grid ---------- */


function Col({
  p,
  imgs,
  center,
  mobile,
}: {
  p: MotionValue<number>;
  imgs: string[];
  center?: boolean;
  mobile: boolean;
}) {
  const { config } = useSite();
  const y = useTransform(p, [0, 1], center ? ["0%", "0%"] : ["-10%", "0%"]);
  const opacity = useTransform(p, [0, 0.22, 0.65], center ? [1, 1, 1] : [0, 0.45, 1]);
  return (
    <motion.div
      style={{ y, opacity, willChange: "transform, opacity" }}
      className={`flex flex-col gap-1.5 sm:gap-2 flex-1 relative ${center ? (mobile ? "mt-[-12%]" : "mt-[-20%]") : ""}`}
    >
      {imgs.map((s, i) => (
        <img
          key={i}
          src={s}
          alt={`Birthday portrait of ${config.general.name}`}
          className={`aspect-[3/4] md:aspect-[4/2.5] inline-block align-middle h-auto max-h-full w-full object-cover rounded-md ${center ? "object-[center_20%]" : ""}`}
        />
      ))}
    </motion.div>
  );
}

export function ZoomGrid() {
  const { config } = useSite();
  const { col1: COL1, col2: COL2, col3: COL3 } = config.zoom;
  const spacer = useRef<HTMLDivElement>(null);
  const raw = useMotionValue(0);
  const p = useSpring(raw, { damping: 30, stiffness: 90, mass: 0.25, restDelta: 1e-4 });
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const m = () => setMobile(window.innerWidth < 768);
    m();
    window.addEventListener("resize", m);
    return () => window.removeEventListener("resize", m);
  }, []);

  useEffect(() => {
    const el = spacer.current;
    if (!el) return;
    const upd = () => {
      const r = el.getBoundingClientRect();
      const n = r.height - window.innerHeight;
      if (n <= 0) return raw.set(0);
      raw.set(Math.min(1, Math.max(0, -r.top / n)));
    };
    upd();
    window.addEventListener("scroll", upd, { passive: true });
    window.addEventListener("resize", upd);
    return () => {
      window.removeEventListener("scroll", upd);
      window.removeEventListener("resize", upd);
    };
  }, [raw]);

  const scale = useTransform(
    p,
    [0, 0.25, 0.7, 0.92],
    mobile ? [3.05, 2.25, 1.4, 1] : [3.45, 2.7, 1.35, 1]
  );
  const inset = useTransform(p, [0, 1], [0, 0]);
  const clip = useMotionTemplate`inset(0px ${inset}px)`;

  return (
    <div ref={spacer} className="relative w-full h-[180vh]">
      <div className="sticky top-0 h-dvh w-full overflow-hidden flex items-center justify-center bg-black">
        <motion.div style={{ clipPath: clip }} className="h-full w-full relative">
          <motion.div
            style={{ scale, transformOrigin: "center center", willChange: "transform", backfaceVisibility: "hidden" }}
            className="flex bg-black gap-1.5 sm:gap-2 overflow-hidden px-2 sm:px-4 md:px-6 h-full items-center justify-center w-full"
          >
            <Col p={p} imgs={COL1} mobile={mobile} />
            <Col p={p} imgs={COL2} mobile={mobile} center />
            <Col p={p} imgs={COL3} mobile={mobile} />
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

/* ----------------------------- section 6: scratch reveal ------------------- */

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.beginPath();
  const a = -(0.38 * s), o = 0.42 * s, l = -(0.12 * s), c = 0.52 * s;
  ctx.moveTo(0, o);
  ctx.bezierCurveTo(-0.9 * c, 0.3 * o, -1.05 * c, a + 0.12 * s, -0.52 * c, a);
  ctx.bezierCurveTo(-0.22 * c, a, 0, l - 0.05 * s, 0, l);
  ctx.bezierCurveTo(0, l - 0.05 * s, 0.22 * c, a, 0.52 * c, a);
  ctx.bezierCurveTo(1.05 * c, a + 0.12 * s, 0.9 * c, 0.3 * o, 0, o);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

type Stamp = { x: number; y: number; born: number; seed: number; rmax: number };

function ScratchCanvas({ draw, brush = 140, life = 900 }: { draw: (c: CanvasRenderingContext2D, w: number, h: number) => void; brush?: number; life?: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const stamps = useRef<Stamp[]>([]);
  const running = useRef(false);
  const lastP = useRef<{ x: number; y: number } | null>(null);
  const size = useRef({ w: 0, h: 0 });
  const drawRef = useRef(draw);
  drawRef.current = draw;

  const setup = useCallback(() => {
    const c = cv.current;
    const par = c?.parentElement;
    if (!c || !par) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = par.getBoundingClientRect();
    size.current = { w: r.width, h: r.height };
    c.width = Math.round(r.width * dpr);
    c.height = Math.round(r.height * dpr);
    c.style.width = `${r.width}px`;
    c.style.height = `${r.height}px`;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgb(252,250,248)";
    ctx.fillRect(0, 0, r.width, r.height);
    drawRef.current(ctx, r.width, r.height);
  }, []);

  const blob = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number, k: number) => {
    const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${0.95 * k})`);
    g.addColorStop(0.5, `rgba(0,0,0,${0.88 * k})`);
    g.addColorStop(1, `rgba(0,0,0,0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let n = 0; n <= 36; n++) {
      const a = (n / 36) * Math.PI * 2;
      const m = 0.78 + 0.14 * Math.sin(3 * a + seed) + 0.08 * Math.sin(5 * a + 2.1 * seed) + 0.05 * Math.sin(7 * a + 0.7 * seed);
      const px = x + Math.cos(a) * r * m;
      const py = y + Math.sin(a) * r * m;
      n === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };

  const loop = useCallback(() => {
    const c = cv.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const { w, h } = size.current;
    const now = performance.now();
    const s = stamps.current;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgb(252,250,248)";
    ctx.fillRect(0, 0, w, h);
    drawRef.current(ctx, w, h);
    ctx.globalCompositeOperation = "destination-out";
    for (let i = s.length - 1; i >= 0; i--) {
      const t = (now - s[i].born) / life;
      if (t >= 1) {
        s.splice(i, 1);
        continue;
      }
      const e = 1 - Math.pow(1 - t, 3);
      blob(ctx, s[i].x, s[i].y, 10 + (s[i].rmax - 10) * e, s[i].seed, 1 - t * t);
    }
    if (s.length) requestAnimationFrame(loop);
    else running.current = false;
  }, [life]);

  const kick = () => {
    if (!running.current) {
      running.current = true;
      requestAnimationFrame(loop);
    }
  };
  const add = (x: number, y: number) => {
    const s = stamps.current;
    if (s.length >= 200) s.shift();
    s.push({ x, y, born: performance.now(), seed: Math.random() * Math.PI * 2, rmax: brush * (1 - 0.45 + Math.random() * 0.45) });
  };
  const move = (x: number, y: number) => {
    const l = lastP.current;
    if (l) {
      const dx = x - l.x, dy = y - l.y;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 10));
      for (let i = 1; i <= n; i++) add(l.x + (dx * i) / n, l.y + (dy * i) / n);
    } else add(x, y);
    lastP.current = { x, y };
    kick();
  };

  useEffect(() => {
    setup();
    window.addEventListener("resize", setup);
    document.fonts?.ready.then(setup);
    return () => window.removeEventListener("resize", setup);
  }, [setup]);

  const pos = (e: React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const tpos = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const r = e.currentTarget.getBoundingClientRect();
    return t ? { x: t.clientX - r.left, y: t.clientY - r.top } : null;
  };

  return (
    <canvas
      ref={cv}
      style={{ position: "absolute", inset: 0, zIndex: 1, cursor: "none" }}
      onMouseEnter={(e) => {
        const p = pos(e);
        lastP.current = p;
        move(p.x, p.y);
      }}
      onMouseMove={(e) => {
        const p = pos(e);
        move(p.x, p.y);
      }}
      onMouseLeave={() => (lastP.current = null)}
      onTouchStart={(e) => {
        const p = tpos(e);
        if (p) {
          lastP.current = p;
          move(p.x, p.y);
        }
      }}
      onTouchMove={(e) => {
        const p = tpos(e);
        if (p) move(p.x, p.y);
      }}
      onTouchEnd={() => (lastP.current = null)}
    />
  );
}

export function ScratchReveal() {
  const { config } = useSite();
  const sc = config.scratch;
  const line1 = fill(sc.line1, config.general);
  const titleText = fill(sc.title, config.general);
  const messageText = fill(sc.message, config.general);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    document.fonts &&
      Promise.all([
        document.fonts.load("36px 'Aesthetic Script'"),
        document.fonts.load("72px 'Maglite'"),
        document.fonts.load("28px 'Elegante Classica'"),
        document.fonts.ready,
      ]).then(() => setReady(true));
  }, []);

  const draw = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const cx = w / 2, cy = h / 2;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const a = Math.max(48, Math.min(Math.round(0.088 * w), Math.round(0.15 * h), 125));
    const o = Math.max(22, Math.min(Math.round(0.38 * a), 44));
    const l = Math.max(15, Math.min(Math.round(0.22 * a), 23));
    ctx.font = `normal ${o}px 'Aesthetic Script', 'Aesthetic', cursive`;
    ctx.fillStyle = "#b5873e";
    if ("letterSpacing" in ctx) (ctx as any).letterSpacing = "0px";
    const ty = cy - 0.98 * a;
    const t1 = line1;
    ctx.fillText(t1, cx, ty);
    const hw = ctx.measureText(t1).width / 2;
    const pd = Math.max(16, Math.round(0.52 * o));
    const hs = Math.max(12, Math.round(0.46 * o));
    ctx.fillStyle = "#c59a52";
    heart(ctx, cx - hw - pd, ty, hs, -0.16);
    heart(ctx, cx + hw + pd, ty, hs, 0.16);
    ctx.font = `400 ${a}px 'Maglite', Georgia, serif`;
    ctx.fillStyle = "#18120c";
    if ("letterSpacing" in ctx) (ctx as any).letterSpacing = "-0.5px";
    ctx.fillText(titleText, cx, cy);
    const dy = cy + 0.85 * a;
    const f = Math.max(50, Math.min(0.22 * w, 160));
    ctx.strokeStyle = "rgba(175, 138, 78, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - f - 18, dy);
    ctx.lineTo(cx - 18, dy);
    ctx.moveTo(cx + 18, dy);
    ctx.lineTo(cx + f + 18, dy);
    ctx.stroke();
    ctx.fillStyle = "#c59a52";
    ctx.font = `${Math.max(12, Math.round(0.15 * a))}px Georgia, serif`;
    if ("letterSpacing" in ctx) (ctx as any).letterSpacing = "0px";
    ctx.fillText("♦", cx, dy);
    ctx.font = `normal 400 ${l}px 'Elegante Classica', 'Elegante', Georgia, serif`;
    ctx.fillStyle = "#5c4935";
    if ("letterSpacing" in ctx) (ctx as any).letterSpacing = "0.6px";
    const my = dy + Math.max(34, 0.38 * a);
    if (w < 600) {
      // wrap the message on small screens
      const words = messageText.split(/\s+/).filter(Boolean);
      const lines: string[] = [];
      let cur = "";
      for (const word of words) {
        const test = cur ? `${cur} ${word}` : word;
        if (cur && ctx.measureText(test).width > w * 0.86) { lines.push(cur); cur = word; } else cur = test;
      }
      if (cur) lines.push(cur);
      lines.forEach((ln, i) => ctx.fillText(ln, cx, my + i * 1.45 * l));
    } else ctx.fillText(messageText, cx, my);
    ctx.restore();
  }, [line1, titleText, messageText]);

  return (
    <div className="relative w-full h-full min-h-[100dvh] overflow-hidden select-none bg-[#faf7f2]">
      <img src={sc.image} alt={`Birthday portrait of ${config.general.name}`} className="absolute inset-0 w-full h-full object-cover object-[center_20%]" />
      <ScratchCanvas key={`${ready ? "fonts-ready" : "fonts-loading"}|${line1}|${titleText}|${messageText}`} draw={draw} brush={140} life={900} />
    </div>
  );
}

/* ----------------------------- section 7: mandala wall --------------------- */

function Mandala({ className, petals = 12, ring = 96 }: { className?: string; petals?: number; ring?: number }) {
  const a = Array.from({ length: petals }, (_, i) => (360 / petals) * i);
  const b = Array.from({ length: petals * 2 }, (_, i) => (360 / (petals * 2)) * i);
  return (
    <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth={1.3} className={className} aria-hidden="true">
      <circle r={ring} />
      <circle r={ring - 6} strokeDasharray="3 3" />
      <circle r={76} />
      <circle r={52} />
      <circle r={24} />
      <circle r={7} fill="currentColor" />
      {a.map((d) => (
        <path key={d} d="M0 -24 C 14 -40, 16 -64, 0 -76 C -16 -64, -14 -40, 0 -24" transform={`rotate(${d})`} />
      ))}
      {a.map((d) => (
        <path key={`i${d}`} d="M0 -8 C 8 -16, 8 -20, 0 -24 C -8 -20, -8 -16, 0 -8" transform={`rotate(${d + 360 / petals / 2})`} opacity={0.7} />
      ))}
      {b.map((d) => (
        <circle key={`b${d}`} cx={0} cy={-83} r={1.6} fill="currentColor" transform={`rotate(${d})`} />
      ))}
    </svg>
  );
}

function Flower({ className }: { className?: string }) {
  const a = Array.from({ length: 8 }, (_, i) => 45 * i);
  return (
    <svg viewBox="-80 -80 160 160" fill="none" stroke="currentColor" strokeWidth={1.3} className={className} aria-hidden="true">
      <circle r={76} strokeDasharray="4 3" />
      <circle r={68} />
      <circle r={48} />
      <circle r={20} />
      {a.map((d) => (
        <ellipse key={d} cx={0} cy={-34} rx={12} ry={20} transform={`rotate(${d})`} />
      ))}
      {a.map((d) => (
        <ellipse key={`s${d}`} cx={0} cy={-58} rx={6} ry={9} transform={`rotate(${d + 22.5})`} />
      ))}
      <circle r={6} fill="currentColor" />
    </svg>
  );
}

function Cake({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth={1.3} className={className} aria-hidden="true">
      <rect x="10" y="34" width="44" height="20" rx="3" />
      <path d="M10 42c6 6 8-4 14 0s8-4 14 0 8-4 16 0" />
      <rect x="18" y="24" width="28" height="10" rx="2" />
      <path d="M32 24v-8M24 24v-5M40 24v-5" />
      <path d="M32 10c-2 2-2 5 0 6 2-1 2-4 0-6zM24 14c-1.5 1.5-1.5 3.5 0 4.5 1.5-1 1.5-3 0-4.5zM40 14c-1.5 1.5-1.5 3.5 0 4.5 1.5-1 1.5-3 0-4.5z" fill="currentColor" />
    </svg>
  );
}

function Banner({ title, name, accent }: { title: string; name: string; accent: string }) {
  // a gently swaying cloth banner drawn on canvas with a simple verlet simulation
  const cv = useRef<HTMLCanvasElement>(null);
  const mouse = useRef({ x: -999, y: -999, vx: 0, vy: 0 });
  useEffect(() => {
    const c = cv.current!;
    const ctx = c.getContext("2d")!;
    const par = c.parentElement!;
    const COLS = 24, ROWS = 14;
    type P = { x: number; y: number; px: number; py: number; w: number };
    let pts: P[] = [];
    let cw = 0, ch = 0, bw = 0, bh = 0, ox = 0, oy = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const build = () => {
      const r = par.getBoundingClientRect();
      cw = r.width;
      ch = r.height;
      c.width = cw * dpr;
      c.height = ch * dpr;
      c.style.width = cw + "px";
      c.style.height = ch + "px";
      bw = Math.min(cw * 0.78, 560);
      bh = Math.min(ch * 0.5, 360);
      ox = (cw - bw) / 2;
      oy = ch * 0.18;
      pts = [];
      for (let j = 0; j < ROWS; j++)
        for (let i = 0; i < COLS; i++) {
          const x = ox + (bw * i) / (COLS - 1);
          const y = oy + (bh * j) / (ROWS - 1);
          pts.push({ x, y, px: x, py: y, w: j === 0 ? 0 : 1 });
        }
    };
    build();
    window.addEventListener("resize", build);
    const mv = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      mouse.current = { x, y, vx: x - mouse.current.x, vy: y - mouse.current.y };
    };
    c.addEventListener("pointermove", mv);
    let raf = 0;
    let t = 0;
    const step = () => {
      t += 0.016;
      const gx = Math.sin(t * 0.9) * 0.06;
      for (const p of pts) {
        if (!p.w) continue;
        const vx = (p.x - p.px) * 0.985 + gx;
        const vy = (p.y - p.py) * 0.985 + 0.35;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy;
        const dx = p.x - mouse.current.x, dy = p.y - mouse.current.y;
        const d = Math.hypot(dx, dy);
        if (d < 60) {
          p.x += mouse.current.vx * 0.12 * (1 - d / 60);
          p.y += mouse.current.vy * 0.12 * (1 - d / 60);
        }
      }
      const rx = bw / (COLS - 1), ry = bh / (ROWS - 1);
      for (let k = 0; k < 6; k++) {
        const cons = (a: P, b: P, rest: number) => {
          const dx = b.x - a.x, dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          const diff = (d - rest) / d;
          const tw = a.w + b.w;
          if (!tw) return;
          a.x += dx * diff * (a.w / tw);
          a.y += dy * diff * (a.w / tw);
          b.x -= dx * diff * (b.w / tw);
          b.y -= dy * diff * (b.w / tw);
        };
        for (let j = 0; j < ROWS; j++)
          for (let i = 0; i < COLS; i++) {
            const p = pts[j * COLS + i];
            if (i < COLS - 1) cons(p, pts[j * COLS + i + 1], rx);
            if (j < ROWS - 1) cons(p, pts[(j + 1) * COLS + i], ry);
          }
      }
      mouse.current.vx *= 0.8;
      mouse.current.vy *= 0.8;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      for (let j = 0; j < ROWS - 1; j++)
        for (let i = 0; i < COLS - 1; i++) {
          const a = pts[j * COLS + i], b = pts[j * COLS + i + 1], d = pts[(j + 1) * COLS + i], e = pts[(j + 1) * COLS + i + 1];
          const shade = 215 + Math.round(((a.y - d.y) + (b.x - a.x - rx)) * 2);
          const s = Math.max(180, Math.min(250, shade));
          ctx.fillStyle = `rgb(${s},${Math.round(s * 0.88)},${Math.round(s * 0.62)})`;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(e.x, e.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      const mid = pts[Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2)];
      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#3b2a14";
      ctx.font = `400 ${Math.max(28, Math.min(bw * 0.12, 64))}px 'Maglite', Georgia, serif`;
      ctx.fillText(title, 0, -6);
      ctx.fillStyle = accent;
      ctx.font = `${Math.max(24, Math.min(bw * 0.08, 40))}px 'Aesthetic Script', cursive`;
      ctx.fillText(name, 0, bh * 0.2);
      ctx.restore();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", build);
      c.removeEventListener("pointermove", mv);
    };
  }, []);
  return <canvas ref={cv} className="absolute inset-0 touch-none" />;
}

export function MandalaWall() {
  const { config } = useSite();
  const gold = "";
  const pos: [string, string, number][] = [];
  for (let r = 0; r < 7; r++) for (const c of [2, 10, 19, 30]) pos.push([`${2 + r * 14}%`, `${c}%`, r]);
  return (
    <div className="relative w-full h-full min-h-[100dvh] overflow-hidden select-none" style={{ backgroundColor: config.mandala.bg, color: config.theme.accent }}>
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden z-0">
        {pos.map(([top, left, r], i) => (
          <div key={i} className="absolute opacity-40" style={{ top, left }}>
            {i % 4 === 0 ? (
              <Mandala className={`w-[52px] sm:w-[78px] lg:w-[98px] ${gold} rotate-12`} petals={12} />
            ) : i % 4 === 1 ? (
              <Flower className={`w-[38px] sm:w-[50px] lg:w-[62px] ${gold}`} />
            ) : i % 4 === 2 ? (
              <Cake className={`w-[42px] sm:w-[54px] lg:w-[66px] ${gold}`} />
            ) : (
              <Mandala className={`w-[36px] sm:w-[48px] lg:w-[58px] ${gold} ${r % 2 ? "-rotate-6" : "rotate-8"}`} petals={8} ring={90} />
            )}
          </div>
        ))}
        {pos.map(([top, , r], i) => (
          <div key={`r${i}`} className="absolute opacity-40" style={{ top, right: `${[2, 10, 19, 30][i % 4]}%` }}>
            {(i + r) % 3 === 0 ? (
              <Mandala className={`w-[44px] sm:w-[62px] lg:w-[76px] ${gold} -rotate-6`} petals={10} />
            ) : (i + r) % 3 === 1 ? (
              <Flower className={`w-[36px] sm:w-[48px] lg:w-[58px] ${gold} rotate-12`} />
            ) : (
              <Cake className={`w-[40px] sm:w-[52px] lg:w-[64px] ${gold}`} />
            )}
          </div>
        ))}
      </div>
      <div className="relative z-10 w-full h-full">
        <Banner key={`${config.mandala.title}|${config.general.name}|${config.theme.accent}`} title={fill(config.mandala.title, config.general)} name={config.general.name} accent={config.theme.accent} />
      </div>
    </div>
  );
}
