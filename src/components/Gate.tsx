import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { cn } from "@/utils/cn";
import { fill, useSite, zonedDate } from "@/site";

const sizeCls = {
  sm: "w-10 min-w-10 h-14 text-3xl",
  md: "w-13 sm:w-15 min-w-13 sm:min-w-15 h-18 sm:h-22 text-4xl sm:text-5xl",
  lg: "w-14 sm:w-18 md:w-20 min-w-14 sm:min-w-18 md:min-w-20 h-20 sm:h-26 md:h-28 text-5xl sm:text-6xl md:text-7xl",
};
const heightCls = "h-20 sm:h-26 md:h-28";

const topCls =
  "absolute inset-x-0 top-0 h-1/2 overflow-hidden select-none rounded-t-xl border-t border-x border-[#8a6d40] bg-gradient-to-b from-[#2c1c11] via-[#1d120a] to-[#140c07] shadow-[inset_0_1px_0_rgba(243,230,207,0.22),inset_0_-2px_4px_rgba(0,0,0,0.5)]";
const botCls =
  "absolute inset-x-0 bottom-0 h-1/2 overflow-hidden select-none rounded-b-xl border-b border-x border-[#8a6d40] bg-gradient-to-b from-[#180f08] via-[#120a05] to-[#0b0603] shadow-[inset_0_2px_4px_rgba(255,255,255,0.06)]";

function Half({ position, children }: { position: "top" | "bottom"; children: ReactNode }) {
  return (
    <span
      className="absolute inset-x-0 w-full h-[200%] flex items-center justify-center font-bold select-none tracking-tight text-[#f7e8d0] antialiased leading-none"
      style={{
        top: position === "top" ? "0%" : "-100%",
        fontFamily: "'JetBrains Mono', 'Bebas Neue', monospace",
        textShadow: "0 2px 8px rgba(0,0,0,0.7), 0 0 16px rgba(240,168,60,0.18)",
      }}
    >
      {children}
    </span>
  );
}

const FlipDigit = memo(function FlipDigit({ digit }: { digit: string }) {
  const [cur, setCur] = useState(digit);
  const [prev, setPrev] = useState(digit);
  const [flipping, setFlipping] = useState(false);
  if (digit !== cur) {
    setPrev(cur);
    setCur(digit);
    setFlipping(true);
  }
  useEffect(() => {
    if (!flipping) return;
    const t = setTimeout(() => setFlipping(false), 600);
    return () => clearTimeout(t);
  }, [flipping]);
  return (
    <div
      className={cn(
        "relative select-none",
        sizeCls.lg,
        "rounded-xl shadow-[0_8px_25px_rgba(0,0,0,0.85)]"
      )}
      style={{ perspective: "1000px" }}
    >
      <div className={topCls}>
        <Half position="top">{cur}</Half>
      </div>
      <div className={botCls}>
        <Half position="bottom">{flipping ? prev : cur}</Half>
      </div>
      {flipping && (
        <div
          className={cn(topCls, "z-20 animate-card-flip-top pointer-events-none")}
          style={{ transformOrigin: "bottom center", backfaceVisibility: "hidden" }}
        >
          <Half position="top">{prev}</Half>
          <div className="absolute inset-0 bg-black pointer-events-none animate-flap-shade-top" />
        </div>
      )}
      {flipping && (
        <div
          className={cn(botCls, "z-10 animate-card-flip-bottom pointer-events-none")}
          style={{ transformOrigin: "top center", backfaceVisibility: "hidden" }}
          onAnimationEnd={(e) => {
            if (e.animationName === "flap-bottom-land") setFlipping(false);
          }}
        >
          <Half position="bottom">{cur}</Half>
          <div className="absolute inset-0 bg-black pointer-events-none animate-flap-shade-bottom" />
        </div>
      )}
      <div className="absolute top-1/2 left-0 w-full h-[2px] -translate-y-1/2 bg-black/95 shadow-[0_1px_0_rgba(255,255,255,0.08)] z-30 pointer-events-none" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3.5px] h-3 bg-[#0a0604] rounded-r z-40 pointer-events-none border-r border-[#8a6d40] shadow-md" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[3.5px] h-3 bg-[#0a0604] rounded-l z-40 pointer-events-none border-l border-[#8a6d40] shadow-md" />
    </div>
  );
});

