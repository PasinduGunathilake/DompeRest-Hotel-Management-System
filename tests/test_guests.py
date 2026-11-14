
# tests/test_guests.py

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


# TC_G01: Verify Guest Management page loads
def test_guests_page_loads(admin_driver):

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/guests")

    # Verify user was not redirected to login
    wait.until(
        lambda d: d.execute_script(
            "return document.readyState"
        ) == "complete"
    )

    assert "/login" not in driver.current_url

    # Verify guest page content
    wait.until(
        lambda d: "Guest" in
        d.find_element(By.TAG_NAME, "body").text
    )

    print("\nGuest Management page loaded successfully!")


# TC_G02: Inspect Guest Management buttons
def test_guests_buttons(admin_driver):

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/guests")

    wait.until(
        lambda d: "Guest" in
        d.find_element(By.TAG_NAME, "body").text
    )

    buttons = driver.find_elements(
        By.TAG_NAME, "button"
    )

    visible_buttons = [
        button for button in buttons
        if button.is_displayed()
    ]

    assert len(visible_buttons) > 0, (
        "No visible buttons found on Guest Management page"
    )

    print("\n========== GUESTS BUTTONS ==========")

    for button in visible_buttons:
        print(
            "TEXT:", button.text,
            "| ID:", button.get_attribute("id"),
            "| CLASS:", button.get_attribute("class"),
            "| TYPE:", button.get_attribute("type")
        )

    print("====================================")
    print("Total visible buttons:", len(visible_buttons))



# TC_G03: Inspect Add Guest form
def test_inspect_add_guest_form(admin_driver):

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/guests")

    # Step 1: Find and click Add Guest
    add_button = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[normalize-space()='Add Guest']"
        ))
    )

    add_button.click()

    # Step 2: Wait for guest form fields
    wait.until(
        lambda d: len(d.find_elements(
            By.CSS_SELECTOR,
            "input, select, textarea"
        )) > 0
    )

    print("\n========== ADD GUEST FORM ==========")

    # Step 3: Inspect input fields
    fields = driver.find_elements(
        By.CSS_SELECTOR,
        "input, select, textarea"
    )

    for index, field in enumerate(fields, 1):

        if not field.is_displayed():
            continue

        print(
            f"\nFIELD {index}",
            "\nTAG:", field.tag_name,
            "\nTYPE:", field.get_attribute("type"),
            "\nNAME:", field.get_attribute("name"),
            "\nID:", field.get_attribute("id"),
            "\nPLACEHOLDER:", field.get_attribute("placeholder"),
            "\nREQUIRED:", field.get_attribute("required"),
            "\nVALUE:", field.get_attribute("value")
        )

        if field.tag_name == "select":
            options = field.find_elements(
                By.TAG_NAME, "option"
            )

            for option in options:
                print(
                    "OPTION:",
                    option.text,
                    "| VALUE:",
                    option.get_attribute("value")
                )

    # Step 4: Inspect visible buttons
    print("\n========== FORM BUTTONS ==========")

    buttons = driver.find_elements(
        By.TAG_NAME, "button"
    )

    for button in buttons:
        if button.is_displayed():
            print(
                "TEXT:", button.text,
                "| TYPE:", button.get_attribute("type")
            )

    print("==================================")



# TC_G04: Register a new guest
def test_register_new_guest(admin_driver):
    import uuid
    from selenium.webdriver.support.ui import Select

    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/guests")

    # Step 1: Open Add Guest form
    add_button = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[normalize-space()='Add Guest']"
        ))
    )
    add_button.click()

    # Step 2: Generate unique guest information
    unique_id = uuid.uuid4().hex[:8]

    first_name = "Selenium"
    last_name = f"Guest{unique_id}"
    full_name = f"{first_name} {last_name}"

    email = f"selenium{unique_id}@example.com"

    print("\nRegistering guest:", full_name)

    # Step 3: Fill required fields
    wait.until(
        EC.visibility_of_element_located((
            By.NAME, "firstName"
        ))
    ).send_keys(first_name)

    driver.find_element(
        By.NAME, "lastName"
    ).send_keys(last_name)

    driver.find_element(
        By.NAME, "phone"
    ).send_keys("0771234567")

    # Step 4: Fill optional fields
    driver.find_element(
        By.NAME, "email"
    ).send_keys(email)

    nationality = driver.find_element(
        By.NAME, "nationality"
    )
    nationality.clear()
    nationality.send_keys("Sri Lankan")

    Select(
        driver.find_element(By.NAME, "idType")
    ).select_by_value("NIC")

    driver.find_element(
        By.NAME, "idNumber"
    ).send_keys(f"TEST{unique_id}")

    driver.find_element(
        By.NAME, "city"
    ).send_keys("Kandy")

    country = driver.find_element(
        By.NAME, "country"
    )
    country.clear()
    country.send_keys("Sri Lanka")

    # Step 5: Submit guest registration
    save_button = wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[normalize-space()='Save Guest']"
        ))
    )
    save_button.click()

    # Step 6: Wait for registration form to close
    wait.until(
        EC.invisibility_of_element_located((
            By.NAME, "firstName"
        ))
    )

    # Step 7: Search for the new guest
    search_box = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Search guests by name, email or ID...']"
        ))
    )

    search_box.clear()
    search_box.send_keys(email)

    # Step 8: Verify registered guest appears
    wait.until(
        lambda d: full_name.lower() in
        d.find_element(By.TAG_NAME, "body").text.lower()
    )

    assert full_name.lower() in (
        driver.find_element(By.TAG_NAME, "body").text.lower()
    )

    print("Guest registered:", full_name)
    print("Email:", email)
    print("Guest registration verified successfully!")



