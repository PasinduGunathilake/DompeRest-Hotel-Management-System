
# tests/conftest.py

import os
import pytest

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = os.getenv(
    "HMS_BASE_URL",
    "http://localhost:3000"
)



@pytest.fixture
def driver():
    """Create and safely close Chrome for each test."""

    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")

    browser = webdriver.Chrome(options=options)

    try:
        yield browser
    finally:
        try:
            browser.quit()
        except Exception:
            pass

@pytest.fixture
def driver():
    """Create and safely close Chrome for each test."""

    options = webdriver.ChromeOptions()
    options.add_argument("--start-maximized")

    browser = webdriver.Chrome(options=options)

    try:
        yield browser
    finally:
        try:
            browser.quit()
        except Exception:
            pass



@pytest.fixture
def logged_in_driver(driver):
    """Log in before running a test."""

    username = os.environ["HMS_ADMIN_USERNAME"]
    password = os.environ["HMS_ADMIN_PASSWORD"]

    driver.get(f"{BASE_URL}/login")

    wait = WebDriverWait(driver, 15)

    wait.until(
        EC.visibility_of_element_located(
            (By.ID, "login-username")
        )
    ).send_keys(username)

    driver.find_element(
        By.ID, "login-password"
    ).send_keys(password)

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    wait.until(
        lambda d:
        "/dashboard" in d.current_url
        or "/receptionist" in d.current_url
    )

    return driver


@pytest.fixture
def booking_page(logged_in_driver):
    """Open the new booking registration page."""

    driver = logged_in_driver

    driver.get(
        f"{BASE_URL}/receptionist/bookings/new"
    )

    WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located((
            By.XPATH,
            "//h2[text()='New Check-In Registration']"
        ))
    )

    return driver


@pytest.fixture
def admin_driver(driver):
    """Log in as admin for room management tests."""

    username = os.environ["HMS_ADMIN_USERNAME"]
    password = os.environ["HMS_ADMIN_PASSWORD"]

    driver.get(f"{BASE_URL}/login")

    wait = WebDriverWait(driver, 15)

    wait.until(
        EC.visibility_of_element_located((
            By.ID, "login-username"
        ))
    ).send_keys(username)

    driver.find_element(
        By.ID, "login-password"
    ).send_keys(password)

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    wait.until(EC.url_contains("/dashboard"))

    return driver

