// The spike drivers' one Chrome DevTools Protocol helper: launch a visible Chrome in a fresh profile, a send
// that always settles (a reply, a protocol error, a timeout or the socket closing), an evaluate that throws
// the page's exception, and the rule that finds the realism chunk in a build.
// Throwaway tooling, outside src/, typecheck, the tests and the build. Its rules: node --test spikes/cdp.test.mjs
import { spawn } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/**
 * The realism chunk in a build's assets folder, as `assets/<name>`: the one script that names a map and also
 * decodes it. Naming a map alone is not enough, because the Colophon's credits name the maps too (Epic 8).
 */
export function findRealismChunk(assetsDir) {
  const holding = readdirSync(assetsDir).filter((name) => {
    if (!name.endsWith('.js')) return false;
    const text = readFileSync(join(assetsDir, name), 'utf8');
    return text.includes('.webp') && text.includes('imageOrientation');
  });
  if (holding.length !== 1) throw new Error(`expected one realism chunk, found ${JSON.stringify(holding.sort())}`);
  return `assets/${holding[0]}`;
}

/**
 * A session over a WebSocket-like object (`send`, `onmessage`, `onclose`). Every `send` settles: with its
 * result, on a protocol error, after `timeoutMs` with no reply, or when the socket closes. Events go to
 * `onEvent(method, params)`.
 */
export function createSession(socket, { timeoutMs = 30_000, onEvent = () => {} } = {}) {
  let nextId = 0;
  const waiting = new Map();
  const settle = (id) => {
    const entry = waiting.get(id);
    if (entry === undefined) return undefined;
    waiting.delete(id);
    clearTimeout(entry.timer);
    return entry;
  };
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined) {
      const entry = settle(message.id);
      if (entry === undefined) return;
      if (message.error) entry.failed(new Error(`${entry.method}: ${message.error.message}`));
      else entry.done(message.result);
      return;
    }
    if (message.method !== undefined) onEvent(message.method, message.params);
  };
  socket.onclose = () => {
    for (const id of [...waiting.keys()]) {
      const entry = settle(id);
      entry?.failed(new Error(`${entry.method}: socket closed before a reply`));
    }
  };
  const send = (method, params = {}) =>
    new Promise((done, failed) => {
      nextId += 1;
      const id = nextId;
      const timer = setTimeout(() => settle(id)?.failed(new Error(`${method}: no reply within ${timeoutMs} ms`)), timeoutMs);
      waiting.set(id, { method, done, failed, timer });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (reply.exceptionDetails !== undefined) throw new Error(`evaluate: ${reply.exceptionDetails.exception?.description ?? reply.exceptionDetails.text}`);
    return reply.result.value;
  };
  return { send, evaluate };
}

/** A free local port, asked of the OS rather than guessed, so a driver never attaches to someone else's Chrome. */
async function freePort() {
  const server = createServer();
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}

/** Ends Chrome and every child it started (on Windows `kill` ends the parent alone), then removes the profile. */
async function endChrome(chrome, profile) {
  if (process.platform === 'win32' && chrome.pid !== undefined) {
    await new Promise((done) => spawn('taskkill', ['/pid', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }).on('close', done).on('error', done));
  } else chrome.kill();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      rmSync(profile, { recursive: true, force: true });
      return;
    } catch {
      await sleep(400);
    }
  }
}

/**
 * A visible Chrome in a fresh profile, with one page target driven over its WebSocket. Returns the session
 * (`send`, `evaluate`) and `close`. If the page target or its socket never comes up, Chrome and the profile
 * are cleaned up before the error is thrown.
 */
export async function openChrome({ windowSize = '1920,1080', timeoutMs = 30_000, onEvent } = {}) {
  const port = await freePort();
  const profile = mkdtempSync(join(tmpdir(), 'cdp-'));
  const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', `--window-size=${windowSize}`, 'about:blank'], { stdio: 'ignore' });
  try {
    let targets = [];
    for (let at = 0; at < 50 && targets.length === 0; at += 1) {
      await sleep(200);
      try {
        targets = (await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(2000) })).json()).filter((target) => target.type === 'page');
      } catch {
        // Not listening yet.
      }
    }
    if (targets.length === 0) throw new Error('Chrome did not answer');
    const socket = new WebSocket(targets[0].webSocketDebuggerUrl);
    await new Promise((done, failed) => {
      socket.onopen = done;
      socket.onerror = () => failed(new Error('the page target socket did not open'));
    });
    const session = createSession(socket, { timeoutMs, onEvent });
    const close = async () => {
      socket.close();
      await endChrome(chrome, profile);
    };
    return { ...session, close };
  } catch (error) {
    await endChrome(chrome, profile);
    throw error;
  }
}
