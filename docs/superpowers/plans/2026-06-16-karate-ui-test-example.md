# Karate v2 UI 測試範例 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在現有的 `karate-tutorial` 專案裡，新增一個極簡待辦清單前端頁面，並用 Karate v2 的 Chrome CDP driver 寫一份 UI 測試（`tests/todo-ui.feature`），跟既有的純 API 測試（`tests/todo.feature`）並列。

**Architecture:** Express 後端用 `express.static` 多服務一個 `public/` 目錄，裡面是純 vanilla HTML/JS 的待辦清單頁面，透過 `fetch` 呼叫既有的 `/todos` API。Karate 測試用 Chrome CDP driver（指向本機 Chrome Beta）對這個頁面做 UI 操作，並對「標記完成」情境採用 API 建資料 + UI 操作 + API 驗證的混合模式。

**Tech Stack:** Express（既有）、vanilla JS（無框架）、Karate v2 standalone jar（既有 `.karate/karate-2.0.10.jar`）、Chrome Beta（CDP driver）

**設計依據：** `docs/superpowers/specs/2026-06-16-karate-ui-test-example-design.md`

**檔案變更總覽：**
- Modify: `src/server.js` — 加 static file serving
- Modify: `karate-config.js` — 加 `chromeExecutable`
- Create: `public/index.html` — 待辦清單頁面結構
- Create: `public/app.js` — 頁面行為（呼叫 `/todos` API）
- Create: `tests/todo-ui.feature` — Karate UI 測試
- Modify: `README.md` — 補上新檔案的結構說明

---

### Task 1: 後端靜態檔案服務 + 頁面骨架

**Files:**
- Modify: `src/server.js`
- Modify: `karate-config.js`
- Create: `public/index.html`
- Create: `public/app.js`

- [ ] **Step 1: 修改 `src/server.js`，加入 `path` require 跟 static middleware**

把檔案開頭改成：

```javascript
const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));
```

（其餘 route 都不動。）

- [ ] **Step 2: 修改 `karate-config.js`，加入 `chromeExecutable`**

整個檔案改成：

```javascript
function fn() {
  return {
    baseUrl: 'http://localhost:3000',
    chromeExecutable: '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta'
  };
}
```

- [ ] **Step 3: 建立 `public/index.html`**

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8" />
  <title>待辦清單</title>
</head>
<body>
  <h1>待辦清單</h1>
  <input id="new-todo-input" type="text" placeholder="新增待辦事項" />
  <button id="add-todo-button">新增</button>
  <ul id="todo-list"></ul>
  <script src="app.js"></script>
</body>
</html>
```

這份 HTML 結構在後面的 Task 都不會再變動，後面只會改 `public/app.js` 的行為。

- [ ] **Step 4: 建立 `public/app.js`（骨架版本：只能載入並顯示標題，還不能新增/完成/刪除）**

```javascript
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
```

- [ ] **Step 5: 手動驗證靜態頁面有被正確服務**

啟動服務（背景執行）：

```bash
npm start &
sleep 1
```

驗證頁面跟 JS 都能被拿到：

```bash
curl -s http://localhost:3000/ | grep 'new-todo-input'
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3000/app.js
```

Expected：第一個指令印出含 `id="new-todo-input"` 的那一行；第二個指令印出 `200`。

- [ ] **Step 6: Commit**

```bash
git add src/server.js karate-config.js public/index.html public/app.js
git commit -m "$(cat <<'EOF'
feat: 新增待辦清單靜態頁面骨架

Express 多服務一個 public/ 目錄，頁面目前只能載入並顯示標題，
新增/完成/刪除的行為留給後面對應的 Karate UI 測試任務逐步補上。
EOF
)"
```

---

### Task 2: Scenario「新增一筆待辦事項」（UI）

**Files:**
- Create: `tests/todo-ui.feature`
- Modify: `public/app.js`

- [ ] **Step 1: 建立 `tests/todo-ui.feature`，只寫第一個 Scenario（預期會失敗）**

```gherkin
Feature: todo UI

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204
    * configure driver = { type: 'chrome', executable: '#(chromeExecutable)', headless: true }

  Scenario: 新增一筆待辦事項
    * driver baseUrl
    * input('#new-todo-input', '買牛奶')
    * click('#add-todo-button')
    * match text('.todo-title') == '買牛奶'
