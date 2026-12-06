'use strict';

const MAX_TITLE = 100;
const MAX_BODY = 2000;

// Returns { note } with trimmed fields, or { error } describing the first problem.
function validateNote(input) {
  const title = typeof input?.title === 'string' ? input.title.trim() : '';
  const body = typeof input?.body === 'string' ? input.body.trim() : '';
  if (!title) return { error: 'title is required' };
  if (title.length > MAX_TITLE) return { error: `title must be at most ${MAX_TITLE} characters` };
  if (body.length > MAX_BODY) return { error: `body must be at most ${MAX_BODY} characters` };
  return { note: { title, body } };
}

// A positive integer id from a route parameter, or null.
function parseId(raw) {
  return /^[1-9]\d{0,9}$/.test(String(raw)) ? Number(raw) : null;
}

module.exports = { validateNote, parseId, MAX_TITLE, MAX_BODY };
