const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));
    page.on('requestfailed', request => console.log('FAILED URL:', request.url(), request.failure().errorText));

    console.log("Navigating to auth...");
    await page.goto('https://arena-x-frontend.vercel.app/auth');

    console.log("Logging in...");
    await page.fill('input[placeholder="Enter identification"]', 'arenax_admin');
    await page.fill('input[placeholder="Enter password"]', 'BIhSboIM_sqKppQB');
    await page.click('button:has-text("INITIATE LINK")');
    await page.waitForTimeout(4000);

    console.log("Navigating to profile...");
    await page.goto('https://arena-x-frontend.vercel.app/profile');
    await page.waitForTimeout(3000);

    console.log("Clicking Edit Profile...");
    // Use a generic selector for the Edit Profile pencil icon
    const editButtons = await page.$$('button');
    for (const btn of editButtons) {
        if ((await btn.innerHTML()).includes('Camera')) { await btn.click(); break; }
    }
    await page.waitForTimeout(1000);

    console.log("Uploading the specific DAKFAN image...");
    await page.setInputFiles('input[type="file"]', 'C:\\Users\\Varun\\OneDrive\\Pictures\\WallpaperEngineLockOverride_randomDAKFAN.jpg');
    await page.waitForTimeout(2000);

    console.log("Looking for Crop & Apply button...");
    await page.click('button:has-text("Crop & Apply")');
    await page.waitForTimeout(2000);

    console.log("Typing IGN to bypass 7-day lock...");
    // Clear any weird state
    await page.fill('input[required]', 'arenax_admin');

    console.log("Intercepting Network for /users/me...");
    page.on('response', async res => {
        if (res.url().includes('/users/me') && res.request().method() === 'PATCH') {
            console.log("PATCH /users/me STATUS:", res.status());
            const json = await res.json();
            console.log("PATCH /users/me RESPONSE AVATAR:", json.data ? json.data.avatar : 'NO DATA');
        }
    });

    console.log("Clicking Save...");
    await page.click('button:has-text("Save Profile Changes")');
    await page.waitForTimeout(8000);

    console.log("All done.");
    await browser.close();
})();
