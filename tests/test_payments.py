from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


def login(driver):
    driver.get(f"{BASE_URL}/login")

    driver.find_element(By.ID, "login-username").send_keys("admin")
    driver.find_element(By.ID, "login-password").send_keys("Admin@123")

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    WebDriverWait(driver, 10).until(
        EC.url_contains("/dashboard")
    )


def test_payments_page_loads():

    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/payments")

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        assert "Payment" in driver.find_element(
            By.TAG_NAME, "body"
        ).text

    finally:
        driver.quit()


def test_payment_form():

    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/payments")

        driver.find_element(By.ID, "add-payment").click()

        driver.find_element(By.ID, "amount").send_keys(
            "5000"
        )

        driver.find_element(By.ID, "payment_method").send_keys(
            "cash"
        )

        driver.find_element(
            By.CSS_SELECTOR,
            "button[type='submit']"
        ).click()

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        assert "5000" in driver.find_element(
            By.TAG_NAME, "body"
        ).text

    finally:
        driver.quit()