import { useEffect, useRef, useState, type ReactNode } from "react";
import { SECTION_KEYS, SECTION_LABELS, type SectionKey } from "@/defaultConfig";
import { api, uploadFile, useSite } from "@/site";

/* ------------------------------------------------------------------
   Admin editor. Only rendered for the admin (the server also refuses
   every save / upload that does not come from the admin session).
   Every field is bound to a path inside the site config, e.g. "hero.body".
------------------------------------------------------------------- */

function getPath(obj: any, path: string): any {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}
function setPath(obj: any, path: string, value: any) {
  const keys = path.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) o = o[k];
  o[keys[keys.length - 1]] = value;
}

function useEd() {
  const { config, update } = useSite();
  return {
    get: (p: string) => getPath(config, p),
    set: (p: string, v: any) => update(d => setPath(d, p, v)),
    mutate: (p: string, fn: (arr: any[]) => void) => update(d => fn(getPath(d, p))),
  };
}

type Kind = "text" | "area" | "image" | "audio" | "color" | "number" | "check" | "datetime";

function Upload({ accept, multiple, label, onDone }: { accept: string; multiple?: boolean; label: string; onDone: (urls: string[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <>
      <button type="button" className="adm-btn" disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? "Uploading…" : label}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        multiple={multiple}
        hidden
        onChange={async e => {
          const files: File[] = Array.from(e.target.files || []);
          e.target.value = "";
          if (!files.length) return;
          setBusy(true);
          setErr("");
          try {
            const urls: string[] = [];
            for (const f of files) urls.push(await uploadFile(f));
            onDone(urls);
          } catch (ex: any) {
            setErr(ex?.message || "Upload failed");
          } finally {
            setBusy(false);
          }
        }}
      />
      {err && <span className="adm-err">{err}</span>}
    </>
  );
}

function Field({ path, label, kind = "text", hint }: { path: string; label?: string; kind?: Kind; hint?: string }) {
  const { get, set } = useEd();
  const value = get(path);

  let control: ReactNode;
  if (kind === "area") {
    control = <textarea rows={3} value={value ?? ""} onChange={e => set(path, e.target.value)} />;
  } else if (kind === "color") {
    control = (
      <span className="adm-row">
        <input type="color" value={value || "#000000"} onChange={e => set(path, e.target.value)} />
        <input type="text" value={value ?? ""} onChange={e => set(path, e.target.value)} />
      </span>
    );
  } else if (kind === "number") {
    control = <input type="number" value={value ?? 0} onChange={e => set(path, Number(e.target.value))} />;
  } else if (kind === "check") {
    return (
      <label className="adm-check">
        <input type="checkbox" checked={!!value} onChange={e => set(path, e.target.checked)} /> {label}
        {hint && <small>{hint}</small>}
      </label>
    );
  } else if (kind === "datetime") {
    control = <input type="datetime-local" value={value ?? ""} onChange={e => set(path, e.target.value)} />;
  } else if (kind === "image") {
    control = (
      <div className="adm-img">
        {value ? <img src={value} alt="" /> : <div className="adm-noimg">no photo</div>}
        <div className="adm-img-side">
          <input type="text" value={value ?? ""} placeholder="photo link or upload →" onChange={e => set(path, e.target.value)} />
          <Upload accept="image/*" label="⬆ Upload photo" onDone={([u]) => set(path, u)} />
        </div>
      </div>
    );
  } else if (kind === "audio") {
    control = (
      <div>
        <input type="text" value={value ?? ""} placeholder="song link or upload →" onChange={e => set(path, e.target.value)} />
        {value && <audio controls src={value} preload="none" />}
        <Upload accept="audio/*,.mp3,.m4a,.wav,.ogg" label="⬆ Upload song" onDone={([u]) => set(path, u)} />
      </div>
    );
  } else {
    control = <input type="text" value={value ?? ""} onChange={e => set(path, e.target.value)} />;
  }

  return (
    <label className="adm-field">
      {label && <span className="adm-label">{label}</span>}
      {control}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function Card({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="adm-card">
      <div className="adm-card-head"><strong>{title}</strong><span>{actions}</span></div>
      {children}
    </div>
  );
}

function Move({ i, n, onMove, onRemove }: { i: number; n: number; onMove: (to: number) => void; onRemove: () => void }) {
  return (
    <>
      <button type="button" className="adm-mini" disabled={i === 0} onClick={() => onMove(i - 1)} title="Move up">↑</button>
      <button type="button" className="adm-mini" disabled={i === n - 1} onClick={() => onMove(i + 1)} title="Move down">↓</button>
      <button type="button" className="adm-mini adm-del" onClick={onRemove} title="Remove">✕</button>
    </>
  );
}

function swap(arr: any[], from: number, to: number) {
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x);
}

type FieldSpec = { key: string; label: string; kind?: Kind };

/** A list of objects (notes, polaroids, flipbook pages...). */
function List({ path, title, fields, blank, addLabel }: { path: string; title: string; fields: FieldSpec[]; blank: Record<string, any>; addLabel: string }) {
  const { get, mutate } = useEd();
  const items: any[] = get(path) || [];
  return (
    <div>
      {items.map((_, i) => (
        <Card key={i} title={`${title} ${i + 1}`} actions={<Move i={i} n={items.length} onMove={to => mutate(path, a => swap(a, i, to))} onRemove={() => mutate(path, a => a.splice(i, 1))} />}>
          {fields.map(f => <Field key={f.key} path={`${path}.${i}.${f.key}`} label={f.label} kind={f.kind} />)}
        </Card>
      ))}
      <button type="button" className="adm-btn adm-add" onClick={() => mutate(path, a => a.push(structuredClone(blank)))}>＋ {addLabel}</button>
    </div>
  );
}

/** A list of plain text lines (chat messages). */
function Strs({ path, label, addLabel }: { path: string; label: string; addLabel: string }) {
  const { get, mutate } = useEd();
  const items: string[] = get(path) || [];
  return (
    <div>
      {items.map((_, i) => (
        <Card key={i} title={`${label} ${i + 1}`} actions={<Move i={i} n={items.length} onMove={to => mutate(path, a => swap(a, i, to))} onRemove={() => mutate(path, a => a.splice(i, 1))} />}>
          <Field path={`${path}.${i}`} kind="area" />
        </Card>
      ))}
      <button type="button" className="adm-btn adm-add" onClick={() => mutate(path, a => a.push(""))}>＋ {addLabel}</button>
    </div>
  );
}

/** A list of photos — upload many at once. */
function Imgs({ path, addLabel = "Add photos" }: { path: string; addLabel?: string }) {
  const { get, mutate } = useEd();
  const items: string[] = get(path) || [];
  return (
    <div>
      <div className="adm-grid">
        {items.map((_, i) => (
          <div className="adm-thumb" key={i}>
            <Field path={`${path}.${i}`} kind="image" />
            <div className="adm-thumb-bar"><Move i={i} n={items.length} onMove={to => mutate(path, a => swap(a, i, to))} onRemove={() => mutate(path, a => a.splice(i, 1))} /></div>
          </div>
        ))}
      </div>
      <Upload accept="image/*" multiple label={`⬆ ${addLabel}`} onDone={urls => mutate(path, a => a.push(...urls))} />
    </div>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return <section className="adm-group">{title && <h4>{title}</h4>}{children}</section>;
}

/* ------------------------------------------------------------ tabs */

const TABS: { id: string; label: string; section?: SectionKey }[] = [
  { id: "general", label: "General" },
  { id: "login", label: "Login screen" },
  { id: "gate", label: "Curtain & countdown" },
  { id: "reveal", label: "1 · Reveal", section: "reveal" },
  { id: "hero", label: "2 · Welcome", section: "hero" },
  { id: "notes", label: "3 · Celebration", section: "notes" },
  { id: "flipbook", label: "4 · Flipbook", section: "flipbook" },
  { id: "zoom", label: "5 · Photo grid", section: "zoom" },
  { id: "scratch", label: "6 · Scratch", section: "scratch" },
  { id: "mandala", label: "7 · Mandala", section: "mandala" },
  { id: "finale", label: "8 · Final chat", section: "finale" },
  { id: "story", label: "Story", section: "story" },
  { id: "voice", label: "Voice", section: "voice" },
  { id: "letters", label: "Letters", section: "letters" },
  { id: "jar", label: "Reasons jar", section: "jar" },
  { id: "jokes", label: "Inside jokes", section: "jokes" },
  { id: "quiz", label: "Quiz", section: "quiz" },
  { id: "hearts", label: "Hearts game", section: "hearts" },
  { id: "hunt", label: "Treasure hunt", section: "hunt" },
  { id: "puzzle", label: "Puzzle", section: "puzzle" },
  { id: "stars", label: "Star map", section: "stars" },
  { id: "song", label: "Our song", section: "song" },
  { id: "wishes", label: "Wish jar", section: "wishes" },
  { id: "promises", label: "Promises", section: "promises" },
  { id: "gift", label: "Gift box", section: "gift" },
  { id: "candles", label: "Candles", section: "candles" },
  { id: "tools", label: "Gallery & music" },
  { id: "sections", label: "Show / order" },
  { id: "access", label: "Passwords" },
];

function SectionsTab() {
  const { get, set } = useEd();
  const order: string[] = [
    ...(get("sectionOrder") as string[]).filter(k => (SECTION_KEYS as readonly string[]).includes(k)),
    ...SECTION_KEYS.filter(k => !(get("sectionOrder") as string[]).includes(k)),
  ];
  const hidden: string[] = get("sectionHidden");
  const move = (i: number, to: number) => {
    const next = [...order];
    swap(next, i, to);
    set("sectionOrder", next);
  };
  return (
    <Group title="Which parts of the website visitors see, and in what order">
      {order.map((key, i) => (
        <div className="adm-card adm-sec" key={key}>
          <label className="adm-check">
            <input type="checkbox" checked={!hidden.includes(key)} onChange={e => set("sectionHidden", e.target.checked ? hidden.filter(h => h !== key) : [...hidden, key])} />
            {SECTION_LABELS[key as SectionKey]}
          </label>
          <span>
            <button type="button" className="adm-mini" disabled={i === 0} onClick={() => move(i, i - 1)}>↑</button>
            <button type="button" className="adm-mini" disabled={i === order.length - 1} onClick={() => move(i, i + 1)}>↓</button>
          </span>
        </div>
      ))}
    </Group>
  );
}

function WishesViewer() {
  const [wishes, setWishes] = useState<{ text: string; at: string }[] | null>(null);
  const [err, setErr] = useState("");
  const load = () => api<{ wishes: { text: string; at: string }[] }>("/api/wishes").then(r => setWishes(r.wishes)).catch(e => setErr(e?.message || "Could not load"));
  useEffect(() => { load(); }, []);
  return (
    <Group title="Wishes she sent (only you can see the dates)">
      {err && <span className="adm-err">{err}</span>}
      {wishes && wishes.length === 0 && <small>No wishes yet.</small>}
      {wishes && wishes.slice().reverse().map((w, i) => (
        <div className="adm-card" key={i}>
          <div>{w.text}</div>
          <small>{new Date(w.at).toLocaleString()}</small>
        </div>
      ))}
      <button type="button" className="adm-btn" onClick={load}>↻ Reload</button>
      {wishes && wishes.length > 0 && (
        <button type="button" className="adm-btn adm-danger" onClick={async () => { if (window.confirm("Delete all wishes?")) { await api("/api/wishes", { method: "DELETE" }); load(); } }}>Delete all</button>
      )}
    </Group>
  );
}

function AccessTab() {
  const { changePassword, resetAll, logout } = useSite();
  const [visitor, setVisitor] = useState("");
  const [admin, setAdmin] = useState("");
  const [msg, setMsg] = useState("");
  const run = async (target: "visitor" | "admin", pw: string, clear: () => void) => {
    setMsg("");
    try {
      await changePassword(target, pw);
      clear();
      setMsg(`${target === "admin" ? "Admin" : "Visitor"} password changed ✓`);
    } catch (e: any) {
      setMsg(e?.message || "Could not change the password");
    }
  };
  return (
    <>
      <Group title="Visitor password (the one you share with her)">
        <input type="text" value={visitor} placeholder="new visitor password" onChange={e => setVisitor(e.target.value)} />
        <button type="button" className="adm-btn" disabled={visitor.length < 4} onClick={() => run("visitor", visitor, () => setVisitor(""))}>Change visitor password</button>
      </Group>
      <Group title="Admin password (only you)">
        <input type="text" value={admin} placeholder="new admin password" onChange={e => setAdmin(e.target.value)} />
        <button type="button" className="adm-btn" disabled={admin.length < 4} onClick={() => run("admin", admin, () => setAdmin(""))}>Change admin password</button>
        <small>Changing the admin password logs out every other device. Passwords apply immediately — they do not need “Save”.</small>
      </Group>
      {msg && <p className="adm-note">{msg}</p>}
      <Group title="QR code for the website">
        <img
          alt="QR code"
          width={180}
          height={180}
          style={{ background: "#fff", padding: 8, borderRadius: 10 }}
          src={`https://api.qrserver.com/v1/create-qr-code/?size=360x360&data=${encodeURIComponent(window.location.origin)}`}
        />
        <small>Print it or hide it in a gift. It points to {window.location.origin} (she still needs the visitor password). The picture is made by the free qrserver.com service, which sees this address.</small>
      </Group>
      <Group title="Danger zone">
        <button
          type="button"
          className="adm-btn adm-danger"
          onClick={async () => {
            if (window.confirm("Reset EVERYTHING you customised back to the original text and photos? Uploaded files stay on the server.")) await resetAll();
          }}
        >
          Reset all content to the original
        </button>
        <button type="button" className="adm-btn" onClick={logout}>Log out</button>
      </Group>
    </>
  );
}

function TabBody({ id }: { id: string }) {
  switch (id) {
    case "general":
      return (
        <>
          <Group title="Names & main message">
            <Field path="general.name" label="Full name" hint="Shown big on the welcome page, the magazine and the banner." />
            <Field path="general.nickname" label="Nickname" hint="Use {nickname} and {name} inside any text and they are replaced automatically." />
            <Field path="general.title" label="Title" />
            <Field path="general.message" label="Main message" kind="area" />
            <Field path="general.pageTitle" label="Browser tab title" />
            <Field path="general.dateLabel" label="Date label" />
          </Group>
          <Group title="Secret letter & share card">
            <Field path="general.letterBody" label="Letter text" kind="area" />
            <Field path="general.letterSign" label="Letter signature" />
            <Field path="general.cardKicker" label="Share-card top line" />
            <Field path="general.cardFooter" label="Share-card bottom line" />
          </Group>
          <Group title="Colours">
            <Field path="theme.accent" label="Gold / accent colour" kind="color" />
            <Field path="theme.heroBg" label="Welcome page background" kind="color" />
            <Field path="theme.heroText" label="Welcome page text" kind="color" />
            <Field path="theme.heroName" label="Name colour" kind="color" />
          </Group>
        </>
      );
    case "login":
      return (
        <Group title="Password screen wording (visitors see this before logging in)">
          <Field path="login.flower" label="Top emoji" />
          <Field path="login.kicker" label="Small top line" />
          <Field path="login.heading1" label="Heading line 1" />
          <Field path="login.heading2" label="Heading line 2 (highlighted)" />
          <Field path="login.heading3" label="Heading emoji" />
          <Field path="login.sub" label="Sub text" />
          <Field path="login.label" label="Password label" />
          <Field path="login.placeholder" label="Password box hint" />
          <Field path="login.button" label="Button text" />
          <Field path="login.error" label="Wrong-password message" />
          <Field path="login.foot" label="Footer line" />
          <Field path="login.bottom" label="Very bottom line" />
        </Group>
      );
    case "gate":
      return (
        <>
          <Group title="Curtain countdown">
            <Field path="gate.enabled" kind="check" label="Show the curtain + countdown first" />
            <Field path="gate.targetLocal" kind="datetime" label="Countdown ends at (date & time)" />
            <Field path="gate.tzOffset" label="Time zone offset" hint="Example: +06:00 for Bangladesh, +05:30 for India." />
            <Field path="gate.lockUntilTime" kind="check" label="Visitors cannot open the curtain before that time" hint="The admin can always open it." />
          </Group>
          <Group title="Wording">
            <Field path="gate.title" label="Big title" />
            <Field path="gate.sub" label="Sub title" />
            <Field path="gate.doors" label="Bottom line" />
            <Field path="gate.captionWaiting" label="Caption while counting" />
            <Field path="gate.captionDone" label="Caption when finished" />
            <Field path="gate.openButton" label="Open button text" />
            <Field path="gate.previewButton" label="Corner button text" />
          </Group>
        </>
      );
    case "reveal":
      return (
        <>
          <Group title="Age counter & time">
            <Field path="reveal.birthLocal" kind="datetime" label="Birth date & time" hint="Used for the live “years · days · hh:mm:ss” readout." />
            <Field path="reveal.tzOffset" label="Time zone offset" hint="Example: +06:00" />
            <Field path="reveal.displayAge" kind="number" label="Age shown first" />
            <Field path="reveal.revealAge" kind="number" label="Age after pressing the number" />
            <Field path="reveal.introLabel" label="Text under the counting animation" />
          </Group>
          <Group title="Balloons & background">
            <Field path="reveal.balloonText" label="Balloon text" />
            <Field path="reveal.balloonEmoji" label="Balloon emojis" />
            <Field path="reveal.bgImage" kind="image" label="Background photo (appears on reveal)" />
          </Group>
          <Group title="Song & mini player">
            <Field path="reveal.song" kind="audio" label="Song" />
            <Field path="reveal.playerTitle" label="Song title" />
            <Field path="reveal.playerArtist" label="Subtitle" />
          </Group>
          <Group title="Photos that fade on the player cover">
            <Imgs path="reveal.playerPhotos" />
          </Group>
        </>
      );
    case "hero":
      return (
        <>
          <Group title="Text">
            <Field path="hero.topLabel" label="Small top line" />
            <Field path="hero.word1" label="Big word 1" />
            <Field path="hero.word2" label="Big word 2" />
            <Field path="hero.showName" kind="check" label="Show the name under the words" />
            <Field path="hero.body" kind="area" label="Paragraph" />
            <Field path="hero.footer" label="Bottom line" />
          </Group>
          <Group title="Photos in the curved strip">
            <Imgs path="hero.images" />
          </Group>
        </>
      );
    case "notes":
      return (
        <>
          <Group title="Butterfly love notes (tap a butterfly to read)">
            <List path="notes" title="Note" addLabel="Add a butterfly note" blank={{ text: "", accent: "#D98E7E" }} fields={[{ key: "text", label: "Message", kind: "area" }, { key: "accent", label: "Wing colour", kind: "color" }]} />
          </Group>
          <Group title="Draggable photo cards">
            <Field path="polaroidBg" kind="color" label="Table colour" />
            <List path="polaroids" title="Photo" addLabel="Add a photo card" blank={{ src: "", caption: "" }} fields={[{ key: "src", label: "Photo", kind: "image" }, { key: "caption", label: "Caption" }]} />
          </Group>
        </>
      );
    case "flipbook":
      return (
        <>
          <Group title="Magazine cover">
            <Field path="flipbook.coverImage" kind="image" label="Cover photo" />
            <Field path="flipbook.masthead" label="Magazine name" />
            <Field path="flipbook.issue" label="Issue line" />
            <Field path="flipbook.subtitle" label="Story line" hint="{NAME} becomes the name in capitals." />
            <Field path="flipbook.badge" label="Gold word" />
            <Field path="flipbook.code" label="Corner code" />
          </Group>
          <Group title="Pages">
            <List path="flipbook.spreads" title="Page" addLabel="Add a page" blank={{ title: "", img: "", text: "" }} fields={[{ key: "title", label: "Heading" }, { key: "img", label: "Photo", kind: "image" }, { key: "text", label: "Handwritten caption", kind: "area" }]} />
          </Group>
          <Group title="Back cover">
            <Field path="flipbook.backTitle" label="Title" />
            <Field path="flipbook.backSub" label="Sub text" />
          </Group>
        </>
      );
    case "zoom":
      return (
        <>
          <Group title="Left column"><Imgs path="zoom.col1" /></Group>
          <Group title="Middle column (zooms in first)"><Imgs path="zoom.col2" /></Group>
          <Group title="Right column"><Imgs path="zoom.col3" /></Group>
        </>
      );
    case "scratch":
      return (
        <Group title="Scratch-to-reveal">
          <Field path="scratch.image" kind="image" label="Hidden photo" />
          <Field path="scratch.line1" label="Small script line" />
          <Field path="scratch.title" label="Big title" />
          <Field path="scratch.message" kind="area" label="Message" />
        </Group>
      );
    case "mandala":
      return (
        <Group title="Waving banner">
          <Field path="mandala.title" label="Banner text" />
          <Field path="mandala.bg" kind="color" label="Background colour" />
          <small>The name under the text comes from General → Full name.</small>
        </Group>
      );
    case "finale":
      return (
        <>
          <Group title="Chat window">
            <Field path="finale.avatar" kind="image" label="Profile photo" />
            <Field path="finale.contactName" label="Contact name" />
            <Field path="finale.contactSub" label="Status line" />
            <Field path="finale.placeholder" label="Empty message box text" />
            <Field path="finale.dayLabel" label="Day label (before the time)" />
            <Field path="finale.readLabel" label="“Read” label" />
            <Field path="finale.reaction" label="Reaction emoji on the last message" />
            <Field path="finale.typingSpeed" kind="number" label="Typing speed (ms per letter — smaller is faster)" />
            <Field path="finale.footer" label="Footer text" />
            <Field path="finale.replayButton" label="Replay button text" />
            <Field path="finale.pageTitle" label="Page title" />
          </Group>
          <Group title="Messages (sent one by one)">
            <Strs path="finale.messages" label="Message" addLabel="Add a message" />
          </Group>
        </>
      );
    case "story":
      return (
        <>
          <Group title="Heading"><Field path="story.title" label="Title" /><Field path="story.sub" label="Sub title" /></Group>
          <Group title="Chapters (top to bottom)">
            <List path="story.items" title="Chapter" addLabel="Add a chapter" blank={{ date: "", title: "", text: "", image: "" }} fields={[{ key: "date", label: "Date / label" }, { key: "title", label: "Title" }, { key: "text", label: "Text", kind: "area" }, { key: "image", label: "Photo", kind: "image" }]} />
          </Group>
        </>
      );
    case "voice":
      return (
        <Group title="Voice message">
          <Field path="voice.title" label="Title" />
          <Field path="voice.note" label="Sub text" />
          <Field path="voice.audio" kind="audio" label="Your recording (upload an mp3 / m4a)" />
          <Field path="voice.image" kind="image" label="Photo" />
          <Field path="voice.unlockLocal" kind="datetime" label="Unlock time (empty = always open)" hint="Visitors see it sealed until then. You can always open it." />
          <Field path="voice.lockedText" label="Sealed text" />
        </Group>
      );
    case "letters":
      return (
        <>
          <Group title="Heading"><Field path="letters.title" label="Title" /><Field path="letters.sub" label="Sub text" /><Field path="letters.lockedText" label="Sealed label" /></Group>
          <Group title="Envelopes (set an unlock time to make a time capsule)">
            <List path="letters.items" title="Letter" addLabel="Add a letter" blank={{ label: "", text: "", unlockLocal: "" }} fields={[{ key: "label", label: "Envelope label" }, { key: "text", label: "Letter", kind: "area" }, { key: "unlockLocal", label: "Unlock time (optional)", kind: "datetime" }]} />
          </Group>
        </>
      );
    case "jar":
      return (
        <>
          <Group title="Heading"><Field path="jar.title" label="Title" /><Field path="jar.sub" label="Sub text" /><Field path="jar.emptyText" label="When all reasons are shown" kind="area" /></Group>
          <Group title="Reasons"><Strs path="jar.reasons" label="Reason" addLabel="Add a reason" /></Group>
        </>
      );
    case "jokes":
      return (
        <>
          <Group title="Heading"><Field path="jokes.title" label="Title" /><Field path="jokes.sub" label="Sub text" /></Group>
          <Group title="Jokes">
            <List path="jokes.items" title="Joke" addLabel="Add an inside joke" blank={{ title: "", text: "", image: "" }} fields={[{ key: "title", label: "Title" }, { key: "text", label: "The story", kind: "area" }, { key: "image", label: "Photo / screenshot", kind: "image" }]} />
          </Group>
        </>
      );
    case "quiz":
      return (
        <>
          <Group title="Wording">
            <Field path="quiz.title" label="Title" /><Field path="quiz.sub" label="Sub text" />
            <Field path="quiz.resultHigh" label="Result: 80% or more" kind="area" />
            <Field path="quiz.resultMid" label="Result: 50–79%" kind="area" />
            <Field path="quiz.resultLow" label="Result: under 50%" kind="area" />
            <Field path="quiz.nextButton" label="Next button" /><Field path="quiz.retryButton" label="Try again button" />
          </Group>
          <Group title="Questions (answer = 1 to 4)">
            <List path="quiz.questions" title="Question" addLabel="Add a question" blank={{ q: "", a: "", b: "", c: "", d: "", answer: 1, note: "" }} fields={[{ key: "q", label: "Question" }, { key: "a", label: "Option 1" }, { key: "b", label: "Option 2" }, { key: "c", label: "Option 3" }, { key: "d", label: "Option 4" }, { key: "answer", label: "Correct option number (1-4)", kind: "number" }, { key: "note", label: "Sweet note after answering (optional)", kind: "area" }]} />
          </Group>
        </>
      );
    case "hearts":
      return (
        <>
          <Group title="Game">
            <Field path="hearts.title" label="Title" />
            <Field path="hearts.sub" label="Sub text" hint="{goal} becomes the number below." />
            <Field path="hearts.goal" kind="number" label="Hearts to catch" />
            <Field path="hearts.speed" kind="number" label="Speed (1 = normal, 2 = faster)" />
            <Field path="hearts.startButton" label="Start button" />
            <Field path="hearts.win" label="Message when she wins" kind="area" />
          </Group>
          <Group title="Falling emojis"><Strs path="hearts.emojis" label="Emoji" addLabel="Add an emoji" /></Group>
        </>
      );
    case "hunt":
      return (
        <>
          <Group title="Wording">
            <Field path="hunt.title" label="Title" /><Field path="hunt.sub" label="Sub text" />
            <Field path="hunt.placeholder" label="Answer box hint" /><Field path="hunt.checkButton" label="Check button" /><Field path="hunt.wrong" label="Wrong answer text" />
          </Group>
          <Group title="Clues (answers are not case sensitive)">
            <List path="hunt.clues" title="Clue" addLabel="Add a clue" blank={{ clue: "", answer: "", reward: "" }} fields={[{ key: "clue", label: "Clue", kind: "area" }, { key: "answer", label: "Answer" }, { key: "reward", label: "Message when correct" }]} />
          </Group>
          <Group title="The final surprise">
            <Field path="hunt.finalTitle" label="Title" /><Field path="hunt.finalText" label="Text (where is the surprise?)" kind="area" /><Field path="hunt.finalImage" kind="image" label="Photo" />
          </Group>
        </>
      );
    case "puzzle":
      return (
        <Group title="Photo puzzle">
          <Field path="puzzle.title" label="Title" /><Field path="puzzle.sub" label="Sub text" />
          <Field path="puzzle.image" kind="image" label="Photo" />
          <Field path="puzzle.size" kind="number" label="Grid size (2 to 5)" />
          <Field path="puzzle.win" label="Message when solved" /><Field path="puzzle.shuffleButton" label="Shuffle button" />
        </Group>
      );
    case "stars":
      return (
        <Group title="Star map">
          <Field path="stars.title" label="Title" /><Field path="stars.sub" label="Sub text" />
          <Field path="stars.image" kind="image" label="Star-map picture (make one online for your date, then upload)" />
          <Field path="stars.date" label="Date text" /><Field path="stars.caption" label="Caption" kind="area" />
        </Group>
      );
    case "song":
      return (
        <>
          <Group title="Player">
            <Field path="song.title" label="Title" /><Field path="song.artist" label="Sub text" />
            <Field path="song.audio" kind="audio" label="Song file" />
          </Group>
          <Group title="Photos that change while it plays"><Imgs path="song.photos" /></Group>
          <Group title="Lyrics (t = the second where the line starts)">
            <List path="song.lines" title="Line" addLabel="Add a lyric line" blank={{ t: 0, text: "" }} fields={[{ key: "t", label: "Starts at (seconds)", kind: "number" }, { key: "text", label: "Lyric", kind: "area" }]} />
          </Group>
        </>
      );
    case "wishes":
      return (
        <>
          <Group title="Wording">
            <Field path="wishes.title" label="Title" /><Field path="wishes.sub" label="Sub text" /><Field path="wishes.placeholder" label="Box hint" /><Field path="wishes.button" label="Button" /><Field path="wishes.thanks" label="Thank-you text" />
          </Group>
          <WishesViewer />
        </>
      );
    case "promises":
      return (
        <>
          <Group title="Wording">
            <Field path="promises.title" label="Title" /><Field path="promises.sub" label="Sub text" /><Field path="promises.from" label="Signature (your name)" /><Field path="promises.signButton" label="Sign button" /><Field path="promises.signedText" label="Text after signing" />
          </Group>
          <Group title="Promises"><Strs path="promises.items" label="Promise" addLabel="Add a promise" /></Group>
        </>
      );
    case "gift":
      return (
        <>
          <Group title="Wording"><Field path="gift.title" label="Title" /><Field path="gift.sub" label="Sub text" /></Group>
          <Group title="Layers (one per tap)">
            <List path="gift.layers" title="Layer" addLabel="Add a layer" blank={{ text: "" }} fields={[{ key: "text", label: "Hint", kind: "area" }]} />
          </Group>
          <Group title="The real gift">
            <Field path="gift.finalTitle" label="Title" /><Field path="gift.finalText" label="Text" kind="area" /><Field path="gift.finalImage" kind="image" label="Photo" />
          </Group>
        </>
      );
    case "candles":
      return (
        <Group title="Birthday candles">
          <Field path="candles.title" label="Title" /><Field path="candles.sub" label="Sub text" />
          <Field path="candles.count" kind="number" label="Number of candles (0 = her age from the reveal section)" />
          <Field path="candles.blowButton" label="Blow button" /><Field path="candles.micButton" label="Microphone button" /><Field path="candles.win" label="Message when all are out" />
        </Group>
      );
    case "tools":
      return (
        <>
          <Group title="Gallery & timeline photos (side buttons)">
            <List path="memories" title="Memory" addLabel="Add a memory" blank={{ image: "", title: "", caption: "" }} fields={[{ key: "image", label: "Photo", kind: "image" }, { key: "title", label: "Title" }, { key: "caption", label: "Caption", kind: "area" }]} />
          </Group>
          <Group title="Music player playlist (side button ♫)">
            <List path="playlist" title="Song" addLabel="Add a song" blank={{ title: "", src: "" }} fields={[{ key: "title", label: "Song name" }, { key: "src", label: "Song file", kind: "audio" }]} />
          </Group>
        </>
      );
    case "sections":
      return <SectionsTab />;
    default:
      return <AccessTab />;
  }
}

/* ----------------------------------------------------------- shell */

export default function AdminPanel() {
  const { role, dirty, save, discard, refreshFrames } = useSite();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("general");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (role !== "admin") return null;

  const pick = (id: string, section?: SectionKey) => {
    setTab(id);
    if (section) document.querySelector(`[data-section="${section}"]`)?.scrollIntoView({ behavior: "smooth" });
  };

  const doSave = async () => {
    setSaving(true);
    setStatus("");
    try {
      await save();
      setStatus("Saved ✓ Everyone now sees this.");
    } catch (e: any) {
      setStatus(e?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <style>{ADMIN_CSS}</style>
      {!open && (
        <button type="button" className="adm-fab" onClick={() => setOpen(true)}>
          ✏️ Edit website{dirty ? " •" : ""}
        </button>
      )}
      {open && (
        <aside className="adm-panel" aria-label="Website editor">
          <header>
            <div>
              <strong>✏️ Website editor</strong>
              <small>{dirty ? "Unsaved changes (only you see them)" : "Everything is saved"}</small>
            </div>
            <button type="button" className="adm-mini" onClick={() => setOpen(false)} aria-label="Close editor">✕</button>
          </header>
          <div className="adm-actions">
            <button type="button" className="adm-btn adm-primary" disabled={!dirty || saving} onClick={doSave}>{saving ? "Saving…" : "💾 Save & publish"}</button>
            <button type="button" className="adm-btn" disabled={!dirty} onClick={() => { discard(); setStatus("Changes discarded"); }}>Undo</button>
            <button type="button" className="adm-btn" onClick={refreshFrames} title="Reload the animated parts to see changes">↻ Refresh preview</button>
          </div>
          {status && <p className="adm-note">{status}</p>}
          <nav className="adm-tabs">
            {TABS.map(t => (
              <button type="button" key={t.id} className={t.id === tab ? "on" : ""} onClick={() => pick(t.id, t.section)}>{t.label}</button>
            ))}
          </nav>
          <div className="adm-body">
            <TabBody id={tab} />
          </div>
        </aside>
      )}
    </>
  );
}

const ADMIN_CSS = `
.adm-fab{position:fixed;left:14px;bottom:14px;z-index:3000;border:0;border-radius:999px;padding:12px 18px;background:#1d1a24;color:#fff;font:700 14px system-ui,Arial,sans-serif;box-shadow:0 8px 28px #0006;cursor:pointer}
.adm-panel{position:fixed;top:0;right:0;bottom:0;width:min(470px,100vw);z-index:3100;display:flex;flex-direction:column;background:#17141d;color:#ece8f3;font:14px/1.4 system-ui,Arial,sans-serif;box-shadow:-10px 0 40px #0008;user-select:text}
.adm-panel *{box-sizing:border-box}
.adm-panel header{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-bottom:1px solid #ffffff1a}
.adm-panel header small{display:block;color:#b9b2c7;font-size:12px}
.adm-actions{display:flex;gap:8px;flex-wrap:wrap;padding:10px 14px}
.adm-note{margin:0 14px 8px;padding:8px 10px;border-radius:8px;background:#2a2536;font-size:13px}
.adm-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px;border-bottom:1px solid #ffffff1a;max-height:170px;overflow:auto}
.adm-tabs button{border:1px solid #ffffff26;border-radius:999px;padding:5px 10px;background:transparent;color:#d7d1e3;font-size:12px;cursor:pointer}
.adm-tabs button.on{background:#e8b8cc;color:#2a1520;border-color:#e8b8cc;font-weight:700}
.adm-body{flex:1;overflow:auto;padding:14px 14px 80px}
.adm-group{margin-bottom:18px}
.adm-group h4{margin:0 0 8px;font-size:13px;letter-spacing:.03em;color:#f0c6d6}
.adm-field{display:block;margin-bottom:10px}
.adm-label{display:block;margin-bottom:4px;color:#cfc8dc;font-size:12px}
.adm-field small,.adm-check small,.adm-group>small{display:block;margin-top:3px;color:#9d96ab;font-size:11.5px}
.adm-panel input[type=text],.adm-panel input[type=number],.adm-panel input[type=datetime-local],.adm-panel textarea{width:100%;padding:8px 10px;border:1px solid #ffffff26;border-radius:8px;background:#0f0d14;color:#fff;font:inherit}
.adm-panel textarea{resize:vertical}
.adm-panel input[type=color]{width:42px;height:34px;padding:0;border:0;background:none;flex:none}
.adm-row{display:flex;gap:8px;align-items:center}
.adm-check{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.adm-check input{width:18px;height:18px}
.adm-btn{border:1px solid #ffffff30;border-radius:9px;padding:8px 12px;background:#2a2536;color:#fff;font:600 13px system-ui,Arial,sans-serif;cursor:pointer}
.adm-btn:disabled{opacity:.45;cursor:default}
.adm-primary{background:#e8b8cc;color:#2a1520;border-color:#e8b8cc}
.adm-danger{background:#5a2030;border-color:#8a3048}
.adm-add{width:100%;margin-top:4px;border-style:dashed}
.adm-mini{border:1px solid #ffffff30;border-radius:7px;width:28px;height:28px;margin-left:4px;background:#2a2536;color:#fff;cursor:pointer}
.adm-mini:disabled{opacity:.3}
.adm-del{background:#5a2030}
.adm-card{border:1px solid #ffffff1c;border-radius:12px;padding:10px;margin-bottom:10px;background:#1e1a27}
.adm-card-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.adm-sec{display:flex;justify-content:space-between;align-items:center}
.adm-sec .adm-check{margin:0}
.adm-img{display:flex;gap:10px;align-items:flex-start}
.adm-img img,.adm-noimg{width:74px;height:74px;flex:none;border-radius:8px;object-fit:cover;background:#0f0d14}
.adm-noimg{display:grid;place-items:center;font-size:11px;color:#8d869b}
.adm-img-side{flex:1;display:grid;gap:6px;min-width:0}
.adm-grid{display:grid;grid-template-columns:1fr;gap:10px;margin-bottom:8px}
.adm-thumb{border:1px solid #ffffff1c;border-radius:12px;padding:8px;background:#1e1a27}
.adm-thumb-bar{display:flex;justify-content:flex-end;margin-top:6px}
.adm-err{display:block;color:#ff9aa8;font-size:12px;margin-top:4px}
.adm-panel audio{width:100%;margin:6px 0;height:34px}
@media (max-width:520px){.adm-panel{width:100vw}}
`;
