import { useEffect, useRef, useState } from "react";
import { fill, useSite } from "@/site";

type Panel = "music" | "gallery" | "timeline" | "letter" | "guestbook" | "share" | "privacy" | null;
type Wish = { name: string; message: string; createdAt: string };
const translations = {
  en: { tools: "Birthday tools", music: "Music", gallery: "Gallery", timeline: "Timeline", letter: "Secret letter", wishes: "Guestbook", share: "Share card", start: "Start over", language: "বাংলা", reduced: "Reduced motion", name: "Your name", message: "Your wish", send: "Save wish", close: "Close", previous: "Previous", next: "Next", missing: "This audio file is not included yet. Add the MP3 to the public/sounds folder using the filename shown in the playlist.", local: "Saved only in this browser on this device.", download: "Download birthday card", print: "Print card", noWishes: "No wishes yet. Be the first to leave one!", section: "Go to a section" },
  bn: { tools: "জন্মদিনের টুলস", music: "গান", gallery: "ছবির গ্যালারি", timeline: "স্মৃতির টাইমলাইন", letter: "গোপন চিঠি", wishes: "শুভেচ্ছা বই", share: "শেয়ার কার্ড", start: "আবার শুরু", language: "English", reduced: "কম অ্যানিমেশন", name: "তোমার নাম", message: "তোমার শুভেচ্ছা", send: "শুভেচ্ছা সংরক্ষণ", close: "বন্ধ", previous: "আগেরটি", next: "পরেরটি", missing: "এই অডিও ফাইলটি এখনো যোগ করা হয়নি। প্লেলিস্টে দেখানো নামে public/sounds ফোল্ডারে MP3 রাখো।", local: "শুধু এই ডিভাইসের ব্রাউজারে সংরক্ষিত হবে।", download: "জন্মদিনের কার্ড ডাউনলোড", print: "কার্ড প্রিন্ট", noWishes: "এখনো কোনো শুভেচ্ছা নেই। প্রথম শুভেচ্ছাটি লিখে দাও!", section: "সেকশনে যাও" },
};

