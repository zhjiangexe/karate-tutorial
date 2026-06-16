# 從 BDD 文件到 Karate Feature File：AI 輔助下的 Spec by Example

Karate 在前兩年就有看到這樣的測試用工具，他把 Gherkin 的語法直接加上了可執行文件的元素，使得從寫 BDD 文件到寫測試程式稍微縮短了距離。而現在有了 AI 的開發工具，spec by example 變得更為容易，再轉乘 Karate feature file 閱讀也輕鬆一點。除了 e2e 測試，他還整合了瀏覽器自動化，作為 web app 的測試工具更為方便,自身也帶了 test report，讓整個開發流程更好些。

## BDD 文件原本就是個「半成品」

寫 BDD（行為驅動開發）文件的人都知道一個尷尬的現實：你寫的 Gherkin 場景再漂亮，它終究只是文件。`Given / When / Then` 排得整整齊齊,但跟「這個系統真的會這樣動」之間,還隔著一層——要有人把它翻譯成可執行的測試程式碼,而這個翻譯過程很容易跑掉。BA 寫的文件描述的是意圖,工程師寫的測試程式碼描述的是實作細節,兩者一旦分家,文件很快就會變成「沒人敢刪但也沒人會更新」的裝飾品。

Karate 想解的就是這個落差。它把 Gherkin 語法直接拿來當作可執行語言。寫 feature file 的人不需要懂 Java/JS 怎麼發 HTTP request、怎麼斷言 JSON 結構,他只要懂 Gherkin 跟一點 JSON。

## 一個最小範例：從 BDD 文件到 Karate feature file

光說不練沒有意義，直接看一組真實會動的例子。情境是最常見的待辦事項清單（Todo List）——使用者可以新增待辦事項、標記完成、刪除。

先寫一份**純給人讀**的 BDD 文件，不含任何 Karate 語法，純粹用業務語言描述行為：

```gherkin
Feature: 待辦事項清單 (Todo List)

  作為使用者,我想要新增、完成與刪除待辦事項,
  以便管理我每天要做的事。

  Scenario: 新增一筆待辦事項
    Given 目前待辦清單是空的
    When 我新增一筆待辦事項 "買牛奶"
    Then 系統應該回應新增成功
    And 這筆待辦事項預設應該是未完成

  Scenario: 將待辦事項標記為已完成
    Given 已經有一筆待辦事項 "買牛奶"
    When 我把這筆待辦事項標記為已完成
    Then 這筆待辦事項的狀態應該變成已完成

  Scenario: 刪除一筆待辦事項
    Given 已經有一筆待辦事項 "買牛奶"
    When 我刪除這筆待辦事項
    Then 待辦清單裡應該再也找不到這一筆

  Scenario: 刪除不存在的待辦事項應該失敗
    Given 不存在 id 為 "does-not-exist" 的待辦事項
    When 我嘗試刪除這筆待辦事項
    Then 系統應該回應找不到資源
```

這份文件，PM、QA、不寫程式的人都看得懂，可以拿去跟需求方確認「我們講的是同一件事」。但它不可執行——`目前待辦清單是空的`這句話，沒有任何程式知道要怎麼跑。

接下來是**翻譯**成 Karate 的版本。場景結構幾乎是一一對應，差別只在於把業務語言換成具體的 HTTP 操作：

```gherkin
Feature: todo API

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204

  Scenario: 新增一筆待辦事項
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    And match response == { id: '#string', title: '買牛奶', done: false }

  Scenario: 將待辦事項標記為已完成
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    * def todoId = response.id

    Given path 'todos', todoId
    And request { done: true }
    When method patch
    Then status 200
    And match response.done == true

  Scenario: 刪除一筆待辦事項
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    * def todoId = response.id

    Given path 'todos', todoId
    When method delete
    Then status 204

    Given path 'todos', todoId
    When method get
    Then status 404

  Scenario: 刪除不存在的待辦事項應該失敗
    Given path 'todos', 'does-not-exist'
    When method delete
    Then status 404
```

對照著看會發現,`Given 已經有一筆待辦事項「買牛奶」`變成了先 POST 建立一次；`Then 這筆待辦事項的狀態應該變成已完成`變成了 `match response.done == true`。場景命名、場景數量、case 的順序完全沒變，只是每一步從敘述變成了動作。這就是 Karate feature file 讀起來不像「測試程式碼」、而像「會動的文件」的原因。

## AI 進來之後，這個翻譯的過程變輕了

過去從一份模糊的需求文件走到上面那組具體場景,中間要有人坐下來把規則具象化:這個 API 的 path 是什麼、status code 該是多少、邊界情況有哪些。這本質上是 example mapping——把抽象的規則,變成具體的範例。

現在可以讓 AI 工具先墊一層底。把需求文件、API 規格，甚至上面那份純 BDD 文件丟給 AI，讓它先草擬出對應的 Karate feature file，人再回頭審視、補邊界情況。這跟過去「先憑空想場景」的順序反過來了——變成「先有候選範例,再篩選跟修正」,認知負擔小很多。對我自己來說,這個轉變最大的好處不是省下打字的時間,而是 AI 草擬出來的範例常常會踩到我自己沒想到的邊界情況(例如上面那個「刪除不存在的待辦事項」case),反而補強了 spec by example 的完整度。

## 不只是 API：瀏覽器測試跟內建報表

Karate 的範圍比單純的 API 測試大一些——它同時支援瀏覽器自動化，讓你可以用同一套 Gherkin 語法，在同一個 feature file 裡先打 API 建好資料，再開瀏覽器驗證畫面有沒有正確顯示。執行完還會自動生成一份互動式的 HTML 報表。這部分的安裝設定、實際語法跟我自己踩過的一個雷，留在下一篇技術篇細講。

上面這組範例的完整可執行程式碼（含 Express 後端跟 Karate feature file）放在這個 repo 的 `docs/bdd/todo.feature` 跟 `tests/todo.feature`。
