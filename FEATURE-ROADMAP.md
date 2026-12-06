# Birthday Website – Feature Implementation Notes

The following features have been added to the React experience while retaining its original eight sections and existing visual direction.

## Priority 1 – Reliability and visitor experience

- **Music player:** A selectable three-track local playlist with native audio seek/volume controls, play/pause, next/previous, and a friendly missing-file message. Audio does not autoplay. Add the supplied MP3 files to `public/sounds/` (see `public/sounds/README.txt`). The original `pipi-song.mp3` is still not included in the source archive.
- **Replay:** The replay control reloads the complete experience so the curtain and section animations start from their initial state.
- **Section navigation:** A fixed eight-section navigation indicator lets visitors jump back to any chapter.
- **Loading/error states:** The two HTML iframe sections show loading feedback and a retry fallback. Gallery and flipbook images have unavailable-image fallbacks.

## Priority 2 – Personalization

- **Birthday configuration:** Edit `src/birthdayConfig.ts` to change the birthday name, nickname, title, and main message used by the React experience, letter, and share card. Some copy in the two standalone static HTML pages remains authored directly in those files and may need manual editing.
- **Photo gallery:** Added a photo viewer with captions, previous/next controls, image indicators, and alt text, using the existing `/public/ref` photographs.
- **Memory timeline:** Added a visual timeline using the supplied photos. The archive does not contain verified dates or descriptions, so generic memory labels are used rather than invented dates.
- **Custom playlist:** The player supports three local tracks. Add licensed audio files with the names documented in `public/sounds/README.txt`.

## Priority 3 – Sharing and polish

- **Shareable birthday card:** Generate and download a locally-created SVG birthday card, or print it. No data is uploaded.
- **Reduced motion:** Added a reduced-motion setting for the React experience and same-origin embedded pages where accessible, and respects the browser's reduced-motion preference in the new controls. Some original third-party or embedded animations may still need individual review.
- **Accessibility:** Added dialog semantics, labels, keyboard focus styles, image alt text, native audio controls, and clearer button labels to the new tools. This is an improvement, not a complete WCAG audit of every original section.
- **Localization:** Added Bangla/English switching for the new tools and controls. The original authored story text and static HTML pages are not fully translated yet.

## Priority 4 – Optional advanced additions

- **Guestbook:** Implemented as a local-browser guestbook using `localStorage`. Wishes are not sent to a server and do not sync across devices. A public/shared guestbook needs a backend, validation, moderation, rate limiting, and secure storage.
- **Password-protected private link:** Not implemented. A real private link requires server-side authentication or hosting-level access control. A frontend-only password prompt is not secure and would be misleading.
- **Analytics:** Added optional, consent-based local visit counting stored only in the visitor's browser. No third-party analytics or server tracking is included.

## Run and verify

```bash
npm ci
npm run build
npm run dev
```

Dependency installation timed out in the build environment during this update, so a Vite production build and full TypeScript type-check could not be completed here. TypeScript/TSX syntax transpilation completed successfully. Run the commands above locally and review the terminal output before deploying.
