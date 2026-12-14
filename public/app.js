const $ = selector => document.querySelector(selector);
const form = $('#note-form'), input = $('#note-text'), save = $('#save'), cancel = $('#cancel');
const list = $('#notes'), empty = $('#empty'), count = $('#count'), chars = $('#chars');
const error = $('#form-error'), status = $('#status'), search = $('#search'), loadError = $('#load-error');
let notes = [], editing = null, busy = false, loaded = false, loadVersion = 0;

function message(el, text = '') { el.textContent = text; el.hidden = !text; }
function updateCounter() { chars.textContent = `${input.value.length} / 500`; }
async function request(url, options) {
  let res;
  try { res = await fetch(url, options); }
  catch { throw new Error('Cannot reach the server. Check your connection and try again.'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const failure = new Error(body.error || `Server returned ${res.status}. Please try again.`);
    failure.status = res.status; throw failure;
  }
  return res.status === 204 ? null : res.json();
}
async function loadNotes() {
  const version = ++loadVersion;
  try {
    const incoming = await request('/api/notes');
    if (version !== loadVersion) return;
    notes = incoming; loaded = true; loadError.hidden = true; render();
  } catch {
    if (version !== loadVersion) return;
    count.textContent = 'Unable to refresh notes'; loadError.hidden = false;
    if (!loaded) empty.hidden = true;
  }
}
function makeNote(note) {
  const item = document.createElement('li'); item.className = 'note'; item.dataset.id = note.id;
  const text = document.createElement('p'); text.textContent = note.text;
  const meta = document.createElement('div'); meta.className = 'note-meta';
  const time = document.createElement('time'); time.dateTime = note.updatedAt || note.createdAt;
  time.textContent = (note.updatedAt ? 'Edited ' : '') + new Date(time.dateTime).toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
  const actions = document.createElement('div'); actions.className = 'note-actions';
  for (const [action, label] of [['edit','Edit'], ['delete','Delete']]) {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = action; btn.dataset.action = action;
    btn.textContent = label; btn.setAttribute('aria-label', `${label} this note`); actions.append(btn);
  }
  meta.append(time, actions); item.append(text, meta); return item;
}
function render() {
  if (!loaded) return;
  const q = search.value.trim().toLocaleLowerCase();
  const visible = notes.filter(note => note.text.toLocaleLowerCase().includes(q));
  list.replaceChildren(...visible.map(makeNote));
  count.textContent = q ? `${visible.length} of ${notes.length} notes` : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;
  empty.hidden = visible.length > 0 || !loadError.hidden;
  $('#empty-title').textContent = q ? 'No matching notes' : 'Nothing here yet';
  $('#empty-message').textContent = q ? 'Try a different search.' : 'Your first note is just a thought away.';
}
function resetEditor() {
  editing = null; input.value = ''; updateCounter(); cancel.hidden = true;
  $('#composer-label').textContent = 'New note'; save.textContent = '＋ Save note';
}
input.addEventListener('input', updateCounter);
input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
search.addEventListener('input', render);
$('#retry').addEventListener('click', loadNotes);
cancel.addEventListener('click', () => { resetEditor(); message(error); input.focus(); });
form.addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return;
  message(error); message(status);
  if (!input.value.trim()) { message(error, 'Write something first.'); return; }
  busy = true; save.disabled = true; cancel.disabled = true; input.readOnly = true;
  const id = editing;
  try {
    await request(id ? `/api/notes/${encodeURIComponent(id)}` : '/api/notes', {method:id ? 'PATCH' : 'POST', headers:{'Content-Type':'application/json'},body:JSON.stringify({text:input.value})});
    resetEditor(); search.value = ''; message(status, id ? 'Note updated.' : 'Note saved.'); await loadNotes();
  } catch (err) { message(error, err.message); }
  finally { busy = false; save.disabled = false; cancel.disabled = false; input.readOnly = false; }
});
list.addEventListener('click', async e => {
  const button = e.target.closest('button[data-action]'); if (!button || busy) return;
  const id = button.closest('.note').dataset.id;
  message(error); message(status);
  if (button.dataset.action === 'edit') {
    const note = notes.find(n => n.id === id); if (!note) return;
    editing = id; input.value = note.text; updateCounter(); cancel.hidden = false;
    $('#composer-label').textContent = 'Edit note'; save.textContent = 'Save changes'; input.focus(); return;
  }
  busy = true; button.disabled = true; save.disabled = true; cancel.disabled = true;
  try {
    try { await request(`/api/notes/${encodeURIComponent(id)}`, {method:'DELETE'}); }
    catch (err) { if (err.status !== 404) throw err; }
    if (editing === id) resetEditor(); message(status,'Note deleted.'); await loadNotes();
  } catch (err) { message(error,err.message); }
  finally { busy = false; button.disabled = false; save.disabled = false; cancel.disabled = false; }
});
loadNotes();
