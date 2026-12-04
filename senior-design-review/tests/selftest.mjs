#!/usr/bin/env node
// senior-design-review self-test: run after changing settle.js, measure.js, space.js or basics.js.
// Serves tests/fixture-space.html, tests/fixture-basics.html and tests/fixture-header-gap.html, captures them with capture-cdp.mjs (needs Chrome or Edge; --chrome <path> if not found)
// at three sizes, and checks that every planted defect is found and the well-spaced controls are not flagged.
// Usage: node tests/selftest.mjs [--chrome <path>]
import { createServer } from 'node:http';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = { '/fixture-space.html': readFileSync(join(here, 'fixture-space.html')), '/fixture-basics.html': readFileSync(join(here, 'fixture-basics.html')), '/fixture-header-gap.html': readFileSync(join(here, 'fixture-header-gap.html')) };
const server = createServer((req, res) => {
  const f = fixtures[req.url.split('?')[0]];
  if (f) { res.writeHead(200, { 'content-type': 'text/html' }); res.end(f); }
  else { res.writeHead(404); res.end('not found'); }
}).listen(0);
const port = server.address().port, out = join(tmpdir(), `sdr-selftest-${port}`);
const chrome = process.argv.includes('--chrome') ? ['--chrome', process.argv[process.argv.indexOf('--chrome') + 1]] : [];
// async spawn: a synchronous one would block this process's server while the capture waits on it
const capture = (page, viewports, dir) => new Promise(res => {
  const p = spawn(process.execPath, [join(here, '..', 'scripts', 'capture-cdp.mjs'), '--url', `http://localhost:${port}`, '--pages', page,
    '--viewports', viewports, '--out', dir, '--full', 'false', ...chrome]);
  let log = ''; p.stdout.on('data', d => log += d); p.stderr.on('data', d => log += d);
  p.on('close', status => res({ status, log }));
});
const outB = out + '-basics', outG = out + '-gap';
const [run, runB, runG] = [await capture('/fixture-space.html', '1440x900,1366x650,390x844', out), await capture('/fixture-basics.html', '1280x800', outB), await capture('/fixture-header-gap.html', '1280x800,390x844', outG)];
server.close();
if (run.status !== 0) { console.error(run.log); process.exit(1); }
if (runB.status !== 0) { console.error(runB.log); process.exit(1); }
if (runG.status !== 0) { console.error(runG.log); process.exit(1); }

