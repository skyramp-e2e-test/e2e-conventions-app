'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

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

test('POST /api/notes creates a note with an 80-character title', async () => {
  const pool = fakePool([{ id: 9, title: 'x'.repeat(80), body: '', created_at: '2026-01-01T00:00:00Z' }]);
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes`, json({ title: 'x'.repeat(80) }));
    assert.equal(res.status, 201);
    assert.equal((await res.json()).id, 9);
    assert.equal(pool.queries.length, 1);
    assert.deepEqual(pool.queries[0].params, ['x'.repeat(80), '']);
  });
});

test('POST /api/notes refuses titles of 81 and 100 characters and writes nothing', async () => {
  const pool = fakePool();
  await withServer(pool, async (base) => {
    for (const length of [81, 100]) {
      const res = await fetch(`${base}/api/notes`, json({ title: 'x'.repeat(length) }));
      assert.equal(res.status, 400, `${length}`);
      assert.deepEqual(await res.json(), { error: 'title must be at most 80 characters' }, `${length}`);
    }
    assert.equal(pool.queries.length, 0);
  });
});

test('POST /api/notes stores a padded 80-character title trimmed', async () => {
  const pool = fakePool([{ id: 10, title: 'x'.repeat(80), body: '', created_at: '2026-01-01T00:00:00Z' }]);
  await withServer(pool, async (base) => {
    const res = await fetch(`${base}/api/notes`, json({ title: `  ${'x'.repeat(80)}  ` }));
    assert.equal(res.status, 201);
    assert.deepEqual(pool.queries[0].params, ['x'.repeat(80), '']);
  });
});

test('GET / limits the title input to the server title limit', async () => {
  const { MAX_TITLE, MAX_BODY } = require('../src/notes');
  await withServer(fakePool(), async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    const titleInput = html.match(/<input\b[^>]*\bid="title"[^>]*>/)[0];
    const bodyArea = html.match(/<textarea\b[^>]*\bid="body"[^>]*>/)[0];
    assert.equal(bodyArea.match(/\bmaxlength="(\d+)"/)[1], String(MAX_BODY));
    assert.equal(MAX_TITLE, 80);
    assert.equal(titleInput.match(/\bmaxlength="(\d+)"/)[1], '80');
  });
});
