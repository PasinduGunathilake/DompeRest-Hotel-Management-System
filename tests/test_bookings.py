
import os
import uuid
import pytest

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000"


@pytest.fixture
def driver():
    browser = webdriver.Chrome()
    browser.maximize_window()
    yield browser
    browser.quit()


def login(driver):
    username = os.environ["HMS_TEST_USERNAME"]
    password = os.environ["HMS_TEST_PASSWORD"]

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
        By.CSS_SELECTOR, "button[type='submit']"
    ).click()

    wait.until(
        lambda d: "/dashboard" in d.current_url
        or "/receptionist" in d.current_url
    )


@pytest.fixture
def booking_page(driver):
    login(driver)

    driver.get(
        f"{BASE_URL}/receptionist/bookings/new"
    )

    WebDriverWait(driver, 15).until(
        EC.visibility_of_element_located(
            (By.XPATH, "//h2[text()='New Check-In Registration']")
        )
    )

    return driver


# TC_B01: Booking page loads successfully
def test_booking_page_loads(booking_page):
    driver = booking_page

    assert "New Check-In Registration" in (
        driver.find_element(By.TAG_NAME, "body").text
    )

    assert driver.find_element(
        By.XPATH, "//button[normalize-space()='Complete Check-In']"
    ).is_displayed()


# TC_B02: Check-in disabled without required selections
def test_checkin_disabled_without_guest(booking_page):
    driver = booking_page

    button = driver.find_element(
        By.XPATH, "//button[normalize-space()='Complete Check-In']"
    )

    assert not button.is_enabled()


# TC_B03: Register a new guest
def test_quick_guest_registration(booking_page):
    driver = booking_page
    wait = WebDriverWait(driver, 15)

    unique_id = uuid.uuid4().hex[:8]
    guest_name = f"Selenium Guest {unique_id}"
    guest_phone = f"077{uuid.uuid4().int % 10000000:07d}"

    wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[contains(., 'Or register a new guest profile')]"
        ))
    ).click()

    wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Guest Name']"
        ))
    ).send_keys(guest_name)

    driver.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='Phone']"
    ).send_keys(guest_phone)

    driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Register & Select']"
    ).click()

    wait.until(
        EC.visibility_of_element_located((
            By.XPATH,
            f"//h4[normalize-space()='{guest_name}']"
        ))
    )

    assert guest_name in driver.find_element(
        By.TAG_NAME, "body"
    ).text

    assert guest_phone in driver.find_element(
        By.TAG_NAME, "body"
    ).text


# TC_B04: Search an existing guest
def test_search_existing_guest(booking_page):
    driver = booking_page
    wait = WebDriverWait(driver, 15)

    search_box = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Search existing guest by name or phone...']"
        ))
    )

    # Search for a guest created during TC_B03
    search_box.send_keys("Selenium Guest")

    # Wait for matching guest results
    guest_result = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')][.//span[contains(text(),'Selenium Guest')]]"
        ))
    )

    guest_result.click()

    # Verify guest selection
    selected_guest = wait.until(
        EC.visibility_of_element_located((
            By.XPATH,
            "//h4[contains(text(),'Selenium Guest')]"
        ))
    )

    assert selected_guest.is_displayed()

    # Verify Change Guest button is available
    assert driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Change Guest']"
    ).is_displayed()


# TC_B05: Select an available room
def test_select_available_room(booking_page):
    driver = booking_page
    wait = WebDriverWait(driver, 15)

    # Find the first available room card
    room = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')][.//span[starts-with(normalize-space(), 'Room ')]]"
        ))
    )

    room_number = room.find_element(
        By.XPATH, ".//span[starts-with(normalize-space(), 'Room ')]"
    ).text

    print("\nAvailable room selected:", room_number)

    # Select the room
    room.click()

    # Verify selected room has blue border
    wait.until(
        lambda d: "border-blue-600" in
        room.get_attribute("class").split()
    )

    assert "border-blue-600" in (
        room.get_attribute("class").split()
    )

    print("Room selection verified successfully!")



# TC_B06: Verify automatic pricing calculation
def test_booking_price_calculation(booking_page):
    from datetime import date, timedelta

    driver = booking_page
    wait = WebDriverWait(driver, 20)

    # Step 1: Select available room
    room = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')][.//span[starts-with(normalize-space(), 'Room ')]]"
        ))
    )
    room.click()

    # Step 2: Set valid dates
    check_in = date.today() + timedelta(days=7)
    check_out = check_in + timedelta(days=2)

    date_inputs = driver.find_elements(
        By.CSS_SELECTOR, "input[type='date']"
    )

    assert len(date_inputs) == 2

    # Set dates using native input events for React
    for element, value in zip(
        date_inputs,
        [check_in.isoformat(), check_out.isoformat()]
    ):
        driver.execute_script("""
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype, 'value'
            ).set;
            setter.call(arguments[0], arguments[1]);
            arguments[0].dispatchEvent(
                new Event('input', {bubbles: true})
            );
            arguments[0].dispatchEvent(
                new Event('change', {bubbles: true})
            );
        """, element, value)

    # Step 3: Wait for pricing calculation
    wait.until(
        EC.visibility_of_element_located((
            By.XPATH,
            "//*[contains(text(),'Grand Total:')]"
        ))
    )

    # Step 4: Verify duration
    body = driver.find_element(By.TAG_NAME, "body").text

    assert "2 Nights" in body
    assert "Grand Total:" in body

    print("\nCheck-in:", check_in)
    print("Check-out:", check_out)
    print("Pricing calculation verified!")



