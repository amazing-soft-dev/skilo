#!/usr/bin/env node
// senior-design-review: batch capture without Playwright.
// Drives an installed Chrome or Edge over the DevTools protocol (Node >= 22, global WebSocket).
// Same output layout as capture.mjs.
//
// Usage:
//   node capture-cdp.mjs --url http://localhost:3000 --pages /,/pricing --out .design-review/runs/2026-01-31
//   Options:
//     --viewports core | extended | fold | sweep | all | 390x844,1440x900   (default: core)
//     --themes light,dark                                    (default: light)
//     --dark-class dark        also add this class to <html> for dark (class-based themes)
//     --breakpoints 640,768    add each breakpoint -1px and +1px at 900px height
//     --basics false           skip the basics gate (basics.js: popups, clipped/overlapping text, broken images, covered controls)
//     --measure path           measurement script to evaluate (default: measure.js beside this script)
//     --wait 900               extra ms to wait after load (animations)
//     --full false             skip the full-page screenshots
//     --chrome path            browser executable (default: Chrome/Edge in the usual Windows, macOS or Linux location, or CHROME_PATH)
//     --opts lens.json         space thresholds from the lens (JSON object or file; see references/passes/space-gaps.md)
//
// Run with --help for this text. Exits with code 1 when --url or --out is missing.

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));

// Checked before anything is read or launched, so a missing argument prints the usage instead of a stack trace.
const text = k => typeof args[k] === 'string';
if (args.help || !text('url') || !text('out')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1).filter((l, i, a) => a.slice(0, i + 1).every(x => x.startsWith('//'))).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(args.help ? 0 : 1);
}
const measureFile = text('measure') ? resolve(args.measure) : join(here, 'measure.js');
if (!existsSync(measureFile)) {
  console.error(`Measurement script not found: ${measureFile}`);
  process.exit(1);
}

