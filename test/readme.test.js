'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { MAX_TITLE } = require('../src/notes');

test('README documents POST /api/notes titles as 1-80 characters', () => {
  const readme = fs.readFileSync(path.join(__dirname, '..', 'README.md'), 'utf8');
  const row = readme.split('\n').find((line) => /^\|\s*POST\s*\|\s*`\/api\/notes`\s*\|/.test(line));
  assert.ok(row, 'the route table has a POST /api/notes row');
  const range = row.match(/title (\d+)[–-](\d+) characters/);
  assert.ok(range, 'the POST /api/notes row documents a title range');
  assert.deepEqual([Number(range[1]), Number(range[2])], [1, 80]);
  assert.equal(Number(range[2]), MAX_TITLE);
});