```

- [ ] **Step 2: 確認服務還在背景跑，執行這個 feature，確認會失敗**

```bash
curl -s http://localhost:3000/ > /dev/null 2>&1 || (npm start & sleep 1)
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: FAIL —— 因為 `public/app.js` 目前的「新增」按鈕沒有綁任何事件，點了也不會新增資料，`match text('.todo-title')` 這一步會找不到元素而失敗。

- [ ] **Step 3: 實作 `addTodo`，讓新增按鈕真的會動**

整個 `public/app.js` 改成：

```javascript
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
```

- [ ] **Step 4: 重新跑測試，確認通過**

```bash
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: PASS（1 scenario, 1 passed）

- [ ] **Step 5: Commit**

```bash
git add tests/todo-ui.feature public/app.js
git commit -m "$(cat <<'EOF'
feat: 加入「新增一筆待辦事項」UI 測試

用 Karate v2 的 Chrome CDP driver 操作待辦清單頁面，
驗證輸入文字、點新增按鈕後畫面會顯示對應的標題。
EOF
)"
```

---

### Task 3: Scenario「將待辦事項標記為已完成」（混合：API 建資料 + UI 操作 + API 驗證）

**Files:**
- Modify: `tests/todo-ui.feature`
- Modify: `public/app.js`

- [ ] **Step 1: 在 `tests/todo-ui.feature` 加上第二個 Scenario**

整個檔案改成：

```gherkin
Feature: todo UI

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204
    * configure driver = { type: 'chrome', executable: '#(chromeExecutable)', headless: true }

  Scenario: 新增一筆待辦事項
    * driver baseUrl
    * input('#new-todo-input', '買牛奶')
    * click('#add-todo-button')
    * match text('.todo-title') == '買牛奶'

  Scenario: 將待辦事項標記為已完成
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    * def todoId = response.id

    * driver baseUrl
    * click('.todo-done-checkbox')

    Given path 'todos', todoId
    When method get
    Then status 200
    And match response.done == true
```

- [ ] **Step 2: 跑整個檔案，確認第二個 Scenario 失敗**

```bash
curl -s http://localhost:3000/ > /dev/null 2>&1 || (npm start & sleep 1)
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: 第一個 Scenario PASS，第二個 Scenario FAIL —— 因為畫面上還沒有 `.todo-done-checkbox` 這個元素，`click()` 找不到元素。

- [ ] **Step 3: 擴充 `renderTodos`，加上完成 checkbox 跟對應的 `toggleDone`**

整個 `public/app.js` 改成：

```javascript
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

    li.append(title, checkbox);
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

addButtonEl.addEventListener('click', addTodo);
loadTodos();
```

- [ ] **Step 4: 重新跑測試，確認兩個 Scenario 都通過**

```bash
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: PASS（2 scenarios, 2 passed）

- [ ] **Step 5: Commit**

```bash
git add tests/todo-ui.feature public/app.js
git commit -m "$(cat <<'EOF'
feat: 加入「標記待辦事項為已完成」UI 測試

採混合模式：先用 API 建好資料，UI 只操作 checkbox，
再用 API 讀回資料驗證 done 狀態，不耦合到視覺樣式細節。
EOF
)"
```

---

### Task 4: Scenario「刪除一筆待辦事項」（混合：API 建資料 + UI 操作 + UI 驗證）

**Files:**
- Modify: `tests/todo-ui.feature`
- Modify: `public/app.js`

- [ ] **Step 1: 在 `tests/todo-ui.feature` 加上第三個 Scenario**

整個檔案改成：

```gherkin
Feature: todo UI

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204
    * configure driver = { type: 'chrome', executable: '#(chromeExecutable)', headless: true }

  Scenario: 新增一筆待辦事項
    * driver baseUrl
    * input('#new-todo-input', '買牛奶')
    * click('#add-todo-button')
    * match text('.todo-title') == '買牛奶'

  Scenario: 將待辦事項標記為已完成
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    * def todoId = response.id

    * driver baseUrl
    * click('.todo-done-checkbox')

    Given path 'todos', todoId
    When method get
    Then status 200
    And match response.done == true

  Scenario: 刪除一筆待辦事項
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201

    * driver baseUrl
    * click('{button}刪除')
    * waitUntil("!document.querySelector('.todo-item')")
