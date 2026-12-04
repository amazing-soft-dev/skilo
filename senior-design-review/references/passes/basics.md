# Pass: basics (the gate: what every website must get right)

Scope: every page × viewport. Runs right after capture, before any design pass. These are not design opinions: a menu cut off by the screen edge, text cut in half, a dead link or a button hidden under a chat bubble is broken on any site, for any audience. Design passes judge a page that works; this pass makes sure it does.

## Evidence
- Capture runs: `node <skill>/scripts/ledger.mjs extract --run <run> --pass basics`. Every popup with an issue has its own screenshot, opened again: `screenshots/<page>/<vp>-<theme>-popup-<i>.png` (path in `popups[].shot`). The capture line shows the counts (`basics:popupIssues=2,textClipped=1`, or `basics:clean`).
- Browser-tool runs: `__sdrAll.filter(r => r.ok).map(r => ({ p: r.page, vp: r.viewport, c: r.m.basics?.counts, pop: r.m.basics?.popups.map(x => [x.trigger.text, x.issues.join(','), x.rect, x.overflow]), sw: r.m.basics?.switches, closed: r.m.basics?.closedVisible }))`, then page keys one at a time (`r.m.basics.page.textClipped`, ...). To see a flagged popup: in a separate tab at that viewport size, paste `bundle.js`, run `await __sdr.basics()`, then `await __sdr.reopen(i)` and take the screenshot (`__sdr.closeAll()` after).
- **Widths in between.** Popups and nav bars break between the sizes people test. Capture this pass at `--viewports sweep` (1024–1680 desktop steps) as well as the run's viewports, plus `--breakpoints` for each nav breakpoint (just above and below). Batch runs: add those sizes to `viewports`.

