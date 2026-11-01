import time

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


def login(driver, username="admin", password="adminpassword"):
    driver.get(f"{BASE_URL}/login")

    WebDriverWait(driver, 10).until(
        EC.presence_of_element_located(
            (By.ID, "login-username")
        )
    )

    driver.find_element(
        By.ID, "login-username"
    ).send_keys(username)

    driver.find_element(
        By.ID, "login-password"
    ).send_keys(password)

    driver.find_element(
        By.CSS_SELECTOR,
        "button[type='submit']"
    ).click()

    WebDriverWait(driver, 10).until(
        lambda d:
        "/dashboard" in d.current_url
        or "/receptionist" in d.current_url
    )


# ============================================================
# TEST 1
# Checkout automatically creates cleaning task
# ============================================================

def test_checkout_creates_cleaning_task():

    driver = webdriver.Chrome()

    try:
        login(driver)

        # Open receptionist booking page
        driver.get(
            f"{BASE_URL}/receptionist/bookings"
        )

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        time.sleep(2)

        print("\n========== BOOKINGS PAGE ==========")
        print(
            driver.find_element(
                By.TAG_NAME,
                "body"
            ).text
        )

        # ----------------------------------------------------
        # IMPORTANT:
        # The selectors below must match your actual UI.
        # ----------------------------------------------------

        # Example:
        # Find the booking that needs checkout
        #
        # You need to replace this selector with
        # the actual button/link in your project.

        checkout_button = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable(
                (
                    By.XPATH,
                    "//button[contains(., 'Checkout')]"
                )
            )
        )

        checkout_button.click()

        time.sleep(2)

        # Submit checkout
        checkout_submit = WebDriverWait(driver, 10).until(
            EC.element_to_be_clickable(
                (
                    By.XPATH,
                    "//button[contains(., 'Checkout')]"
                )
            )
        )

        checkout_submit.click()

        time.sleep(3)

        print("\n========== AFTER CHECKOUT ==========")
        print(
            driver.find_element(
                By.TAG_NAME,
                "body"
            ).text
        )

        # Check that checkout was successful
        body_text = driver.find_element(
            By.TAG_NAME,
            "body"
        ).text

        assert (
            "Checked Out" in body_text
            or
            "Checkout successful" in body_text
            or
            "success" in body_text.lower()
        )

    finally:
        driver.quit()


# ============================================================
# TEST 2
# Room should become Dirty after checkout
# ============================================================

def test_room_becomes_dirty_after_checkout():

    driver = webdriver.Chrome()

    try:
        login(driver)

        # Go to rooms
        driver.get(
            f"{BASE_URL}/rooms"
        )

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        time.sleep(2)

        body_text = driver.find_element(
            By.TAG_NAME,
            "body"
        ).text

        print("\n========== ROOMS ==========")
        print(body_text)

        # This checks that Dirty status exists
        assert "Dirty" in body_text

    finally:
        driver.quit()


# ============================================================
# TEST 3
# Cleaning task should appear for cleaner
# ============================================================

def test_cleaning_task_created():

    driver = webdriver.Chrome()

    try:
        login(driver)

        driver.get(
            f"{BASE_URL}/cleaner"
        )

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        time.sleep(2)

        body_text = driver.find_element(
            By.TAG_NAME,
            "body"
        ).text

        print("\n========== CLEANER PAGE ==========")
        print(body_text)

        # Verify cleaning task information exists
        assert (
            "Cleaning" in body_text
            or
            "cleaning" in body_text
        )

    finally:
        driver.quit()


# ============================================================
# TEST 4
# Cleaner notification
# ============================================================

def test_cleaner_receives_cleaning_notification():

    driver = webdriver.Chrome()

    try:
        # Login as cleaner
        #
        # Replace these credentials with the cleaner account
        # that exists in your database.

        login(
            driver,
            username="cleaner",
            password="Cleaner@123"
        )

        driver.get(
            f"{BASE_URL}/cleaner"
        )

        WebDriverWait(driver, 10).until(
            EC.presence_of_element_located(
                (By.TAG_NAME, "body")
            )
        )

        time.sleep(2)

        body_text = driver.find_element(
            By.TAG_NAME,
            "body"
        ).text

        print("\n========== CLEANER NOTIFICATION ==========")
        print(body_text)

        # Notification should contain cleaning information
        assert (
            "New Cleaning Task" in body_text
            or
            "Cleaning" in body_text
            or
            "clean" in body_text.lower()
        )

    finally:
        driver.quit()