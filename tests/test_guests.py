import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


def login(driver):
    driver.get(f"{BASE_URL}/login")

    driver.find_element(By.ID, "login-username").send_keys("admin")
    driver.find_element(By.ID, "login-password").send_keys("adminpassword")

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    WebDriverWait(driver, 10).until(
        EC.url_contains("/dashboard")
    )


def test_guests_page_loads():

    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/guests")

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        assert "Guest" in driver.find_element(
            By.TAG_NAME, "body"
        ).text

    finally:
        driver.quit()


def test_guests_buttons():

    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/guests")

        time.sleep(2)

        print("\n========== GUESTS BUTTONS ==========")

        buttons = driver.find_elements(By.TAG_NAME, "button")

        for button in buttons:
            print(
                "TEXT:", button.text,
                "| ID:", button.get_attribute("id"),
                "| CLASS:", button.get_attribute("class"),
                "| TYPE:", button.get_attribute("type")
            )

        print("====================================")

    finally:
        driver.quit()