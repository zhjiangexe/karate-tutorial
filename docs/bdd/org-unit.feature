Feature: 管理組織單位 (Org Unit)

  作為租戶管理員,我想要建立與管理組織單位,
  以便將使用者依照部門或團隊分組。

  Scenario: 成功建立一個新的組織單位
    Given 目前沒有名稱為 "工程部" 的組織單位
    When 我建立一個名稱為 "工程部" 的組織單位
    Then 系統應該回應建立成功
    And 我可以查詢到這個新建立的組織單位

  Scenario: 組織單位名稱不可重複
    Given 已經存在一個名稱為 "工程部" 的組織單位
    When 我嘗試再建立一個名稱為 "工程部" 的組織單位
    Then 系統應該拒絕這次建立
    And 系統應該提示這個名稱已經被使用

  Scenario: 將成員加入組織單位
    Given 已經存在一個名稱為 "工程部" 的組織單位
    When 我將成員 "alice@example.com" 加入這個組織單位
    Then 這個組織單位的成員清單應該包含 "alice@example.com"

  Scenario: 刪除不存在的組織單位應該失敗
    Given 不存在 id 為 "does-not-exist" 的組織單位
    When 我嘗試刪除這個組織單位
    Then 系統應該回應找不到資源
