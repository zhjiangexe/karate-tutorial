# Karate v2 使用入門：安裝、設定與瀏覽器測試

延續第一篇的 `todo` 範例，這篇接著講 Karate v2 怎麼裝、怎麼設定，以及瀏覽器測試的現況。

## Karate v2 是什麼

Karate v2.0.0 在 2026-03-26 發布，是整個框架的**從頭重寫**，寫這篇文章時最新版本是 2026-06-04 發布的 v2.0.10。跟 v1 比起來，幾個值得知道的變化：

- **自製 JS 引擎 `karate-js`**：取代了原本的 GraalJS，啟動更快
- **Virtual Threads**：平行執行測試直接吃 Java 21+ 的 virtual thread
- **W3C WebDriver**：除了原本的 CDP driver，現在也支援標準 WebDriver，跨瀏覽器
- **互動式 HTML 報表**：用 Alpine.js 做的 dashboard，有 timeline 視圖、tag 篩選

v2 對 v1 大致維持相容，多數 v1 寫的 feature file 不太需要改就能在 v2 跑。

## 安裝設定：最少需要這三個東西

1. **karate.jar**——標準作法是從 [GitHub Releases](https://github.com/karatelabs/karate/releases) 抓對應版本：

```bash
wget https://github.com/karatelabs/karate/releases/download/v2.0.10/karate-2.0.10.jar
java -jar karate-2.0.10.jar tests/todo.feature
```

（官方的 npm wrapper `@karatelabs/karate` 目前對 v2 是壞的，這個 repo 改成用一個小腳本直接下載 standalone jar 來跑，細節看 `karate-runner.js`。）

2. **karate-config.js**——放在跑測試的工作目錄，是一個回傳設定物件的 function：

```javascript
function fn() {
  return {
    baseUrl: 'http://localhost:3000'
  };
}
```

feature file 裡用 `* url baseUrl` 取這個值，要切環境就用 `karate.env` 在這個 function 裡面分支處理。

3. **被測試的服務本身要先跑起來**——Karate 測的是真實的 HTTP API，不會幫你啟動你的服務。

## 瀏覽器測試現況：CDP 跟 W3C WebDriver，Playwright 還沒到位

提一個版本細節：**v1 對 Playwright 有實驗性整合，但 v2 的 Playwright 支援還在規劃中，尚未正式發布**。v2 現在能用的是 CDP（速度快，限 Chrome/Edge）跟 W3C WebDriver（跨瀏覽器，但拿不到 CDP 的進階能力）。

這個 repo 的 `tests/todo-ui.feature` 用 CDP driver 對 `public/` 底下的待辦清單頁面寫了一組 UI 測試，完整語法可以直接參考。

## 內建測試報表

跑完測試直接在 `target/karate-reports` 生出互動式 HTML 報表，失敗的步驟自動截圖，可以依 tag 篩選、展開巢狀的 `call`，不需要再另外接 Allure 之類的工具。

## 小結

Karate v2 把安裝、設定都簡化到只剩幾個檔案，瀏覽器測試跟 API 測試共用同一套 Gherkin 語法，加上內建的互動式報表，整套工具鏈算是相當完整。完整可執行的範例（API + UI）都在這個 repo 裡。

---

**參考來源**：
- [Karate GitHub Releases](https://github.com/karatelabs/karate/releases)
- [Karate 官方文件 - Configuration](https://docs.karatelabs.io/core-syntax/configuration/)
- [Karate 官方文件 - UI Testing](https://docs.karatelabs.io/extensions/ui-testing/)
- [Karate 官方文件 - Standalone Execution](https://docs.karatelabs.io/getting-started/standalone-execution)
- [@karatelabs/karate (npm)](https://www.npmjs.com/package/@karatelabs/karate)
