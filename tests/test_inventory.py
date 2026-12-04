
import pytest

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

from conftest import BASE_URL


@pytest.fixture
def inventory_page(admin_driver):
    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/inventory")

    wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Inventory Stock Manager']"
            )
        )
    )

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//*[contains(text(), 'Loading stock database...')]"
            )
        )
    )

    return driver


# TC_I01: Verify Inventory dashboard loads
def test_inventory_dashboard_loads(inventory_page):
    driver = inventory_page

    assert driver.current_url.rstrip("/").endswith("/inventory")

    heading = driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Inventory Stock Manager']"
    )

    assert heading.is_displayed()



# TC_I02: Verify inventory statistics
def test_inventory_statistics(inventory_page):
    driver = inventory_page

    body = driver.find_element(By.TAG_NAME, "body").text.upper()

    assert "TOTAL ITEMS" in body
    assert "LOW STOCK" in body
    assert "OUT OF STOCK" in body

    print("Inventory statistics displayed successfully!")


# TC_I03: Verify refresh inventory
def test_refresh_inventory(inventory_page):
    driver = inventory_page
    wait = WebDriverWait(driver, 20)

    refresh = wait.until(
        EC.element_to_be_clickable(
            (By.CSS_SELECTOR, 'button[title="Refresh inventory"]')
        )
    )

    refresh.click()

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//*[contains(text(), 'Loading stock database...')]"
            )
        )
    )

    assert driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Inventory Stock Manager']"
    ).is_displayed()


# TC_I04: Verify inventory search
def test_inventory_search(inventory_page):
    driver = inventory_page

    search = driver.find_element(
        By.CSS_SELECTOR,
        'input[placeholder="Search item or supplier..."]'
    )

    assert search.is_displayed()
    assert search.is_enabled()

    search.send_keys("NON_EXISTENT_TEST_ITEM_987654321")

    WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//*[normalize-space()='No items found']"
            )
        )
    )


# TC_I05: Verify stock status filters
def test_inventory_status_filters(inventory_page):
    driver = inventory_page

    dropdown = Select(
        driver.find_element(
            By.XPATH,
            "//select[option[@value='all'] and option[@value='low']]"
        )
    )

    dropdown.select_by_value("low")
    assert dropdown.first_selected_option.get_attribute("value") == "low"

    dropdown.select_by_value("okay")
    assert dropdown.first_selected_option.get_attribute("value") == "okay"

    dropdown.select_by_value("all")
    assert dropdown.first_selected_option.get_attribute("value") == "all"


# TC_I06: Verify Add New Stock modal
def test_add_stock_modal_opens(inventory_page):
    driver = inventory_page

    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Add New Stock']"
    ).click()

    modal_heading = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Add New Catalog Stock']"
            )
        )
    )

    assert modal_heading.is_displayed()


# TC_I07: Verify required stock form fields
def test_add_stock_required_fields(inventory_page):
    driver = inventory_page

    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Add New Stock']"
    ).click()

    modal = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Add New Catalog Stock']/ancestor::form"
                " | //h3[normalize-space()='Add New Catalog Stock']/parent::div/parent::div"
            )
        )
    )

    required_inputs = modal.find_elements(
        By.CSS_SELECTOR,
        "input[required]"
    )

    assert len(required_inputs) == 3

    placeholders = {
        field.get_attribute("placeholder")
        for field in required_inputs
    }

    assert "e.g. Toiletries Kits" in placeholders
    assert "100" in placeholders
    assert "15" in placeholders


# TC_I08: Verify supplier modal opens
def test_supplier_modal_opens(inventory_page):
    driver = inventory_page

    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Add New Stock']"
    ).click()

    supplier_button = WebDriverWait(driver, 10).until(
        EC.element_to_be_clickable(
            (
                By.XPATH,
                "//button[@title='Add new supplier' "
                "or normalize-space()='Add Your First Supplier']"
            )
        )
    )

    supplier_button.click()

    supplier_heading = WebDriverWait(driver, 10).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Add New Supplier']"
            )
        )
    )

    assert supplier_heading.is_displayed()
