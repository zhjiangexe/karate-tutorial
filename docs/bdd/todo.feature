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
