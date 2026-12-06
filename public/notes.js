'use strict';

const list = document.getElementById('notes');
const form = document.getElementById('add-note');
const errorBox = document.getElementById('error');

function render(notes) {
  list.replaceChildren(...notes.map((n) => {
    const li = document.createElement('li');
    li.dataset.testid = 'note';
    const title = document.createElement('strong');
    title.textContent = n.title;
    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = 'Delete';
    del.setAttribute('aria-label', `Delete ${n.title}`);
    del.addEventListener('click', async () => {
      await fetch(`/api/notes/${n.id}`, { method: 'DELETE' });
      load();
    });
    li.append(title, document.createTextNode(n.body ? ` ${n.body} ` : ' '), del);
    return li;
  }));
}

async function load() {
  const res = await fetch('/api/notes');
  render(await res.json());
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorBox.textContent = '';
  const res = await fetch('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: form.title.value, body: form.body.value }),
  });
  if (!res.ok) {
    errorBox.textContent = (await res.json()).error;
    return;
  }
  form.reset();
  load();
});

load();
