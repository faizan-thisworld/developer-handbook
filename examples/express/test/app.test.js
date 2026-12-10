import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server;
let base;

before(async () => {
  const app = createApp();
  await new Promise((resolve, reject) => {
    server = app.listen(0, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

const json = (path, init) => fetch(base + path, init);
const post = (path, body) =>
  json(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

test('health endpoint responds and hides the framework header', async () => {
  const res = await json('/health');
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.ok(res.headers.get('x-request-id'));
});

test('create, read, list, and delete a note', async () => {
  const created = await post('/api/notes', JSON.stringify({ text: ' first note ' }));
  assert.equal(created.status, 201);
  const note = await created.json();
  assert.equal(note.text, 'first note');
  assert.equal(created.headers.get('location'), `/api/notes/${note.id}`);

  assert.deepEqual(await (await json(`/api/notes/${note.id}`)).json(), note);
  assert.equal((await (await json('/api/notes')).json()).length, 1);

  assert.equal((await json(`/api/notes/${note.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await json(`/api/notes/${note.id}`)).status, 404);
});

test('validation errors use the error handler and a stable shape', async () => {
  const res = await post('/api/notes', JSON.stringify({ text: '' }));
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.error.status, 422);
  assert.ok(body.error.requestId);
});

test('a request without a body does not crash (req.body is undefined in Express 5)', async () => {
  const res = await json('/api/notes', { method: 'POST' });
  assert.equal(res.status, 422);
});

test('malformed JSON yields 400 from the body parser', async () => {
  const res = await post('/api/notes', '{"text":');
  assert.equal(res.status, 400);
});

test('router.param rejects a non-numeric identifier', async () => {
  assert.equal((await json('/api/notes/abc')).status, 400);
});

test('unknown routes produce a JSON 404', async () => {
  const res = await json('/nope');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error.status, 404);
});

test('Express 5 wildcard returns an array of segments', async () => {
  const res = await json('/api/echo/a/b/c');
  assert.deepEqual(await res.json(), { segments: ['a', 'b', 'c'] });
});

test('Express 5 optional parameter syntax', async () => {
  assert.deepEqual(await (await json('/api/files/report.pdf')).json(), { name: 'report', ext: 'pdf' });
  assert.deepEqual(await (await json('/api/files/report')).json(), { name: 'report', ext: null });
});

test('content negotiation honors the Accept header', async () => {
  const text = await json('/api/greeting', { headers: { Accept: 'text/plain' } });
  assert.match(text.headers.get('content-type'), /^text\/plain/);
  const js = await json('/api/greeting', { headers: { Accept: 'application/json' } });
  assert.deepEqual(await js.json(), { message: 'Hello, World+' });
  const none = await json('/api/greeting', { headers: { Accept: 'image/png' } });
  assert.equal(none.status, 406);
});

test('static files are served', async () => {
  const res = await json('/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /Hello Express/);
});
