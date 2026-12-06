# Birthday Website — admin-editable

Only the **admin** can change anything (photos, songs, text, dates and times, colours, which sections show).
**Visitors** only see what the admin saved.

## How it works

- `server.js` (no extra packages) checks the passwords **on the server**, stores everything the admin edits in
  `data/config.json`, stores uploaded photos/songs in `data/uploads/`, and serves the website.
- The website loads the saved settings after login. Visitors can only read them; the server refuses every save or
  upload that does not come from the admin.

## Run it on your computer (Windows PowerShell)

```powershell
npm.cmd ci
npm.cmd run dev        # starts the server (port 3000) and the website (http://localhost:5173)
```

Open the Vite address (usually http://localhost:5173).

## Run it for real (what visitors use)

```powershell
npm.cmd run build
npm.cmd start          # http://localhost:3000
```

Host it on any service that can run Node.js (Render, Railway, Fly.io, a VPS...). Static-only hosts
(GitHub Pages, plain Netlify) will **not** work, because the saved settings and passwords live on the server.
Keep the `data/` folder on a persistent disk (or set `DATA_DIR`) so edits and uploads survive restarts.
Use HTTPS when you publish.

## Logging in

| Role    | First password | What it can do                      |
|---------|----------------|-------------------------------------|
| Visitor | `pecha-love`   | Only view the website               |
| Admin   | `apon-admin`   | View + edit everything              |

The password box is the same for both: the server decides which one you typed.
**Change both right away** in the editor → *Passwords* (or set `ADMIN_PASSWORD` / `VISITOR_PASSWORD`
before the very first start). Passwords are stored hashed in `data/auth.json` — never commit that folder.

## Editing as admin

Log in with the admin password → press **✏️ Edit website** (bottom-left).

- Pick a tab (it scrolls to that part of the page), change any text, press **⬆ Upload** to replace a photo or
  song, add/remove/reorder items with ＋ ↑ ↓ ✕.
- Changes show **live for you only**. Press **💾 Save & publish** and every visitor sees them.
- **↻ Refresh preview** restarts the animated parts (the age counter and chat) so you can see edits there.
- Use `{name}` and `{nickname}` inside any text — they are replaced automatically.

What you can change: names, titles, message, letter, share card, colours · password-screen wording ·
curtain countdown (date, time, zone, wording, lock until the time) · birth date/time, ages, balloons, song and
player photos · welcome text and photo strip · butterfly notes and photo cards · every magazine page ·
all grid photos · scratch card · mandala banner · final chat (name, photo, every message, speed) ·
gallery/timeline memories · music playlist · which sections show and their order · both passwords.

## New feature sections (all editable)

Story timeline · voice message · open-when letters + time capsule (set an unlock time) · reasons-I-love-you jar ·
inside jokes · quiz · catch-the-hearts game · treasure hunt · sliding photo puzzle · star map ·
synced-lyrics song player · wish jar (her wishes are saved; you read them in the editor) · promises to sign ·
interactive gift box · birthday candles (blow into the mic or tap) · QR code (editor → Passwords tab).

They arrive with generic sample text. **Replace it with your own, or untick the ones you don't want in
"Show / order".** Items with an *Unlock time* stay sealed for her until then (you can always open them).

## Notes

- Upload types: JPG, PNG, WEBP, GIF photos and MP3, M4A, WAV, OGG songs (up to 40 MB).
- Uploaded files are only served to logged-in people. The original sample photos in `public/ref/` are plain
  static files (they were already public before).
- The guestbook and the visit counter are still stored per browser, on purpose.
- The two animated pages (`public/birthday.html`, `public/last.html`) read their settings from the website,
  so there is no need to edit those files any more.