function calc(target: Date) {
  const diff = Math.max(0, target.getTime() - Date.now()) || 0;
  return {
    days: Math.floor(diff / 864e5),
    hours: Math.floor((diff / 36e5) % 24),
    minutes: Math.floor((diff / 6e4) % 60),
    seconds: Math.floor((diff / 1e3) % 60),
  };
}

const colon = (
  <div className="flex flex-col items-center">
    <div className={cn("flex items-center justify-center", heightCls)}>
      <span className="font-mono font-bold text-xl sm:text-3xl md:text-4xl text-[#f0a83c] opacity-80 drop-shadow-[0_0_8px_rgba(240,168,60,0.55)] select-none">
        :
      </span>
    </div>
    <span className="text-[10px] sm:text-xs mt-2.5 invisible select-none font-mono">_</span>
  </div>
);

function Unit({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex space-x-1 sm:space-x-1.5">
        {value.split("").map((d, i) => (
          <FlipDigit key={i} digit={d} />
        ))}
      </div>
      <span className="text-[10px] sm:text-xs tracking-[0.25em] uppercase mt-2.5 font-mono font-semibold text-[#d4af6a]/90 select-none">
        {label}
      </span>
    </div>
  );
}

function FlipCountdown({ target }: { target: Date }) {
  const [t, setT] = useState(() => calc(target));
  useEffect(() => {
    const update = () => setT(calc(target));
    update();
    if (target.getTime() <= Date.now()) return;
    const id = setInterval(update, 250);
    return () => clearInterval(id);
  }, [target]);
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="relative flex justify-center items-start gap-1.5 sm:gap-3" aria-live="polite">
      <Unit value={p(t.days)} label="Days" />
      {colon}
      <Unit value={p(t.hours)} label="Hours" />
      {colon}
      <Unit value={p(t.minutes)} label="Mins" />
      {colon}
      <Unit value={p(t.seconds)} label="Secs" />
      <style>{`
        @keyframes flap-top-fall { 0% { transform: rotateX(0deg); } 100% { transform: rotateX(-90deg); } }
        @keyframes flap-bottom-land { 0% { transform: rotateX(90deg); } 100% { transform: rotateX(0deg); } }
        @keyframes flap-top-shade { 0% { opacity: 0; } 100% { opacity: 0.65; } }
        @keyframes flap-bottom-shade { 0% { opacity: 0.65; } 100% { opacity: 0; } }
        .animate-card-flip-top { transform-origin: bottom center !important; animation: flap-top-fall 0.28s cubic-bezier(0.35, 0, 0.65, 0.15) forwards !important; backface-visibility: hidden !important; will-change: transform; }
        .animate-card-flip-bottom { transform-origin: top center !important; animation: flap-bottom-land 0.28s cubic-bezier(0.15, 0.85, 0.35, 1) 0.26s both !important; backface-visibility: hidden !important; will-change: transform; }
        .animate-flap-shade-top { animation: flap-top-shade 0.28s cubic-bezier(0.35, 0, 0.65, 0.15) forwards !important; }
        .animate-flap-shade-bottom { animation: flap-bottom-shade 0.28s cubic-bezier(0.15, 0.85, 0.35, 1) 0.26s both !important; }
      `}</style>
    </div>
  );
}

export default function Gate({ children }: { children: ReactNode }) {
  const { config } = useSite();
  if (!config.gate.enabled) return <>{children}</>;
  return <GateInner>{children}</GateInner>;
}

