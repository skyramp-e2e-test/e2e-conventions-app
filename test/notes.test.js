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

test('MAX_TITLE is 80', () => {
  assert.strictEqual(MAX_TITLE, 80);
});

test('validateNote accepts a title of 80 or 79 characters unchanged', () => {
  const eighty = 'x'.repeat(80);
  const result = validateNote({ title: eighty });
  assert.deepEqual(result, { note: { title: eighty, body: '' } });
  assert.equal(result.error, undefined);

  const seventyNine = 'x'.repeat(79);
  const shorter = validateNote({ title: seventyNine });
  assert.equal(shorter.note.title, seventyNine);
  assert.equal(shorter.error, undefined);

  const innerSpaces = 'a' + ' '.repeat(78) + 'b';
  assert.equal(innerSpaces.length, 80);
  assert.deepEqual(validateNote({ title: innerSpaces }), { note: { title: innerSpaces, body: '' } });
});

test('validateNote refuses an 81-character title with the 80-character limit', () => {
  const eightyOne = 'x'.repeat(81);
  const alone = validateNote({ title: eightyOne });
  assert.equal(alone.note, undefined);
  assert.equal(alone.error, 'title must be at most 80 characters');

  const withBody = validateNote({ title: eightyOne, body: 'b' });
  assert.equal(withBody.note, undefined);
  assert.equal(withBody.error, 'title must be at most 80 characters');
});

test('validateNote applies the title limit after trimming', () => {
  const padded = validateNote({ title: '   ' + 'x'.repeat(80) + '\t\n ' });
  assert.deepEqual(padded, { note: { title: 'x'.repeat(80), body: '' } });

  const tooLong = validateNote({ title: ' ' + 'x'.repeat(81) + ' ' });
  assert.equal(tooLong.note, undefined);
  assert.equal(tooLong.error, 'title must be at most 80 characters');
});

test('validateNote refuses titles of 99 and 100 characters', () => {
  for (const length of [99, 100]) {
    const result = validateNote({ title: 'x'.repeat(length) });
    assert.equal(result.note, undefined, `${length} characters`);
    assert.equal(result.error, 'title must be at most 80 characters', `${length} characters`);
  }
});

test('parseId accepts positive integers only', () => {
  assert.equal(parseId('42'), 42);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '01']) assert.equal(parseId(bad), null, bad);
});
