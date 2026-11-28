// The shared spike driver's rules, run with: node --test spikes/cdp.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createSession, findRealismChunk } from './cdp.mjs';

/** A socket double: it records what is sent and lets the test deliver replies, or close it. */
function fakeSocket() {
  const sent = [];
  const socket = { sent, onmessage: null, onclose: null, send: (text) => sent.push(JSON.parse(text)), close: () => socket.onclose?.() };
  socket.reply = (message) => socket.onmessage?.({ data: JSON.stringify(message) });
  return socket;
}

test('send resolves with the result its id answers, and rejects on a protocol error', async () => {
  const socket = fakeSocket();
  const session = createSession(socket, { timeoutMs: 1000 });
  const ok = session.send('Page.enable');
  const bad = session.send('Page.navigate', { url: 'x' });
  socket.reply({ id: socket.sent[1].id, error: { message: 'invalid url' } });
  socket.reply({ id: socket.sent[0].id, result: { done: true } });
  assert.deepEqual(await ok, { done: true });
  await assert.rejects(bad, /Page\.navigate: invalid url/);
});

test('send rejects when no reply comes within the timeout, so a driver never hangs', async () => {
  const session = createSession(fakeSocket(), { timeoutMs: 20 });
  await assert.rejects(session.send('Runtime.evaluate'), /Runtime\.evaluate: no reply within 20 ms/);
});

test('every pending send rejects when the socket closes', async () => {
  const socket = fakeSocket();
  const session = createSession(socket, { timeoutMs: 1000 });
  const pending = [session.send('A.one'), session.send('B.two')];
  socket.close();
  for (const promise of pending) await assert.rejects(promise, /socket closed/);
});

test('evaluate returns the value, and throws the page exception instead of returning undefined', async () => {
  const socket = fakeSocket();
  const session = createSession(socket, { timeoutMs: 1000 });
  const value = session.evaluate('1 + 1');
  socket.reply({ id: socket.sent[0].id, result: { result: { value: 2 } } });
  assert.equal(await value, 2);
  const thrown = session.evaluate('null.x');
  socket.reply({ id: socket.sent[1].id, result: { result: {}, exceptionDetails: { text: 'Uncaught', exception: { description: "TypeError: Cannot read properties of null (reading 'x')" } } } });
  await assert.rejects(thrown, /evaluate: TypeError: Cannot read properties of null/);
});

test('events go to the listener, replies do not', () => {
  const socket = fakeSocket();
  const seen = [];
  createSession(socket, { timeoutMs: 1000, onEvent: (method, params) => seen.push([method, params]) });
  socket.reply({ method: 'Network.requestWillBeSent', params: { requestId: '1' } });
  socket.reply({ id: 99, result: {} });
  assert.deepEqual(seen, [['Network.requestWillBeSent', { requestId: '1' }]]);
});

test('the realism chunk is the one script that names a map and decodes it; none or two fails loudly', () => {
  const dir = mkdtempSync(join(tmpdir(), 'cdp-test-'));
  try {
    const assets = join(dir, 'assets');
    mkdirSync(assets);
    writeFileSync(join(assets, 'colophon-a.js'), "const line = 'moon.webp: credit';");
    writeFileSync(join(assets, 'realism-b.js'), "load('textures/moon.webp', { imageOrientation: 'flipY' });");
    writeFileSync(join(assets, 'scene-c.js'), 'draw();');
    writeFileSync(join(assets, 'note.txt'), ".webp imageOrientation");
    assert.equal(findRealismChunk(assets), 'assets/realism-b.js');
    writeFileSync(join(assets, 'realism-d.js'), "x('.webp', 'imageOrientation');");
    assert.throws(() => findRealismChunk(assets), /expected one realism chunk.*realism-b\.js.*realism-d\.js/);
    rmSync(join(assets, 'realism-b.js'));
    rmSync(join(assets, 'realism-d.js'));
    assert.throws(() => findRealismChunk(assets), /expected one realism chunk, found \[\]/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
