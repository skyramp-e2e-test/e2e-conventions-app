'use strict';

const path = require('path');
const express = require('express');
const { validateNote, parseId } = require('./notes');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({ pool }) {
  const app = express();

  app.use(express.json());

  app.get('/health', (_req, res) => res.status(200).json({ status: 'ok' }));
  app.get('/healthz', (_req, res) => res.status(200).json({ status: 'ok' }));

  app.get('/', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
  app.use('/static', express.static(PUBLIC_DIR));

  app.get('/api/notes', async (_req, res, next) => {
    try {
      const { rows } = await pool.query('SELECT id, title, body, created_at FROM notes ORDER BY id');
      res.json(rows);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/notes/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (id === null) return res.status(400).json({ error: 'id must be a positive integer' });
      const { rows } = await pool.query('SELECT id, title, body, created_at FROM notes WHERE id = $1', [id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Note not found' });
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/notes', async (req, res, next) => {
    try {
      const { note, error } = validateNote(req.body);
      if (error) return res.status(400).json({ error });
      const { rows } = await pool.query(
        'INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING id, title, body, created_at',
        [note.title, note.body]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/notes/:id', async (req, res, next) => {
    try {
      const id = parseId(req.params.id);
      if (id === null) return res.status(400).json({ error: 'id must be a positive integer' });
      const { rows } = await pool.query('DELETE FROM notes WHERE id = $1 RETURNING id', [id]);
      if (rows.length === 0) return res.status(404).json({ error: 'Note not found' });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error('Request failed:', err.message);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

module.exports = { createApp };
