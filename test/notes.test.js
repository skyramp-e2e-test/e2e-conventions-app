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

test('MAX_TITLE is 80', () => {
  assert.equal(MAX_TITLE, 80);
});

test('validateNote accepts a title of exactly 80 characters', () => {
  const title = 'x'.repeat(80);
  assert.deepEqual(validateNote({ title }), { note: { title, body: '' } });
});

test('validateNote refuses a title of 81 characters', () => {
  const result = validateNote({ title: 'x'.repeat(81) });
  assert.equal(result.note, undefined);
  assert.equal(result.error, 'title must be at most 80 characters');
});

test('validateNote measures the 80-character title limit after trimming', () => {
  const padded = validateNote({ title: '   ' + 'x'.repeat(80) + '   ' });
  assert.equal(padded.note.title, 'x'.repeat(80));
  assert.equal(padded.note.title.length, 80);
  const tooLong = validateNote({ title: ' ' + 'x'.repeat(81) + ' ' });
  assert.equal(tooLong.note, undefined);
  assert.equal(tooLong.error, 'title must be at most 80 characters');
});
