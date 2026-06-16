const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const orgUnits = new Map();

app.post('/org-units', (req, res) => {
  const { name } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }
  const nameTaken = [...orgUnits.values()].some((unit) => unit.name === name);
  if (nameTaken) {
    return res.status(409).json({ error: 'org_unit name already exists' });
  }
  const id = crypto.randomUUID();
  const orgUnit = { id, name, members: [] };
  orgUnits.set(id, orgUnit);
  res.status(201).json(orgUnit);
});

app.get('/org-units', (req, res) => {
  res.status(200).json([...orgUnits.values()]);
});

app.get('/org-units/:id', (req, res) => {
  const orgUnit = orgUnits.get(req.params.id);
  if (!orgUnit) {
    return res.status(404).json({ error: 'org_unit not found' });
  }
  res.status(200).json(orgUnit);
});

app.post('/org-units/:id/members', (req, res) => {
  const orgUnit = orgUnits.get(req.params.id);
  if (!orgUnit) {
    return res.status(404).json({ error: 'org_unit not found' });
  }
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'email is required' });
  }
  if (!orgUnit.members.includes(email)) {
    orgUnit.members.push(email);
  }
  res.status(200).json(orgUnit);
});

app.delete('/org-units/:id', (req, res) => {
  if (!orgUnits.has(req.params.id)) {
    return res.status(404).json({ error: 'org_unit not found' });
  }
  orgUnits.delete(req.params.id);
  res.status(204).send();
});

// 測試專用：清空狀態，讓每個 Karate scenario 都從乾淨狀態開始。
app.delete('/__reset', (req, res) => {
  orgUnits.clear();
  res.status(204).send();
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`org-unit demo server listening on port ${port}`);
});
