import { useEffect, useRef, type ReactNode } from "react";
import { fill, useSite } from "@/site";

const PATH =
  "M1 209.434C58.5872 255.935 387.926 325.938 482.583 209.434C600.905 63.8051 525.516 -43.2211 427.332 19.9613C329.149 83.1436 352.902 242.723 515.041 267.302C644.752 286.966 943.56 181.94 995 156.5";


function CurvedMarquee({
  children,
  repeat,
  height,
}: {
  children: ReactNode[];
  repeat: number;
  height: string;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const items = useRef<HTMLDivElement[]>([]);
  const progress = useRef(0);
  const speedFactor = useRef(1);
  const targetFactor = useRef(1);
  const dragging = useRef(false);
  const dragVel = useRef(0);
  const last = useRef({ x: 0, y: 0 });
  const visible = useRef(true);

  const total = children.length * repeat;

  useEffect(() => {
    const fit = () => {
      const o = outer.current;
      const i = inner.current;
      if (!o || !i) return;
      const s = o.clientWidth / 996;
      i.style.width = "996px";
      i.style.height = "330px";
      i.style.transform = `translate(0px, ${(o.clientHeight - 330 * s) / 2}px) scale(${s})`;
      i.style.transformOrigin = "top left";
    };
    fit();
    window.addEventListener("resize", fit);
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting));
    if (outer.current) io.observe(outer.current);
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = now - prev;
      prev = now;
      if (visible.current) {
        // spring-ish easing of the hover slowdown
        speedFactor.current += (targetFactor.current - speedFactor.current) * Math.min(1, dt / 120);
        if (dragging.current) {
          progress.current += dragVel.current;
          dragVel.current *= 0.9;
        } else {
          let step = 5 * (dt / 1000) * speedFactor.current;
          step += dragVel.current;
          dragVel.current = Math.abs(dragVel.current) > 0.01 ? dragVel.current * 0.98 : 0;
          progress.current += step;
        }
        items.current.forEach((el, idx) => {
          if (!el) return;
          const raw = progress.current + (100 * idx) / total;
          const pct = ((raw % 100) + 100) % 100;
          el.style.offsetDistance = `${pct}%`;
          el.style.zIndex = String(Math.floor(1 + (pct / 100) * 10));
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [total]);

  const flat: { child: ReactNode; key: string }[] = [];
  children.forEach((child, r) => {
    for (let s = 0; s < repeat; s++) flat.push({ child, key: `${r}-${s}` });
  });
  // order: item index = repeatIndex*children.length + childIndex
  const ordered = flat
    .map((f, i) => ({ ...f, order: (i % repeat) * children.length + Math.floor(i / repeat) }))
    .sort((a, b) => a.order - b.order);

  return (
    <div
      ref={outer}
      className="relative w-full h-full cursor-grab"
      style={{ height }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.style.cursor = "grabbing";
        dragging.current = true;
        last.current = { x: e.clientX, y: e.clientY };
        dragVel.current = 0;
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return;
        const dx = e.clientX - last.current.x;
        const dy = e.clientY - last.current.y;
        const d = Math.hypot(dx, dy);
        dragVel.current = (dx > 0 ? d : -d) * 0.08;
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        e.currentTarget.style.cursor = "grab";
      }}
      onPointerCancel={() => (dragging.current = false)}
    >
      <div ref={inner} className="relative" style={{ contain: "layout style" }}>
        <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 996 330" className="w-full h-full">
          <path d={PATH} stroke="none" fill="none" />
        </svg>
        {ordered.map(({ child, key, order }) => (
          <div
            key={key}
            ref={(el) => {
              if (el) items.current[order] = el;
            }}
            className="absolute top-0 left-0 cursor-grab"
            style={{
              offsetPath: `path('${PATH}')`,
              willChange: "offset-distance",
              backfaceVisibility: "hidden",
            }}
            onMouseEnter={() => (targetFactor.current = 0.05)}
            onMouseLeave={() => (targetFactor.current = 1)}
          >
            {child}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Hero() {
  const { config } = useSite();
  const h = config.hero;
  const th = config.theme;
  const IMAGES = h.images.length ? h.images : ["/ref/girl.jpg"];
  return (
    <section className="relative overflow-hidden flex min-h-[100dvh] h-[100dvh] w-full flex-col overflow-x-hidden" style={{ backgroundColor: th.heroBg }}>
      <div className="hero-mono flex items-center justify-between px-6 pt-4 xs:pt-5 sm:px-14 sm:pt-8 text-[11px] uppercase tracking-[0.25em] text-[#8A8A80] z-20 shrink-0">
        <span>{fill(h.topLabel, config.general)}</span>
      </div>
      <div className="px-6 pt-2 xs:pt-4 sm:px-14 sm:pt-16 z-20 relative flex flex-col flex-1 justify-between sm:justify-start pb-2 xs:pb-4 sm:pb-0">
        <h1 className="hero-display text-[11vw] xs:text-5xl sm:text-7xl lg:text-8xl leading-[0.92] sm:leading-[0.88] tracking-tight shrink-0" style={{ color: th.heroText }}>
          <span className="font-light">{h.word1}</span>
          <br />
          <span className="font-bold">{h.word2}</span>
          {h.showName && (<>
            <br />
            <span className="font-bold mt-0.5 sm:mt-1 mb-1 sm:mb-2" style={{ color: th.heroName }}>{config.general.name}</span>
          </>)}
        </h1>

        <div className="block sm:hidden my-auto w-full relative overflow-visible h-[220px] xs:h-[240px] pointer-events-auto scale-[1.22] origin-center rotate-[15deg]">
          <CurvedMarquee key={IMAGES.join("|")} repeat={1} height="100%">
            {IMAGES.map((src, i) => (
              <div
                key={i}
                className="h-[105px] w-[115px] overflow-hidden border border-[#14140F]/15 bg-[#14140F]/10 rounded-sm transition-transform duration-300 ease-out hover:scale-105 shadow-sm"
              >
                <img
                  src={src}
                  alt={`Memory ${i + 1}`}
                  draggable={false}
                  className="h-full w-full object-cover grayscale transition-[filter] duration-300 ease-out hover:grayscale-0"
                />
              </div>
            ))}
          </CurvedMarquee>
        </div>

        <div className="hidden sm:block sm:absolute sm:top-52 sm:bottom-auto sm:left-1/2 sm:w-screen sm:-rotate-10 sm:-translate-x-1/2 sm:z-10 pointer-events-auto sm:mx-0 overflow-visible h-[300px]">
          <CurvedMarquee key={IMAGES.join("|")} repeat={2} height="300px">
            {IMAGES.map((src, i) => (
              <div
                key={i}
                className="h-14 w-14 overflow-hidden border border-[#14140F]/15 bg-[#14140F]/5 rounded-sm transition-transform duration-300 ease-out hover:scale-105"
              >
                <img
                  src={src}
                  alt={`Memory ${i + 1}`}
                  draggable={false}
                  className="h-full w-full object-cover grayscale transition-[filter] duration-300 ease-out hover:grayscale-0"
                />
              </div>
            ))}
          </CurvedMarquee>
        </div>

        <div className="mt-1 xs:mt-3 sm:mt-6 shrink-0">
          <div className="h-px w-16 xs:w-20" style={{ backgroundColor: th.accent }} />
          <p className="hero-body mt-2 xs:mt-3 sm:mt-6 max-w-sm sm:max-w-sm text-[13px] xs:text-[14px] sm:text-base leading-[1.55] sm:leading-[1.65] text-[#2c2c26]">
            {fill(h.body, config.general)}
          </p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between px-6 pb-4 xs:pb-5 sm:px-14 sm:pb-8 z-20 shrink-0">
        <div className="h-px flex-1 bg-[#14140F]/10" />
        <span className="hero-mono px-4 text-[10px] uppercase tracking-[0.25em] text-[#8A8A80]">{h.footer}</span>
      </div>
    </section>
  );
}
