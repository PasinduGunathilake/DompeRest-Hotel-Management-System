
import pytest

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from conftest import BASE_URL


@pytest.fixture
def kitchen_page(admin_driver):
    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/kitchen")

    wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Kitchen Order Board']"
            )
        )
    )

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//*[contains(text(), 'Loading live grid...')]"
            )
        )
    )

    assert driver.current_url.rstrip("/").endswith("/kitchen")

    return driver


# TC_K01: Verify Kitchen dashboard loads
def test_kitchen_dashboard_loads(kitchen_page):
    driver = kitchen_page

    heading = driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Kitchen Order Board']"
    )

    assert heading.is_displayed()


# TC_K02: Verify Kitchen statistics
def test_kitchen_statistics(kitchen_page):
    driver = kitchen_page

    body = driver.find_element(
        By.TAG_NAME, "body"
    ).text.upper()

    assert "ACTIVE ORDERS" in body
    assert "TOTAL TODAY" in body

    print("Kitchen statistics displayed successfully!")


# TC_K03: Verify Refresh Order Board
def test_refresh_kitchen_orders(kitchen_page):
    driver = kitchen_page
    wait = WebDriverWait(driver, 20)

    refresh_button = wait.until(
        EC.element_to_be_clickable(
            (
                By.CSS_SELECTOR,
                'button[title="Refresh order board"]'
            )
        )
    )

    refresh_button.click()

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//*[contains(text(), 'Loading live grid...')]"
            )
        )
    )

    assert driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Kitchen Order Board']"
    ).is_displayed()


# TC_K04: Verify New Orders column
def test_new_orders_column(kitchen_page):
    driver = kitchen_page

    heading = driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='New Orders']"
    )

    assert heading.is_displayed()


# TC_K05: Verify Preparing column
def test_preparing_column(kitchen_page):
    driver = kitchen_page

    heading = driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='Preparing']"
    )

    assert heading.is_displayed()


# TC_K06: Verify Served Today column
def test_served_today_column(kitchen_page):
    driver = kitchen_page

    heading = driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='Served Today']"
    )

    assert heading.is_displayed()


# TC_K07: Verify Manage Menu Catalog link
def test_manage_menu_catalog_link(kitchen_page):
    driver = kitchen_page

    menu_link = driver.find_element(
        By.XPATH,
        "//a[contains(@href, '/kitchen/menu') "
        "and contains(normalize-space(), 'Manage Menu Catalog')]"
    )

    assert menu_link.is_displayed()
    assert menu_link.get_attribute("href").endswith("/kitchen/menu")


# TC_K08: Verify Kitchen order action buttons
def test_kitchen_order_action_buttons(kitchen_page):
    driver = kitchen_page

    buttons = driver.find_elements(
        By.XPATH,
        "//button[normalize-space()='Begin Preparation' "
        "or normalize-space()='Mark as Served']"
    )

    if not buttons:
        pytest.skip("No placed or preparing orders available")

    for button in buttons:
        assert button.is_displayed()
        assert button.is_enabled()

    print(f"Found {len(buttons)} kitchen order action buttons")