```

（補充：原本用 `match exists('.todo-item') == false` 會有 race condition——`exists()` 是即時檢查，不會等點擊觸發的非同步 `fetch` + 重新渲染完成，所以實測時即使刪除邏輯正確也會抓到刪除前的瞬間畫面而判斷失敗。改用 `waitUntil()` 輪詢直到條件成立才繼續，才是正確做法。）

- [ ] **Step 2: 跑整個檔案，確認第三個 Scenario 失敗**

```bash
curl -s http://localhost:3000/ > /dev/null 2>&1 || (npm start & sleep 1)
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: 前兩個 Scenario PASS，第三個 FAIL —— 因為畫面上還沒有「刪除」按鈕。

- [ ] **Step 3: 擴充 `renderTodos`，加上刪除按鈕跟對應的 `deleteTodo`**

整個 `public/app.js` 改成：

```javascript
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
```

- [ ] **Step 4: 重新跑測試，確認三個 Scenario 都通過**

```bash
java -jar .karate/karate-2.0.10.jar tests/todo-ui.feature
```

Expected: PASS（3 scenarios, 3 passed）

- [ ] **Step 5: Commit**

```bash
git add tests/todo-ui.feature public/app.js
git commit -m "$(cat <<'EOF'
feat: 加入「刪除待辦事項」UI 測試

先用 API 建好資料，UI 只負責點刪除按鈕，
再用 UI 驗證畫面上的項目消失。
EOF
)"
```

---

### Task 5: 全套迴歸測試 + 文件更新

**Files:**
- Modify: `README.md`

- [ ] **Step 1: 跑全套測試（含既有的 `tests/todo.feature`），確認沒有迴歸**

```bash
curl -s http://localhost:3000/ > /dev/null 2>&1 || (npm start & sleep 1)
npm test
```

Expected: 兩個 feature file 都 PASS（`tests/todo.feature` 4 個 Scenario + `tests/todo-ui.feature` 3 個 Scenario，全部 passed，0 failed）。

- [ ] **Step 2: 更新 `README.md` 的「結構」段落，補上新檔案**

把：

```
docs/bdd/todo.feature        給人讀的 BDD / Gherkin 規格（純文件，不可執行）
tests/todo.feature           對應的 Karate feature file（可執行測試）
src/server.js               被測試的 API 本身（Express，記憶體儲存，沒有資料庫）
karate-config.js            Karate 設定，指向本機 API
karate-runner.js            npm test 會呼叫的小腳本：第一次執行時自動下載官方 standalone jar 到 .karate/，之後直接重用
```

改成：

```
docs/bdd/todo.feature        給人讀的 BDD / Gherkin 規格（純文件，不可執行）
tests/todo.feature           對應的 Karate feature file（可執行測試，純 API）
tests/todo-ui.feature        對應的 Karate UI 測試（Chrome CDP driver，操作 public/ 底下的頁面）
src/server.js               被測試的 API 本身（Express，記憶體儲存，沒有資料庫，同時服務 public/ 靜態頁面）
public/index.html           待辦清單頁面結構
public/app.js                頁面行為，呼叫既有的 /todos API
karate-config.js            Karate 設定，指向本機 API，並指定 Chrome 執行檔路徑
karate-runner.js            npm test 會呼叫的小腳本：第一次執行時自動下載官方 standalone jar 到 .karate/，之後直接重用
```

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "$(cat <<'EOF'
docs: 補上 UI 測試範例的檔案結構說明
EOF
)"
```

- [ ] **Step 4: 清理背景的測試用服務（如果還在跑）**

```bash
pkill -f "node src/server.js" || true
```

---

## 已知限制（沿用自設計文件，不在本計畫處理）

- `karate-config.js` 裡的 Chrome Beta 路徑是寫死的本機絕對路徑，換機器或 CI 環境需要另外處理（例如改用環境變數覆寫）。
