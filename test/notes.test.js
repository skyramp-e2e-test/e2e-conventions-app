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

// The README documents titles of 1–100 characters: pin that limit rather than MAX_TITLE.
test('validateNote accepts a title of exactly 100 characters', () => {
  const r = validateNote({ title: 'x'.repeat(100) });
  assert.equal(r.error, undefined);
  assert.deepEqual(r.note, { title: 'x'.repeat(100), body: '' });
});

test('validateNote refuses a title of 101 characters', () => {
  const r = validateNote({ title: 'x'.repeat(101) });
  assert.match(r.error, /title must be at most/);
  assert.equal(r.note, undefined);
});

test('validateNote accepts a 90-character title', () => {
  const r = validateNote({ title: 'x'.repeat(90) });
  assert.equal(r.error, undefined);
  assert.equal(r.note.title, 'x'.repeat(90));
  assert.equal(r.note.title.length, 90);
});

test('parseId accepts positive integers only', () => {
  assert.equal(parseId('42'), 42);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '01']) assert.equal(parseId(bad), null, bad);
});
