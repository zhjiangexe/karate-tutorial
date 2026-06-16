const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const todos = new Map();

app.post('/todos', (req, res) => {
  const { title } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }
  const id = crypto.randomUUID();
  const todo = { id, title, done: false };
  todos.set(id, todo);
  res.status(201).json(todo);
});

app.get('/todos', (req, res) => {
  res.status(200).json([...todos.values()]);
});

app.get('/todos/:id', (req, res) => {
  const todo = todos.get(req.params.id);
  if (!todo) {
    return res.status(404).json({ error: 'todo not found' });
  }
  res.status(200).json(todo);
});

app.patch('/todos/:id', (req, res) => {
  const todo = todos.get(req.params.id);
  if (!todo) {
    return res.status(404).json({ error: 'todo not found' });
  }
  if (typeof req.body.done === 'boolean') {
    todo.done = req.body.done;
  }
  res.status(200).json(todo);
});

app.delete('/todos/:id', (req, res) => {
  if (!todos.has(req.params.id)) {
    return res.status(404).json({ error: 'todo not found' });
  }
  todos.delete(req.params.id);
  res.status(204).send();
});

// 測試專用：清空狀態，讓每個 Karate scenario 都從乾淨狀態開始。
app.delete('/__reset', (req, res) => {
  todos.clear();
  res.status(204).send();
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`todo demo server listening on port ${port}`);
});
