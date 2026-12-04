
import pytest

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

from conftest import BASE_URL


@pytest.fixture
def kitchen_menu_page(admin_driver):
    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/kitchen/menu")

    wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Menu Catalog Manager']"
            )
        )
    )

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//*[contains(text(), 'Loading catalog database...')]"
            )
        )
    )

    return driver


def open_add_modal(driver):
    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Add Catalog Item']"
    ).click()

    return WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Add Catalog Item']"
            )
        )
    )


# TC_KM01: Verify Menu Catalog page loads
def test_menu_catalog_loads(kitchen_menu_page):
    driver = kitchen_menu_page

    assert driver.current_url.rstrip("/").endswith("/kitchen/menu")

    assert driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Menu Catalog Manager']"
    ).is_displayed()


# TC_KM02: Verify menu search
def test_menu_search(kitchen_menu_page):
    driver = kitchen_menu_page

    search = driver.find_element(
        By.CSS_SELECTOR,
        'input[placeholder="Search by item name..."]'
    )

    search.send_keys("NON_EXISTENT_MENU_ITEM_987654321")

    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//*[normalize-space()='No items found']"
            )
        )
    )


# TC_KM03: Verify category dropdown
def test_menu_category_filter(kitchen_menu_page):
    driver = kitchen_menu_page

    category = Select(
        driver.find_element(
            By.XPATH,
            "//select[option[@value='all']]"
        )
    )

    expected_categories = [
        "Starter",
        "Main Course",
        "Dessert",
        "Beverage",
        "Sides",
        "Soup",
        "Salad"
    ]

    actual_categories = [
        option.get_attribute("value")
        for option in category.options
    ]

    for name in expected_categories:
        assert name in actual_categories

    category.select_by_value("Dessert")

    assert (
        category.first_selected_option.get_attribute("value")
        == "Dessert"
    )

    category.select_by_value("all")


# TC_KM04: Verify Add Catalog Item modal
def test_add_menu_modal_opens(kitchen_menu_page):
    driver = kitchen_menu_page

    heading = open_add_modal(driver)

    assert heading.is_displayed()


# TC_KM05: Verify required form fields
def test_menu_required_fields(kitchen_menu_page):
    driver = kitchen_menu_page

    open_add_modal(driver)

    form = driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='Add Catalog Item']"
        "/ancestor::div[contains(@class,'max-w-md')]//form"
    )

    required_inputs = form.find_elements(
        By.CSS_SELECTOR,
        "input[required]"
    )

    assert len(required_inputs) == 2

    placeholders = [
        field.get_attribute("placeholder")
        for field in required_inputs
    ]

    assert "e.g. Club Sandwich" in placeholders
    assert "9.99" in placeholders


# TC_KM06: Verify default category
def test_menu_default_category(kitchen_menu_page):
    driver = kitchen_menu_page

    open_add_modal(driver)

    category = Select(
        driver.find_element(
            By.XPATH,
            "//h3[normalize-space()='Add Catalog Item']"
            "/ancestor::div[contains(@class,'max-w-md')]//form//select"
        )
    )

    assert (
        category.first_selected_option.get_attribute("value")
        == "Main Course"
    )


# TC_KM07: Verify availability checkbox
def test_menu_availability_checkbox(kitchen_menu_page):
    driver = kitchen_menu_page

    open_add_modal(driver)

    checkbox = driver.find_element(
        By.ID,
        "available-checkbox"
    )

    assert checkbox.is_selected()

    checkbox.click()

    assert not checkbox.is_selected()

    checkbox.click()

    assert checkbox.is_selected()


# TC_KM08: Verify Cancel Add Item
def test_cancel_add_menu_item(kitchen_menu_page):
    driver = kitchen_menu_page

    open_add_modal(driver)

    driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='Add Catalog Item']"
        "/ancestor::div[contains(@class,'max-w-md')]"
        "//button[normalize-space()='Cancel']"
    ).click()

    WebDriverWait(driver, 10).until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Add Catalog Item']"
            )
        )
    )


# TC_KM09: Verify Edit Item modal
def test_edit_menu_item_modal(kitchen_menu_page):
    driver = kitchen_menu_page

    edit_buttons = driver.find_elements(
        By.CSS_SELECTOR,
        'button[title="Edit Item"]'
    )

    if not edit_buttons:
        pytest.skip("No menu items available for editing")

    edit_buttons[0].click()

    heading = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Edit Catalog Item']"
            )
        )
    )

    assert heading.is_displayed()


# TC_KM10: Verify Back to Order Board
def test_back_to_order_board(kitchen_menu_page):
    driver = kitchen_menu_page

    back_link = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable(
            (
                By.CSS_SELECTOR,
                'a[title="Back to Order Board"]'
            )
        )
    )

    back_link.click()

    WebDriverWait(driver, 20).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Kitchen Order Board']"
            )
        )
    )

    assert driver.current_url.rstrip("/").endswith("/kitchen")