export default function ExperienceTools({ sections }: { sections: string[] }) {
  const { config } = useSite();
  const memories = config.memories.length ? config.memories : [{ image: "", title: "", caption: "" }];
  const playlist = config.playlist.length ? config.playlist : [{ title: "No songs yet", src: "" }];
  const birthdayConfig = {
    ...config.general,
    title: fill(config.general.title, config.general),
    message: fill(config.general.message, config.general),
  };
  const [panel, setPanel] = useState<Panel>(null);
  const [lang, setLang] = useState<"en" | "bn">("en");
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [section, setSection] = useState(0);
  const [track, setTrack] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [photo, setPhoto] = useState(0);
  const [wishName, setWishName] = useState("");
  const [wishMessage, setWishMessage] = useState("");
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);
  const [visits, setVisits] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const t = translations[lang];
  const currentMemory = memories[photo % memories.length];
  const panelTitle = panel ? ({ music: t.music, gallery: t.gallery, timeline: t.timeline, letter: t.letter, guestbook: t.wishes, share: t.share, privacy: "Privacy & settings" }[panel]) : "";

  useEffect(() => {
    try {
      const storedWishes: unknown = JSON.parse(localStorage.getItem("birthday-wishes-v1") || "[]");
      setWishes(Array.isArray(storedWishes) ? storedWishes.filter((item): item is Wish => Boolean(item && typeof item.name === "string" && typeof item.message === "string" && typeof item.createdAt === "string")) : []);
      const consent = localStorage.getItem("birthday-analytics-consent") === "yes";
      setAnalyticsConsent(consent);
      const storedVisits = Number(localStorage.getItem("birthday-local-visits") || "0");
      if (consent) { setVisits(storedVisits + 1); localStorage.setItem("birthday-local-visits", String(storedVisits + 1)); }
      else setVisits(storedVisits);
    } catch { /* Storage may be disabled; the experience still works. */ }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("birthday-reduced-motion", reduced);
    const applyToFrames = () => {
      document.querySelectorAll("iframe").forEach((frame) => {
        try {
          const doc = frame.contentDocument;
          if (!doc) return;
          let style = doc.getElementById("birthday-reduced-motion-style") as HTMLStyleElement | null;
          if (!style) { style = doc.createElement("style"); style.id = "birthday-reduced-motion-style"; doc.head?.appendChild(style); }
          style.textContent = reduced ? "*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}" : "";
        } catch { /* Cross-origin frames are intentionally left untouched. */ }
      });
    };
    window.addEventListener("load", applyToFrames);
    const id = window.setTimeout(applyToFrames, 500);
    return () => { document.documentElement.classList.remove("birthday-reduced-motion"); window.removeEventListener("load", applyToFrames); window.clearTimeout(id); };
  }, [reduced]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.src = playlist[track % playlist.length].src;
    audio.load();
    setPlaying(false);
    setAudioError(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track, playlist[track % playlist.length].src]);

  const jumpTo = (index: number) => {
    setSection(index);
    document.getElementById(`section-${index + 1}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  const replay = () => {
    if (audioRef.current) audioRef.current.pause();
    window.location.reload();
  };

  const playAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try { await audio.play(); setPlaying(true); setAudioError(false); }
    catch { setPlaying(false); setAudioError(true); }
  };

  const saveWish = () => {
    const name = wishName.trim().slice(0, 40);
    const message = wishMessage.trim().slice(0, 300);
    if (!name || !message) return;
    const next = [{ name, message, createdAt: new Date().toISOString() }, ...wishes].slice(0, 50);
    setWishes(next);
    try { localStorage.setItem("birthday-wishes-v1", JSON.stringify(next)); } catch { /* Keep in memory for this visit. */ }
    setWishName(""); setWishMessage("");
  };

  const downloadCard = () => {
    const title = birthdayConfig.title.replace(/[<>&"']/g, "");
    const message = birthdayConfig.message.replace(/[<>&"']/g, "");
    const kicker = birthdayConfig.cardKicker.replace(/[<>&"']/g, "");
    const footer = birthdayConfig.cardFooter.replace(/[<>&"']/g, "");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs><linearGradient id="g"><stop stop-color="#21152c"/><stop offset="1" stop-color="#08070d"/></linearGradient></defs><rect width="1200" height="630" fill="url(#g)"/><circle cx="1000" cy="90" r="220" fill="#e8a75a" opacity=".12"/><text x="600" y="220" text-anchor="middle" fill="#f5c98d" font-size="34" font-family="Georgia">${kicker}</text><text x="600" y="315" text-anchor="middle" fill="#fff5e8" font-size="64" font-family="Georgia">${title}</text><foreignObject x="150" y="365" width="900" height="150"><div xmlns="http://www.w3.org/1999/xhtml" style="color:#eadfce;text-align:center;font:26px Georgia;line-height:1.5">${message}</div></foreignObject><text x="600" y="575" text-anchor="middle" fill="#f5c98d" font-size="24" font-family="Georgia">${footer}</text></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const a = document.createElement("a"); a.href = url; a.download = "birthday-card.svg"; a.click(); URL.revokeObjectURL(url);
  };

  const enableAnalytics = (enabled: boolean) => {
    setAnalyticsConsent(enabled);
    try {
      localStorage.setItem("birthday-analytics-consent", enabled ? "yes" : "no");
      if (enabled) { const next = visits + 1; setVisits(next); localStorage.setItem("birthday-local-visits", String(next)); }
    } catch { /* Consent preference remains in component state. */ }
  };

  useEffect(() => {
    const update = () => {
      const nodes = sections.map((_, i) => document.getElementById(`section-${i + 1}`));
      const y = window.scrollY + window.innerHeight * 0.35;
      let active = 0;
      nodes.forEach((node, i) => { if (node && node.offsetTop <= y) active = i; });
      setSection(active);
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.join("|")]);

  return <>
    <div className="birthday-tools" aria-label={t.tools}>
      <button onClick={() => setPanel("music")} title={t.music} aria-label={t.music}>♫</button>
      <button onClick={() => setPanel("gallery")} title={t.gallery} aria-label={t.gallery}>▧</button>
      <button onClick={() => setPanel("timeline")} title={t.timeline} aria-label={t.timeline}>⌁</button>
      <button onClick={() => setPanel("letter")} title={t.letter} aria-label={t.letter}>✉</button>
      <button onClick={() => setPanel("guestbook")} title={t.wishes} aria-label={t.wishes}>♡</button>
      <button onClick={() => setPanel("share")} title={t.share} aria-label={t.share}>↗</button>
      <button onClick={() => setPanel("privacy")} title="Settings" aria-label="Settings">⚙</button>
      <button onClick={() => setLang(lang === "en" ? "bn" : "en")} title={t.language} aria-label={t.language}>文</button>
      <button onClick={replay} title={t.start} aria-label={t.start}>↻</button>
    </div>
    <nav className="birthday-section-nav" aria-label="Section navigation">
      {sections.map((name, i) => <button key={name} aria-label={`${t.section}: ${name}`} aria-current={section === i ? "step" : undefined} onClick={() => jumpTo(i)} title={name}>{i + 1}</button>)}
    </nav>

    {panel && <div className="birthday-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setPanel(null); }}>
      <section className="birthday-modal" role="dialog" aria-modal="true" aria-labelledby="birthday-modal-title">
        <header><div><p className="birthday-eyebrow">A LITTLE SOMETHING FOR YOU</p><h2 id="birthday-modal-title">{panelTitle}</h2></div><button className="birthday-close" onClick={() => setPanel(null)} aria-label={t.close}>×</button></header>
        {panel === "music" && <div className="birthday-panel-content">
          <p className="birthday-muted">Choose a song. Audio starts only when you press play.</p>
          <audio controls src={playlist[track % playlist.length].src} ref={audioRef} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setAudioError(true); setPlaying(false); }} onEnded={() => setTrack((track + 1) % playlist.length)} />
          <div className="birthday-track"><span className="birthday-note">♫</span><div><strong>{playlist[track % playlist.length].title}</strong><small>{playlist[track % playlist.length].src}</small></div></div>
          {audioError && <p className="birthday-alert">{t.missing}</p>}
          <div className="birthday-actions"><button onClick={() => setTrack((track + playlist.length - 1) % playlist.length)}>{t.previous}</button><button className="primary" onClick={() => playing ? (audioRef.current?.pause(), setPlaying(false)) : playAudio()}>{playing ? "Pause" : "Play"}</button><button onClick={() => setTrack((track + 1) % playlist.length)}>{t.next}</button></div>
          <div className="birthday-playlist">{playlist.map((item, i) => <button key={item.src} className={track === i ? "selected" : ""} onClick={() => setTrack(i)}>{i + 1}. {item.title}</button>)}</div>
        </div>}
        {panel === "gallery" && <div className="birthday-panel-content">
          <div className="birthday-photo-wrap">{!imageFailed ? <img src={currentMemory.image} alt={currentMemory.title} onError={() => setImageFailed(true)} onLoad={() => setImageFailed(false)} /> : <div className="birthday-photo-fallback">Photo could not be loaded</div>}<button className="photo-prev" onClick={() => { setPhoto((photo + memories.length - 1) % memories.length); setImageFailed(false); }} aria-label={t.previous}>‹</button><button className="photo-next" onClick={() => { setPhoto((photo + 1) % memories.length); setImageFailed(false); }} aria-label={t.next}>›</button></div>
          <h3>{currentMemory.title}</h3><p className="birthday-muted">{currentMemory.caption}</p><div className="birthday-dots">{memories.map((m, i) => <button key={m.image} aria-label={`Show photo ${i + 1}`} aria-current={photo === i} onClick={() => { setPhoto(i); setImageFailed(false); }} />)}</div>
        </div>}
        {panel === "timeline" && <div className="birthday-panel-content birthday-timeline">{memories.slice(0, 6).map((m, i) => <article key={m.image}><img src={m.image} alt={m.title} loading="lazy"/><div><small>MEMORY {String(i + 1).padStart(2, "0")}</small><h3>{m.title}</h3><p>{m.caption}</p></div></article>)}</div>}
        {panel === "letter" && <div className="birthday-panel-content birthday-letter"><div className="letter-stamp">♥</div><p>To {birthdayConfig.nickname},</p><h3>{birthdayConfig.title}</h3><p>{birthdayConfig.message}</p><p>{fill(birthdayConfig.letterBody, config.general)}</p><p className="letter-sign">{birthdayConfig.letterSign}</p></div>}
        {panel === "guestbook" && <div className="birthday-panel-content"><p className="birthday-muted">Leave a kind birthday wish. {t.local}</p><label>{t.name}<input value={wishName} maxLength={40} onChange={e => setWishName(e.target.value)} placeholder="Your name" /></label><label>{t.message}<textarea value={wishMessage} maxLength={300} onChange={e => setWishMessage(e.target.value)} placeholder="Write something lovely..." /></label><button className="primary full" disabled={!wishName.trim() || !wishMessage.trim()} onClick={saveWish}>{t.send}</button><div className="birthday-wishes">{wishes.length ? wishes.map((w, i) => <article key={`${w.createdAt}-${i}`}><strong>{w.name}</strong><p>{w.message}</p><small>{new Date(w.createdAt).toLocaleDateString()}</small></article>) : <p className="birthday-muted">{t.noWishes}</p>}</div></div>}
        {panel === "share" && <div className="birthday-panel-content"><div className="birthday-share-card"><small>{birthdayConfig.cardKicker}</small><h3>{birthdayConfig.title}</h3><p>{birthdayConfig.message}</p><span>{birthdayConfig.cardFooter}</span></div><button className="primary full" onClick={downloadCard}>{t.download}</button><button className="full" onClick={() => window.print()}>{t.print}</button><p className="birthday-muted">The card is generated on your device; no personal data is uploaded.</p></div>}
        {panel === "privacy" && <div className="birthday-panel-content"><label className="birthday-switch"><input type="checkbox" checked={reduced} onChange={e => setReduced(e.target.checked)} /> {t.reduced}</label><p className="birthday-muted">This setting reduces motion in the added birthday tools. The original animations also respect your device's reduced-motion preference where supported.</p><div className="birthday-divider"/><h3>Optional local visit counter</h3><p className="birthday-muted">No data is sent to a server. If enabled, a simple count is stored in this browser only.</p><label className="birthday-switch"><input type="checkbox" checked={analyticsConsent} onChange={e => enableAnalytics(e.target.checked)} /> I consent to local-only visit counting</label>{analyticsConsent && <p className="birthday-muted">Visits recorded on this browser: {visits}</p>}<div className="birthday-divider"/><h3>Private access</h3><p className="birthday-muted">This website is protected by a password that is checked on the server.</p></div>}
        <footer><button onClick={() => setPanel(null)}>{t.close}</button>{panel !== "share" && <button onClick={() => setPanel("share")}>{t.share} ↗</button>}</footer>
      </section>
    </div>}
  </>;
}
