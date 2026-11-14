
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options


def test_chrome_debug():
    print("\nSTEP 1: Looking for ChromeDriver", flush=True)

    cache = Path.home() / ".cache" / "selenium" / "chromedriver"
    drivers = list(cache.rglob("chromedriver.exe"))

    assert drivers, "ChromeDriver not found in Selenium cache"

    driver_path = str(drivers[-1])
    print("ChromeDriver:", driver_path, flush=True)

    options = Options()
    options.binary_location = (
        r"C:\Program Files\Google\Chrome\Application\chrome.exe"
    )

    print("STEP 2: Starting Chrome", flush=True)

    service = Service(executable_path=driver_path)

    driver = webdriver.Chrome(
        service=service,
        options=options
    )

    try:
        print("STEP 3: Chrome started successfully", flush=True)

        driver.set_page_load_timeout(15)
        driver.get("http://localhost:3000")

        print("Current URL:", driver.current_url, flush=True)

        assert driver.current_url.startswith("http://localhost:3000")

    finally:
        driver.quit()