Keys (`basics.js`):
- `counts`: one line per page × viewport; anything other than `triggers` is a finding.
- `popups[]`: one per menu, dropdown, popover, tooltip, dialog or drawer with an issue. `trigger` (text, selector, `how`: click or hover), `rect` [left, top, right, bottom], `viewport`, `overflow` px per side, `clippedBy`, `unreachable` items, `covered` items (and what covers them), `exit` (`lingerMs`, `leakPx`, `leakTexts`), `issues`:
  - `off-left` / `off-right` / `off-top` / `off-bottom`: past the screen edge (bottom only counts when the popup sits in a fixed or sticky header and doesn't scroll itself: the page can't scroll it into view).
  - `too-wide`: wider than the screen; no position can fit it.
  - `edge-tight`: inside the screen but closer than `popupEdgeMin` (8px) to an edge. Panels that are deliberately full-width and drawers anchored to an edge are excluded.
  - `clipped`: cut by an ancestor with `overflow` other than visible (or by its own max-height without scrolling).
  - `unreachable`: items off screen with no way to scroll to them. `covered`: the element on top at an item's center isn't the item (hit-test).
  - `aria-stale`: `aria-expanded` stayed `false` while the popup was open.
  - `no-escape`: Escape doesn't close it. `stuck-open`: still showing after Escape and a second click.
  - `exit-leak`: while closing, its content showed **outside where it was open** (for example sliding up above the header). `linger`: still visible more than 600ms after closing.
  - `no-scroll-lock` (dialogs and full-screen layers): the page behind still scrolls. `focus-not-moved` (dialogs): focus stayed outside the dialog.
  - Notes, not issues: `nativeDialog` (a modal `<dialog>`: Escape was tested the way the browser does it, a `cancel` event then close, because a synthetic key press never closes a native dialog); `fadeSkipped` (the panel opened but sat at its start opacity because the page wasn't painting frames, e.g. a hidden browser pane, so its fade-in was skipped to measure it; exit timings for it are not meaningful).
- `switches[]`: moving straight from one open header menu to the next (no close in between). `exit-leak`, `linger`, `two-open`.
- `closedVisible[]`: a closed popup whose text is still on screen (at the top of the page or after scrolling 1.5 screens, since many headers change when scrolled).
- `ok[]`: popups that passed. `noChange[]`: triggers that showed nothing (inspect: a broken trigger, or a popup the script couldn't see). `untested[]`: over the `maxTriggers` limit; raise it and re-run if any are in the header.
- `page`:
  - `horizontalScroll` px.
  - `textClipped[]`: partly cut by an overflow ancestor; `ellipsis: true` when it's an intended truncation.
  - `textOutsideBox[]`: sticking out of its button, card or badge.
  - `textOverlap[]` (verified by hit-test: both texts on top at the overlap point and nothing opaque between them, so a card stacked behind an opaque card is not reported), `controlOverlap[]`.
  - `brokenImages[]`, `distortedImages[]`: stretched; `stretch` is the shape ratio.
  - `offscreen[]`: pushed past the side of the screen.
  - `nav`: `duplicated` means menu button and desktop links shown together, `missing` means neither, `wrapped` means the nav items run onto a second row.
  - `unlabeled[]`: controls with no name.
  - `covered[]`: controls under a fixed element; `where`: top or bottom of the page.
  - `fixedHog[]`: fixed layers over 30% of the first screen.
  - `headerCovered[]`: content painted over the sticky header when scrolled.
  - `headerGap[]`: page text showing through the open gap around a floating (detached, pill or inset) sticky header. `side` is above, left or right, `gapPx` its size, `texts` what shows, `sliced` how many are cut in half by the header edge. Checked at 1.5 screens, the middle and the end of the page.
  - `focusObscured[]`: a control that keyboard focus reaches but the sticky header or a fixed bar hides (Shift+Tab scrolls it to the top edge, minus `scroll-padding-top`). `by` is the cover. Reported when the control is fully hidden (WCAG 2.4.11, AA); for senior and accessibility lenses also fix partly hidden focus (2.4.12).
  - `textSpacing[]`: with the WCAG 1.4.12 text spacing applied (line height 1.5, letter 0.12em, word 0.16em, paragraphs 2em), a box starts cutting text (`how: cut`, fixed `height` or `max-height` + overflow hidden) or text spills out of its button (`how: spills`).
  - `inputZoom[]` (widths under 768): form fields with font-size under 16px. iPhone Safari zooms the whole page when one is tapped, and the layout stays zoomed.
  - `anchorsUnderHeader[]`: in-page links whose target lands under the sticky header.
  - `brokenLinks[]`: same-origin links returning 4xx or 5xx.
  - `fontErrors[]`, `loadCls`: layout shift while loading, before the review scripts touched the page.
  - `meta`: title, lang and favicon.
  - `errors[]`: exceptions, `console.error` and failed requests while loading. Capture scripts only.

## Rules (each comes from a real failure class; see Sources)
1. **A popup fits the screen at every width**, with at least 8px to spare (16px on phones and senior or accessibility lenses), or it flips or shifts to fit. A panel centered under its trigger (`left: 50%` + `translateX(-50%)`) runs off the edge whenever the trigger isn't near the middle. That is the classic mega-menu bug at in-between widths.
2. **Nothing cuts a popup.** A dropdown inside a card, table, carousel or scroll area with `overflow: hidden/auto/clip` is cut by it, whatever its z-index. Render the popup in a portal or the top layer, or anchor it outside the clipping box.
3. **Every item can be reached**: on screen, not under another layer, and in a fixed or sticky header either inside the screen height or scrollable inside the panel (`max-height: calc(100dvh - <header>)` + `overflow-y: auto`).
4. **Closed means gone.** No closed panel shows anywhere, at any scroll position, and no exit animation moves content outside where the panel was open. Hide with `visibility: hidden` / `display: none` after the transition (or `inert` + `opacity` and a transform that stays inside the panel's area), never by parking the panel off-screen while it is still visible.
5. **One menu at a time.** Opening the next header menu closes the previous one at once or cross-fades in place. They must never stack or leak.
6. **Keyboard and state**: Escape closes; `aria-expanded` follows the state; a dialog moves focus inside and stops the page behind from scrolling.
7. **Text never cut, overlapped or sticking out.** An intended single-line truncation needs an ellipsis and the full text available (title or tooltip); anything else is a bug.
8. **Nothing past the side of the screen**: no horizontal scroll at any width down to 320px (WCAG 1.4.10 reflow); long words and URLs wrap (`overflow-wrap: anywhere`).
9. **Navigation exists exactly once at every width**: either the links or the menu button, never both and never neither, on one row.
10. **Fixed layers don't hide content**: chat bubbles, cookie bars and bottom bars leave room (padding at the end of the page) and never sit over the main action. The sticky header stays on top of scrolling content, and in-page anchors and keyboard focus land below it (`scroll-padding-top` on `html`, WCAG 2.4.11).
10a. **A floating header has no see-through gap.** When the header is a pill or card inset from the top or sides, whatever scrolls under it shows through the gap, sliced by the header edge. It reads as a rendering bug (stray words above the menu). Paint the strip: a solid or gradient backdrop on the sticky shell (`background: linear-gradient(<page bg> 60%, transparent)`), or a `backdrop-filter: blur()` with a tint, or make the header full-width once scrolled.
11. **Assets load**: no broken or stretched images, no failed fonts, no dead internal links, no load errors, little layout shift while loading (CLS ≤ 0.1, Web Vitals "good").
12. **Every control has a name.**
13. **Text survives user settings**: raised text spacing (WCAG 1.4.12) and 200% zoom never cut text. No fixed heights on boxes that hold text; use `min-height` and padding.
14. **Phone form fields are at least 16px**, or iPhone zooms the page on tap.

Also part of this gate, from `measure.js`: `smallTargets` (under 44px on phones, 24px on desktop, WCAG 2.5.8) and `horizontalScroll`. Report them here, not in a design pass.

What the geometry checks leave out on purpose (they are not broken, or a box can't show it): text inside a scroller (reachable by scrolling), in a carousel or marquee track wider than its frame or a slide moved past the frame, inside `svg` art, in `inert` or `aria-hidden` subtrees (off-stage slides, closed drawers), under a skew or rotation (a bounding box isn't the shape), and text parked off-screen on purpose (honeypot fields, skip links). Hover menus are emulated by copying only the page's `:hover` / `:focus-within` selectors, inside their own `@media` / `@layer` wrappers, so the page's cascade is untouched.

## Judge in the screenshot
- Open each flagged popup screenshot (or `zoom` the region). A real `off-*` shows a cut-off column or edge. A `covered` item: confirm the cover is visible and not just a transparent wrapper. A transparent wrapper means the box overlaps but the content doesn't, which still blocks clicks, so it's still a finding, worded as "clicks blocked".
- `exit-leak` and `linger` happen in motion: confirm with `leakTexts`, or record the close (`gif_creator`, or several screenshots while it closes).
- `textOverlap` / `controlOverlap`: confirm the content really overlaps. Overlapping boxes with transparent backgrounds may look fine.
- `headerGap`: scroll to the reported `scrollY` and screenshot the top strip; stray words above or beside the header confirm it.
- `focusObscured`: Tab to the control, Shift+Tab back up, and screenshot.
- `noChange` triggers: open them by hand once. If nothing happens, that's a broken control (High).

## Fix, in this order
1. **Position with collision handling**: the project's popover library with flip, shift and padding (Floating UI `flip()`, `shift({ padding: 16 })`, `size()`; Radix and Headless UI `collisionPadding`). For CSS mega menus, anchor the panel to the header container instead of the trigger (`left: 0; right: 0` within a max-width wrapper, or `left: clamp(16px, <x>, 100vw - <width> - 16px)`). State the new rect: "left −163 → 16px at 1280".
2. **Escape clipping**: portal or top layer (`popover` attribute, `<dialog>`); otherwise remove `overflow: hidden` from the ancestor (`overflow: clip` keeps sticky working but still clips; move the popup out).
3. **Fit the height**: `max-height: calc(100dvh - <header bottom> - 16px); overflow-y: auto` on the panel.
4. **Close cleanly**: switch to `visibility: hidden` after the fade (`transition: opacity .15s, visibility 0s .15s`), keep the exit transform inside the panel's own area, close the previous menu before opening the next.
5. **Text and boxes**: `min-width: 0` on flex children, `overflow-wrap: anywhere`, remove fixed widths and heights from text containers, `object-fit: cover` for images, `aspect-ratio` on media to stop shifts.
6. **Nav**: one breakpoint variable used by both the links and the button (`hidden lg:flex` + `lg:hidden`). Where items wrap, either move the breakpoint up or shorten or group the items.
7. **Fixed layers**: `padding-bottom` on the page equal to the bar's height, the chat bubble moved off main actions, `scroll-padding-top: <header height>` on `html`, and a z-index scale where the header sits above content.

## Severity
- **Blocker**: main navigation or a main action unusable (a header menu cut off, items unreachable, controls covered at the end of the page, nav missing), horizontal scroll on phones, a broken key image or dead link on a main path.
- **High**: any other popup off-screen or clipped, `exit-leak` or `closedVisible` (it reads as broken), text cut or overlapping, nav duplicated or wrapped, no scroll lock on a dialog, load errors that break a feature.
- `headerGap` is High when text is sliced (`sliced` > 0) on main pages, Medium otherwise. `focusObscured` and `textSpacing` are Medium, High for senior or accessibility lenses. `inputZoom` is Medium.
- **Medium**: `edge-tight`, `linger`, `no-escape`, `aria-stale`, `focus-not-moved`, unnamed controls, stretched images, anchors under the header, CLS 0.1–0.25, a failed font with a decent fallback, a missing favicon.
- Every basics finding is Confirmed (measured). Group one cause across pages and widths into one finding with the width range ("1240–1536px").

## Write
`findings/basics.md`: one block per finding, giving:
- what breaks;
- where (page, the width range, theme);
- the measured value (rect, px past the edge, `leakPx`);
- the cause (selector + CSS, `file:line`);
- the fix;
- the expected value after it.

End with `ok` / `noChange` / `untested` so the reader sees what was checked. Then go on to the design passes. Basics findings lead the report.

## Sources
The checks follow what dedicated layout-testing tools and skills look for:
- responsive layout failures (overlap, protrusion, off-screen, wrapping) from ReDeCheck and VISER, including content-not-box overlap verification;
- clipped, collapsed, overlapping and off-screen elements from boxy;
- popup inventory and overflow per opened trigger from verify-ui;
- overflow-clipped dropdowns and stacking-context bugs from dropdown-menu skills and Smashing Magazine (dropdowns in scroll containers);
- flip/shift collision padding from Floating UI and Wikimedia Codex menus;
- in-between breakpoints and mobile/desktop nav duplication from visual UI testers;
- reflow at 320px from WCAG 1.4.10, text spacing from WCAG 1.4.12, focus not obscured from WCAG 2.4.11;
- modal and dropdown fit, touch targets and off-screen dialogs from mobile-sweep and QA screenshot validation skills;
- content showing through a translucent or detached sticky header (a long-standing CSS question: content visible above a fixed header);
- the 16px input rule from iOS Safari's zoom-on-focus behavior;
- CLS ≤ 0.1 from Web Vitals.
