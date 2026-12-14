const path = require('node:path');
const express = require('express');
const { createStore } = require('./store');
const { createNotesApi } = require('./notes');

const app = express();
const PORT = process.env.PORT || 3000;
const dataFile = process.env.NOTES_FILE || path.join(__dirname, '..', 'data', 'notes.json');
const api = createNotesApi(createStore(dataFile, []));
app.disable('x-powered-by');
app.use(express.json({ limit: '10kb' }));
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if (req.path.startsWith('/api/') || req.path === '/notes' || req.path.startsWith('/notes/')) res.set('Cache-Control', 'no-store');
  next();
});
// The /api prefix matches the official kit; /notes also supports the portal wording.
app.get(['/api/notes', '/notes'], api.list);
app.post(['/api/notes', '/notes'], api.create);
app.patch(['/api/notes/:id', '/notes/:id'], api.update);
app.delete(['/api/notes/:id', '/notes/:id'], api.remove);
app.use('/api', (req, res) => res.status(404).json({ error: 'There is no API route at this address.' }));
app.use('/notes', (req, res) => res.status(404).json({ error: 'There is no API route at this address.' }));
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  const error = status >= 500 ? 'Something went wrong on the server.' : err.type === 'entity.parse.failed' ? 'Request body must be valid JSON.' : err.message;
  res.status(status).json({ error });
});
app.listen(PORT, '0.0.0.0', () => console.log(`Quick Notes is running at http://localhost:${PORT}`));
