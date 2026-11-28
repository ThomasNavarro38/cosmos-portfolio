// The worst-window mark on the live M3 build (Epic 8 retro, item 1): the instrument the NFR-2 record's
// target-run protocol reads, seen once on the shipped build. The dev machine, not the target profile, so
// nothing about framerate follows from it.
// Throwaway, and outside src/, typecheck, the tests and the build.
//
//   node spikes/live-check/worst-window.mjs
//
// One fresh Chrome profile at 1920×1080, DPR 1, over the DevTools protocol (spikes/cdp.mjs): the live / loads,
// 8 s at rest, then 60 wheel steps forward and 60 back over the Rails, 100 ms apart, then the timeline is read.
// Screenshots before the scroll, after the forward steps and after the return are kept, to show whether the
// wheel moved the scene (8.1 could not confirm it). Writes results/worst-window.txt; exits 1 on any failure.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openChrome, sleep } from '../cdp.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const results = join(root, 'spikes/live-check/results');
mkdirSync(results, { recursive: true });
const LIVE = 'https://thomasnavarro38.github.io/cosmos-portfolio/';
const out = [];
const failures = [];
const log = (line) => {
  out.push(line);
  console.log(line);
};
const fail = (line) => {
  failures.push(line);
  log(`  FAIL: ${line}`);
};

const browser = await openChrome();
try {
  const { send, evaluate } = browser;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.bringToFront');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  const version = await send('Browser.getVersion');
  log(`worst window on the live build: ${new Date().toISOString()}, ${LIVE}, ${version.product}, the dev machine (not the target profile)`);
  await send('Page.navigate', { url: LIVE });

  const shot = async (name) => {
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(results, name), Buffer.from(data, 'base64'));
    return name;
  };
  let firstFrame = 0;
  for (let at = 0; at < 60 && firstFrame === 0; at += 1) {
    await sleep(250);
    firstFrame = await evaluate("performance.getEntriesByName('schematic-first-frame').length");
  }
  if (firstFrame === 0) fail('no schematic-first-frame mark within 15 s');
  log(`  landed on ${await evaluate('location.pathname')}, titled "${await evaluate('document.title')}"`);
  await sleep(8000);
  const before = await shot('worst-window-before.png');

  const wheel = async (deltaY) => {
    for (let step = 0; step < 60; step += 1) {
      await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 960, y: 540, deltaX: 0, deltaY });
      await sleep(100);
    }
  };
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 960, y: 540 });
  await wheel(100);
  await sleep(1500);
  const forward = await shot('worst-window-forward.png');
  await wheel(-100);
  await sleep(2500);
  const back = await shot('worst-window-back.png');
  log(`  scroll: 60 wheel steps forward (deltaY 100) and 60 back, 100 ms apart; screenshots ${before}, ${forward}, ${back}`);

  const entries = await evaluate("JSON.stringify(performance.getEntriesByName('scene-worst-window').map((entry) => ({ type: entry.entryType, detail: entry.detail })))");
  const marks = JSON.parse(entries);
  log(`  scene-worst-window entries: ${marks.length}`);
  for (const mark of marks) log(`    ${mark.type} ${JSON.stringify(mark.detail)}`);
  if (marks.length !== 1) fail(`expected exactly one scene-worst-window entry, found ${marks.length}`);
  else {
    const detail = marks[0].detail ?? {};
    const keys = Object.keys(detail).sort().join(',');
    if (keys !== 'fps,frames,gaps,seconds') fail(`the detail's keys are ${keys}, not fps, frames, gaps, seconds`);
    if (!(typeof detail.fps === 'number' && Number.isFinite(detail.fps))) fail(`detail.fps is not a finite number: ${detail.fps}`);
    if (!(detail.seconds >= 5)) fail(`detail.seconds is below the 5 s window: ${detail.seconds}`);
  }
  log(`  schematic-first-frame entries: ${await evaluate("performance.getEntriesByName('schematic-first-frame').length")}`);
  log(failures.length === 0 ? 'PASS: the mark is on the shipped build, one entry with its four fields (a dev-machine reading, not a framerate result)' : `FAIL: ${failures.length} check(s)`);
} catch (error) {
  fail(`the run stopped: ${error.message}`);
} finally {
  await browser.close();
  writeFileSync(join(results, 'worst-window.txt'), `${out.join('\n')}\n`);
}
process.exit(failures.length === 0 ? 0 : 1);
