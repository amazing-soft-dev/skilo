// senior-design-review: basics gate. Evaluate in the page AFTER measure.js and space.js (it opens menus and scrolls).
// Returns a Promise of JSON. Checks the things every website must get right before design is judged:
//   popups  - opens every menu, dropdown, popover and drawer trigger (aria-expanded / aria-haspopup / popovertarget /
//             details>summary buttons, plus CSS- or JS-hover menus in the header and nav) and checks: inside the viewport
//             on all four sides with a margin, not wider than the screen, not clipped by an overflow ancestor, every item
//             reachable (on screen and not covered: hit-test), aria-expanded updated, Escape closes it, and while it
//             closes its content never shows outside where it was open (e.g. sliding up above the header).
//   closedVisible - content of a closed popup still visible (at the top of the page and after scrolling).
//   switches - moving straight from one open menu to the next: the old one must not linger, stay open or leak.
//   page    - page wider than the screen, text cut off by an overflow ancestor, text sticking out of its box, text
//             overlapping text, controls overlapping controls, broken or stretched images, content pushed off the side
//             of the screen, mobile menu button and desktop nav shown together (or neither), nav items wrapping to a
//             second row, controls with no name, controls covered by fixed elements (chat bubbles, cookie bars, bottom
//             bars), fixed elements hogging the first screen, the sticky header painted under content, page text showing
//             through the open gap around a floating header, in-page anchor
//             targets landing under the sticky header, broken same-origin links, failed web fonts, load layout shift,
//             missing title / lang / favicon.
// Options: window.__SDR_OPTS.basics = { popupEdgeMin: 8, maxTriggers: 30, animMax: 1000, exitSample: 900, lingerMs: 600, links: true, maxLinks: 60 }
// After it runs, __sdr.reopen(i) opens popup i again (for a screenshot) and __sdr.closeAll() closes it.
// Registers itself as window.__sdr.basics so scripts/batch.js can run it inside same-origin iframes.
(() => {
  const run = async (opts) => {
    const all = opts || window.__SDR_OPTS || {};
    const O = Object.assign({ popupEdgeMin: 8, maxTriggers: 30, animMax: 1000, exitSample: 900, lingerMs: 600, links: true, maxLinks: 60 }, all.basics || {});
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    // a hidden tab never runs requestAnimationFrame: never wait on it alone
    const frame = () => Promise.race([new Promise(r => requestAnimationFrame(() => r())), sleep(40)]);
    const CW = () => document.documentElement.clientWidth || innerWidth, VH = () => innerHeight;
    const cs = el => getComputedStyle(el);
    const R = n => Math.round(n);
    const sel = el => { if (!el || el.nodeType !== 1) return ''; if (el.id) return `${el.tagName.toLowerCase()}#${el.id}`; return el.tagName.toLowerCase() + [...el.classList].filter(c => !c.startsWith('sdr-')).slice(0, 3).map(c => '.' + c).join(''); };
    const label = el => (el.getAttribute?.('aria-label') || el.innerText || el.getAttribute?.('title') || el.value || el.getAttribute?.('alt') || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const shown = el => {
      if (!el || !el.isConnected || el.nodeType !== 1) return false;
      const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
      if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
      let op = 1;
      for (let c = el; c && c.nodeType === 1; c = c.parentElement) { const s = cs(c); if (s.display === 'none') return false; op *= parseFloat(s.opacity); if (op < 0.05) return false; }
      return cs(el).visibility === 'visible';
    };
    const opacityOf = el => { let op = 1; for (let c = el; c && c.nodeType === 1; c = c.parentElement) op *= parseFloat(cs(c).opacity); return op; };
    const textRects = el => { const out = []; for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) out.push(r); } return out; };
    const union = rs => rs.reduce((u, r) => !r ? u : u ? { left: Math.min(u.left, r.left), top: Math.min(u.top, r.top), right: Math.max(u.right, r.right), bottom: Math.max(u.bottom, r.bottom) } : { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, null);
    const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|META|LINK)$/;
    const hasOwnText = e => !SKIP.test(e.tagName) && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const textLeaves = root => [root, ...root.querySelectorAll('*')].filter(hasOwnText);
    const srOnly = el => { const r = el.getBoundingClientRect(); const s = cs(el); return r.width <= 2 || r.height <= 2 || /rect\(0/.test(s.clip) || /inset\(50%/.test(s.clipPath); };
    const transformish = s => s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || /paint|layout|strict|content/.test(s.contain) || /transform|filter/.test(s.willChange) || (s.backdropFilter && s.backdropFilter !== 'none');
    const paintContain = s => /paint|strict|content/.test(s.contain);
    // ancestors whose overflow really clips el: an absolute element escapes overflow on ancestors below its containing
    // block, a fixed one escapes every ancestor unless one has a transform/filter/contain (then that is its containing block)
    const clipAncestors = el => {
      const out = []; let mode = cs(el).position;
      for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        const s = cs(p);
        if (mode === 'fixed' && !transformish(s)) continue;
        if (mode === 'absolute' && s.position === 'static' && !transformish(s)) continue;
        const x = s.overflowX !== 'visible' || paintContain(s), y = s.overflowY !== 'visible' || paintContain(s);
        if (x || y) out.push({ el: p, x, y, scroll: /auto|scroll/.test(s.overflowX) || /auto|scroll/.test(s.overflowY) });
        mode = s.position;
      }
      return out;
    };
    const inner = p => { const r = p.getBoundingClientRect(); const left = r.left + p.clientLeft, top = r.top + p.clientTop; return { left, top, right: left + p.clientWidth, bottom: top + p.clientHeight }; };
    const waitAnims = async () => {
      await sleep(60); const t0 = performance.now();
      while (performance.now() - t0 < O.animMax) {
        const running = document.getAnimations ? document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getComputedTiming?.().endTime !== Infinity) : [];
        if (!running.length) break; await sleep(50);
      }
      await sleep(30);
    };
    const instant = y => { document.documentElement.style.setProperty('scroll-behavior', 'auto', 'important'); scrollTo({ top: y, left: 0, behavior: 'instant' }); };

    // ---------- page basics (pristine page, top of the page) ----------
    instant(0); await sleep(150);
    const cw = CW(), vh = VH();
    const leaves = textLeaves(document.body).filter(e => shown(e) && !srOnly(e));
    const page = { horizontalScroll: Math.max(0, document.documentElement.scrollWidth - cw), textClipped: [], textOutsideBox: [], textOverlap: [], controlOverlap: [], brokenImages: [], distortedImages: [], offscreen: [], nav: null, unlabeled: [], covered: [], fixedHog: [], headerCovered: [], headerGap: [], focusObscured: [], textSpacing: [], inputZoom: [], anchorsUnderHeader: [], brokenLinks: [], fontErrors: [], loadCls: null, meta: null };
    const isBox = c => { const s = cs(c); return (!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(s.backgroundColor)) || s.backgroundImage !== 'none' || ['Top', 'Right', 'Bottom', 'Left'].some(k => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none'); };
    // a backdrop that hides what is behind it: near-opaque color, an image or gradient, or a real blur
    const alphaOf = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return c === 'transparent' ? 0 : 1; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
    const blurPx = s => { const m = (s.backdropFilter || s.webkitBackdropFilter || '').match(/blur\(([\d.]+)px\)/); return m ? parseFloat(m[1]) : 0; };
    const covers = c => { const s = cs(c), a = alphaOf(s.backgroundColor); return a >= 0.85 || s.backgroundImage !== 'none' || blurPx(s) >= 4 || (blurPx(s) > 0 && a >= 0.3); };

    // text cut off by an overflow ancestor (partly visible: fully hidden content is a carousel slide or a closed panel)
    // a carousel or marquee: between the text and the clipping box sits a track wider than the box, or a slide moved
    // (transform) past its edge. Cut slides there are the design (peeking cards, a moving list), not broken text
    // inactive UI (inert / aria-hidden subtrees: off-stage carousel slides, closed drawers) is not something anyone reads
    // or clicks, and under a skew or rotation a bounding box is not the element's shape: skip both in box geometry checks
    const inertish = e => !!e.closest('[inert],[aria-hidden="true"]');
    const skewed = e => { for (let c = e; c && c !== document.body; c = c.parentElement) { const t = cs(c).transform; if (t === 'none') continue; if (/matrix3d/.test(t)) return true; const v = (t.match(/matrix\(([^)]+)\)/)?.[1] || '').split(',').map(parseFloat); if (Math.abs(v[1]) > 0.01 || Math.abs(v[2]) > 0.01) return true; } return false; };
    const slideOf = (e, A) => { if (A === e || !A.contains(e)) return false; const b = inner(A); for (let c = e.parentElement; c && c !== A; c = c.parentElement) { const r = c.getBoundingClientRect(); if (r.width > A.clientWidth * 1.2) return true; if (cs(c).transform !== 'none' && (r.left < b.left - 1 || r.right > b.right + 1)) return true; } return false; };
    for (const e of leaves) {
      if (page.textClipped.length >= 15) break;
      const t = union(textRects(e)); if (!t || !label(e) || inertish(e) || skewed(e)) continue;
      const own = cs(e), ownClip = own.overflowX !== 'visible' || own.overflowY !== 'visible';
      for (const a of [...(ownClip ? [{ el: e, x: own.overflowX !== 'visible', y: own.overflowY !== 'visible', scroll: /auto|scroll/.test(own.overflowX + own.overflowY) }] : []), ...clipAncestors(e).slice(0, 6)]) {
        if (a.scroll) break; // inside a scroller: the rest is reachable by scrolling
        const A = a.el; if (A.tagName.toLowerCase() === 'svg' || slideOf(e, A)) break; // svg art, a slide track or marquee, a moved slide
        const b = inner(A);
        const ex = { left: a.x ? b.left - t.left : 0, right: a.x ? t.right - b.right : 0, top: a.y ? b.top - t.top : 0, bottom: a.y ? t.bottom - b.bottom : 0 };
        const worst = Math.max(ex.left, ex.right, ex.top, ex.bottom);
        const meets = t.right > b.left && t.left < b.right && t.bottom > b.top && t.top < b.bottom;
        if (worst > 2 && meets) {
          let ellipsis = false; for (let c = e; c && c !== A.parentElement; c = c.parentElement) { const s = cs(c); if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) ellipsis = true; }
          page.textClipped.push({ sel: sel(e), text: label(e), by: sel(A), px: R(worst), side: Object.keys(ex).find(k => ex[k] === worst), ellipsis });
          break;
        }
      }
    }
    // text sticking out of its box (a button, card or badge with a background or border) with overflow visible
    for (const e of leaves) {
      if (page.textOutsideBox.length >= 15) break;
      const t = union(textRects(e)); if (!t) continue;
      if (t.right < 0 || t.left > cw || t.bottom + scrollY < 0) continue; // parked off-screen on purpose (honeypot field, skip link)
      let box = null; for (let c = e, i = 0; c && c !== document.body && i < 5; c = c.parentElement, i++) if (isBox(c)) { box = c; break; }
      if (!box || box === document.documentElement) continue;
      const s = cs(box); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') continue; // clipped: reported above
      const b = box.getBoundingClientRect(), fs = parseFloat(cs(e).fontSize) || 16, tolY = Math.max(4, fs * 0.3);
      const ex = { left: b.left - t.left, right: t.right - b.right, top: b.top - t.top - tolY, bottom: t.bottom - b.bottom - tolY };
      const worst = Math.max(...Object.values(ex));
      if (worst > 2 && b.width < cw * 0.9) page.textOutsideBox.push({ sel: sel(e), text: label(e), box: sel(box), px: R(worst + (ex.top === worst || ex.bottom === worst ? tolY : 0)), side: Object.keys(ex).find(k => ex[k] === worst) });
    }
    // text overlapping other text (line boxes of different elements; ancestors excluded; faint decorative text excluded)
    {
      const lines = [];
      for (const e of leaves) { if (opacityOf(e) < 0.3) continue; for (const r of textRects(e)) lines.push({ e, l: r.left, t: r.top + scrollY, r: r.right, b: r.bottom + scrollY }); }
      lines.sort((p, q) => p.t - q.t);
      const seen = new Set();
      const cand = [];
      for (let i = 0; i < lines.length && cand.length < 40; i++) {
        const A = lines[i];
        for (let j = i + 1; j < lines.length && lines[j].t < A.b; j++) {
          const B = lines[j]; if (A.e === B.e || A.e.contains(B.e) || B.e.contains(A.e)) continue;
          const w = Math.min(A.r, B.r) - Math.max(A.l, B.l), h = Math.min(A.b, B.b) - Math.max(A.t, B.t);
          if (w < 4 || h < 4) continue;
          const area = Math.min((A.r - A.l) * (A.b - A.t), (B.r - B.l) * (B.b - B.t));
          if (w * h < 0.25 * area) continue;
          const key = sel(A.e) + '|' + sel(B.e); if (seen.has(key)) continue; seen.add(key);
          cand.push({ A, B, w, h, x: (Math.max(A.l, B.l) + Math.min(A.r, B.r)) / 2, y: (Math.max(A.t, B.t) + Math.min(A.b, B.b)) / 2 });
        }
      }
      // boxes overlap is not content overlap (VISER): both texts must be on top at that point, with nothing opaque
      // between them (a stacked card's background hides the card behind it)
      for (const c of cand) {
        if (page.textOverlap.length >= 15) break;
        instant(Math.max(0, c.y - VH() / 2)); await frame();
        const stack = document.elementsFromPoint(c.x, c.y - scrollY);
        const ia = stack.findIndex(h => h === c.A.e || c.A.e.contains(h)), ib = stack.findIndex(h => h === c.B.e || c.B.e.contains(h));
        if (ia < 0 || ib < 0) continue;
        const low = ia > ib ? c.A.e : c.B.e, hi = Math.max(ia, ib);
        if (stack.slice(0, hi).some(h => covers(h) && !h.contains(low) && opacityOf(h) > 0.5)) continue;
        page.textOverlap.push({ a: label(c.A.e), aSel: sel(c.A.e), b: label(c.B.e), bSel: sel(c.B.e), overlapPx: [R(c.w), R(c.h)], y: R(c.y) });
      }
      instant(0); await frame();
    }
    // controls overlapping controls
    {
      const cs2 = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(c => shown(c) && !srOnly(c) && opacityOf(c) > 0.3 && !inertish(c) && !skewed(c))
        .map(c => { const r = c.getBoundingClientRect(); return { c, l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY }; }).sort((p, q) => p.t - q.t);
      for (let i = 0; i < cs2.length && page.controlOverlap.length < 10; i++) for (let j = i + 1; j < cs2.length && cs2[j].t < cs2[i].b; j++) {
        const A = cs2[i], B = cs2[j]; if (A.c.contains(B.c) || B.c.contains(A.c)) continue;
        const w = Math.min(A.r, B.r) - Math.max(A.l, B.l), h = Math.min(A.b, B.b) - Math.max(A.t, B.t);
        if (w > 2 && h > 2 && w * h > 0.2 * Math.min((A.r - A.l) * (A.b - A.t), (B.r - B.l) * (B.b - B.t))) page.controlOverlap.push({ a: label(A.c) || sel(A.c), b: label(B.c) || sel(B.c), aSel: sel(A.c), bSel: sel(B.c), overlapPx: [R(w), R(h)] });
      }
    }
    // stretched images (object-fit: fill with a different shape than the file)
    for (const img of document.images) {
      if (page.distortedImages.length >= 10 || !img.naturalWidth || !shown(img) || /\.svg(\?|$)|^data:image\/svg/.test(img.currentSrc || img.src)) continue;
      const r = img.getBoundingClientRect(); if (r.width < 24 || cs(img).objectFit !== 'fill') continue;
      const k = (r.width / r.height) / (img.naturalWidth / img.naturalHeight);
      if (Math.abs(k - 1) > 0.05) page.distortedImages.push({ sel: sel(img), src: (img.currentSrc || img.src).slice(-80), shown: [R(r.width), R(r.height)], natural: [img.naturalWidth, img.naturalHeight], stretch: +k.toFixed(2) });
    }
    // controls with no name (an icon button nobody can identify by ear, a link around an image with no alt)
    for (const c of document.querySelectorAll('a[href],button,[role=button],input:not([type=hidden]):not([type=submit]):not([type=button]),select,textarea')) {
      if (page.unlabeled.length >= 15) break; if (!shown(c)) continue;
      const lab = c.id && document.querySelector(`label[for="${CSS.escape(c.id)}"]`);
      const name = (c.innerText || '').trim() || c.getAttribute('aria-label') || c.getAttribute('aria-labelledby') || c.getAttribute('title') || c.querySelector('img[alt]:not([alt=""])')?.alt || c.querySelector('svg title')?.textContent || lab?.textContent?.trim() || c.closest('label')?.textContent?.trim() || c.value;
      if (!name) page.unlabeled.push({ sel: sel(c), tag: c.tagName.toLowerCase(), href: c.getAttribute('href') || undefined });
    }
    // phones: a form field under 16px makes iPhone Safari zoom the whole page when it is tapped (and it stays zoomed)
    if (cw < 768) for (const c of document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]):not([type=range]):not([type=color]),select,textarea,[contenteditable=""],[contenteditable=true]')) {
      if (page.inputZoom.length >= 10) break; if (!shown(c)) continue;
      const fs = parseFloat(cs(c).fontSize); if (fs < 16) page.inputZoom.push({ sel: sel(c), fontSize: fs, name: label(c) || c.getAttribute('placeholder') || c.name || '' });
    }
    page.meta = { title: document.title.trim() || null, lang: document.documentElement.lang || null, favicon: !!document.querySelector('link[rel~="icon"]') };
    try { await document.fonts.ready; page.fontErrors = [...document.fonts].filter(f => f.status === 'error').map(f => f.family).filter((f, i, a) => a.indexOf(f) === i); } catch { /* no font API */ }
    page.loadCls = await new Promise(res => { let v = 0; try { const po = new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput && e.startTime < (window.__sdrSettleAt || Infinity)) v += e.value; }); po.observe({ type: 'layout-shift', buffered: true }); setTimeout(() => { po.disconnect(); res(+v.toFixed(3)); }, 60); } catch { res(null); } });
    // broken images
    for (const img of document.images) if ((img.currentSrc || img.getAttribute('src')) && img.complete && img.naturalWidth === 0 && cs(img).display !== 'none') page.brokenImages.push({ sel: sel(img), src: (img.currentSrc || img.getAttribute('src')).slice(0, 120), alt: img.alt || '' });
    // content pushed off the side of the screen (partly off = a bug; fully off and positioned = a hiding technique)
    {
      const cands = [...leaves, ...[...document.querySelectorAll('img,video,button,input,select,textarea,a[href]')].filter(e => shown(e) && !srOnly(e))];
      const done = new Set();
      for (const e of cands) {
        if (page.offscreen.length >= 15) break;
        let r = hasOwnText(e) ? union(textRects(e)) : e.getBoundingClientRect(); if (!r) continue;
        r = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        let hidden = false, positioned = false;
        for (const a of clipAncestors(e)) { const b = inner(a.el); if (a.x) { r.left = Math.max(r.left, b.left); r.right = Math.min(r.right, b.right); } if (a.y) { r.top = Math.max(r.top, b.top); r.bottom = Math.min(r.bottom, b.bottom); } if (r.right - r.left < 1 || r.bottom - r.top < 1) { hidden = true; break; } }
        if (hidden) continue;
        for (let c = e; c && c !== document.body; c = c.parentElement) if (/absolute|fixed/.test(cs(c).position)) { positioned = true; break; }
        const out = Math.max(-r.left, r.right - cw);
        const partly = out > 2 && r.right > 0 && r.left < cw, fully = r.right <= 0 || r.left >= cw;
        if ((partly || (fully && !positioned)) && !done.has(e.parentElement)) { done.add(e); page.offscreen.push({ sel: sel(e), text: label(e), px: R(out), side: r.left < 0 ? 'left' : 'right', fully }); }
      }
    }
    // header navigation: menu button and desktop links shown together, or neither
    const navCheck = () => {
      const header = document.querySelector('header,[role=banner]');
      if (!header) return;
      {
        const menuBtn = [...header.querySelectorAll('button,[role=button],a[aria-controls],a[aria-expanded]')].filter(shown)
          .find(b => /\bmenu\b|navigation|\bnav\b|☰|≡/i.test(`${label(b)} ${b.getAttribute('aria-controls') || ''} ${b.className?.baseVal ?? b.className}`));
        const panel = menuBtn && document.getElementById(menuBtn.getAttribute('aria-controls') || '');
        const scope = header.querySelector('nav,[role=navigation],[role=menubar]') ? [...header.querySelectorAll('nav,[role=navigation],[role=menubar]')] : [header];
        const items = [...new Set(scope.flatMap(s => [...s.querySelectorAll('a[href],button')]))]
          .filter(a => shown(a) && a !== menuBtn && !(panel && panel.contains(a)) && !/^(tel|mailto):/.test(a.getAttribute('href') || '') && label(a));
        // nav items in one nav element sitting on more than one row = the nav wraps at this width
        let wrapped = false;
        for (const sc of scope) { const its = items.filter(a => sc.contains(a)).map(a => a.getBoundingClientRect()); if (its.length < 3) continue; const h = Math.min(...its.map(r => r.height)); const cy = its.map(r => r.top + r.height / 2); if (Math.max(...cy) - Math.min(...cy) > h * 0.75) wrapped = true; }
        page.nav = { menuButton: menuBtn ? label(menuBtn) || sel(menuBtn) : null, navItems: items.length, duplicated: !!menuBtn && items.length >= 3, missing: !menuBtn && items.length < 2, wrapped };
      }
    };
    navCheck();
    // a header that fades or slides in on load looks missing for a moment: wait once before calling it missing
    if (page.nav?.missing) { await waitAnims(); await sleep(800); navCheck(); }
    // fixed elements: covering controls (top of page, bottom of page) and hogging the first screen
    {
      const isFixed = e => { for (let c = e; c && c !== document.body; c = c.parentElement) if (cs(c).position === 'fixed') return c; return null; };
      const topBar = e => { const r = e.getBoundingClientRect(); return r.top <= 2 && r.width >= CW() * 0.8 && r.height < VH() * 0.3; };
      const fixedEls = [...document.body.querySelectorAll('*')].filter(e => cs(e).position === 'fixed' && shown(e) && !isFixed(e.parentElement));
      for (const f of fixedEls) { const r = f.getBoundingClientRect(); const a = Math.max(0, Math.min(r.right, cw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)); if (!topBar(f) && a > 0.3 * cw * vh) page.fixedHog.push({ sel: sel(f), text: label(f).slice(0, 30), share: +(a / (cw * vh)).toFixed(2) }); }
      if (fixedEls.length) {
        const ctrls = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(c => shown(c) && !isFixed(c));
        const seen = new Set();
        for (const where of ['top', 'bottom']) {
          instant(where === 'top' ? 0 : document.documentElement.scrollHeight); await sleep(350);
          for (const c of ctrls) {
            const r = c.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2;
            if (x < 0 || x > CW() || y < 0 || y > VH()) continue;
            const hit = document.elementFromPoint(x, y); if (!hit || c.contains(hit) || hit.contains(c)) continue;
            const f = isFixed(hit); if (!f || topBar(f) || seen.has(c)) continue;
            seen.add(c); page.covered.push({ control: label(c) || sel(c), sel: sel(c), by: sel(f), where });
            if (page.covered.length >= 15) break;
          }
        }
        instant(0); await sleep(250);
      }
    }

    // same-origin links that answer 4xx/5xx (checked once per site when the tool shares a cache across pages)
    if (O.links) {
      let cache; try { cache = top.__sdrLinkCache = top.__sdrLinkCache || {}; } catch { cache = {}; }
      const hrefs = [...new Set([...document.querySelectorAll('a[href]')].map(a => { try { const u = new URL(a.getAttribute('href'), location.href); u.hash = ''; return /^https?:$/.test(u.protocol) && u.origin === location.origin ? u.href : null; } catch { return null; } }).filter(Boolean))].slice(0, O.maxLinks);
      const check = async h => { if (!(h in cache)) cache[h] = fetch(h, { method: 'HEAD', credentials: 'include' }).then(r => r.status === 405 ? fetch(h, { credentials: 'include' }).then(g => g.status) : r.status).catch(() => 0); return [h, await cache[h]]; };
      for (let i = 0; i < hrefs.length; i += 6) for (const [h, st] of await Promise.all(hrefs.slice(i, i + 6).map(check))) if (st >= 400) page.brokenLinks.push({ href: h.replace(location.origin, ''), status: st, text: label([...document.querySelectorAll('a[href]')].find(a => { try { const u = new URL(a.getAttribute('href'), location.href); u.hash = ''; return u.href === h; } catch { return false; } }) || document.body).slice(0, 30) });
    }
    // in-page anchors: the target must not land under the sticky header (scroll-margin-top / scroll-padding-top)
    const stickyHeader = () => { const h = document.querySelector('header,[role=banner]'); if (!h) return null; for (let c = h; c && c !== document.body; c = c.parentElement) if (/sticky|fixed/.test(cs(c).position)) return c; return null; };
    // the header as painted: many sites make the sticky <header> a zero-height wrapper (h-0, pointer-events-none) around a
    // floating pill, so measure the visible wide boxes inside it, not the wrapper
    const headerBox = sh => {
      if (!sh || !sh.isConnected || cs(sh).display === 'none' || cs(sh).visibility === 'hidden') return null;
      const r0 = sh.getBoundingClientRect();
      const parts = [sh, ...sh.querySelectorAll('*')].filter(c => { const r = c.getBoundingClientRect(); return r.width > CW() * 0.4 && r.height > 20 && r.bottom > 0 && r.top < VH() * 0.4 && shown(c); }).map(c => c.getBoundingClientRect());
      return union(parts.length ? parts : r0.height > 2 ? [r0] : []);
    };
    {
      const targets = [...new Set([...document.querySelectorAll('a[href^="#"]:not([href="#"])')].map(a => a.getAttribute('href')))].slice(0, 10);
      for (const href of targets) {
        let t; try { t = document.getElementById(decodeURIComponent(href.slice(1))); } catch { continue; } if (!t || !shown(t)) continue;
        t.scrollIntoView({ block: 'start', behavior: 'instant' }); await sleep(120);
        const sh = stickyHeader(), hbx = headerBox(sh); if (!hbx) continue; const hb = hbx.bottom, tt = t.getBoundingClientRect().top;
        if (tt < hb - 2 && hb < VH() * 0.5) page.anchorsUnderHeader.push({ href, target: sel(t), hiddenPx: R(hb - tt) });
      }
      instant(0); await sleep(150);
    }

    // ---------- popups ----------
    // CSS :hover / :focus-within menus: copy those rules with .sdr-hover in place of the pseudo-class, then add the class
    const hoverCss = [];
    const fix = txt => txt.replace(/:hover\b/g, (m, i, s) => s.slice(Math.max(0, i - 6), i) === '(hover' ? m : '.sdr-hover').replace(/:focus-within\b/g, '.sdr-hover');
    // copy only the selectors that use :hover / :focus-within, inside their own @media / @supports / @layer / @container
    // wrappers. Copying a whole block (e.g. all of `@layer utilities`) would re-add every utility after the page's own
    // rules and change the cascade (an open dialog stuck at `opacity-0`). `:not(:hover)` selectors are left out: with
    // the class absent they match everything.
    const splitSel = t => { const out = []; let d = 0, cur = ''; for (const ch of t) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); };
    const HOV = /:hover\b|:focus-within\b/, NOTHOV = /:not\([^)]*(:hover|:focus-within)/;
    const collect = (rules, wrap) => {
      for (const r of rules) {
        if (r.selectorText !== undefined) {
          if (!HOV.test(r.cssText)) continue;
          const sels = splitSel(r.selectorText).filter(x => HOV.test(x) && !NOTHOV.test(x));
          if (!sels.length) continue;
          if (r.cssRules?.length) { if (sels.length === splitSel(r.selectorText).length) hoverCss.push(wrap(fix(r.cssText))); continue; } // nested CSS: only when every selector hovers
          hoverCss.push(wrap(`${fix(sels.join(', '))} { ${r.style.cssText} }`));
          continue;
        }
        if (!r.cssRules) continue;
        const pre = r.media && r.constructor.name === 'CSSMediaRule' ? `@media ${r.media.mediaText}` : r.constructor.name === 'CSSSupportsRule' ? `@supports ${r.conditionText}`
          : r.constructor.name === 'CSSLayerBlockRule' ? `@layer${r.name ? ' ' + r.name : ''}` : r.constructor.name === 'CSSContainerRule' ? `@container ${r.containerName || ''} ${r.containerQuery}` : null;
        if (pre) collect(r.cssRules, t => wrap(`${pre} { ${t} }`));
      }
    };
    for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } collect(rules, t => t); }
    // settle.js froze every transition and animation for measuring; popups must open and close at their real speed
    const settleStyle = document.getElementById('sdr-settle'); if (settleStyle) settleStyle.media = 'not all';
    const hoverStyle = document.createElement('style'); hoverStyle.id = 'sdr-hover-style'; hoverStyle.textContent = hoverCss.join('\n'); document.head.appendChild(hoverStyle);
    // hidden subtrees with the page closed (each recorded once at its top); a popup is one of these that becomes visible
    const hiddenRoots = [];
    const walk = el => { for (const c of el.children) { if (SKIP.test(c.tagName)) continue; const s = cs(c); if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) { hiddenRoots.push(c); continue; } if (s.position === 'fixed') { const r = c.getBoundingClientRect(); if (r.right <= 0 || r.left >= CW() || r.bottom <= 0 || r.top >= VH()) { hiddenRoots.push(c); continue; } } walk(c); } };
    walk(document.body);
    const area = e => { const r = e.getBoundingClientRect(); return r.width * r.height; };
    // triggers: header/nav first, then aria-haspopup, then the rest (accordions)
    const inChrome = e => !!e.closest('header,nav,[role=banner],[role=navigation],[role=menubar]');
    let trig = [...document.querySelectorAll('[aria-expanded="false"],[aria-haspopup]:not([aria-haspopup="false"]),[popovertarget],details:not([open])>summary')].filter(shown).map(el => ({ el, how: 'click' }));
    const ctlSeen = new Set(); trig = trig.filter(t => { const c = t.el.getAttribute('aria-controls') || t.el.getAttribute('popovertarget'); if (!c) return true; if (ctlSeen.has(c)) return false; ctlSeen.add(c); return true; });
    // hover hosts: the nearest visible ancestor of a hidden subtree holding 2+ links, inside the header or nav
    for (const h of hiddenRoots) {
      if (!inChrome(h) || h.querySelectorAll('a[href]').length < 2) continue;
      let host = h.parentElement; while (host && !shown(host)) host = host.parentElement;
      if (!host || host === document.body || trig.some(t => t.el === host || host.contains(t.el) || t.el.contains(host))) continue;
      trig.push({ el: host, how: 'hover' });
    }
    // tooltips: an element described by a hidden role=tooltip element opens it on hover / focus
    for (const el of document.querySelectorAll('[aria-describedby]')) { const tip = document.getElementById(el.getAttribute('aria-describedby').split(/\s+/)[0]); if (tip && tip.getAttribute('role') === 'tooltip' && !shown(tip) && shown(el)) trig.push({ el, how: 'hover', tip }); }
    const rank = t => (inChrome(t.el) ? 0 : 2) + (t.el.hasAttribute('aria-haspopup') || t.how === 'hover' ? 0 : 1);
    trig.sort((a, b) => rank(a) - rank(b));
    const untested = trig.slice(O.maxTriggers).map(t => label(t.el) || sel(t.el)); trig = trig.slice(0, O.maxTriggers);

    const blockNav = ev => { if (ev.target.closest?.('a[href]')) ev.preventDefault(); };
    addEventListener('click', blockNav, true);
    const startHref = location.href;
    const mouse = (t, types) => { for (const type of types) t.dispatchEvent(new (type.startsWith('pointer') ? PointerEvent : MouseEvent)(type, { bubbles: !/enter|leave/.test(type), cancelable: true, view: window, relatedTarget: document.body })); };
    const open = async T => {
      if (T.how === 'hover') { T.el.classList.add('sdr-hover'); mouse(T.el, ['pointerover', 'pointerenter', 'mouseover', 'mouseenter']); if (T.tip) T.el.focus?.({ preventScroll: true }); }
      else { T.el.focus?.({ preventScroll: true }); T.el.click(); }
      await waitAnims();
    };
    const closeHover = T => { T.el.classList.remove('sdr-hover'); mouse(T.el, ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']); if (T.tip) T.el.blur?.(); };
    const findRoots = (T, added) => {
      const ids = [T.el.getAttribute('aria-controls'), T.el.getAttribute('popovertarget'), T.tip?.id].filter(Boolean).flatMap(v => v.split(/\s+/));
      // a panel that is open (displayed, has size) but still at its start opacity: the page isn't painting frames (a hidden
      // browser pane or background tab), so its fade-in (@starting-style, transitions) never advances. Skip the fade.
      for (const e of ids.map(id => document.getElementById(id))) if (e && !shown(e) && cs(e).display !== 'none' && area(e) > 400 && opacityOf(e) < 0.05) { e.style.setProperty('transition', 'none', 'important'); e.dataset.sdrFrozen = '1'; frozen.add(e); }
      let c = ids.map(id => document.getElementById(id)).filter(e => e && shown(e));
      if (!c.length) c = [...hiddenRoots, ...added].filter(e => e.isConnected && shown(e) && !e.contains(T.el) && (e.innerText || '').trim());
      if (!c.length && T.el.tagName === 'SUMMARY') c = [...T.el.parentElement.children].filter(e => e !== T.el && shown(e));
      return c.filter(e => !c.some(o => o !== e && o.contains(e)) && area(e) > 400);
    };
    const exitWatch = async (lv, openU) => {
      const t0 = performance.now(); let last = -1, leak = 0; const texts = new Set();
      while (performance.now() - t0 < O.exitSample) {
        await frame(); let any = false;
        for (const l of lv) {
          if (!shown(l)) continue; const r = union(textRects(l)); if (!r || r.bottom < 0 || r.top > VH() || r.right < 0 || r.left > CW()) continue;
          any = true;
          const d = Math.max(openU.top - r.top, r.bottom - openU.bottom, openU.left - r.left, r.right - openU.right);
          if (d > 8) { leak = Math.max(leak, d); if (texts.size < 5) texts.add(label(l)); }
        }
        if (any) last = performance.now() - t0;
      }
      return { lingerMs: R(Math.max(0, last)), leakPx: R(leak), leakTexts: [...texts] };
    };
    // still open = content still visible where it was open (visible elsewhere is a leak, reported by exitWatch/closedVisible)
    const stillOpen = (lv, u) => lv.some(l => { if (!shown(l)) return false; const r = l.getBoundingClientRect(); return r.bottom > Math.max(0, u.top) && r.top < Math.min(VH(), u.bottom) && r.right > Math.max(0, u.left) && r.left < Math.min(CW(), u.right); });

    const closeAll0 = async () => { document.activeElement?.dispatchEvent?.(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(30); for (const s of state) if (s.T.how === 'click' && s.T.el.getAttribute('aria-expanded') === 'true') s.T.el.click(); await waitAnims(); };
    const popups = [], ok = [], noChange = [], state = [], frozen = new Set();
    for (const T of trig) {
      if (!T.el.isConnected || !shown(T.el)) continue;
      const added = []; const mo = new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) added.push(n); });
      mo.observe(document.body, { childList: true, subtree: true });
      const before = T.el.getAttribute('aria-expanded');
      const trigger = { text: label(T.el.matches('li,div') ? T.el.querySelector('a,button') || T.el : T.el) || sel(T.el), sel: sel(T.el), how: T.how };
      await open(T); mo.disconnect();
      if (location.href !== startHref) { noChange.push({ trigger: label(T.el), note: 'navigated' }); history.back(); await sleep(600); continue; }
      const roots = findRoots(T, added);
      if (!roots.length) { noChange.push({ ...trigger, ariaExpanded: T.el.getAttribute('aria-expanded') }); if (T.how === 'hover') closeHover(T); else if (T.el.getAttribute('aria-expanded') === 'true') { T.el.click(); await waitAnims(); } { const od = document.getElementById(T.el.getAttribute('aria-controls') || ''); if (od?.tagName === 'DIALOG' && od.open) od.close(); } continue; }
      for (const root of roots.slice(0, 2)) {
        const cwN = CW(), vhN = VH();
        let floating = false, inFixed = false;
        for (let c = root; c && c !== document.body; c = c.parentElement) { const p = cs(c).position; if (p === 'absolute' || p === 'fixed') floating = true; if (p === 'fixed' || p === 'sticky') inFixed = true; }
        try { if (root.matches(':popover-open') || root.matches('dialog[open]')) floating = inFixed = true; } catch { /* old browser */ }
        const lv = textLeaves(root).filter(shown).slice(0, 120);
        const items = [...root.querySelectorAll('a[href],button,[role=menuitem],[role=option],input,select,textarea')].filter(shown).slice(0, 80);
        const u = union([root.getBoundingClientRect(), ...lv.map(l => union(textRects(l))), ...items.map(i => i.getBoundingClientRect())]);
        const scrollable = [root, ...root.querySelectorAll('*')].slice(0, 600).some(e => { const s = cs(e); return /auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 2; });
        const P = { i: state.length, trigger, root: sel(root), floating, inFixed, rect: [R(u.left), R(u.top), R(u.right), R(u.bottom)], viewport: [cwN, vhN], issues: [] };
        const fullBleed = u.left <= 1 && u.right >= cwN - 1, drawer = inFixed && (u.left <= 1 || u.right >= cwN - 1) && u.bottom - u.top >= vhN * 0.8;
        if (floating) {
          P.overflow = { left: R(Math.max(0, -u.left)), right: R(Math.max(0, u.right - cwN)), top: R(Math.max(0, -u.top)), bottom: R(inFixed && !scrollable ? Math.max(0, u.bottom - vhN) : 0) };
          for (const k of ['left', 'right', 'top', 'bottom']) if (P.overflow[k] > 1) P.issues.push('off-' + k);
          if (u.right - u.left > cwN) P.issues.push('too-wide');
          const gap = Math.min(u.left, cwN - u.right);
          if (!fullBleed && !drawer && gap >= 0 && gap < O.popupEdgeMin) { P.edgeGap = R(gap); P.issues.push('edge-tight'); }
        }
        // clipped by an ancestor with overflow (or by its own max-height without scrolling)
        P.clippedBy = [];
        for (const a of clipAncestors(root)) {
          const b = inner(a.el);
          const ex = Math.max(a.x ? b.left - u.left : 0, a.x ? u.right - b.right : 0, a.y ? b.top - u.top : 0, a.y ? u.bottom - b.bottom : 0);
          if (ex > 2) P.clippedBy.push({ sel: sel(a.el), px: R(ex), scroll: a.scroll });
        }
        { const s = cs(root); if (s.overflowY !== 'visible' && !/auto|scroll/.test(s.overflowY) && root.scrollHeight > root.clientHeight + 2) P.clippedBy.push({ sel: sel(root) + ' (itself)', px: root.scrollHeight - root.clientHeight, scroll: false }); }
        if (P.clippedBy.length) P.issues.push('clipped'); else delete P.clippedBy;
        // every item reachable: on screen, and the top element at its centre is the item (hit-test)
        P.unreachable = []; P.covered = [];
        for (const it of items) {
          const r = it.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + Math.min(r.height / 2, 12);
          if (x < 0 || x > cwN || y < 0 || (y > vhN && inFixed && !scrollable)) { P.unreachable.push(label(it)); continue; }
          if (y > vhN) continue;
          const hit = document.elementFromPoint(x, y); if (!hit || it.contains(hit) || hit.contains(it)) continue;
          P.covered.push({ item: label(it), by: sel(hit) });
        }
        if (P.unreachable.length) P.issues.push('unreachable'); else delete P.unreachable;
        if (P.covered.length) P.issues.push('covered'); else delete P.covered;
        if (before === 'false' && T.el.getAttribute('aria-expanded') !== 'true') P.issues.push('aria-stale');
        // modal-like (a dialog, or a fixed layer over most of the screen): page behind must not scroll, focus moves in
        const dialog = !!root.closest('dialog,[role=dialog],[role=alertdialog],[aria-modal=true]') || !!root.querySelector('[role=dialog],[aria-modal=true]');
        const cover = Math.max(0, Math.min(u.right, cwN) - Math.max(u.left, 0)) * Math.max(0, Math.min(u.bottom, vhN) - Math.max(u.top, 0)) / (cwN * vhN);
        if (dialog || (inFixed && cover >= 0.85)) {
          P.modal = true;
          const locked = [document.documentElement, document.body].some(e => /hidden|clip/.test(cs(e).overflowY) || cs(e).position === 'fixed');
          if (!locked && document.documentElement.scrollHeight > vhN + 10) P.issues.push('no-scroll-lock');
          if (dialog && !root.contains(document.activeElement) && !root.closest('dialog,[role=dialog]')?.contains(document.activeElement)) P.issues.push('focus-not-moved');
        }
        // close: Escape first (click popups), watching every frame for content that lingers or shows outside the open area
        const lvw = lv.slice(0, 40);
        if (T.how === 'click' && !root.matches?.('details *')) {
          // a native modal <dialog> closes on a real Escape key, not a synthetic one: do what the browser does (cancel event,
        // then close unless the page cancels it). Everything else gets the keydown.
        const nd = root.tagName === 'DIALOG' ? root : root.closest('dialog');
        if (nd && nd.open && nd.matches(':modal')) { const ev = new Event('cancel', { cancelable: true }); nd.dispatchEvent(ev); if (!ev.defaultPrevented) nd.close(); P.nativeDialog = true; }
        else (document.activeElement && document.activeElement !== document.body ? document.activeElement : T.el).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, cancelable: true }));
          P.exit = await exitWatch(lvw, u);
          P.escapeCloses = !stillOpen(lvw, u);
          if (!P.escapeCloses) { P.issues.push('no-escape'); T.el.click(); P.exit = await exitWatch(lvw, u); }
        } else {
          if (T.how === 'hover') closeHover(T); else T.el.click();
          P.exit = await exitWatch(lvw, u);
        }
        if (P.exit.leakPx > 8) P.issues.push('exit-leak');
        if (P.exit.lingerMs > O.lingerMs) P.issues.push('linger');
        if (stillOpen(lvw, u)) { P.issues.push('stuck-open'); if (T.how === 'hover') closeHover(T); document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); await waitAnims(); }
        if (T.how === 'hover') closeHover(T);
        if (frozen.has(root)) P.fadeSkipped = true;
        state.push({ T, root, lv: lvw, u, floating });
        if (P.issues.length) popups.push(P); else ok.push(`${trigger.text} (${floating ? 'floating' : 'inline'}${T.how === 'hover' && !T.tip ? ', hover-only' : ''})`);
        break; // one root per trigger is enough; a second would be the same panel's wrapper
      }
    }
    // switching straight from one open menu to the next (what users do along a menu bar)
    const switches = [];
    const bar = state.filter(s => s.T.how === 'click' && s.floating && inChrome(s.T.el));
    for (let k = 0; k + 1 < bar.length && k < 6; k++) {
      const A = bar[k], B = bar[k + 1]; instant(0);
      await open(A.T); if (!stillOpen(A.lv, A.u)) { await closeAll0(); continue; }
      B.T.el.click(); const ex = await exitWatch(A.lv, A.u); await waitAnims();
      const both = stillOpen(A.lv, A.u) && stillOpen(B.lv, B.u);
      const S = { from: label(A.T.el), to: label(B.T.el), lingerMs: ex.lingerMs, leakPx: ex.leakPx, leakTexts: ex.leakTexts, issues: [] };
      if (ex.leakPx > 8) S.issues.push('exit-leak'); if (ex.lingerMs > O.lingerMs) S.issues.push('linger'); if (both) S.issues.push('two-open');
      if (S.issues.length) switches.push(S);
      await closeAll0();
    }
    removeEventListener('click', blockNav, true);
    for (const e of frozen) { e.style.removeProperty('transition'); delete e.dataset.sdrFrozen; }
    // closed popups must stay invisible: at the top of the page and after scrolling (headers often change when scrolled)
    const closedVisible = [];
    const ctlTargets = [...document.querySelectorAll('[aria-expanded="false"][aria-controls]')].map(t => ({ t, el: document.getElementById(t.getAttribute('aria-controls')) })).filter(x => x.el);
    const watched = [...state.map(s => ({ t: s.T.el, el: s.root, lv: s.lv })), ...ctlTargets.filter(x => !state.some(s => s.root === x.el)).map(x => ({ t: x.t, el: x.el, lv: textLeaves(x.el).slice(0, 40) }))];
    // a backdrop that hides what scrolls under it: near-opaque color, an image/gradient, or a blur behind a tint
    // content showing through the open gap around a floating (detached) sticky header: the header box sits below the top
    // edge or narrower than the screen, nothing paints the strip, and page text slides through it sliced in half
    const headerGap = sh => {
      if (!headerBox(sh)) return;
      const cwN = CW(), boxes = [sh, ...sh.querySelectorAll('*')].filter(c => { const r = c.getBoundingClientRect(); return r.width > cwN * 0.4 && r.height > 20 && r.bottom > 0 && r.top < VH() * 0.4 && shown(c) && covers(c); });
      const P = union(boxes.map(b => b.getBoundingClientRect())); if (!P) return;
      const strips = [];
      if (P.top > 3) strips.push({ side: 'above', left: 0, top: 0, right: cwN, bottom: P.top });
      if (P.left > 8) strips.push({ side: 'left', left: 0, top: Math.max(0, P.top), right: P.left, bottom: P.bottom });
      if (cwN - P.right > 8) strips.push({ side: 'right', left: P.right, top: Math.max(0, P.top), right: cwN, bottom: P.bottom });
      for (const st of strips) {
        if (page.headerGap.some(g => g.side === st.side && g.scrollY === R(scrollY))) continue;
        const hits = [];
        for (const e of leaves) {
          if (hits.length >= 6) break;
          if (sh.contains(e) || !e.isConnected) continue;
          let fixedAnc = false; for (let c = e; c && c !== document.body; c = c.parentElement) if (/fixed|sticky/.test(cs(c).position)) { fixedAnc = true; break; }
          if (fixedAnc) continue;
          for (const r of textRects(e)) {
            const l = Math.max(r.left, st.left), rt = Math.min(r.right, st.right), t = Math.max(r.top, st.top), b = Math.min(r.bottom, st.bottom);
            if (rt - l < 6 || b - t < 4) continue;
            // look through the header's transparent wrappers (they take the hit but paint nothing)
            const hit = document.elementsFromPoint((l + rt) / 2, (t + b) / 2).find(h => !(sh.contains(h) && !covers(h)));
            if (hit && (hit === e || e.contains(hit))) { hits.push({ text: label(e), cut: r.top < st.top - 1 || r.bottom > st.bottom + 1 || r.top < 0 }); break; }
          }
        }
        if (hits.length) page.headerGap.push({ header: sel(sh), side: st.side, gapPx: R(st.side === 'above' ? st.bottom : st.right - st.left), scrollY: R(scrollY), texts: hits.map(h => h.text), sliced: hits.filter(h => h.cut).length });
      }
    };
    const maxY = Math.max(0, document.documentElement.scrollHeight - VH());
    for (const y of [0, Math.min(VH() * 1.5, maxY), ...(maxY > VH() * 2 ? [Math.round(maxY / 2), maxY] : [])]) {
      instant(Math.max(0, y)); await sleep(300); await waitAnims();
      // the sticky header must paint above the content scrolling under it
      const sh = y > 0 && stickyHeader();
      if (y > 0) headerGap(sh);
      const hbx = headerBox(sh); if (sh && hbx) { const r = { left: hbx.left, top: hbx.top, width: hbx.right - hbx.left, height: hbx.bottom - hbx.top }; for (const fx of [0.25, 0.5, 0.75]) { const x = r.left + r.width * fx, yy = r.top + r.height / 2; if (yy < 0 || yy > VH()) continue; const hit = document.elementFromPoint(x, yy); if (hit && !sh.contains(hit) && !hit.contains(sh) && !page.headerCovered.some(h => h.by === sel(hit))) page.headerCovered.push({ header: sel(sh), by: sel(hit), at: [R(x), R(yy)], scrollY: R(scrollY) }); } }
      for (const w of watched) {
        if (w.t.getAttribute?.('aria-expanded') === 'true') continue;
        const vis = w.lv.filter(l => { if (!shown(l)) return false; const r = union(textRects(l)); return r && r.bottom > 0 && r.top < VH() && r.right > 0 && r.left < CW(); });
        if (vis.length && !closedVisible.some(c => c.root === sel(w.el) && c.scrollY === R(scrollY))) closedVisible.push({ trigger: label(w.t) || sel(w.t), root: sel(w.el), scrollY: R(scrollY), texts: vis.slice(0, 5).map(label), top: R(Math.min(...vis.map(l => l.getBoundingClientRect().top))) });
      }
    }
    // keyboard focus hidden under the sticky header or a fixed bar (WCAG 2.4.11). Shift+Tab moving up the page scrolls
    // just enough to show the control, so it lands at the top edge (minus scroll-padding-top): do that, then hit-test it
    {
      const sh = stickyHeader();
      const fx = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[tabindex]:not([tabindex="-1"])')]
        .filter(c => shown(c) && !srOnly(c) && !(sh && sh.contains(c)) && !c.closest('[aria-hidden=true],[inert]'));
      const step = Math.max(1, Math.ceil(fx.length / 60));
      for (let i = 0; i < fx.length && page.focusObscured.length < 25; i += step) {
        const c = fx[i];
        let inFixed = false; for (let a = c; a && a !== document.body; a = a.parentElement) if (/fixed|sticky/.test(cs(a).position)) { inFixed = true; break; }
        if (inFixed) continue;
        const top = c.getBoundingClientRect().top + scrollY; if (top < VH()) continue; // already on the first screen
        instant(top + VH()); await frame();
        c.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); c.focus({ preventScroll: true }); await frame(); await frame();
        const r = c.getBoundingClientRect();
        const pts = [[r.left + r.width / 2, r.top + Math.min(r.height / 2, 6)], [r.left + r.width / 2, r.top + r.height / 2], [r.left + r.width / 2, r.bottom - Math.min(r.height / 2, 6)]];
        let by = null, hidden = 0;
        // fully hidden = every sample point is under something painted (transparent wrappers of fixed bars don't count)
        const fixedAnc = h => { for (let a = h; a && a !== document.body; a = a.parentElement) if (/fixed|sticky/.test(cs(a).position)) return a; return null; };
        for (const [x, y] of pts) { if (y < 0 || y > VH()) { hidden++; continue; } const h = document.elementsFromPoint(Math.min(Math.max(x, 1), CW() - 1), y).find(h => !(fixedAnc(h) && !covers(h) && !h.contains(c))); if (h && h !== c && !c.contains(h) && !h.contains(c)) { hidden++; by = by || h; } }
        if (hidden === pts.length && by) { let f = by; for (let a = by; a && a !== document.body; a = a.parentElement) if (/fixed|sticky/.test(cs(a).position)) { f = a; break; } if (f !== by || /fixed|sticky/.test(cs(f).position)) page.focusObscured.push({ sel: sel(c), text: label(c), by: sel(f), top: R(r.top), scrollPaddingTop: cs(document.documentElement).scrollPaddingTop }); }
        c.blur();
      }
    }
    instant(0); await sleep(100);
    // text spacing (WCAG 1.4.12): readers who raise line height, letter and word spacing must not lose text. Apply the
    // WCAG values and report boxes that start cutting text or text that starts spilling out of its button or badge
    {
      const boxed = [...document.querySelectorAll('body *')].filter(e => { if (!shown(e) || srOnly(e) || inertish(e) || skewed(e)) return false; const s = cs(e); return (s.overflowX !== 'visible' || s.overflowY !== 'visible' || /^(BUTTON|A)$/.test(e.tagName) || e.getAttribute('role') === 'button') && (e.innerText || '').trim().length > 1 && e.getBoundingClientRect().height < VH(); }).slice(0, 600);
      const spill = e => { const t = union(textLeaves(e).filter(l => !srOnly(l)).flatMap(textRects)), b = e.getBoundingClientRect(); return t ? Math.max(b.left - t.left, t.right - b.right, b.top - t.top, t.bottom - b.bottom) : 0; };
      const before = new Map(boxed.map(e => [e, [e.scrollWidth - e.clientWidth, e.scrollHeight - e.clientHeight, spill(e)]]));
      const ts = document.createElement('style'); ts.id = 'sdr-text-spacing';
      ts.textContent = '*:not(svg):not(svg *){line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';
      document.head.appendChild(ts); await frame(); await sleep(60);
      for (const e of boxed) {
        if (page.textSpacing.length >= 12) break; if (!e.isConnected) continue;
        const [w0, h0, t0] = before.get(e), s = cs(e), dw = e.scrollWidth - e.clientWidth - Math.max(0, w0), dh = e.scrollHeight - e.clientHeight - Math.max(0, h0);
        if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none') || w0 > e.clientWidth * 0.3) continue;
        const clipX = s.overflowX !== 'visible' && !/auto|scroll/.test(s.overflowX), clipY = s.overflowY !== 'visible' && !/auto|scroll/.test(s.overflowY);
        if ((clipX && dw > 2) || (clipY && dh > 2)) { if (!page.textSpacing.some(x => e.contains(document.querySelector(x.sel)))) page.textSpacing.push({ sel: sel(e), text: label(e), how: 'cut', px: R(Math.max(clipX ? dw : 0, clipY ? dh : 0)), height: s.height, maxHeight: s.maxHeight }); continue; }
        if (/^(BUTTON|A)$/.test(e.tagName) || e.getAttribute('role') === 'button') {
          if (!isBox(e)) continue; const out = spill(e);
          if (out > 3 && out > Math.max(0, t0) + 2) page.textSpacing.push({ sel: sel(e), text: label(e), how: 'spills', px: R(out), height: s.height });
        }
      }
      ts.remove(); await frame();
    }
    instant(0);
    hoverStyle.remove(); if (settleStyle) settleStyle.media = 'all';
    // for screenshots: __sdr.reopen(i) opens popup i again, __sdr.closeAll() closes everything
    const reopen = async i => { const s = state[i]; if (!s) return 'no popup ' + i; if (!hoverStyle.isConnected) document.head.appendChild(hoverStyle); instant(0); await open(s.T); const r = s.root.getBoundingClientRect(); return { i, trigger: label(s.T.el), rect: [R(r.left), R(r.top), R(r.right), R(r.bottom)] }; };
    const closeAll = async () => { for (const s of state) { if (s.T.how === 'hover') closeHover(s.T); else if (s.T.el.getAttribute('aria-expanded') === 'true') s.T.el.click(); } document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); hoverStyle.remove(); await waitAnims(); return 'closed'; };
    try { window.__sdr = Object.assign(window.__sdr || {}, { reopen, closeAll }); } catch (e) { /* read-only window */ }
    const counts = { triggers: trig.length, popupIssues: popups.length, switchIssues: switches.length, closedVisible: closedVisible.length };
    for (const [k, v] of Object.entries(page)) if (Array.isArray(v) && v.length) counts[k] = v.length;
    if (page.horizontalScroll > 1) counts.horizontalScroll = page.horizontalScroll;
    for (const k of ['duplicated', 'missing', 'wrapped']) if (page.nav?.[k]) counts['nav-' + k] = true;
    if (page.loadCls > 0.1) counts.loadCls = page.loadCls;
    for (const k of ['title', 'lang', 'favicon']) if (page.meta && !page.meta[k]) counts['no-' + k] = true;
    return { counts, popups, switches, closedVisible, ok, noChange, untested, page };
  };
  try { window.__sdr = Object.assign(window.__sdr || {}, { basics: run }); } catch (e) { /* read-only window */ }
  // inside bundle.js only register: running would open menus in the measuring tab at paste time
  if (window.__SDR_BUNDLE) return 'basics ready';
  return run();
})()
