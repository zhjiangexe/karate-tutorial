Feature: org-unit API

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204

  Scenario: 成功建立一個新的組織單位
    Given path 'org-units'
    And request { name: '工程部' }
    When method post
    Then status 201
    And match response == { id: '#string', name: '工程部', members: [] }

  Scenario: 組織單位名稱不可重複
    Given path 'org-units'
    And request { name: '工程部' }
    When method post
    Then status 201

    Given path 'org-units'
    And request { name: '工程部' }
    When method post
    Then status 409
    And match response.error == 'org_unit name already exists'

  Scenario: 將成員加入組織單位
    Given path 'org-units'
    And request { name: '工程部' }
    When method post
    Then status 201
    * def orgUnitId = response.id

    Given path 'org-units', orgUnitId, 'members'
    And request { email: 'alice@example.com' }
    When method post
    Then status 200
    And match response.members contains 'alice@example.com'

  Scenario: 刪除不存在的組織單位應該失敗
    Given path 'org-units', 'does-not-exist'
    When method delete
    Then status 404
