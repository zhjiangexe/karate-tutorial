# Karate v2 UI 測試範例設計

## 背景與目的

目前專案（`karate-tutorial`）只有純 JSON API 測試範例（`tests/todo.feature`），對應 Express 後端 `src/server.js` 的 `/todos` 系列路由。

`docs/01-bdd-to-karate.md` 結尾提到「瀏覽器測試跟內建報表的安裝設定、實際語法...留在下一篇技術篇細講」，這個變更要補上對應的可執行範例：用 Karate v2 的 Chrome CDP driver 寫一份 UI 測試，示範官方建議的「API 建資料快、UI 只驗證該驗證的部分」混合測試模式，並讓既有的 `tests/todo.feature`（純 API）跟新的 `tests/todo-ui.feature`（UI）並列，呼應同一組業務場景在不同執行方式下的對照。

## 範圍

**包含：**
- 一個極簡的待辦清單靜態前端頁面，呼叫既有 `/todos` API
- 一份新的 Karate feature file，用 CDP driver 對這個頁面跑 UI 測試
- `karate-config.js` 新增 Chrome 執行檔路徑設定

**不包含：**
- 不改動現有 `/todos` API 的行為或既有的 `tests/todo.feature`
- 不引入前端框架或建置工具
- 不處理多筆資料同時存在、分頁、RWD、a11y 等議題（每個 scenario 都先 reset，畫面同時最多 1 筆資料）

## 架構

```
src/server.js          # 加一行 express.static('public')，其餘邏輯不變
public/index.html      # 新增：待辦清單頁面結構
public/app.js           # 新增：vanilla JS，fetch 呼叫既有 /todos API
karate-config.js        # 新增 chromeExecutable 欄位
tests/todo-ui.feature   # 新增：CDP driver UI 測試
```

資料流：頁面載入時 `app.js` 呼叫 `GET /todos` 渲染清單；使用者新增/勾選完成/刪除時，分別呼叫 `POST /todos`、`PATCH /todos/:id`、`DELETE /todos/:id`，成功後重新渲染清單。沒有前端狀態管理框架，每次操作後直接重新 fetch 清單。

## 前端頁面設計

`public/index.html` 結構（class 命名即測試會用到的選擇器，故視為介面契約的一部分）：

```html
<input id="new-todo-input" />
<button>新增</button>
<ul id="todo-list">
  <li class="todo-item">
    <span class="todo-title">買牛奶</span>
    <input type="checkbox" class="todo-done-checkbox" />
    <button class="todo-delete-button">刪除</button>
  </li>
</ul>
```

選擇器策略：因為每個測試 scenario 開始前都呼叫 `__reset` 清空狀態，畫面同時最多只有一筆資料，所以不需要 `data-id` 之類的唯一識別，用簡單的 class 選擇器即可定位到「目前畫面上唯一的那一筆」。

`app.js` 行為：
- 頁面載入時 `GET /todos`，依資料渲染 `<li class="todo-item">` 列表（含當前 `done` 狀態反映在 checkbox 上）
- 點新增按鈕：讀 `#new-todo-input` 的值，`POST /todos`，成功後清空輸入框、重新渲染清單
- 切換 checkbox：`PATCH /todos/:id`，帶入新的 `done` 值
- 點刪除按鈕：`DELETE /todos/:id`，成功後重新渲染清單

## 測試設計：`tests/todo-ui.feature`

Background：
```gherkin
Background:
  * url baseUrl
  Given path '__reset'
  When method delete
  Then status 204
  * configure driver = { type: 'chrome', executable: chromeExecutable, headless: true }
```

不在 Background 開頁，由每個 Scenario 自行決定何時呼叫 `driver baseUrl`，因為「標記完成」「刪除」兩個情境需要先用 API 把資料建好，才能開頁讓畫面一開始就有資料。

三個 Scenario，對應現有 `tests/todo.feature` 的三個情境：

1. **新增一筆待辦事項**（純 UI）
   - `driver baseUrl` 開頁（此時清單是空的）
   - 在 `#new-todo-input` 輸入「買牛奶」
   - 點 `{button}新增`
   - `match text('.todo-title') == '買牛奶'`

2. **將待辦事項標記為已完成**（混合：API 建資料 + UI 操作 + API 驗證）
   - 先用 `url` / `path 'todos'` / `method post` 建一筆「買牛奶」，取得 `todoId`
   - `driver baseUrl` 開頁（畫面上已有這筆資料）
   - 點 `.todo-done-checkbox`
   - 改用 API `GET /todos/{todoId}` 驗證 `response.done == true`（比起單靠 CSS class 變化判斷更穩定，不耦合到視覺樣式的實作細節）

3. **刪除一筆待辦事項**（混合：API 建資料 + UI 操作 + UI 驗證）
   - 先用 API 建一筆「買牛奶」
   - `driver baseUrl` 開頁
   - 點 `{button}刪除`
   - 驗證 `#todo-list` 底下找不到 `.todo-item`（用 `driver.locate(...).exists` 或等價語法確認元素消失）

## 設定變更

`karate-config.js` 新增 `chromeExecutable`，指向 Chrome Beta 的執行檔路徑：

```javascript
function fn() {
  return {
    baseUrl: 'http://localhost:3000',
    chromeExecutable: '/Applications/Google Chrome Beta.app/Contents/MacOS/Google Chrome Beta'
  };
}
```

## 測試方式

- `npm start` 啟動服務後，`npm test`（`karate-runner.js`）會自動連同 `tests/` 目錄下所有 `.feature` 一起執行，包含新的 `todo-ui.feature`
- 失敗時 Karate 會自動截圖，輸出在 `target/karate-reports`
- 手動驗證：啟動服務後在瀏覽器開 `http://localhost:3000`，操作一輪新增/完成/刪除確認頁面行為符合預期，再跑 `npm test` 確認 UI 測試通過

## 未決事項 / 風險

- Chrome Beta 路徑是寫死的本機絕對路徑，換機器或 CI 環境需要另外處理（例如改用環境變數覆寫），但這超出本次教學範例的範圍，先記錄不處理