# TC_G05: Validate required guest fields
import pytest


@pytest.mark.parametrize(
    "missing_field",
    ["firstName", "lastName", "phone"]
)
def test_guest_required_fields(admin_driver, missing_field):

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/guests")

    # Step 1: Open Add Guest form
    wait.until(
        EC.element_to_be_clickable((
            By.XPATH,
            "//button[normalize-space()='Add Guest']"
        ))
    ).click()

    # Step 2: Locate required fields
    first_name = wait.until(
        EC.visibility_of_element_located((
            By.NAME, "firstName"
        ))
    )

    last_name = driver.find_element(
        By.NAME, "lastName"
    )

    phone = driver.find_element(
        By.NAME, "phone"
    )

    # Step 3: Fill valid information
    first_name.send_keys("Selenium")
    last_name.send_keys("Validation")
    phone.send_keys("0771234567")

    # Step 4: Clear the field being tested
    fields = {
        "firstName": first_name,
        "lastName": last_name,
        "phone": phone
    }

    invalid_field = fields[missing_field]
    invalid_field.clear()

    # Step 5: Locate the Save Guest form
    save_button = driver.find_element(
        By.XPATH,
        "//button[normalize-space()='Save Guest']"
    )

    form = save_button.find_element(
        By.XPATH, "./ancestor::form[1]"
    )

    # Step 6: Attempt submission
    save_button.click()

    # Step 7: Verify browser validation
    assert not driver.execute_script(
        "return arguments[0].validity.valid;",
        invalid_field
    )

    assert not driver.execute_script(
        "return arguments[0].checkValidity();",
        form
    )

    # Step 8: Verify form remains open
    assert invalid_field.is_displayed()

    print(f"\nMissing required field: {missing_field}")
    print("Guest form validation successful!")



# TC_G06: Search an existing guest
def test_search_existing_guest(admin_driver):

    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/guests")

    # Step 1: Find the guest search field
    search_box = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Search guests by name, email or ID...']"
        ))
    )

    # Step 2: Search for a previously registered guest
    guest_email = "seleniumfd7635fd@example.com"
    guest_name = "Selenium Guestfd7635fd"

    search_box.clear()
    search_box.send_keys(guest_email)

    # Step 3: Wait for the matching guest to appear
    wait.until(
        lambda d: guest_name.lower() in
        d.find_element(By.TAG_NAME, "body").text.lower()
    )

    # Step 4: Verify search result
    page_text = driver.find_element(
        By.TAG_NAME, "body"
    ).text.lower()

    assert guest_name.lower() in page_text

    print("\nSearch email:", guest_email)
    print("Found guest:", guest_name)
    print("Guest search verified successfully!")



# TC_G07: Verify registered guest details
def test_verify_guest_details(admin_driver):

    driver = admin_driver
    wait = WebDriverWait(driver, 20)

    driver.get(f"{BASE_URL}/guests")

    guest_name = "Selenium Guestfd7635fd"
    guest_email = "seleniumfd7635fd@example.com"

    # Step 1: Find search field
    search_box = wait.until(
        EC.visibility_of_element_located((
            By.CSS_SELECTOR,
            "input[placeholder='Search guests by name, email or ID...']"
        ))
    )

    # Step 2: Search by unique email
    search_box.clear()
    search_box.send_keys(guest_email)

    # Step 3: Wait for matching guest
    wait.until(
        lambda d: guest_name.lower() in
        d.find_element(By.TAG_NAME, "body").text.lower()
    )

    # Step 4: Verify displayed guest details
    page_text = driver.find_element(
        By.TAG_NAME, "body"
    ).text.lower()

    assert guest_name.lower() in page_text, (
        "Guest name was not displayed"
    )

    assert guest_email.lower() in page_text, (
        "Guest email was not displayed"
    )

    print("\n========== GUEST DETAILS ==========")
    print("Guest Name:", guest_name)
    print("Guest Email:", guest_email)
    print("Guest details verified successfully!")
    print("===================================")
