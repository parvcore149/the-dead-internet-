# The Dead Internet: Testing and Integration Guide

This guide matches the FINAL game: a text-answer puzzle (answer **EXIT** or **WAY OUT**), three files
(`creator.log`, `memory.dat`, `dont_open.txt`), then `RESTORE_ME.exe` with **OPEN FILE** / **QUARANTINE**.

## 1. Files (put all of them in ONE folder, the site root)
```
index.html      normal homepage (HTTP 200)
404.html        the haunted page (served by Netlify with HTTP 404)
style.css       look and feel
script.js       the whole game
TESTING_AND_INTEGRATION.md   this file (optional to deploy)
```
Do **NOT** add a `_redirects` file with `/* /index.html 200`, and do not add a catch-all redirect in `netlify.toml`.
Netlify automatically serves a root `404.html` for unknown URLs, with status 404, and keeps the URL in the address bar.

Paths start with `/` (`/style.css`, `/script.js`). On `/deep/lost/page` a relative `script.js` would look for
`/deep/lost/script.js`, which does not exist.

## 2. Contract between the files
| Piece | Who writes it | Notes |
|---|---|---|
| `#game-screen`, `#game-title`, `#progress-status`, `#terminal-output`, `#file-explorer`, `#interaction-area` | HTML provides, JS fills | All six are required. JS shows a red message if one is missing. |
| `#file-list` (`<ul>` inside `#file-explorer`) | HTML provides, JS fills | Created automatically if missing. Never add buttons by hand. |
| `#audio-toggle` | HTML provides, JS wires | Sound is OFF at load. Nothing plays until the visitor presses it. |
| `#return-home` | HTML | Always visible in the top bar. JS adds a second Return Home link at the end. |
| `.start-btn`, `.file-item`, `.puzzle-form`, `.choice-group`, `.btn-home`, `.btn-replay` | JS creates | CSS styles them. |

**JS to CSS hooks on `#game-screen`** (one naming scheme only):
| Hook | Meaning |
|---|---|
| `data-phase` | `error`, `intro`, `files`, `puzzle`, `corruption`, `last`, `ending` |
| `data-glitch` and class `glitch-0` ... `glitch-4` | 1/2/3 after each file read, 4 after the puzzle is solved |
| `.glitch-burst` | ~0.6 s jolt on story beats (file read, puzzle solved, choice made) |
| `.blackout` | ~1.6 s black screen once, before the final message |
| `.crt-off` (on `#file-explorer`) | explorer collapses at the ending |
| Line classes | `.line--system`, `.line--warn` (red), `.line--entity`, `.line--file`, `.line--user` |

Reduced motion: CSS removes all animation under `prefers-reduced-motion: reduce`; JS skips glitch bursts,
the blackout and random character corruption, and shortens dialogue pauses.

## 3. Run it locally (VS Code, Windows)
1. Install Node.js (LTS) from nodejs.org if you do not have it. Open a new terminal afterwards.
2. In VS Code: File > Open Folder > choose the project folder.
3. Terminal > New Terminal (PowerShell). Run: `npx serve .`
4. Open the URL it prints (usually `http://localhost:3000`). Try `/`, `/anything`, `/deep/lost/page`.
5. `serve` is only a preview. The VS Code "Live Server" extension shows its own plain 404 page instead of ours.
   Always trust the deployed Netlify site for the real status code checks.
6. Test shortcut: add `?debug=1` to a missing URL, then in the browser console run
   `DeadInternet.jumpTo('puzzle')`. Other targets: `'files'`, `'last'`, `'ending-open'`, `'ending-quarantine'`, `'error'`.

## 4. Deploy to Netlify
1. Make a free account at netlify.com.
2. Fastest way: open app.netlify.com/drop and drag the whole project folder into the box.
   (Or push to GitHub, choose "Add new site > Import an existing project", leave Build command empty and set Publish directory to `.`)
3. Wait for the green "Published" message and note your URL, like `https://YOUR-SITE.netlify.app`.
4. Do not add redirect rules. Re-run section 5 after every deploy.

