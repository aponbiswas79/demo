import type { ReactNode } from "react";
import Gate from "@/components/Gate";
import LoginGate from "@/components/LoginGate";
import Hero from "@/components/Hero";
import Section3 from "@/components/Section3";
import Flipbook from "@/components/Flipbook";
import { ZoomGrid, ScratchReveal, MandalaWall } from "@/components/Sections";
import ExperienceTools from "@/components/ExperienceTools";
import ExperienceFrame from "@/components/ExperienceFrame";
import AdminPanel from "@/components/AdminPanel";
import { Story, Voice, Letters, Jar, Jokes, Stars, Promises } from "@/components/extras/ExtrasA";
import { Quiz, Hearts, Hunt, Puzzle, Song, Wishes, Gift, Candles } from "@/components/extras/ExtrasB";
import { SiteProvider, useSite } from "@/site";
import { SECTION_KEYS, SECTION_LABELS, type SectionKey } from "@/defaultConfig";

const snap =
  "h-[100dvh] min-h-[100dvh] w-full snap-start snap-always shrink-0 overflow-hidden relative z-10";

const SECTIONS: Record<SectionKey, { snap: boolean; node: () => ReactNode }> = {
  reveal: { snap: true, node: () => <ExperienceFrame src="/birthday.html" title="Birthday Reveal" /> },
  hero: { snap: true, node: () => <Hero /> },
  notes: { snap: true, node: () => <Section3 /> },
  flipbook: { snap: true, node: () => <Flipbook /> },
  zoom: { snap: false, node: () => <ZoomGrid /> },
  scratch: { snap: true, node: () => <ScratchReveal /> },
  mandala: { snap: true, node: () => <MandalaWall /> },
  finale: { snap: true, node: () => <ExperienceFrame src="/last.html" title="Birthday Finale Message" /> },
  story: { snap: true, node: () => <Story /> },
  voice: { snap: true, node: () => <Voice /> },
  letters: { snap: true, node: () => <Letters /> },
  jar: { snap: true, node: () => <Jar /> },
  jokes: { snap: true, node: () => <Jokes /> },
  quiz: { snap: true, node: () => <Quiz /> },
  hearts: { snap: true, node: () => <Hearts /> },
  hunt: { snap: true, node: () => <Hunt /> },
  puzzle: { snap: true, node: () => <Puzzle /> },
  stars: { snap: true, node: () => <Stars /> },
  song: { snap: true, node: () => <Song /> },
  wishes: { snap: true, node: () => <Wishes /> },
  promises: { snap: true, node: () => <Promises /> },
  gift: { snap: true, node: () => <Gift /> },
  candles: { snap: true, node: () => <Candles /> },
};

function Experience() {
  const { config } = useSite();
  // order + visibility are chosen by the admin; unknown/missing keys are repaired here
  const ordered = [
    ...config.sectionOrder.filter((k): k is SectionKey => (SECTION_KEYS as readonly string[]).includes(k)),
    ...SECTION_KEYS.filter(k => !config.sectionOrder.includes(k)),
  ].filter((k, i, all) => all.indexOf(k) === i);
  const visible = ordered.filter(k => !config.sectionHidden.includes(k));

  return (
    <Gate>
      <div
        id="main-scroll-container"
        className="w-full max-w-[100vw] overflow-x-clip bg-zinc-50 dark:bg-black select-none"
      >
        {visible.map((key, i) => (
          <section
            key={key}
            id={`section-${i + 1}`}
            data-section={key}
            className={SECTIONS[key].snap ? snap : "w-full shrink-0 relative z-10 bg-black"}
          >
            {SECTIONS[key].node()}
          </section>
        ))}
      </div>
      <ExperienceTools sections={visible.map(k => SECTION_LABELS[k].replace(/ \(.*\)$/, ""))} />
      <AdminPanel />
    </Gate>
  );
}

export default function App() {
  return (
    <SiteProvider>
      <LoginGate>
        <Experience />
      </LoginGate>
    </SiteProvider>
  );
}
