import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


def test_invalid_password():

    driver = webdriver.Chrome()

    try:
        driver.get(f"{BASE_URL}/login")

        driver.find_element(
            By.ID,
            "login-username"
        ).send_keys("admin")

        driver.find_element(
            By.ID,
            "login-password"
        ).send_keys("WrongPassword123")

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='submit']"
        ).click()

        time.sleep(3)

        print("\n========== LOGIN ERROR DEBUG ==========")
        print("CURRENT URL:", driver.current_url)
        print("\nPAGE TEXT:")
        print(driver.find_element(By.TAG_NAME, "body").text)
        print("=======================================")

    finally:
        driver.quit()