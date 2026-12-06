import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultConfig, type SiteConfig } from "@/defaultConfig";

export type Role = "visitor" | "admin";
type LoginText = Partial<SiteConfig["login"]>;

/* ------------------------------------------------------------- helpers */

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Deep-merge saved settings onto the defaults. Arrays are replaced whole; wrong types are ignored. */
export function mergeConfig<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (isObj(base)) {
    const out: Record<string, unknown> = {};
    const s = isObj(saved) ? saved : {};
    for (const key of Object.keys(base)) out[key] = mergeConfig((base as Record<string, unknown>)[key], s[key]);
    return out as T;
  }
  return (typeof saved === typeof base && saved !== undefined && saved !== null ? saved : base) as T;
}

/** Replace {name} / {nickname} (and {NAME} / {NICKNAME} in upper case). */
export function fill(text: string, g: { name: string; nickname: string }) {
  return String(text ?? "")
    .replace(/\{name\}/g, g.name)
    .replace(/\{nickname\}/g, g.nickname)
    .replace(/\{NAME\}/g, g.name.toUpperCase())
    .replace(/\{NICKNAME\}/g, g.nickname.toUpperCase());
}

/** "2026-11-11T00:00" + "+05:30" → Date */
export function zonedDate(local: string, offset: string) {
  const withSeconds = /T\d\d:\d\d$/.test(local) ? `${local}:00` : local;
  const d = new Date(`${withSeconds}${offset}`);
  return Number.isNaN(d.getTime()) ? new Date(NaN) : d;
}

const headers = { "Content-Type": "application/json", "X-Requested-With": "birthday-site" };

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", ...init, headers: { ...headers, ...(init?.headers || {}) } });
  } catch {
    throw new Error("Cannot reach the server. Start it with:  npm start  (or  npm run dev)");
  }
  const text = await res.text();
  let data: any = {};
  try { data = text ? JSON.parse(text) : {}; } catch { /* not JSON */ }
  if (!res.ok) {
    const err = new Error(data.error || (res.status === 404 ? "Server not found. Start it with:  npm start  (or  npm run dev)" : `Error ${res.status}`));
    (err as any).status = res.status;
    throw err;
  }
  return data as T;
}

export async function uploadFile(file: File): Promise<string> {
  const res = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
    method: "POST",
    credentials: "same-origin",
    headers: { "X-Requested-With": "birthday-site", "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);
  return data.url as string;
}

/* ------------------------------------------------------------- context */

type SiteCtx = {
  config: SiteConfig; // what is shown right now (admin sees unsaved edits live)
  role: Role | null;
  loading: boolean;
  loginText: LoginText;
  dirty: boolean;
  frameKey: number;
  update: (fn: (draft: SiteConfig) => void) => void;
  save: () => Promise<void>;
  discard: () => void;
  resetAll: () => Promise<void>;
  refreshFrames: () => void;
  login: (password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (target: Role, password: string) => Promise<void>;
};

const Ctx = createContext<SiteCtx | null>(null);

export function useSite() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useSite must be used inside <SiteProvider>");
  return c;
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState<SiteConfig>(defaultConfig);
  const [draft, setDraft] = useState<SiteConfig>(defaultConfig);
  const [loginText, setLoginText] = useState<LoginText>({});
  const [frameKey, setFrameKey] = useState(0);
  const dirtyRef = useRef(false);

  const loadConfig = useCallback(async () => {
    const { role: r, config } = await api<{ role: Role; config: unknown }>("/api/config");
    const merged = mergeConfig(defaultConfig, config);
    setSaved(merged);
    setDraft(merged);
    dirtyRef.current = false;
    setRole(r);
    setFrameKey(k => k + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pub = await api<{ login?: LoginText; pageTitle?: string }>("/api/public");
        if (alive) {
          setLoginText(pub.login || {});
          if (pub.pageTitle) document.title = pub.pageTitle;
        }
      } catch { /* login screen falls back to defaults */ }
      try {
        await loadConfig(); // works only when a valid session cookie exists
      } catch { /* not logged in yet */ }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, [loadConfig]);

  const config = draft;
  // The two embedded pages (birthday.html / last.html) read their settings from here.
  (window as any).__SITE__ = config;

  useEffect(() => {
    document.title = fill(config.general.pageTitle, config.general);
  }, [config.general]);

  const update = useCallback((fn: (d: SiteConfig) => void) => {
    setDraft(prev => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    dirtyRef.current = true;
  }, []);

  const dirty = useMemo(() => JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft]);

  const value: SiteCtx = {
    config,
    role,
    loading,
    loginText,
    dirty,
    frameKey,
    update,
    save: async () => {
      await api("/api/config", { method: "PUT", body: JSON.stringify(draft) });
      setSaved(draft);
      setFrameKey(k => k + 1);
    },
    discard: () => { setDraft(saved); setFrameKey(k => k + 1); },
    resetAll: async () => {
      await api("/api/config", { method: "DELETE" });
      setSaved(defaultConfig);
      setDraft(defaultConfig);
      setFrameKey(k => k + 1);
    },
    refreshFrames: () => setFrameKey(k => k + 1),
    login: async (password: string) => {
      await api<{ role: Role }>("/api/login", { method: "POST", body: JSON.stringify({ password }) });
      await loadConfig();
    },
    logout: async () => {
      try { await api("/api/logout", { method: "POST" }); } catch { /* ignore */ }
      setRole(null);
      setSaved(defaultConfig);
      setDraft(defaultConfig);
    },
    changePassword: async (target, password) => {
      await api("/api/password", { method: "POST", body: JSON.stringify({ target, password }) });
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
