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
});

test('validateNote refuses titles of 81 and 100 characters with the 80-character limit error', () => {
  for (const length of [81, 100]) {
    const result = validateNote({ title: 'x'.repeat(length) });
    assert.equal(result.note, undefined, `length ${length}`);
    assert.equal(result.error, 'title must be at most 80 characters', `length ${length}`);
  }
});

test('validateNote applies the title limit to the trimmed title', () => {
  assert.equal(validateNote({ title: '   ' + 'x'.repeat(80) + '   ' }).note.title, 'x'.repeat(80));
  const tooLong = validateNote({ title: '  ' + 'x'.repeat(81) + '  ' });
  assert.equal(tooLong.note, undefined);
  assert.equal(tooLong.error, 'title must be at most 80 characters');
});
