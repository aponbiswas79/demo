import { FormEvent, ReactNode, useState } from "react";
import { defaultConfig } from "@/defaultConfig";
import { fill, useSite } from "@/site";

// Passwords are checked by the server (server.js) — they are NOT stored in the website code any more.
// The admin can change both passwords from the editor (Access tab).
export default function LoginGate({ children }: { children: ReactNode }) {
  const { role, loading, loginText, config, login, logout } = useSite();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Before logging in we only know the login wording the server shares publicly.
  const t = { ...defaultConfig.login, ...loginText, ...(role ? config.login : {}) };
  const g = role ? config.general : defaultConfig.general;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(password);
    } catch (e: any) {
      setError(e?.status === 401 ? t.error : e?.message || t.error);
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <main className="love-login-page"><div className="love-login-hearts" aria-hidden="true">♡　♥　♡</div></main>;
  }

  if (!role) {
    return (
      <main className="love-login-page">
        <div className="love-login-hearts" aria-hidden="true">♡　♥　♡　✿　♡</div>
        <section className="love-login-card">
          <div className="love-login-flower" aria-hidden="true">{t.flower}</div>
          <p className="love-login-kicker">{t.kicker}</p>
          <h1>{t.heading1}<br /><span>{t.heading2}</span> {t.heading3}</h1>
          <p className="love-login-sub">{fill(t.sub, g)}</p>
          <form onSubmit={submit}>
            <label className="love-password-label" htmlFor="love-password">{t.label}</label>
            <div className="love-password-wrap">
              <span aria-hidden="true">🔒</span>
              <input
                id="love-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => { setPassword(e.target.value); setError(""); }}
                placeholder={t.placeholder}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="love-show-password"
                onClick={() => setShowPassword(v => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "🙈" : "👀"}
              </button>
            </div>
            {error && <p className="love-login-error" role="alert">{error}</p>}
            <button className="love-login-submit" type="submit" disabled={busy}>{t.button} <span>♡</span></button>
          </form>
          <p className="love-login-foot">{t.foot}</p>
        </section>
        <div className="love-login-bottom" aria-hidden="true">♡ &nbsp; {t.bottom} &nbsp; ♡</div>
      </main>
    );
  }

  return <>{children}<button type="button" className="love-logout" onClick={logout} title="Lock the website again">🔒 Lock</button></>;
}
