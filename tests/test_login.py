import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC



def test_valid_login():
    driver = webdriver.Chrome()

    try:
        driver.get("http://localhost:3000/login")

        username = driver.find_element(By.ID, "login-username")
        password = driver.find_element(By.ID, "login-password")

        username.send_keys("admin")
        password.send_keys("adminpassword")

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='submit']"
        ).click()

        WebDriverWait(driver, 10).until(
            EC.url_contains("/dashboard")
        )

        assert "/dashboard" in driver.current_url

    finally:
        driver.quit()
        
def test_invalid_password():

    driver = webdriver.Chrome()

    try:
        driver.get("http://localhost:3000/login")

        driver.find_element(
            By.ID, "login-username"
        ).send_keys("admin")

        driver.find_element(
            By.ID, "login-password"
        ).send_keys("WrongPassword123")

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='submit']"
        ).click()

        time.sleep(3)

        print("\nCURRENT URL:", driver.current_url)
        print("PAGE TEXT:")
        print(driver.find_element(By.TAG_NAME, "body").text)

    finally:
        driver.quit()
        
def test_empty_login():

    driver = webdriver.Chrome()

    try:
        driver.get("http://localhost:3000/login")

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='submit']"
        ).click()

        username = driver.find_element(By.ID, "login-username")

        assert username.get_attribute("required") is not None

    finally:
        driver.quit()
        
def test_show_password():

    driver = webdriver.Chrome()

    try:
        driver.get("http://localhost:3000/login")

        password = driver.find_element(
            By.ID, "login-password"
        )

        assert password.get_attribute("type") == "password"

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='button']"
        ).click()

        assert password.get_attribute("type") == "text"

    finally:
        driver.quit()