function GateInner({ children }: { children: ReactNode }) {
  const { config, role } = useSite();
  const gc = config.gate;
  const TARGET = useMemo(() => zonedDate(gc.targetLocal, gc.tzOffset), [gc.targetLocal, gc.tzOffset]);
  const marqueeTitle = fill(gc.title, config.general);
  const marqueeSub = fill(gc.sub, config.general);
  const doorsText = fill(gc.doors, config.general);
  const [done, setDone] = useState(false);
  const [opened, setOpened] = useState(false);
  const countdownComplete = !(TARGET.getTime() > Date.now());
  // Visitors can only skip the curtain early when the admin allows it; the admin can always preview.
  const canOpen = role === "admin" || !gc.lockUntilTime || countdownComplete;
  const showPreviewButton = canOpen;
  const rootRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const triggered = useRef(false);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (done) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [done]);

  const open = useCallback(() => {
    if (triggered.current || !canOpen) return;
    triggered.current = true;
    const finish = () => {
      setOpened(true);
      requestAnimationFrame(() => {
        if (reduced.current) setDone(true);
        else
          gsap.to(rootRef.current, {
            opacity: 0,
            duration: 0.6,
            delay: 0.15,
            ease: "power2.out",
            onComplete: () => setDone(true),
          });
      });
    };
    const l = leftRef.current;
    const r = rightRef.current;
    if (!reduced.current && l && r) {
      gsap
        .timeline({ onComplete: finish })
        .to(contentRef.current, { opacity: 0, y: -18, duration: 0.45, ease: "power2.inOut" })
        .addLabel("open", "+=0.04")
        .fromTo(
          l,
          { xPercent: 0, rotation: 0, scaleX: 1, scaleY: 1, transformOrigin: "top right", filter: "brightness(180%)" },
          { xPercent: -100, rotation: 20, scaleX: 0, scaleY: 2, filter: "brightness(100%)", duration: 2.2, ease: "power2.inOut", force3D: true },
          "open"
        )
        .fromTo(
          r,
          { xPercent: 0, rotation: 0, scaleX: 1, scaleY: 1, transformOrigin: "top left", filter: "brightness(180%)" },
          { xPercent: 100, rotation: -20, scaleX: 0, scaleY: 2, filter: "brightness(100%)", duration: 2.2, ease: "power2.inOut", force3D: true },
          "open"
        )
        .to(overlayRef.current, { opacity: 0, duration: 0.8, ease: "power2.out" }, "open+=0.5");
    } else finish();
  }, [canOpen]);

  useEffect(() => {
    if (done) return;
    const onKey = (e: KeyboardEvent) => {
      // typing in the admin editor must not open the curtain
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.tagName === "BUTTON" || el.isContentEditable)) return;
      if (e.key === "Enter" || e.key === " ") open();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [done, open]);

  const curtainSide = (cls: string, ref: React.RefObject<HTMLDivElement | null>, wave: string) => (
    <div className={cls} ref={ref}>
      <div className={`curtain-wave ${wave}`}>
        <div className="curtain-texture" />
        <div className="curtain-velvet-color" />
        <div className="curtain-sheen" />
        <div className="curtain-floor-shadow" />
      </div>
    </div>
  );

  return (
    <>
      {children}
      {!done && (
        <div className="showtime-root" ref={rootRef} style={opened ? { pointerEvents: "none" } : undefined}>
          <div ref={overlayRef}>
            <div className="vignette" />
            <div className="spotlight" />
            <div className="grain" />
          </div>
          {showPreviewButton && (
            <button type="button" className="preview-btn" onClick={open} aria-label="Preview curtain reveal">
              <span>{gc.previewButton}</span>
            </button>
          )}
          <div className="lock" id="scene">
            <div id="curtain" aria-hidden="true">
              {curtainSide("left", leftRef, "curtain-wave-left")}
              {curtainSide("right", rightRef, "curtain-wave-right")}
            </div>
            <div className="screen">
              <div className="lock-content" ref={contentRef}>
                <div className="deco-crown" aria-hidden="true">
                  <span className="deco-bar" />
                  <span className="deco-gem">◆</span>
                  <span className="deco-bar" />
                </div>
                <h1 className="marquee-title">{marqueeTitle}</h1>
                <p className="marquee-sub">{marqueeSub}</p>
                <div className="flip-countdown-wrapper my-4 flex flex-col items-center w-full max-w-[100vw] overflow-visible">
                  <div className="transform scale-[0.66] xs:scale-[0.76] sm:scale-90 md:scale-100 origin-center transition-transform">
                    <FlipCountdown target={TARGET} />
                  </div>
                  <div className="hero-caption mt-1 sm:mt-2">
                    {countdownComplete ? gc.captionDone : gc.captionWaiting}
                  </div>
                  {showPreviewButton && (
                    <button type="button" className="curtain-preview-cta" onClick={open} aria-label="Open curtain preview">
                      <span>{gc.openButton}</span>
                    </button>
                  )}
                </div>
                <div className="perforation" aria-hidden="true" />
                <p className="lock-foot">{doorsText}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
