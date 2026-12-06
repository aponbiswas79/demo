import { useEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip";
import { fill, useSite } from "@/site";

const esc = (v: string) => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));

function createSpreadPage(title: string, imgSrc: string, text: string, pageNumber: number, label: string, accent: string) {
  const page = document.createElement("div");
  page.className = "page";
  page.dataset.density = "soft";
  page.style.cssText = "background:#f7f1e6;overflow:hidden;";

  const content = document.createElement("div");
  content.style.cssText = "position:relative;width:100%;height:100%;display:flex;flex-direction:column;padding:6%;box-sizing:border-box;color:#1c1815;";

  const labelEl = document.createElement("div");
  labelEl.textContent = `${label} · ${String(pageNumber).padStart(2, "0")}`;
  labelEl.style.cssText = `font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.25em;color:${accent};`;

  const heading = document.createElement("div");
  heading.textContent = title;
  heading.style.cssText = "font-family:'Playfair Display',serif;font-weight:800;font-size:clamp(16px,2.6vw,30px);line-height:1.05;margin:10px 0;";

  const imageFrame = document.createElement("div");
  imageFrame.style.cssText = "flex:1;min-height:0;border-radius:4px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.25);";
  const image = document.createElement("img");
  image.src = imgSrc;
  image.alt = title;
  image.draggable = false;
  image.loading = "lazy";
  image.style.cssText = "width:100%;height:100%;object-fit:cover;";
  image.onerror = () => {
    image.remove();
    imageFrame.textContent = "Photo unavailable";
    imageFrame.style.cssText += ";display:grid;place-items:center;color:#7b6855;font:14px Georgia,serif;";
  };
  imageFrame.appendChild(image);

  const caption = document.createElement("div");
  caption.textContent = text;
  caption.style.cssText = "font-family:'Caveat',cursive;font-size:clamp(14px,2vw,24px);margin-top:10px;color:#4a3b2a;";

  content.append(labelEl, heading, imageFrame, caption);
  page.appendChild(content);
  return page;
}

const coverHtml = (f: { coverImage: string; masthead: string; issue: string; subtitle: string; badge: string; code: string }, name: string) => `
<div class="page" data-density="hard" style="background:#0e0b09;overflow:hidden;">
  <div style="position:absolute;inset:0;"><img src="${esc(f.coverImage)}" style="width:100%;height:100%;object-fit:cover;object-position:center 20%;filter:contrast(102%) brightness(102%) saturate(102%);" draggable="false"/></div>
  <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),transparent 30%,transparent 55%,rgba(0,0,0,.65));"></div>
  <div style="position:absolute;top:4%;left:0;right:0;text-align:center;color:#fff;font-family:'Bodoni Moda',serif;font-weight:900;font-size:clamp(28px,6vw,64px);letter-spacing:.08em;">${esc(f.masthead)}</div>
  <div style="position:absolute;top:15%;left:0;right:0;text-align:center;color:#f5e7d5;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.3em;">${esc(f.issue)}</div>
  <div style="position:absolute;bottom:14%;left:6%;color:#fff;font-family:'Playfair Display',serif;">
    <div style="font-size:clamp(26px,5vw,56px);font-weight:900;line-height:1;">${esc(name.toUpperCase())}</div>
    <div style="font-style:italic;font-size:clamp(11px,1.6vw,18px);margin-top:4px;">${esc(f.subtitle)}</div>
    <div style="font-size:clamp(18px,3vw,34px);font-weight:800;margin-top:8px;color:#d4af37;">${esc(f.badge)}</div>
  </div>
  <div style="position:absolute;bottom:4.2%;right:6%;color:#f5e7d5;font-family:'JetBrains Mono',monospace;font-size:9px;letter-spacing:.2em;">${esc(f.code)}</div>
</div>`;

const backHtml = (title: string, sub: string) => `
<div class="page" data-density="hard" style="background:#14100d;display:flex;align-items:center;justify-content:center;">
  <div style="text-align:center;color:#d4af37;font-family:'Playfair Display',serif;"><div style="font-size:clamp(20px,3vw,34px);font-weight:800;">${esc(title)}</div><div style="font-family:'Caveat',cursive;font-size:clamp(16px,2.2vw,26px);color:#f5e7d5;margin-top:6px;">${esc(sub)}</div></div>
</div>`;

