const { randomUUID } = require('node:crypto');
const MAX_LENGTH = 500;

function validate(body) {
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!text) return { error: 'Write something first.' };
  if (text.length > MAX_LENGTH) return { error: 'Notes must be 500 characters or fewer.' };
  return { text };
}

function createNotesApi(store) {
  return {
    list(req, res) {
      return res.json(store.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    },
    create(req, res) {
      const result = validate(req.body);
      if (result.error) return res.status(400).json(result);
      const note = { id: randomUUID(), text: result.text, createdAt: new Date().toISOString() };
      store.save([note, ...store.all()]);
      return res.status(201).json(note);
    },
    update(req, res) {
      const list = store.all();
      const index = list.findIndex(n => n.id === req.params.id);
      if (index === -1) return res.status(404).json({ error: 'Note not found.' });
      const result = validate(req.body);
      if (result.error) return res.status(400).json(result);
      list[index] = { ...list[index], text: result.text, updatedAt: new Date().toISOString() };
      store.save(list);
      return res.json(list[index]);
    },
    remove(req, res) {
      const list = store.all();
      const remaining = list.filter(n => n.id !== req.params.id);
      if (remaining.length === list.length) return res.status(404).json({ error: 'Note not found.' });
      store.save(remaining);
      return res.status(204).end();
    }
  };
}
module.exports = { createNotesApi, validate };
