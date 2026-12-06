import { useState } from "react";
import { useSite } from "@/site";

// The two embedded pages (birthday.html / last.html) read their settings from window.parent.__SITE__.
// They are re-created whenever the admin saves or presses "Refresh preview" (frameKey changes).
export default function ExperienceFrame({ src, title }: { src: string; title: string }) {
  const { frameKey } = useSite();
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return <div className="relative h-full w-full bg-zinc-950">
    {!loaded && !failed && <div className="absolute inset-0 z-10 grid place-items-center bg-zinc-950 text-center text-sm text-amber-100/80" role="status">Loading {title}…</div>}
    {failed ? <div className="absolute inset-0 grid place-items-center p-8 text-center text-amber-100"><div><p className="text-lg">This part could not be loaded.</p><button className="mt-4 rounded-full border border-amber-200/40 px-4 py-2" onClick={() => { setFailed(false); setLoaded(false); }}>Try again</button></div></div> : <iframe key={`${src}-${frameKey}`} src={src} title={title} className="h-full w-full border-none" allow="autoplay" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
  </div>;
}
