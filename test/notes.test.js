'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateNote, parseId, MAX_TITLE, MAX_BODY } = require('../src/notes');

test('validateNote trims the title and body', () => {
  assert.deepEqual(validateNote({ title: '  Plan ', body: ' text ' }), { note: { title: 'Plan', body: 'text' } });
});

test('validateNote requires a title', () => {
  assert.equal(validateNote({ title: '   ' }).error, 'title is required');
  assert.equal(validateNote({}).error, 'title is required');
  assert.equal(validateNote(null).error, 'title is required');
});

test('validateNote limits the title and body length', () => {
  assert.ok(validateNote({ title: 'x'.repeat(MAX_TITLE) }).note);
  assert.match(validateNote({ title: 'x'.repeat(MAX_TITLE + 1) }).error, /title must be at most/);
  assert.match(validateNote({ title: 'ok', body: 'x'.repeat(MAX_BODY + 1) }).error, /body must be at most/);
});

test('parseId accepts positive integers only', () => {
  assert.equal(parseId('42'), 42);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '01']) assert.equal(parseId(bad), null, bad);
});

test('validateNote accepts a title of exactly 80 characters', () => {
  const result = validateNote({ title: 'x'.repeat(80), body: '' });
  assert.equal(result.error, undefined);
  assert.equal(result.note.title.length, 80);
  assert.deepEqual(result.note, { title: 'x'.repeat(80), body: '' });
});

test('validateNote refuses titles of 101 and 5000 characters', () => {
  for (const length of [101, 5000]) {
    const result = validateNote({ title: 'x'.repeat(length) });
    assert.equal(result.note, undefined, `length ${length}`);
    assert.match(result.error, /^title must be at most \d+ characters$/, `length ${length}`);
  }
  const both = validateNote({ title: 'x'.repeat(101), body: 'x'.repeat(2001) });
  assert.equal(both.note, undefined);
  assert.match(both.error, /^title must be at most \d+ characters$/);
});

test('validateNote does not count surrounding whitespace toward the title limit', () => {
  const result = validateNote({ title: '   ' + 'x'.repeat(80) + '\t ' });
  assert.equal(result.error, undefined);
  assert.equal(result.note.title, 'x'.repeat(80));
});

test('validateNote names the enforced title limit in its error', () => {
  assert.deepEqual(validateNote({ title: 'x'.repeat(MAX_TITLE) }), { note: { title: 'x'.repeat(MAX_TITLE), body: '' } });
  const result = validateNote({ title: 'x'.repeat(MAX_TITLE + 1) });
  assert.equal(result.note, undefined);
  assert.equal(result.error, `title must be at most ${MAX_TITLE} characters`);
});
