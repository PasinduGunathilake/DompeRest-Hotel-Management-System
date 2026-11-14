
import pytest

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

from conftest import BASE_URL


@pytest.fixture
def cleaner_page(admin_driver):
    driver = admin_driver
    driver.get(f"{BASE_URL}/cleaner")

    wait = WebDriverWait(driver, 15)

    wait.until(
        EC.visibility_of_element_located(
            (By.XPATH, "//h2[normalize-space()='Cleaning Worklist']")
        )
    )

    wait.until(
        EC.invisibility_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Updating cleaning tasks...')]")
        )
    )

    return driver


# TC_C01: Verify Cleaner dashboard loads
def test_cleaner_dashboard_loads(cleaner_page):
    driver = cleaner_page

    assert driver.current_url.rstrip("/").endswith("/cleaner")


# TC_C02: Verify Cleaning Worklist heading
def test_cleaning_worklist_visible(cleaner_page):
    driver = cleaner_page

    heading = driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Cleaning Worklist']"
    )

    assert heading.is_displayed()


# TC_C03: Verify Refresh Task List button
def test_refresh_task_list(cleaner_page):
    driver = cleaner_page

    refresh_button = driver.find_element(
        By.CSS_SELECTOR,
        'button[title="Refresh task list"]'
    )

    assert refresh_button.is_displayed()
    assert refresh_button.is_enabled()

    refresh_button.click()

    WebDriverWait(driver, 15).until(
        EC.invisibility_of_element_located(
            (By.XPATH, "//*[contains(text(), 'Updating cleaning tasks...')]")
        )
    )

    assert driver.find_element(
        By.XPATH,
        "//h2[normalize-space()='Cleaning Worklist']"
    ).is_displayed()


# TC_C04: Verify empty worklist message
def test_empty_cleaning_worklist(cleaner_page):
    driver = cleaner_page

    body_text = driver.find_element(By.TAG_NAME, "body").text

    if "All Rooms Cleaned!" not in body_text:
        pytest.skip("Cleaning tasks exist; empty state not applicable")

    assert (
        "No pending or active cleaning tasks currently assigned to you."
        in body_text
    )


# TC_C05: Verify pending/assigned task buttons
def test_cleaning_start_buttons(cleaner_page):
    driver = cleaner_page

    buttons = driver.find_elements(
        By.XPATH,
        "//button[normalize-space()='Pick Up & Start' "
        "or normalize-space()='Start Cleaning']"
    )

    if not buttons:
        pytest.skip("No pending or assigned cleaning tasks available")

    for button in buttons:
        assert button.is_displayed()
        assert button.is_enabled()


# TC_C06: Verify completion button
def test_cleaning_completion_button(cleaner_page):
    driver = cleaner_page

    buttons = driver.find_elements(
        By.XPATH,
        "//button[normalize-space()='Mark Completed']"
    )

    if not buttons:
        pytest.skip("No in-progress cleaning tasks available")

    for button in buttons:
        assert button.is_displayed()
        assert button.is_enabled()


import json
import uuid


def cleaner_api_request(driver, method, payload=None):
    return driver.execute_async_script(
        """
        const method = arguments[0];
        const payload = arguments[1];
        const done = arguments[arguments.length - 1];

        const options = {
            method: method,
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            }
        };

        if (payload !== null) {
            options.body = JSON.stringify(payload);
        }

        fetch("/api/cleaner/tasks", options)
            .then(async response => {
                const data = await response.json();
                done({
                    status: response.status,
                    data: data
                });
            })
            .catch(error => {
                done({
                    status: 0,
                    error: String(error)
                });
            });
        """,
        method,
        payload
    )


# TC_C07: Verify Cleaner API returns tasks
def test_cleaner_api_get_tasks(cleaner_page):
    response = cleaner_api_request(
        cleaner_page, "GET"
    )

    assert response["status"] == 200
    assert isinstance(response["data"], list)


# TC_C08: Verify missing required fields
def test_cleaner_api_missing_fields(cleaner_page):
    response = cleaner_api_request(
        cleaner_page,
        "PUT",
        {"status": "in_progress"}
    )

    assert response["status"] == 400
    assert response["data"]["error"] == "Missing required fields"


# TC_C09: Verify unknown task ID
def test_cleaner_api_unknown_task(cleaner_page):
    fake_task_id = str(uuid.uuid4())

    response = cleaner_api_request(
        cleaner_page,
        "PUT",
        {
            "task_id": fake_task_id,
            "status": "in_progress"
        }
    )

    assert response["status"] == 404
    assert response["data"]["error"] == "Cleaning task not found"
