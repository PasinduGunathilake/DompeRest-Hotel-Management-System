
import pytest

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait, Select
from selenium.webdriver.support import expected_conditions as EC

from conftest import BASE_URL


HEADING = "90-Day Compliance Log Retention & Audit Console"


@pytest.fixture
def compliance_page(admin_driver):
    driver = admin_driver
    wait = WebDriverWait(driver, 30)

    driver.get(f"{BASE_URL}/compliance")

    wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, f"//h1[normalize-space()='{HEADING}']")
        )
    )

    assert driver.current_url.rstrip("/").endswith("/compliance")

    return driver


def click_tab(driver, name):
    wait = WebDriverWait(driver, 20)

    tab = wait.until(
        EC.element_to_be_clickable(
            (By.XPATH, f"//button[normalize-space()='{name}']")
        )
    )

    tab.click()


# TC_C01: Verify Compliance dashboard loads
def test_compliance_dashboard_loads(compliance_page):
    driver = compliance_page

    heading = driver.find_element(
        By.XPATH,
        f"//h1[normalize-space()='{HEADING}']"
    )

    assert heading.is_displayed()


# TC_C02: Verify Compliance KPI cards
def test_compliance_statistics(compliance_page):
    driver = compliance_page
    body = driver.find_element(By.TAG_NAME, "body").text.upper()

    assert "RETENTION GUARANTEE" in body
    assert "COMPLIANCE EVENTS" in body
    assert "LEGAL / AUDIT HOLDS" in body
    assert "INTEGRITY DIGEST CHAIN" in body
    assert "90 DAYS MIN" in body


# TC_C03: Verify all five tabs exist
def test_compliance_navigation_tabs(compliance_page):
    driver = compliance_page

    tabs = [
        "Compliance Event Explorer",
        "Daily Archives & SHA-256 Chain",
        "Legal & Audit Holds",
        "Retention Evaluator",
        "Administrative Access Audit Trail"
    ]

    for name in tabs:
        button = driver.find_element(
            By.XPATH,
            f"//button[normalize-space()='{name}']"
        )

        assert button.is_displayed(), f"Missing tab: {name}"



# TC_C04: Verify Compliance event table headers
def test_compliance_event_table(compliance_page):
    driver = compliance_page

    headers = [
        header.text.strip().upper()
        for header in driver.find_elements(
            By.CSS_SELECTOR,
            "table thead th"
        )
    ]

    expected = [
        "EVENT TIME (UTC)",
        "EVENT TYPE",
        "ACTION",
        "ACTOR",
        "TARGET",
        "SEVERITY",
        "OUTCOME",
        "HOLD STATUS",
        "DETAILS"
    ]

    assert headers == expected

    print("Compliance event table headers verified!")



# TC_C05: Verify search field
def test_compliance_search(compliance_page):
    driver = compliance_page

    search = driver.find_element(
        By.CSS_SELECTOR,
        'input[placeholder="Search actions, IDs, reasons..."]'
    )

    search.send_keys("SELENIUM_TEST_SEARCH_987654")

    assert search.get_attribute("value") == (
        "SELENIUM_TEST_SEARCH_987654"
    )


# TC_C06: Verify severity filter
def test_compliance_severity_filter(compliance_page):
    driver = compliance_page

    severity = Select(
        driver.find_element(
            By.XPATH,
            "//select[option[@value='CRITICAL']]"
        )
    )

    values = [
        option.get_attribute("value")
        for option in severity.options
    ]

    assert values == ["", "INFO", "WARN", "ERROR", "CRITICAL"]

    severity.select_by_value("WARN")

    assert severity.first_selected_option.get_attribute(
        "value"
    ) == "WARN"


# TC_C07: Verify outcome filter
def test_compliance_outcome_filter(compliance_page):
    driver = compliance_page

    outcome = Select(
        driver.find_element(
            By.XPATH,
            "//select[option[@value='denied']]"
        )
    )

    values = [
        option.get_attribute("value")
        for option in outcome.options
    ]

    assert values == ["", "success", "failure", "denied"]

    outcome.select_by_value("success")

    assert outcome.first_selected_option.get_attribute(
        "value"
    ) == "success"



# TC_C08: Verify date preset buttons
def test_compliance_date_presets(compliance_page):
    driver = compliance_page
    wait = WebDriverWait(driver, 15)

    presets = [
        "TODAY",
        "7D",
        "30D",
        "90D",
        "All Time"
    ]

    for preset in presets:
        button = wait.until(
            EC.element_to_be_clickable(
                (
                    By.XPATH,
                    f"//button[normalize-space()='{preset}']"
                )
            )
        )

        button.click()

        assert button.is_displayed()

        print(f"Date preset '{preset}' selected successfully!")

    print("All compliance date presets verified!")



# TC_C09: Verify pagination controls
def test_compliance_pagination(compliance_page):
    driver = compliance_page

    previous = driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Previous']"
    )

    next_button = driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Next']"
    )

    assert previous.is_displayed()
    assert next_button.is_displayed()

    # First page cannot navigate backwards.
    assert not previous.is_enabled()


# TC_C10: Verify Daily Archives tab
def test_daily_archives_tab(compliance_page):
    driver = compliance_page

    click_tab(driver, "Daily Archives & SHA-256 Chain")

    heading = WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[contains(normalize-space(), "
                "'Tamper-Evident SHA-256 Digest Chaining')]"
            )
        )
    )

    assert heading.is_displayed()

    assert driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Run Cryptographic Integrity Check']"
    ).is_displayed()


# TC_C11: Verify Legal Holds tab and modal
def test_legal_holds_modal(compliance_page):
    driver = compliance_page
    wait = WebDriverWait(driver, 15)

    click_tab(driver, "Legal & Audit Holds")

    wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Legal, Audit & Regulatory Holds']"
            )
        )
    )

    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Create Legal / Audit Hold']"
    ).click()

    modal = wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Apply Legal / Audit Hold']"
            )
        )
    )

    assert modal.is_displayed()

    assert driver.find_element(
        By.CSS_SELECTOR,
        'input[placeholder="e.g. 2026 Financial Audit Hold"]'
    ).is_displayed()

    # Close without creating a legal hold.
    driver.find_element(
        By.XPATH,
        "//h3[normalize-space()='Apply Legal / Audit Hold']"
        "/ancestor::div[contains(@class,'max-w-md')]"
        "//button[normalize-space()='Cancel']"
    ).click()

    wait.until(
        EC.invisibility_of_element_located(
            (
                By.XPATH,
                "//h3[normalize-space()='Apply Legal / Audit Hold']"
            )
        )
    )


# TC_C12: Verify Retention and Access History tabs
def test_retention_and_access_tabs(compliance_page):
    driver = compliance_page
    wait = WebDriverWait(driver, 20)

    click_tab(driver, "Retention Evaluator")

    retention = wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Retention Policy Architecture']"
            )
        )
    )

    assert retention.is_displayed()

    assert "90 Days (2,160 Hours)" in driver.find_element(
        By.TAG_NAME, "body"
    ).text

    click_tab(driver, "Administrative Access Audit Trail")

    access = wait.until(
        EC.visibility_of_element_located(
            (
                By.XPATH,
                "//h2[normalize-space()='Administrative Access History Audit Trail']"
            )
        )
    )

    assert access.is_displayed()
