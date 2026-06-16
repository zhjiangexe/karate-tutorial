# Karate v2 實戰要點：安裝、設定，跟幾個我真的踩到的雷

延續第一篇的 `todo` 範例，這篇只記重要的部分。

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

## 真實案例：一個 npm 套件已經跟不上 Karate v2 了

這是我自己這次寫 demo 時真的撞到的。想讓範例對 JS 開發者更友善，原本打算用官方的 `@karatelabs/karate` 這個 npm 套件，讓 `npm test` 直接呼叫 Karate，不用手動下載 jar：

```javascript
const karate = require('@karatelabs/karate');
karate.version = '2.0.10';
karate.exec('tests');
```

`npm install` 直接炸掉：

```
[jbang] [ERROR] Could not resolve dependencies: The following artifacts could not be
resolved: io.karatelabs:karate-core:jar:all:LATEST (absent): Could not find artifact
io.karatelabs:karate-core:jar:all:2.0.10 in central
```

把套件的原始碼解開來看，問題很單純：

```javascript
karate.executable = function () {
  return prefix + 'io.karatelabs:karate-core:' + karate.version + ':all';
};
```

它寫死去 Maven Central 抓 `io.karatelabs:karate-core:<版本>:all` 這個 classifier（`all` 代表打包所有依賴的 fat jar）。但 v2 已經不發這個 classifier 了，改成直接在 GitHub Releases 發一個獨立的 standalone jar，跟 Maven Central 上的 plain jar 是兩個東西。`@karatelabs/karate` 最後一次更新是 2024-08-06，比 v2 發布早了一年半，沒人跟著新的發布方式更新，所以現在裝這個套件無論指定哪個版本都會失敗——連 `npm install` 的 preinstall 階段就先用內部寫死的 `LATEST` 去試，根本走不到你的程式碼。

教訓很簡單：**官方週邊套件不代表跟著核心版本同步更新**，尤其是 wrapper 類套件，一旦核心發行方式換了（這次是 fat-jar classifier 改成 GitHub Release standalone jar），沒人維護就直接斷掉。後來的解法是繞過這個套件，用一個小 Node 腳本直接 `curl` 下載官方 standalone jar、快取起來、再用 `java -jar` 跑，一樣掛在 `npm test` 底下，JS 開發者照樣只打一個指令：

```javascript
const { existsSync, mkdirSync } = require('fs');
const { execFileSync } = require('child_process');

const jarPath = '.karate/karate-2.0.10.jar';
const jarUrl = 'https://github.com/karatelabs/karate/releases/download/v2.0.10/karate-2.0.10.jar';

if (!existsSync(jarPath)) {
  mkdirSync('.karate', { recursive: true });
  execFileSync('curl', ['-fL', '-o', jarPath, jarUrl], { stdio: 'inherit' });
}
execFileSync('java', ['-jar', jarPath, 'tests'], { stdio: 'inherit' });
```

## 一個容易忽略的坑：scenario 之間的狀態沒有重置

寫這個 demo 時還撞到第二個問題：同一個 feature 裡的 scenario 共用同一個跑起來的服務、同一份記憶體狀態，Karate 不會幫你重置。如果沒處理，第一個 scenario 新增的「買牛奶」會一直留在清單裡，後面想驗證「清單應該是空的」或精確抓某一筆資料時，就會因為混了上一個 scenario 的資料而判斷錯誤。

解法是在 `Background` 裡加一個測試專用的 reset 呼叫，每個 scenario 開始前都先清空狀態：

```gherkin
Background:
  * url baseUrl
  Given path '__reset'
  When method delete
  Then status 204
```

這個坑不是 Karate 的問題，是任何「測試共用一個跑起來的服務」的整合測試都會遇到的——只是 Karate 把場景拆得很細，更容易踩到。

## 瀏覽器測試現況：CDP 跟 W3C WebDriver，Playwright 還沒到位

提一個版本細節：**v1 對 Playwright 有實驗性整合，但 v2 的 Playwright 支援還在規劃中，尚未正式發布**。v2 現在能用的是 CDP（速度快，限 Chrome/Edge）跟 W3C WebDriver（跨瀏覽器，但拿不到 CDP 的進階能力）。

## 真實案例：待辦清單頁面的 UI 測試

延續同一個 todo demo，這次把 UI 測試真的寫出來、跑起來，過程中又踩到兩個雷。

第一個跟驅動設定有關。Karate 的 `{ key: value }` 這種 JSON-like 語法裡，沒加 `#(...)` 的裸詞會被當成字面字串，不是變數參照：

```gherkin
* configure driver = { type: 'chrome', executable: chromeExecutable, headless: true }
```

這樣寫，`executable` 實際拿到的是字串 `"chromeExecutable"` 本身。Karate 找不到這個路徑，會印一行警告然後靜默退回系統預設 Chrome——測試照樣綠燈，只是跑的瀏覽器不是你以為的那個。正確寫法要用內嵌運算式語法：

```gherkin
* configure driver = { type: 'chrome', executable: '#(chromeExecutable)', headless: true }
```

第二個是非同步操作的 race condition。點畫面上的刪除按鈕後，JS 是非同步發 `fetch` 再重新渲染，但 `match exists('.todo-item') == false` 是立即檢查，不會等這個流程跑完，導致邏輯明明是對的，測試卻不穩定地失敗。改用 `waitUntil()` 輪詢才是正確做法：

```gherkin
* click('{button}刪除')
* waitUntil("!document.querySelector('.todo-item')")
```

完整範例（Express 多服務的靜態頁面、Karate UI feature file、對應的 BDD 文件）都在這個 repo 的 `public/`、`tests/todo-ui.feature`、`docs/bdd/todo-ui.feature`。

## 內建測試報表

跑完測試直接在 `target/karate-reports` 生出互動式 HTML 報表，失敗的步驟自動截圖，可以依 tag 篩選、展開巢狀的 `call`，不需要再另外接 Allure 之類的工具。

## 小結

這次踩到的幾個坑——npm wrapper 跟不上核心版本、scenario 之間狀態沒重置、driver 設定裡的裸詞變數陷阱、非同步操作的 race condition——都不是 Karate 本身的 bug，但都是「裝起來看起來會動，跑下去才發現不對」的典型案例。實際把範例完整跑過一遍、而不是只看文件，還是省不掉的步驟。

---

**參考來源**：
- [Karate GitHub Releases](https://github.com/karatelabs/karate/releases)
- [Karate 官方文件 - Configuration](https://docs.karatelabs.io/core-syntax/configuration/)
- [Karate 官方文件 - UI Testing](https://docs.karatelabs.io/extensions/ui-testing/)
- [Karate 官方文件 - Standalone Execution](https://docs.karatelabs.io/getting-started/standalone-execution)
- [@karatelabs/karate (npm)](https://www.npmjs.com/package/@karatelabs/karate)
