# FNAF_World_ONLINE

Browser port of FNAF World (Clickteam Fusion HTML5 runtime).

**Play it:** https://origflyguy.github.io/FNAF_World_ONLINE/

## Running it

The game must be served over HTTP (opening `index.html` directly from disk won't work):

```bash
cd "path/to/this/folder"
python3 -m http.server 8000
```

Then open http://localhost:8000. Any static host (GitHub Pages, Netlify, etc.) also works: just upload the folder as is.

## Layout

- `index.html`, `main.js`: page and startup.
- `Runtime.js`: Clickteam HTML5 runtime (patched, see below).
- `resources/`: game data (`fnafw.cch`, `fnafw.cc1`) plus every image (`NNNN.png`) and sound (`NNNN.ogg` / `NNNN.mp3`) as plain files.
- `_original/` (local only, not in the repository): untouched copies of everything as it was before these fixes, including the 13 split zip parts.
- `.nojekyll`: tells GitHub Pages to serve the files as is.

## Fixes made to the original port

Loading and memory:
- No more 270 MB zip downloaded and unpacked in the browser before the game could start. Files are fetched directly, and images load per area as you enter it.
- Long music tracks (the 28 files listed in `main.js`) stream through `<audio>` instead of being decoded into about 1 GB of raw audio. Sound effects still preload, as the original did.
- Sound decoding runs in parallel. Before, sounds decoded one at a time, and a single failed decode hung loading forever.
- More files download in parallel (16 instead of 3), and failed downloads are retried instead of silently leaving a blank sprite.
- Images are bundled into 88 pack files of about 3 MB each (`resources/packs/`), grouped by the area that first uses them. Entering the overworld now takes 37 requests instead of 4,547, which matters on a host like GitHub Pages where each request has latency and rate limits. The loader hands each image to the engine as a normal image, so rendering is unchanged. If a pack fails to download, it falls back to the individual `NNNN.png` file, which is still included. Each pack is released from memory once all of its images are unpacked.

Rendering and timing:
- Add (glow) and XOR ink effects never reached the canvas: a minified property name (`c.yi`) stood in for `globalCompositeOperation`. Fixed.
- Removing the last clip region called a method that doesn't exist (`aC()`) and threw an error. It now uses save/restore.
- The frame loop now runs on `requestAnimationFrame` (vsync) at the game's own 60 ticks per second. On displays below 60 Hz it runs one extra tick per frame, but only when ticks are cheap. On slow machines (Chromebooks) it slows down instead of piling up extra work.
- The picture keeps the game's 800×480 shape with black bars instead of being stretched to fill the window. The export settings said "stretch", which distorted the image on any window that isn't 5:3.
- Objects and tiled backdrops that are entirely off screen are no longer drawn. The overworld was drawing about 1,100 images per frame, 900 of them off screen, which is a big cost for a Chromebook's graphics chip. What's on screen is pixel-for-pixel the same.

Freezes:
- A picture that failed to download froze the whole game the first time it had to be drawn: the browser throws an error when asked to draw a "broken" image, and that error stopped the frame loop. Fights often froze right as they started, because they bring a batch of new sprites on screen. An image that still fails after 5 tries is now replaced by a blank one of the same size. A music track that fails to load now counts as finished instead of playing forever.
- If the runtime ever hits an error mid-frame, the game keeps running and shows the error in a small red box (bottom left, click to hide) instead of freezing silently.
- Play from the GitHub Pages link above. jsDelivr refuses some of this repository's files ("Package size exceeded the configured limit of 50 MB"), so the game is missing pictures and sounds when loaded from there.

Input:
- Foxy.EXE couldn't be opened. The fake desktop (reached through Halloween Land's portal) launches the minigame when you double-click the icon, and it reads the clicks as "Player 1 Fire 1", like the Windows runtime, which treats the left mouse button as Fire 1. In this runtime that mapping was gated on a mangled property (`QB`) that is never set, so mouse buttons never counted as Fire buttons. It now checks the real mouse-used flags.
- A press and release that both happen within one game tick (16 ms) were invisible to the game, for example a trackpad tap-to-click or a very quick key tap. Releases are now held until the game has seen the press.

Visuals:
- The Perspective object (screen warp) was missing. This Clickteam extension gives the overworld its curved, globe-like look, and also distorts the 8-bit underground, Freddy in Space and Foxy.EXE screens. The HTML5 runtime had no implementation, so those screens rendered flat. It is now rebuilt in `Runtime.js` (`__FnafPersp`) from the extension's published source math (panorama, perspective, sine wave, sine offset, custom, custom offset) and uses each object's original settings from the game data. It is OFF by default because it is heavy on weak devices and players remember the overworld as flat. Add `?warp=1` to the URL to turn it on.

Saving:
- Save files (the Ini object, kept in `localStorage` as `fnafw1`, `fnafw2`, ...) were written about 10 frames after the game saved, so closing the tab right after saving could lose the save. Pending saves are now also written when the page is hidden or closed.

Other runtime fixes:
- The cache of rotated and scaled collision masks held only one entry (its size limit was another never-set property, `KB`), so masks were recomputed constantly. It now holds 16.
- Full-screen detection read a non-existent property (`document.jB`).
- The font bank checked a non-existent flag (`bB`) instead of the app's own flags (`Aa`).

Game data:
- Crying Child's party-select portrait (object "char", animation 45) referenced image 0: the HTML5 export dropped it. Image `resources/7684.png` was added to the image bank, and the animation now points to it.
  NOTE: this portrait is a reconstruction, cropped from Crying Child's own in-game battle sprite (`1652.png`). If you extract the real 70×70 portrait from the official game, replace `resources/7684.png` with it (same size).

## Mechanics audit

These checks found nothing that needed changing:
- **Every screen's event logic runs.** All 50 frames load without errors. Every condition, action and expression they use has a real implementation in the runtime, none is silently skipped, and no object type falls back to a do-nothing default. The only unsupported object was Perspective, which is purely visual (see above).
- **The math matches the Windows engine.** Integer division truncates. Operator precedence uses the same code-order rule. `Random()` is the same 16-bit generator (`seed = 31415*seed + 1`) and is seeded from the clock. The game runs at its native 60 ticks per second.
- **The battle formulas are the original game data, decoded and spot-checked live:**
  - Enemy max HP = `(10 + type² × 5) × difficulty`.
  - Enemy hit = `((type × 4 + Random(5)) × difficulty) / armor − chip bonuses`.
  - Boss HP and strength are set per boss (for example 300, 1000, 2000, 4000, 5000, 10000, 15000 or 20000, × difficulty).
  - Player attack power = `level × multiplier`, plus each attack's own bonus.
  - In a live Mechrab fight, max HP was 30, every enemy hit was 8–12 as the formula predicts, and Mic Toss hit for attack power + 10 + Random(5).
- Mendo's armor prices (250 / 1500 / 9000) come through unchanged.

Removed from the original port:
- `<base href>` that loaded all code and data from a third-party CDN (`cdn.jsdelivr.net/gh/genizy/fnaf@latest`) instead of these files.
- Obfuscated script that disabled `console` output and redirected to `marzlib.cc` when hosted on certain sites.
