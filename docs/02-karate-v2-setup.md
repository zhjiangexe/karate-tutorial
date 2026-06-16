# Karate v2 實戰要點：安裝、設定，跟一個我真的踩到的雷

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

它寫死去 Maven Central 抓 `io.karatelabs:karate-core:<版本>:all` 這個 classifier（`all` 代表打包了所有依賴的 fat jar）。但 Karate v2 已經不發這個 classifier 了——v2 的做法是直接在 GitHub Releases 發一個獨立的 standalone jar，跟 Maven Central 上的 plain jar 是分開的兩個東西。`@karatelabs/karate` 這個 npm 套件最後一次更新是 2024-08-06，比 v2 發布（2026-03-26）早了一年半，沒人去更新它去配合 v2 的新發布方式，所以現在裝這個套件 100% 會失敗，跟你指定哪個版本無關（連 `npm install` 的 preinstall 階段就會先用內部寫死的 `LATEST` 去試,根本走不到你自己的程式碼）。

教訓很簡單：**官方週邊套件不代表跟著官方核心版本同步更新**，尤其是 wrapper 類的套件，一旦核心發行方式換了（這次是 fat-jar classifier 改成 GitHub Release standalone jar），wrapper 沒人維護就直接斷掉。後來的解法是不繞這個套件，直接在一個小 Node 腳本裡用 `curl` 下載官方 standalone jar、快取起來、再用 `java -jar` 跑，一樣可以掛在 `npm test` 底下，JS 開發者一樣只要打一個指令：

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

寫這個 demo 時還撞到第二個問題：Karate 同一個 feature 裡的 scenario，是同一個跑起來的服務、同一份記憶體狀態，並不會幫你重置。如果沒處理，第一個 scenario 新增的「買牛奶」會一直留在清單裡，後面的 scenario 想驗證「清單應該是空的」或者想精確抓某一筆資料時，就會因為清單裡混了上一個 scenario 留下的資料而判斷錯誤。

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

如果對「Karate 整合了 Playwright」有印象，這裡有個版本細節要提：根據官方文件現況，**v1 對 Playwright 有實驗性整合，但 v2 的 Playwright 支援目前還在規劃中，尚未正式發布**。v2 現在能用的是 CDP（速度快，限 Chrome/Edge）跟 W3C WebDriver（跨瀏覽器，但拿不到 CDP 的進階能力）。

## 內建測試報表

跑完測試直接在 `target/karate-reports` 生出互動式 HTML 報表，失敗的步驟自動截圖，可以依 tag 篩選、展開巢狀的 `call`，不需要再另外接 Allure 之類的工具。

## 小結

這次踩到的兩個坑——npm wrapper 跟不上核心版本、scenario 之間狀態沒重置——都不是 Karate 本身的 bug，但都是「裝起來看起來會動，跑下去才發現不對」的典型案例。實際把範例完整跑過一遍、而不是只看文件，還是省不掉的步驟。

---

**參考來源**：
- [Karate GitHub Releases](https://github.com/karatelabs/karate/releases)
- [Karate 官方文件 - Configuration](https://docs.karatelabs.io/core-syntax/configuration/)
- [Karate 官方文件 - UI Testing](https://docs.karatelabs.io/extensions/ui-testing/)
- [Karate 官方文件 - Standalone Execution](https://docs.karatelabs.io/getting-started/standalone-execution)
- [@karatelabs/karate (npm)](https://www.npmjs.com/package/@karatelabs/karate)