## 5. Verify genuine HTTP 404 (PowerShell on Windows; replace YOUR-SITE)
Use `curl.exe` (with `.exe`), because plain `curl` in PowerShell is a different command.
```
curl.exe -I https://YOUR-SITE.netlify.app/
curl.exe -I https://YOUR-SITE.netlify.app/not-found
curl.exe -I https://YOUR-SITE.netlify.app/deep/lost/page
```
- First must say `HTTP/2 200`. The other two must say `HTTP/2 404`.
- There must be **no** `Location:` header (that would be a redirect).
- Also check in Chrome: DevTools (F12) > Network > reload `/deep/lost/page`: the first row (the document) shows Status 404,
  and `/style.css` and `/script.js` show 200.
- Chrome prints one grey line "Failed to load resource: 404" for the page itself. That is expected on a real 404 page.

## 6. Manual test checklist
- [ ] `/` shows the homepage; both links work.
- [ ] `/not-found` and `/deep/lost/page`: haunted page, address bar unchanged, the missing path is printed in the terminal.
- [ ] A weird URL such as `/a/%3Cb%3Ex%3C/b%3E` shows as plain text, never as bold or HTML.
- [ ] INITIALIZE RECOVERY starts the intro; the file explorer appears after the intro.
- [ ] All three files open; each makes the glitch level go up and the progress bar text change (`FILES ANALYZED: n/3`).
- [ ] After the third file the puzzle box appears. Wrong answers (`1999`, `page`, `door`, `escape`) give different hints; unlimited tries.
- [ ] `exit`, `the exit`, `way out` are accepted; the screen corrupts (level 4) and `RESTORE_ME.exe` appears.
- [ ] OPEN FILE and QUARANTINE give different dialogue, then the same final scene ("Connection 2 of 2: still active").
- [ ] Ending shows RETURN HOME and REPLAY; REPLAY resets everything; RETURN HOME loads `/`.
- [ ] Return Home in the top bar works at every stage.
- [ ] Keyboard only: Tab > Enter works from start to ending, focus outline always visible.
- [ ] Sound: silent at load; SOUND button toggles label and `aria-pressed`; pressing it again mutes.
- [ ] OS "reduce motion" ON: no shaking, flashing, blackout or moving text.
- [ ] 360 x 640 (DevTools device toolbar): no sideways scroll, buttons at least 44px tall.
- [ ] Console: no red errors (besides the one expected 404 line above); Network: no 404 for your own files.

## 7. What was tested while integrating
Tested in headless Chromium against a LOCAL server that imitates Netlify (known file = 200, unknown path = `404.html` with status 404):
homepage 200, top-level and nested missing URLs return 404 with the URL preserved, CSS/JS load from nested paths,
full playthrough to both endings (desktop reduced-motion, 360px mobile reduced-motion, desktop normal-motion), wrong-answer hints,
replay, Return Home, no duplicate IDs, no horizontal overflow at 360px, tap targets, keyboard start + file open, sound off until clicked,
and URL-injection text shown as plain text.

Final audit additions (same local setup): layouts at 10 screen sizes from 320x568 to 1920x1080 including landscape phones,
odd URL paths (broken `%` codes, 3000-character path, invisible/RTL characters), double-clicks on Start / files / final choice,
Return Home during the ending blackout, clean text for screen readers on corrupted lines, and the audio engine pausing when muted.
On short or very narrow screens (height up to 620px, width up to 340px) the page now scrolls instead of squashing the terminal.

NOT tested: the real Netlify deployment (run section 5 yourself), real audio output (no sound device), Safari/Firefox, real phones,
screen readers.

## 8. Common problems
- **Page shows but nothing happens:** open the Console. A red message about missing `#...` means an ID was renamed.
- **Unstyled page on nested URLs:** a link became relative (`style.css`). It must be `/style.css`.
- **404 URLs show status 200:** a catch-all redirect exists (`_redirects` or `netlify.toml`). Delete it.
- **Buttons grey and stuck:** an error happened mid-dialogue. Check the Console and reload.
