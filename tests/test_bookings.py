import time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


def login(driver):
    driver.get(f"{BASE_URL}/login")

    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.ID, "login-username")
        )
    )

    driver.find_element(By.ID, "login-username").send_keys("admin")
    driver.find_element(By.ID, "login-password").send_keys("adminpassword")

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    WebDriverWait(driver, 10).until(
        lambda d: "/dashboard" in d.current_url
        or "/receptionist" in d.current_url
    )


def test_bookings_page_loads():
    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/receptionist/bookings/new")

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        print("\nURL:", driver.current_url)
        print("\nPAGE TEXT:")
        print(driver.find_element(By.TAG_NAME, "body").text)

    finally:
        driver.quit()

def test_create_booking():
    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(f"{BASE_URL}/receptionist/bookings/new")

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located((By.TAG_NAME, "body"))
        )

        time.sleep(2)

        print("\n========== BOOKING INPUTS ==========")

        inputs = driver.find_elements(By.TAG_NAME, "input")

        for element in inputs:
            print(
                "TYPE:", element.get_attribute("type"),
                "| ID:", element.get_attribute("id"),
                "| NAME:", element.get_attribute("name"),
                "| PLACEHOLDER:", element.get_attribute("placeholder")
            )

        print("\n========== BOOKING SELECTS ==========")

        selects = driver.find_elements(By.TAG_NAME, "select")

        for element in selects:
            print(
                "ID:", element.get_attribute("id"),
                "| NAME:", element.get_attribute("name")
            )

        print("\n========== BOOKING BUTTONS ==========")

        buttons = driver.find_elements(By.TAG_NAME, "button")

        for element in buttons:
            print(
                "TEXT:", element.text,
                "| ID:", element.get_attribute("id"),
                "| TYPE:", element.get_attribute("type")
            )

        print("\n========== PAGE TEXT ==========")
        print(driver.find_element(By.TAG_NAME, "body").text)

    finally:
        driver.quit()