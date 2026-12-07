'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { MAX_TITLE } = require('../src/notes');

// Stand-in for the pg pool: records queries and returns the given rows.
function fakePool(rows = []) {
  const queries = [];
  return {
    queries,
    query: async (sql, params) => {
      queries.push({ sql, params });
      return { rows };
    },
  };
}

async function withServer(pool, fn) {
  const server = createApp({ pool }).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

const json = (body) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('GET /health returns 200', async () => {
  await withServer(fakePool(), async (base) => {
    const res = await fetch(`${base}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
  });
});

test('GET /api/notes lists the notes', async () => {
  const notes = [{ id: 1, title: 'A', body: '', created_at: '2026-01-01T00:00:00Z' }];
  await withServer(fakePool(notes), async (base) => {
    const res = await fetch(`${base}/api/notes`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), notes);
  });
});

test('POST /api/notes without a title returns 400 and writes nothing', async () => {
  const pool = fakePool();
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes`, json({ title: '  ' }));
    assert.equal(res.status, 400);
    assert.equal(pool.queries.length, 0);
  });
});

test('POST /api/notes creates a note with trimmed fields', async () => {
  const pool = fakePool([{ id: 7, title: 'Plan', body: 'text', created_at: '2026-01-01T00:00:00Z' }]);
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes`, json({ title: ' Plan ', body: ' text ' }));
    assert.equal(res.status, 201);
    assert.equal((await res.json()).id, 7);
    assert.deepEqual(pool.queries[0].params, ['Plan', 'text']);
  });
});

test('GET /api/notes/:id returns 404 for a missing note and 400 for a bad id', async () => {
  await withServer(fakePool([]), async (base) => {
    assert.equal((await fetch(`${base}/api/notes/5`)).status, 404);
    assert.equal((await fetch(`${base}/api/notes/abc`)).status, 400);
  });
});

test('DELETE /api/notes/:id returns 204 when the note existed', async () => {
  const pool = fakePool([{ id: 3 }]);
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes/3`, { method: 'DELETE' });
    assert.equal(res.status, 204);
    assert.deepEqual(pool.queries[0].params, [3]);
  });
});

test('POST /api/notes with a title over 80 characters returns 400 and writes nothing', async () => {
  for (const length of [81, 100]) {
    const pool = fakePool();
    await withServer(pool, async (base) => {
      const res = await fetch(`${base}/api/notes`, json({ title: 'x'.repeat(length) }));
      assert.equal(res.status, 400, `length ${length}`);
      assert.deepEqual(await res.json(), { error: 'title must be at most 80 characters' }, `length ${length}`);
      assert.equal(pool.queries.length, 0, `length ${length}`);
    });
  }
});

test('POST /api/notes creates a note with an 80-character title', async () => {
  const row = { id: 9, title: 'x'.repeat(80), body: '', created_at: '2026-01-01T00:00:00Z' };
  const pool = fakePool([row]);
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes`, json({ title: 'x'.repeat(80) }));
    assert.equal(res.status, 201);
    assert.equal(pool.queries.length, 1);
    assert.deepEqual(pool.queries[0].params, ['x'.repeat(80), '']);
  });
});

test('GET / limits the title input to the API title limit of 80 characters', async () => {
  await withServer(fakePool(), async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const input = html.match(/<input\b[^>]*\bid="title"[^>]*>/);
    assert.ok(input, 'the page has an input with id="title"');
    const maxlength = input[0].match(/\bmaxlength="(\d+)"/);
    assert.ok(maxlength, 'the title input has a maxlength');
    assert.equal(Number(maxlength[1]), 80);
    assert.equal(Number(maxlength[1]), MAX_TITLE);
  });
});
