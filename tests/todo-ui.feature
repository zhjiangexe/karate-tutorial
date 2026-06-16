Feature: todo UI

  Background:
    * url baseUrl
    Given path '__reset'
    When method delete
    Then status 204
    * configure driver = { type: 'chrome', executable: '#(chromeExecutable)', headless: true }

  Scenario: 新增一筆待辦事項
    * driver baseUrl
    * input('#new-todo-input', '買牛奶')
    * click('#add-todo-button')
    * match text('.todo-title') == '買牛奶'

  Scenario: 將待辦事項標記為已完成
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201
    * def todoId = response.id

    * driver baseUrl
    * click('.todo-done-checkbox')

    Given path 'todos', todoId
    When method get
    Then status 200
    And match response.done == true

  Scenario: 刪除一筆待辦事項
    Given path 'todos'
    And request { title: '買牛奶' }
    When method post
    Then status 201

    * driver baseUrl
    * click('{button}刪除')
    * waitUntil("!document.querySelector('.todo-item')")

  Scenario: 輸入空白不會新增待辦事項
    * driver baseUrl
    * click('#add-todo-button')
    * match exists('.todo-item') == false