const VIEWPORTS = {
  // in-between desktop widths: where nav menus switch and popups positioned for one width run off the screen
  sweep: ['1024x800', '1100x800', '1180x800', '1240x800', '1280x800', '1366x800', '1440x800', '1536x800', '1680x900'],
  core: ['360x800', '390x844', '768x1024', '1024x768', '1280x800', '1440x900', '1920x1080'],
  // short screens: laptop height after browser bars and 125% zoom, phones with browser bars
  fold: ['1280x620', '1366x650', '1440x700', '1536x730', '390x664', '360x640'],
  extended: ['320x568', '430x932', '844x390', '820x1180', '1366x768', '1536x864', '2560x1440', '3440x1440'],
};
const vpArg = String(args.viewports || 'core');
let viewports = vpArg === 'all' ? [...VIEWPORTS.core, ...VIEWPORTS.extended, ...VIEWPORTS.fold] : VIEWPORTS[vpArg] ? [...VIEWPORTS[vpArg]] : vpArg.split(',');
if (args.breakpoints) for (const b of String(args.breakpoints).split(',').map(Number)) viewports.push(`${b - 1}x900`, `${b + 1}x900`);
viewports = [...new Set(viewports)].map(v => { const [w, h] = v.split('x').map(Number); return { w, h }; });
const pages = String(args.pages || '/').split(',');
const themes = String(args.themes || 'light').split(',');
const out = resolve(String(args.out));
const measureSrc = readFileSync(measureFile, 'utf8');
const spaceSrc = readFileSync(join(here, 'space.js'), 'utf8');
const settleSrc = readFileSync(join(here, 'settle.js'), 'utf8');
const basicsSrc = readFileSync(join(here, 'basics.js'), 'utf8');
const optsArg = text('opts') ? String(args.opts) : '';
const spaceOpts = !optsArg ? {} : optsArg.trim().startsWith('{') ? JSON.parse(optsArg) : JSON.parse(readFileSync(optsArg, 'utf8'));
const full = args.full !== 'false';
const slug = p => (p.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-') || 'home').toLowerCase();

const chromePaths = [text('chrome') && String(args.chrome), process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'].filter(Boolean);
const chrome = chromePaths.find(p => existsSync(p));
if (!chrome) {
  console.error('No Chrome or Edge found. Pass --chrome <path> or set CHROME_PATH, or use capture.mjs (Playwright) or a browser tool.');
  process.exit(1);
}
const port = 9333 + Math.floor(Math.random() * 500);
const profile = join(tmpdir(), `sdr-cdp-${port}`);
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ver;
for (let i = 0; i < 50 && !ver; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await sleep(200); } }
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const listeners = [];
// page errors for the basics gate: uncaught exceptions, console.error, failed requests (404 images, scripts, fonts)
let pageErrors = [];
const onEvent = m => {
  const add = (kind, text) => { if (pageErrors.length < 30 && text) pageErrors.push({ kind, text: String(text).slice(0, 200) }); };
  if (m.method === 'Runtime.exceptionThrown') add('exception', m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') add('console', m.params.args?.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') add(m.params.entry.source, `${m.params.entry.text} ${m.params.entry.url || ''}`.trim());
};
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); } else { listeners.forEach(l => l(m)); onEvent(m); } });
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
const waitLoad = () => new Promise(r => { const t = setTimeout(r, 30000); listeners.push(m => { if (m.method === 'Page.loadEventFired') { clearTimeout(t); r(); } }); });
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const summary = [];
for (const { theme, vp } of themes.flatMap(theme => viewports.map(vp => ({ theme, vp })))) {
  const mobile = vp.w < 768;
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: theme === 'dark' ? 'dark' : 'light' }] });
  await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile });
  for (const p of pages) {
    const name = `${vp.w}x${vp.h}-${theme}`, dir = join(out, 'screenshots', slug(p));
    const entry = { page: p, viewport: `${vp.w}x${vp.h}`, theme };
    try {
      pageErrors = [];
      const loaded = waitLoad();
      await send('Page.navigate', { url: new URL(p, String(args.url)).href });
      await loaded; listeners.length = 0;
      if (theme === 'dark' && text('dark-class')) await evaluate(`document.documentElement.classList.add(${JSON.stringify(args['dark-class'])}), 1`);
      await evaluate('document.fonts.ready.then(() => 1)');
      await sleep(Number(args.wait || 900));
      // final visible state: reveal-on-scroll and entrance animations jumped to their end (see settle.js)
      const settled = await evaluate(settleSrc);
      mkdirSync(dir, { recursive: true });
      const fold = await send('Page.captureScreenshot', { format: 'png' });
      writeFileSync(join(dir, `${name}-fold.png`), Buffer.from(fold.data, 'base64'));
      if (full) {
        const h = await evaluate('Math.min(document.documentElement.scrollHeight, 16000)');
        const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70, captureBeyondViewport: true, clip: { x: 0, y: 0, width: vp.w, height: h, scale: mobile ? 0.5 : 1 } });
        writeFileSync(join(dir, `${name}-full.jpg`), Buffer.from(shot.data, 'base64'));
        await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: mobile ? 2 : 1, mobile });
      }
      await evaluate('scrollTo(0,0)'); await sleep(200);
      const m = await evaluate(measureSrc);
      await evaluate(`window.__SDR_OPTS = ${JSON.stringify(spaceOpts)}, 1`);
      m.space = await evaluate(spaceSrc);
      m.settle = settled;
      const errorsAtLoad = pageErrors.slice();
      // basics gate last: it opens menus and scrolls. Each popup with an issue gets its own screenshot, opened again.
      if (args.basics !== 'false') {
        try {
          m.basics = await evaluate(basicsSrc);
          // errors while loading, before basics clicked anything (its own clicks can log errors that are not the page's)
          if (m.basics?.page) { m.basics.page.errors = errorsAtLoad; if (errorsAtLoad.length) m.basics.counts.errors = errorsAtLoad.length; }
          for (const P of (m.basics?.popups || []).slice(0, 8)) {
            await evaluate(`window.__sdr.reopen(${P.i})`);
            const shot = await send('Page.captureScreenshot', { format: 'png' });
            P.shot = join(dir, `${name}-popup-${P.i}.png`); writeFileSync(P.shot, Buffer.from(shot.data, 'base64'));
            await evaluate('window.__sdr.closeAll()');
          }
        } catch (e) { m.basics = { error: String(e.message || e).split('\n')[0] }; }
      }
      mkdirSync(join(out, 'measure'), { recursive: true });
      writeFileSync(join(out, 'measure', `${slug(p)}-${name}.json`), JSON.stringify(m, null, 2));
      Object.assign(entry, { ok: true, overflow: m.horizontalOverflow, contrastIssues: m.contrastIssues.length, smallTargets: m.smallTargets.length, cardSets: m.cardSets.length, longLines: m.lineLengthIssues.length, fieldBoundaries: m.fieldBoundaryIssues.length, truncatedPlaceholders: m.placeholderTruncated.length, spaceGaps: m.space.oversizedGaps.length, edges: m.space.edgeIssues.length, firstScreenFits: m.space.firstScreen?.fits ?? null, basics: m.basics?.counts ? Object.entries(m.basics.counts).filter(([k, v]) => k !== 'triggers' && v).map(([k, v]) => v === true ? k : `${k}=${v}`).join(',') || 'clean' : (m.basics?.error ? 'error' : null) });
    } catch (e) { Object.assign(entry, { ok: false, error: String(e.message || e).split('\n')[0] }); }
    summary.push(entry);
    console.log(entry.ok ? `ok   ${p} @ ${entry.viewport} ${theme}  contrast:${entry.contrastIssues} targets:${entry.smallTargets} fields:${entry.fieldBoundaries} overflow:${entry.overflow} gaps:${entry.spaceGaps} edges:${entry.edges} fold:${entry.firstScreenFits} basics:${entry.basics}` : `FAIL ${p} @ ${entry.viewport} ${theme}  ${entry.error}`);
  }
}
mkdirSync(out, { recursive: true });
const sumFile = join(out, 'capture-summary.json');
const prev = existsSync(sumFile) ? JSON.parse(readFileSync(sumFile, 'utf8')) : [];
writeFileSync(sumFile, JSON.stringify([...prev, ...summary], null, 2));
ws.close(); proc.kill();
console.log(`\n${summary.filter(s => s.ok).length}/${summary.length} captures -> ${out}`);
