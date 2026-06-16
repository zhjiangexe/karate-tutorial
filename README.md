# karate-tutorial

最小可執行範例：**BDD 文件 → Karate feature file → 一個用記憶體儲存的 Express API**。

## 結構

```
docs/bdd/todo.feature        給人讀的 BDD / Gherkin 規格（純文件，不可執行，對應 tests/todo.feature）
docs/bdd/todo-ui.feature     給人讀的 BDD / Gherkin 規格（網頁畫面版，對應 tests/todo-ui.feature）
tests/todo.feature           對應的 Karate feature file（可執行測試，純 API）
tests/todo-ui.feature        對應的 Karate UI 測試（Chrome CDP driver，操作 public/ 底下的頁面）
src/server.js               被測試的 API 本身（Express，記憶體儲存，沒有資料庫，同時服務 public/ 靜態頁面）
public/index.html           待辦清單頁面結構
public/app.js                頁面行為，呼叫既有的 /todos API
karate-config.js            Karate 設定，指向本機 API，並指定 Chrome 執行檔路徑
karate-runner.js            npm test 會呼叫的小腳本：第一次執行時自動下載官方 standalone jar 到 .karate/，之後直接重用
```

> 原本想用 [@karatelabs/karate](https://www.npmjs.com/package/@karatelabs/karate) 這個 npm 套件包一層，但它最後更新在 2024-08，寫死抓 Maven 上 `io.karatelabs:karate-core:VERSION:all` 這個 classifier；Karate v2 已經不發布 `:all` classifier 了（改成只在 GitHub Releases 提供 standalone jar），所以這個套件目前對 v2 是壞的。`karate-runner.js` 改成直接下載官方 jar 來跑。

## 需求

- Node.js
- Java 21+（執行下載回來的 Karate standalone jar）

## 跑起來

安裝依賴：

```bash
npm install
```

開一個 terminal 啟動 API：

```bash
npm start
```

開另一個 terminal 跑測試：

```bash
npm test
```

測試報告會輸出在 `target/karate-reports/index.html`。
