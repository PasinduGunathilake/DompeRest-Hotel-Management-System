import os
import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options


@pytest.fixture
def driver():
    """Start a fresh Chrome browser for each test.

    Set HEADLESS=1 to run without opening a visible browser.
    """
    options = Options()
    if os.getenv("HEADLESS", "0") == "1":
        options.add_argument("--headless=new")
    options.add_argument("--window-size=1440,1000")
    options.add_argument("--disable-notifications")

    browser = webdriver.Chrome(options=options)  # Selenium Manager handles driver setup
    browser.implicitly_wait(0)
    yield browser
    browser.quit()
