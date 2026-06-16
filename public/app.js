const listEl = document.getElementById('todo-list');
const inputEl = document.getElementById('new-todo-input');
const addButtonEl = document.getElementById('add-todo-button');

async function loadTodos() {
  const res = await fetch('/todos');
  const todos = await res.json();
  renderTodos(todos);
}

function renderTodos(todos) {
  listEl.innerHTML = '';
  for (const todo of todos) {
    const li = document.createElement('li');
    li.className = 'todo-item';

    const title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = todo.title;
    li.append(title);

    listEl.append(li);
  }
}

async function addTodo() {
  const title = inputEl.value.trim();
  if (!title) return;
  await fetch('/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title })
  });
  inputEl.value = '';
  await loadTodos();
}

addButtonEl.addEventListener('click', addTodo);
loadTodos();
