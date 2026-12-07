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

test('validateNote accepts titles of 79 and 80 characters', () => {
  const title79 = 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
  const title80 = 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';
  assert.equal(title79.length, 79);
  assert.equal(title80.length, 80);
  assert.deepEqual(validateNote({ title: title79 }), { note: { title: title79, body: '' } });
  assert.deepEqual(validateNote({ title: title80 }), { note: { title: title80, body: '' } });
});

test('validateNote refuses titles longer than 80 characters', () => {
  for (const length of [81, 100, 101]) {
    const result = validateNote({ title: 'x'.repeat(length) });
    assert.equal(result.note, undefined, `${length} characters`);
    assert.equal(result.error, 'title must be at most 80 characters', `${length} characters`);
  }
});

test('validateNote applies the 80-character title limit after trimming', () => {
  assert.deepEqual(validateNote({ title: '  ' + 'x'.repeat(80) + '  ' }), { note: { title: 'x'.repeat(80), body: '' } });
  const refused = validateNote({ title: ' ' + 'x'.repeat(81) + ' ' });
  assert.equal(refused.note, undefined);
  assert.equal(refused.error, 'title must be at most 80 characters');
});

test('parseId accepts positive integers only', () => {
  assert.equal(parseId('42'), 42);
  for (const bad of ['0', '-1', '1.5', 'abc', '', '01']) assert.equal(parseId(bad), null, bad);
});
