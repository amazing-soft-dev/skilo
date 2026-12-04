# Edge cases

Read when one of these situations comes up.

- **No browser and no Playwright, or the app won't run:** code-only review; every visual finding Inferred; list what couldn't be checked; offer to review screenshots.
- **Several audiences with conflicting needs** (e.g. gamers and parents): judge each page by the audience it serves; on shared pages, flag where one audience is blocked.
- **Audience unknown and site generic:** ask once; otherwise use the general consumer lens and say so.
- **Mixed styling systems:** write each fix in the system that file already uses; flag the mix only if it causes visible inconsistency.
- **No-code or hosted builders without source** (Wix, Squarespace, Webflow without export): rendered review only; fixes as builder settings; no `.gitignore` step.
- **Class-based dark mode** (e.g. `next-themes`, a `.dark` class): run capture with `--dark-class dark` (or the project's class), or toggle the site's theme switch in a browser tool.
- **Font swap or hydration flash:** capture after fonts load, but note any visible flash on first load.
- **Scroll-reveal and entrance animations:** content waits at opacity 0 until scrolled into view (or hides again when scrolled away, or is driven by `animation-timeline: view()`). Always measure after `settle.js`; its `forced` list says what it had to reveal. Never report such space as empty without seeing it in a settled screenshot. JS animation libraries start from near-zero opacity (0.001) and a hidden or background tab pauses their frames, so "hidden" means opacity under 0.05; fade-in wrappers can hold only an image (no text) and still count.
- **Sticky and fixed chrome:** a zero-height sticky `<header>` wrapping the real bar, a sticky header that starts below a utility bar (not at the top at scroll 0), floating headers inset from the top, fixed bottom action bars on phones and cookie banners all eat the first screen; `space.js` measures `headerBottom` and `bottomBar` and treats only top-stuck sticky elements as chrome. Sticky elements further down (sticky columns, scroll-stacking cards) are content.
- **Classic scrollbars (Windows):** full-width sections end ~15px before `innerWidth`; scripts use `clientWidth`. Compare widths with `clientWidth` in hand checks too. Phones and tablets use overlay scrollbars: a desktop scrollbar inside a narrow iframe or window steals ~15px and adds wrapping, inflating phone heights (`batch.js` hides it below 1024px; in hand checks use the browser's mobile emulation).
- **Missing `<meta name="viewport">`:** phones render a ~980px layout and shrink it; every phone measurement is then meaningless until it's fixed (Blocker, `responsive`).
- **Browser-tool time limits:** a javascript call that runs longer than ~45s is abandoned by the tool but keeps running in the page; use `__sdr.start()` + `__sdr.status()` (never re-run a batch while one is running). A hidden browser pane runs timers slower and may report a 0×0 viewport: resize the tab first.
- **Lost in-page results:** navigating the measuring tab (or an "open URL" call that reuses it) erases `__sdrAll` and stops a running batch. Copy each pass's extract into `findings/` as you go (the ledger only remembers what was checked, not the numbers), keep screenshots in another tab, and re-run only the lost captures.
- **Device disconnects mid-run:** the ledger keeps what was done; on reconnect check `__sdr` still exists in the tab (re-paste the bundle if the page reloaded) and resume with `ledger next`.
- **Feature flags or A/B tests:** note the variant reviewed.
- **Third-party embeds** (maps, video, chat, payments, booking widgets): review placement and size, not internals.
- **The product inside a frame** (the site's own games, editors, players, previews in an iframe or canvas): this is content, not a widget. Review it at phone width like any page: text and control size inside it, and whether full screen or landscape is offered. `measure.js` cannot see inside canvas or cross-origin frames, so findings are from screenshots (Inferred unless measured another way).
- **Cookie banners, chat widgets, modals covering content:** capture once as components, then dismiss before other captures.
- **Very large site:** key pages plus one per template; list routes not reviewed.
- **No access to the source** (only a URL, or the folder can't be opened): rendered-only review, locations as selectors (Inferred), `code` pass blocked with the reason, outputs in the session's working folder.
- **Monorepo:** review the app that serves the website; ask only if several apps qualify. `.gitignore` goes at the repo root.
- **RTL / i18n:** mirroring and the longest locale.
- **No dark mode:** not a finding unless the brief or lens expects it (dev tools, gaming); mention once.
- **Gradients, video, glass or backdrop-blur behind text:** sample several points; mark Inferred when it can't be measured.
- **Wide-gamut colors (oklch, P3):** `measure.js` measures in sRGB; note possible clipping.
- **Ancestor opacity:** `measure.js` doesn't composite parent `opacity`; check faded sections visually.
- **Out of scope:** email templates, PDFs, native mobile apps. Say so.

## Basics gate (popups, overlays, broken basics)
- **Browser-tool runs in a hidden pane:** a page that isn't painting frames never advances CSS transitions, so a menu that fades in with `@starting-style` stays at opacity 0 and looks like it opened nothing. `basics.js` skips the fade of a panel that is displayed but frozen (`fadeSkipped`). Keep the browser pane visible while measuring when you can, and confirm `exit` timings (linger, leaks while closing) in a visible pane or a headless capture.
- **Zero-height sticky headers:** many kits make `<header>` a `sticky top-0 h-0 pointer-events-none` wrapper around a floating pill. Header checks measure the painted boxes inside it, and hit-tests look through its transparent wrappers.
- **Native `<dialog>` menus:** Escape is handled by the browser, not by page script; the gate emulates it. A `cancel` listener that calls `preventDefault()` still shows up as `no-escape`.
- **Stray text above a floating header:** it looks like a menu leaking, but it is often page content (footer links, a heading) scrolling under a pill header that sits below the top edge. `closedVisible` says whether a closed menu is showing; `headerGap` says whether page content is. Check which before writing the fix. At the very top of the page the strip above the header is the page itself (a utility bar, the hero), so `headerGap` is only measured after scrolling.
- **Smart headers** (hide on scroll down, show on scroll up): `headerGap` and `focusObscured` see the header in whatever state the jump left it. If the header was hidden, scroll up a little by hand and re-check.
- **Text spacing and truncation:** boxes with `text-overflow: ellipsis` or `line-clamp` and slider tracks are skipped in `textSpacing`: they truncate on purpose. Their full text must still be reachable (title, tooltip or the page they link to).
- **Menus that open on hover only (CSS `:hover`, JS `mouseenter`):** `basics.js` copies the page's `:hover` / `:focus-within` rules onto a `.sdr-hover` class and adds it to the menu host, and also fires pointer and mouse events. Menus held open by a JS timer or pointer tracking may still not open: they land in `noChange`; open them by hand once with the browser tool's `hover`.
- **Popups rendered in a portal** (Radix, Headless UI, MUI, Vue Teleport): found through `aria-controls`, or as a newly added node. When neither exists, the panel is found as a hidden subtree that became visible.
- **Triggers that are links** (`<a aria-haspopup>`): their default navigation is blocked during the check; SPA routes that still change the URL are recorded as `navigated` and the page goes back.
- **Exit animations:** `settle.js` freezes transitions for measuring; `basics.js` turns that off while it opens and closes popups so leaks and lingering are seen at real speed. A hidden or background tab slows animation frames: `exit` timings are then approximate, so confirm a leak with `leakTexts` or a screenshot.
- **Overlap that isn't visible:** boxes can overlap while their content doesn't (transparent wrappers). `textOverlap` compares the text line boxes themselves; `covered` uses a hit-test, so a transparent layer that blocks clicks is still reported, and is still worth fixing.
- **Intentional truncation:** single-line ellipsis or line-clamp is reported with `ellipsis: true`. It's fine on long user content when the full text is reachable (title, tooltip, detail page); on labels, buttons and nav it's a finding.
- **Carousels, closed accordions, skip links, sr-only text:** content clipped entirely, or positioned fully off-screen on purpose, is not reported; only content that is partly cut or pushed out in flow.
- **Dead-link check:** same-origin links only (HEAD, then GET when HEAD isn't allowed), up to `maxLinks` per page, cached across pages in one batch. Links behind auth can answer 401/403: report them only when the page itself is public.
- **Load errors** (`page.errors`) come from the capture scripts only (Playwright/CDP); browser-tool runs read the tool's console and network readers instead.