# TC_B07: Advance deposit and payment method
@pytest.mark.parametrize(
    "payment_method",
    ["cash", "card", "qr", "transfer"]
)
def test_advance_deposit_payment_method(
    booking_page, payment_method
):
    from selenium.webdriver.support.ui import Select

    driver = booking_page

    # Step 1: Find advance deposit input
    deposit_input = driver.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='0.00']"
    )

    # Step 2: Enter advance amount
    deposit_input.send_keys("5000")

    assert deposit_input.get_attribute("value") == "5000"

    # Step 3: Select payment method
    payment_dropdown = Select(
        driver.find_element(By.TAG_NAME, "select")
    )

    payment_dropdown.select_by_value(payment_method)

    assert (
        payment_dropdown.first_selected_option.get_attribute("value")
        == payment_method
    )

    # Step 4: Enter receipt reference
    reference_input = driver.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='Optional reference']"
    )

    reference_input.send_keys("TEST-REF-001")

    assert (
        reference_input.get_attribute("value")
        == "TEST-REF-001"
    )

    print(
        f"\nAdvance deposit: 5000"
        f"\nPayment method: {payment_method}"
        f"\nReference: TEST-REF-001"
        f"\nPayment form verified successfully!"
    )


# TC_B08: Complete booking check-in
def test_complete_booking_checkin(booking_page):
    from datetime import date, timedelta

    driver = booking_page
    wait = WebDriverWait(driver, 20)

    # Step 1: Search for an existing test guest
    search = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Search existing guest by name or phone...']"
        ))
    )
    search.send_keys("Selenium Guest")

    guest = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')]"
            "[.//span[contains(text(),'Selenium Guest')]]"
        ))
    )
    guest.click()

    assert driver.find_element(
        By.XPATH, "//button[normalize-space()='Change Guest']"
    ).is_displayed()

    # Step 2: Select an available room
    room = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')]"
            "[.//span[starts-with(normalize-space(), 'Room ')]]"
        ))
    )
    room_name = room.find_element(
        By.XPATH,
        ".//span[starts-with(normalize-space(), 'Room ')]"
    ).text
    room.click()

    print("Selected:", room_name)

    # Step 3: Set future booking dates
    check_in = date.today() + timedelta(days=14)
    check_out = check_in + timedelta(days=2)

    date_inputs = driver.find_elements(
        By.CSS_SELECTOR, "input[type='date']"
    )

    assert len(date_inputs) == 2

    for element, value in zip(
        date_inputs,
        [check_in.isoformat(), check_out.isoformat()]
    ):
        driver.execute_script("""
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype, 'value'
            ).set;
            setter.call(arguments[0], arguments[1]);
            arguments[0].dispatchEvent(
                new Event('input', {bubbles: true})
            );
            arguments[0].dispatchEvent(
                new Event('change', {bubbles: true})
            );
        """, element, value)

    # Step 4: Wait for pricing
    wait.until(
        EC.visibility_of_element_located((
            By.XPATH,
            "//*[normalize-space()='Grand Total:']"
        ))
    )

    # Step 5: Submit the booking
    submit = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[normalize-space()='Complete Check-In']"
        ))
    )

    submit.click()

    # Step 6: Verify successful booking
    wait.until(
        EC.visibility_of_element_located((
            By.XPATH,
            "//*[contains(text(), 'Check-in registered successfully!')]"
        ))
    )

    print("Check-in:", check_in)
    print("Check-out:", check_out)
    print("Booking completed successfully!")


# TC_B09: Reject invalid booking dates
def test_invalid_booking_dates(booking_page):
    from datetime import date, timedelta

    driver = booking_page
    wait = WebDriverWait(driver, 20)

    # Step 1: Select an available room
    room = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//div[contains(@class,'cursor-pointer')]"
            "[.//span[starts-with(normalize-space(), 'Room ')]]"
        ))
    )
    room.click()

    # Step 2: Set invalid dates
    check_in = date.today() + timedelta(days=14)
    check_out = check_in - timedelta(days=1)

    date_inputs = driver.find_elements(
        By.CSS_SELECTOR, "input[type='date']"
    )

    assert len(date_inputs) == 2

    for element, value in zip(
        date_inputs,
        [check_in.isoformat(), check_out.isoformat()]
    ):
        driver.execute_script("""
            const setter = Object.getOwnPropertyDescriptor(
                HTMLInputElement.prototype, 'value'
            ).set;
            setter.call(arguments[0], arguments[1]);
            arguments[0].dispatchEvent(
                new Event('input', {bubbles: true})
            );
            arguments[0].dispatchEvent(
                new Event('change', {bubbles: true})
            );
        """, element, value)

    # Step 3: Verify validation error
    error_message = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "div.bg-red-50"
        ))
    )

    assert error_message.text.strip() != ""

    # Step 4: Verify pricing is not available
    assert not driver.find_elements(
        By.XPATH,
        "//*[normalize-space()='Grand Total:']"
    )

    # Step 5: Verify booking cannot be submitted
    submit = driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Complete Check-In']"
    )

    assert not submit.is_enabled()

    print("\nInvalid check-in:", check_in)
    print("Invalid check-out:", check_out)
    print("Validation error:", error_message.text)
    print("Invalid booking dates rejected successfully!")