export default function Flipbook() {
  const { config } = useSite();
  const fb = config.flipbook;
  const g = config.general;
  const accent = config.theme.accent;
  const hostRef = useRef<HTMLDivElement>(null);
  const flip = useRef<any>(null);
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState(0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = "";
    const holder = document.createElement("div");
    host.appendChild(holder);
    const template = document.createElement("template");
    const cfg = { ...fb, subtitle: fill(fb.subtitle, g), code: fill(fb.code, g) };
    template.innerHTML = coverHtml(cfg, g.name) + backHtml(fb.backTitle, fb.backSub);
    const cover = template.content.firstElementChild;
    const back = template.content.lastElementChild;
    if (cover) holder.appendChild(cover);
    fb.spreads.forEach((spread, index) => {
      holder.appendChild(createSpreadPage(spread.title, spread.img, fill(spread.text, g), index + 1, g.name.toUpperCase(), accent));
    });
    if (back) holder.appendChild(back);
    const small = window.innerWidth < 768;
    const h = Math.min(window.innerHeight - 170, 640);
    const w = Math.round(h * 0.72);
    const pf = new PageFlip(holder, {
      width: w,
      height: h,
      size: "stretch",
      minWidth: 220,
      maxWidth: 560,
      minHeight: 300,
      maxHeight: 760,
      maxShadowOpacity: 0.5,
      showCover: true,
      mobileScrollSupport: false,
      usePortrait: small,
      flippingTime: 900,
    });
    pf.loadFromHTML(holder.querySelectorAll(".page") as unknown as HTMLElement[]);
    flip.current = pf;
    setCount(pf.getPageCount());
    pf.on("flip", (e: any) => setPage(e.data as number));
    return () => {
      try {
        pf.destroy();
      } catch {
        /* noop */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(fb), g.name, g.nickname, accent]);

  useEffect(() => {
    if (!auto) return;
    const id = setInterval(() => {
      const pf = flip.current;
      if (!pf) return;
      if (pf.getCurrentPageIndex() >= pf.getPageCount() - 2) pf.flip(0);
      else pf.flipNext();
    }, 2600);
    return () => clearInterval(id);
  }, [auto]);

  const btn =
    "px-3 sm:px-3.5 py-1.5 text-xs font-semibold tracking-wider uppercase rounded-full bg-[#9f773a]/25 hover:bg-[#9f773a]/40 active:scale-95 text-[#f5e7d5] border border-[#9f773a]/40 transition-all cursor-pointer shadow-sm touch-manipulation";

  return (
    <div className="relative w-full h-full min-h-[100dvh] overflow-hidden flex flex-col items-center justify-center bg-[radial-gradient(ellipse_at_center,#2a2019_0%,#0d0907_80%)]">
      <div className="absolute top-4 left-0 right-0 flex items-center justify-center gap-2 z-20">
        <button
          onClick={() => setAuto((a) => !a)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase backdrop-blur-md shadow-md transition-all cursor-pointer active:scale-95 ${
            auto
              ? "bg-[#d4af37] text-[#141210] font-bold border border-[#d4af37]"
              : "bg-[#1c1815]/80 hover:bg-[#1c1815] text-[#e8d5be] border border-[#9f773a]/40"
          }`}
        >
          <span>{auto ? "Pause" : "Auto Flip"}</span>
        </button>
      </div>
      <div className="flex items-center justify-center w-full" style={{ minHeight: 0 }}>
        <div ref={hostRef} className="drop-shadow-2xl" />
      </div>
      <div className="absolute bottom-5 left-0 right-0 flex items-center justify-center gap-2 z-20">
        <button className={btn} onClick={() => flip.current?.flipPrev()} style={{ opacity: page <= 0 ? 0.3 : 1 }}>
          ‹ Prev
        </button>
        <span className="text-[11px] text-[#d8c3a5] font-mono px-1">
          {Math.min(page + 1, count)} / {count}
        </span>
        <button className={btn} onClick={() => flip.current?.flipNext()} style={{ opacity: page >= count - 1 ? 0.3 : 1 }}>
          Next ›
        </button>
      </div>
    </div>
  );
}
