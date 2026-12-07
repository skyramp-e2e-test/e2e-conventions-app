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
  assert.equal(MAX_TITLE, 80);
  assert.deepEqual(validateNote({ title: 'x'.repeat(80) }), { note: { title: 'x'.repeat(80), body: '' } });
  assert.deepEqual(validateNote({ title: 'x'.repeat(79) }), { note: { title: 'x'.repeat(79), body: '' } });
});

test('validateNote refuses a title of 81 characters with a title-length error', () => {
  const result = validateNote({ title: 'x'.repeat(81) });
  assert.equal(result.note, undefined);
  assert.match(result.error, /title/);
  assert.match(result.error, /80/);
  const both = validateNote({ title: 'x'.repeat(81), body: 'x'.repeat(2001) });
  assert.equal(both.note, undefined);
  assert.match(both.error, /title/);
  assert.match(both.error, /80/);
});

test('validateNote refuses titles of 90 and 100 characters', () => {
  for (const length of [90, 100]) {
    const result = validateNote({ title: 'x'.repeat(length) });
    assert.equal(result.note, undefined, `length ${length}`);
    assert.match(result.error, /title/, `length ${length}`);
    assert.match(result.error, /80/, `length ${length}`);
  }
});

test('validateNote counts the trimmed title against the 80-character limit', () => {
  assert.deepEqual(validateNote({ title: '   ' + 'x'.repeat(80) + '\t ' }), { note: { title: 'x'.repeat(80), body: '' } });
  const padded = validateNote({ title: ' ' + 'x'.repeat(81) + ' ' });
  assert.equal(padded.note, undefined);
  assert.match(padded.error, /title/);
  assert.match(padded.error, /80/);
});
