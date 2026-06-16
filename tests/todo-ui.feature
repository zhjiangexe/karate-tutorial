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