const m = Object.fromEntries(readdirSync(join(out, 'measure')).map(f => [f.match(/(\d+x\d+)/)[1], JSON.parse(readFileSync(join(out, 'measure', f), 'utf8'))]));
let failed = 0;
const check = (name, ok) => { console.log(`${ok ? 'pass' : 'FAIL'}  ${name}`); if (!ok) failed++; };
const S = vp => m[vp].space;
for (const vp of ['1440x900', '1366x650']) {
  const s = S(vp);
  check(`${vp} empty band before the reviews heading`, s.oversizedGaps.some(g => g.below.text.startsWith('Read what our clients') && g.kind.startsWith('empty-band') && g.sources.length));
  check(`${vp} disclaimer touches its band's bottom edge`, s.edgeIssues.some(e => e.sel === '#disclaimer' && e.touching.includes('bottom') && e.cause.length));
  check(`${vp} photo touches its band's top edge`, s.edgeIssues.some(e => e.sel === '#photo' && e.touching.includes('top')));
  check(`${vp} short column beside a tall card -> sticky, overflow blocker named`, s.columns.some(c => c.short.sel === '#short-col' && c.suggest.startsWith('sticky') && /#unequal overflow hidden/.test(c.stickyBlockedBy || '')));
  check(`${vp} under-filled feature cards (min-height)`, s.underfilled.some(u => u.sel.includes('feat') && u.minHeight === '240px'));
  check(`${vp} stranded action row`, s.orphanActions.some(o => o.sel === '#orphan-row'));
  check(`${vp} far action in the reviews row`, s.farActions.some(f => f.sel === '#far-btn'));
  check(`${vp} cramped paragraphs`, s.crampedText.length >= 1);
  check(`${vp} heading closer to the previous block`, s.headingProximity.some(h => h.text.startsWith('Heading that floats')));
  check(`${vp} sticky header below a utility bar measured as chrome`, s.headerBottom === 120 && !s.edgeIssues.some(e => e.text.startsWith('Header')));
  check(`${vp} JS animation stuck at opacity 0.001 forced visible`, m[vp].settle.forced.some(f => f.sel === '#js-anim'));
  check(`${vp} scroll-reveal paragraph forced visible, not empty`, m[vp].settle.forcedVisible >= 1 && !s.headingProximity.some(h => h.text.startsWith('Revealed')));
  check(`${vp} fade-in wrapper around an image forced visible`, m[vp].settle.forced.some(f => f.sel === '#rev-img'));
  check(`${vp} sticky stacking cards counted as content`, !s.oversizedGaps.some(g => g.below.text.startsWith('Path 2') || g.above.text.startsWith('Two paths')));
  check(`${vp} eyebrow label and side-by-side heading not flagged`, !s.headingProximity.some(h => /eyebrow|beside its content/.test(h.text)));
  check(`${vp} well-spaced section not flagged`, !s.edgeIssues.some(e => e.sel.includes('good')) && !s.underfilled.some(u => u.sel.includes('good')) && !s.sparseSections.some(x => x.sel === '#good'));
}
check('sr-only heading not measured for contrast', !m['1440x900'].contrastIssues.some(c => c.text.startsWith('Site information')));
check('text over an <img> flagged overImage, not a computed failure', m['1440x900'].contrastIssues.some(c => c.text.startsWith('White text on a photo') && c.overImage));
check('1366x650 first screen measured', S('1366x650').firstScreen && typeof S('1366x650').firstScreen.fits === 'boolean');
check('390x844 fixed bottom bar measured', S('390x844').bottomBar === 64);
check('390x844 columns stack (no column findings)', S('390x844').columns.length === 0);
check('390x844 viewport meta read', m['390x844'].viewportMeta?.includes('width=device-width'));
// basics gate (tests/fixture-basics.html at 1280x800)
const b = JSON.parse(readFileSync(join(outB, 'measure', readdirSync(join(outB, 'measure'))[0]), 'utf8')).basics;
const pop = t => b.popups.find(p => p.trigger.text === t);
check('basics ran without error', b && !b.error && b.counts.triggers >= 8);
check('centered mega panel off the left edge', pop('Wide')?.issues.includes('off-left') && pop('Wide').overflow.left > 100);
check('tidy dropdown not flagged', !pop('Fine') && b.ok.some(o => o.startsWith('Fine')));
check('tall menu in the sticky header: last items below the screen', pop('Tall')?.issues.includes('off-bottom') && pop('Tall').issues.includes('unreachable'));
check('menu sliding above the header while closing', pop('Slide')?.issues.includes('exit-leak'));
check('closed panel still visible above the header', b.closedVisible.some(c => c.root === 'div#p-leak'));
check('Escape does not close the menu', pop('Sticky')?.issues.includes('no-escape'));
check('CSS hover menu found and off the right edge', pop('Hover')?.trigger.how === 'hover' && pop('Hover').issues.includes('off-right'));
check('dropdown clipped by an overflow-hidden card', pop('Options')?.issues.includes('clipped') && pop('Options').clippedBy.some(c => c.sel === 'div.card'));
check('popup screenshot taken', !!pop('Wide')?.shot);
check('button label cut off', b.page.textClipped.some(t => t.sel === 'button#cut-label'));
check('text overlapping text', b.page.textOverlap.some(o => [o.aSel, o.bSel].includes('p#over-b')));
check('broken image', b.page.brokenImages.some(i => i.sel === 'img#broken'));
check('paragraph pushed off the right edge', b.page.offscreen.some(o => o.sel === 'p#pushed' && o.side === 'right'));
check('carousel slides and sr-only text not flagged', !b.page.offscreen.some(o => /Slide|Screen reader/.test(o.text)) && !b.page.textClipped.some(t => /Slide/.test(t.text)));
check('menu button and desktop nav shown together', b.page.nav?.duplicated === true);
check('chat bubble covers the last footer link', b.page.covered.some(c => c.sel === 'a#last-link' && c.by === 'div#chat' && c.where === 'bottom'));
check('no fixed element hogging the screen', b.page.fixedHog.length === 0);
check('switching from the sliding menu to the next leaks above the header', b.switches.some(x => x.from === 'Slide' && x.issues.includes('exit-leak')));
check('text sticking out of its badge', b.page.textOutsideBox.some(t => t.sel === 'span#badge' && t.side === 'right'));
check('buttons overlapping', b.page.controlOverlap.some(o => [o.aSel, o.bSel].includes('button#ov-btn2')));
check('stretched image', b.page.distortedImages.some(i => i.sel === 'img#stretched' && i.stretch > 3));
check('icon button with no name', b.page.unlabeled.some(u => u.sel === 'button#icon-only'));
check('tooltip off the left edge', pop('Info')?.trigger.how === 'hover' && pop('Info').issues.includes('off-left'));
check('anchor target under the sticky header; padded one not', b.page.anchorsUnderHeader.some(a => a.href === '#target-sec') && !b.page.anchorsUnderHeader.some(a => a.href === '#ok-sec'));
check('dead same-origin link', b.page.brokenLinks.some(l => l.href === '/nope-page' && l.status === 404));
check('web font that failed', b.page.fontErrors.includes('MissingFace'));
check('dialog: page behind still scrolls, focus stays outside', pop('Open dialog')?.issues.includes('no-scroll-lock') && pop('Open dialog').issues.includes('focus-not-moved'));
check('content painted over the sticky header', b.page.headerCovered.some(h => h.by === 'div.spacer'));
check('secondary nav wraps to a second row', b.page.nav?.wrapped === true);
check('load errors captured (the 404 image)', (b.page.errors || []).some(e => /missing-image|404/.test(e.text)));
check('missing favicon reported, title and lang present', b.counts['no-favicon'] === true && !b.counts['no-title'] && !b.counts['no-lang']);
check('moving list, peeking slide, honeypot field and stacked cards not flagged', !b.page.textClipped.some(t => /Moving item|Peeking slide/.test(t.text)) && !b.page.textOutsideBox.some(t => /Leave this field/.test(t.text)) && !b.page.textOverlap.some(o => [o.aSel, o.bSel].includes('p#stack-back')));
check('inert, skewed off-stage slide: its cut text and overlay button not flagged', !b.page.textClipped.some(t => /Inactive slide|Learn more/.test(t.text)) && !b.page.controlOverlap.some(o => [o.aSel, o.bSel].some(x => /inert-/.test(x))));
check('hover emulation keeps the cascade: panel opened in a layered utility sheet is seen', b.ok.some(o => o.startsWith('Layered')) && !b.noChange.some(n => n.text === 'Layered'));
check('native modal dialog: opened, and Escape (browser behavior) closes it', (b.ok.some(o => o.startsWith('Native dialog')) || pop('Native dialog')) && !pop('Native dialog')?.issues.includes('no-escape') && !pop('Native dialog')?.issues.includes('stuck-open'));
check('full-width opaque sticky header: no gap reported', b.page.headerGap.length === 0);
// floating pill header (tests/fixture-header-gap.html at 1280x800)
const gm = Object.fromEntries(readdirSync(join(outG, 'measure')).map(f => [f.match(/(\d+x\d+)/)[1], JSON.parse(readFileSync(join(outG, 'measure', f), 'utf8')).basics]));
const g = gm['1280x800'], gp = gm['390x844'];
check('zero-height sticky header + blurred pill: text showing through the 16px gap above it', g && g.page.headerGap.some(x => x.header === 'header#float' && x.side === 'above' && x.gapPx === 16 && x.texts.some(t => t.startsWith('Footer link'))));
check('blurred pill counts as covering: nothing reported under the pill itself', g && !g.page.headerCovered.length);
check('text spacing cuts the fixed-height box', b.page.textSpacing.some(t => t.sel === 'div#ts-box' && t.how === 'cut'));
check('Shift+Tab focus lands under the sticky header', b.page.focusObscured.some(f => f.sel === 'a#focus-low' && f.by === 'header'));
check('scroll-padding-top keeps focus clear of the floating header', g && !g.page.focusObscured.some(f => f.sel === 'a#padded-link'));
check('phone form field under 16px (iPhone zooms on tap); 16px one not', gp && gp.page.inputZoom.some(i => i.sel === 'input#phone-field') && !gp.page.inputZoom.some(i => i.sel === 'input#big-field'));
check('no input-zoom check at desktop width', g && g.page.inputZoom.length === 0);
rmSync(outB, { recursive: true, force: true });
rmSync(outG, { recursive: true, force: true });
rmSync(out, { recursive: true, force: true });
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
