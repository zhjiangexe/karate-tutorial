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
