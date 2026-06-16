const listEl = document.getElementById('todo-list');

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

loadTodos();
