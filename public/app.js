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

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-done-checkbox';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleDone(todo.id, checkbox.checked));

    const deleteButton = document.createElement('button');
    deleteButton.className = 'todo-delete-button';
    deleteButton.textContent = '刪除';
    deleteButton.addEventListener('click', () => deleteTodo(todo.id));

    li.append(title, checkbox, deleteButton);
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

async function toggleDone(id, done) {
  await fetch(`/todos/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done })
  });
  await loadTodos();
}

async function deleteTodo(id) {
  await fetch(`/todos/${id}`, { method: 'DELETE' });
  await loadTodos();
}

addButtonEl.addEventListener('click', addTodo);
loadTodos();
