const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    const page = await context.newPage();

    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.text()));

    console.log("Navigating to auth...");
    await page.goto('https://arena-x-frontend.vercel.app/auth');

    console.log("Logging in...");
    await page.fill('input[placeholder="Enter identification"]', 'arenax_admin');
    await page.fill('input[placeholder="Enter password"]', 'BIhSboIM_sqKppQB');
    await page.click('button:has-text("INITIATE LINK")');
    await page.waitForTimeout(5000);

    console.log("Navigating to profile...");
    await page.goto('https://arena-x-frontend.vercel.app/profile');
    await page.waitForTimeout(4000);

    console.log("Clicking Edit Profile...");
    await page.evaluate(() => {
        // Find the edit button and click it to open modal
        const buttons = Array.from(document.querySelectorAll('button'));
        const editBtn = buttons.find(b => b.textContent.includes('EDIT PROFILE') || b.innerHTML.includes('Edit'));
        if (editBtn) editBtn.click();
        else {
            // Fallback: just open the modal by dispatching state if we can't find button
            const p = document.querySelector('svg.lucide-camera');
            if (p) p.closest('button').click();
        }
    });

    await page.waitForTimeout(2000);

    console.log("Locating file input...");
    await page.evaluate(() => {
        const input = document.querySelector('input[type="file"]');
        if (input) input.style.display = 'block';
    });

    await page.waitForTimeout(1000);
    console.log("Uploading the specific DAKFAN image...");
    await page.setInputFiles('input[type="file"]', 'C:\\Users\\Varun\\OneDrive\\Pictures\\WallpaperEngineLockOverride_randomDAKFAN.jpg');
    await page.waitForTimeout(2000);

    console.log("Clicking Crop & Apply...");
    await page.click('button:has-text("Crop & Apply")');
    await page.waitForTimeout(2000);

    console.log("Clicking Save...");
    await page.click('button:has-text("Save Profile Changes")');
    await page.waitForTimeout(8000);

    console.log("Checking UI status...");
    const avatarSrc = await page.evaluate(() => {
        const imgs = document.querySelectorAll('img');
        const mainAvatar = Array.from(imgs).find(i => i.width >= 100);
        return mainAvatar ? mainAvatar.src : 'NO_IMG_FOUND';
    });
    console.log("AVATAR SRC AFTER SAVE:", avatarSrc);

    await browser.close();
})();
