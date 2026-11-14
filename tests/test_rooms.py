
# tests/test_rooms.py

from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


BASE_URL = "http://localhost:3000"


# TC_R01: Verify rooms page loads
def test_rooms_page_loads(admin_driver):

    driver = admin_driver

    driver.get(f"{BASE_URL}/rooms")

    wait = WebDriverWait(driver, 15)

    wait.until(
        lambda d: d.execute_script(
            "return document.readyState"
        ) == "complete"
    )

    # Verify admin was not redirected to login
    assert "/login" not in driver.current_url

    # Verify rooms page content
    wait.until(
        lambda d: "Room" in
        d.find_element(By.TAG_NAME, "body").text
    )

    print("\nRooms page loaded successfully!")


# TC_R02: Inspect room management buttons
def test_room_management_buttons(admin_driver):

    driver = admin_driver

    driver.get(f"{BASE_URL}/rooms")

    wait = WebDriverWait(driver, 15)

    wait.until(
        lambda d: "Room" in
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
        "No visible buttons found on rooms page"
    )

    print("\n========== ROOM MANAGEMENT BUTTONS ==========")

    for button in visible_buttons:
        print(
            "TEXT:", button.text,
            "| ID:", button.get_attribute("id"),
            "| CLASS:", button.get_attribute("class"),
            "| TYPE:", button.get_attribute("type")
        )

    print("=============================================")
    print("Visible buttons:", len(visible_buttons))


# Temporary test: Inspect Create Room form
def test_inspect_create_room_form(admin_driver):

    driver = admin_driver
    driver.get(f"{BASE_URL}/rooms")

    wait = WebDriverWait(driver, 15)

    create_button = wait.until(
        EC.presence_of_element_located((
            By.XPATH,
            "//button[normalize-space()='Create Room']"
        ))
    )

    # Find the form containing Create Room
    form = create_button.find_element(
        By.XPATH, "./ancestor::form[1]"
    )

    print("\n========== CREATE ROOM FORM ==========")

    fields = form.find_elements(
        By.CSS_SELECTOR,
        "input, select, textarea"
    )

    for index, field in enumerate(fields, 1):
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

    print("\n======================================")

    assert len(fields) > 0, (
        "No input fields found in Create Room form"
    )


# TC_R03: Create a new room
def test_create_new_room(admin_driver):
    import uuid
    from selenium.webdriver.support.ui import Select

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/rooms")

    # Step 1: Locate Create Room form
    create_button = wait.until(
        EC.presence_of_element_located((
            By.XPATH,
            "//button[normalize-space()='Create Room']"
        ))
    )

    form = create_button.find_element(
        By.XPATH,
        "./ancestor::form[1]"
    )

    # Step 2: Generate unique room number
    room_number = str(
        900000 + uuid.uuid4().int % 100000
    )

    # Step 3: Enter room number
    room_input = form.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='e.g. 104']"
    )

    room_input.send_keys(room_number)

    # Step 4: Select room type
    room_type = Select(
        form.find_element(By.TAG_NAME, "select")
    )

    room_type.select_by_value("Deluxe")

    # Step 5: Enter floor number
    floor_input = form.find_element(
        By.CSS_SELECTOR,
        "input[type='number']"
    )

    floor_input.clear()
    floor_input.send_keys("2")

    # Step 6: Enter amenities
    amenities_input = form.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='e.g. WiFi']"
    )

    amenities_input.send_keys("WiFi, TV, AC")

    # Step 7: Submit form
    create_button.click()

    print("\nCreated room number:", room_number)

    # Step 8: Verify room appears on page
    wait.until(
        lambda d: room_number in
        d.find_element(By.TAG_NAME, "body").text
    )

    assert room_number in driver.find_element(
        By.TAG_NAME, "body"
    ).text

    print("Room creation verified successfully!")


import pytest


# TC_R04: Validate required room fields
@pytest.mark.parametrize(
    "missing_field",
    ["room_number", "floor"]
)
def test_room_required_fields(admin_driver, missing_field):

    driver = admin_driver
    wait = WebDriverWait(driver, 15)

    driver.get(f"{BASE_URL}/rooms")

    create_button = wait.until(
        EC.presence_of_element_located((
            By.XPATH,
            "//button[normalize-space()='Create Room']"
        ))
    )

    form = create_button.find_element(
        By.XPATH,
        "./ancestor::form[1]"
    )

    room_input = form.find_element(
        By.CSS_SELECTOR,
        "input[placeholder='e.g. 104']"
    )

    floor_input = form.find_element(
        By.CSS_SELECTOR,
        "input[type='number']"
    )

    # Enter valid values first
    room_input.send_keys("TEST-VALIDATION")
    floor_input.clear()
    floor_input.send_keys("2")

    # Clear the field being tested
    if missing_field == "room_number":
        room_input.clear()
        invalid_input = room_input
    else:
        floor_input.clear()
        invalid_input = floor_input

    # Attempt form submission
    create_button.click()

    # Browser should reject the missing required field
    assert not invalid_input.get_property(
        "validity"
    )["valid"]

    assert not form.get_property(
        "checkValidity"
    ) if False else not driver.execute_script(
        "return arguments[0].checkValidity();",
        form
    )

    print(
        f"\nMissing field: {missing_field}"
        "\nHTML5 validation successfully prevented submission!"
    )

