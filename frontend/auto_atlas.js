const { chromium } = require('playwright');

(async () => {
    try {
        console.log("Connecting to Chrome on port 9222...");
        const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        const defaultContext = browser.contexts()[0];
        const pages = defaultContext.pages();

        // 1. MONGODB ATLAS
        let atlasPage = pages.find(p => p.url().includes('mongodb.com'));
        if (!atlasPage) {
            console.log("MongoDB Atlas tab not found. Opening a new one.");
            atlasPage = await defaultContext.newPage();
            await atlasPage.goto('https://cloud.mongodb.com/');
        }

        await atlasPage.bringToFront();
        console.log("Brought MongoDB Atlas to front.");

        try {
            console.log("Clicking 'Network Access'...");
            await atlasPage.waitForSelector('text="Network Access"', { timeout: 15000 });
            await atlasPage.click('text="Network Access"');

            console.log("Waiting for '+ Add IP Address' button...");
            await atlasPage.waitForSelector('button:has-text("Add IP Address")', { timeout: 15000 });
            await atlasPage.click('button:has-text("Add IP Address")');

            console.log("Waiting for 'ALLOW ACCESS FROM ANYWHERE'...");
            await atlasPage.waitForSelector('button:has-text("Allow Access From Anywhere"), text="Allow Access From Anywhere"', { timeout: 15000 });
            await atlasPage.click('button:has-text("Allow Access From Anywhere"), text="Allow Access From Anywhere"');

            console.log("Waiting for 'Confirm'...");
            // In Atlas, the button might just say 'Confirm'
            await atlasPage.waitForSelector('button:has-text("Confirm")', { timeout: 5000 });
            await atlasPage.click('button:has-text("Confirm")');

            console.log("Successfully submitted MongoDB IP whitelist rules!");
            await atlasPage.waitForTimeout(3000); // Give it a sec to visually register
        } catch (e) {
            console.log("Could not complete MongoDB automation (maybe it's already added or UI changed):", e.message);
        }

        // 2. RENDER DASHBOARD
        let renderPage = pages.find(p => p.url().includes('render.com'));
        if (renderPage) {
            await renderPage.bringToFront();
            console.log("Brought Render to front.");
            try {
                console.log("Triggering manual deploy...");
                // the button is heavily contextual, let's try the dropdown 'Manual Deploy'
                // typically, it's a 'Manual Deploy' button that opens a menu.
                await renderPage.click('button:has-text("Manual Deploy"), text="Manual Deploy"', { timeout: 10000 });
                await renderPage.click('text="Clear build cache & deploy"', { timeout: 10000 });
                console.log("Successfully triggered Render deployment with no cache!");
            } catch (e) {
                console.log("Could not trigger manual deploy on Render (might need user to click it):", e.message);
            }
        } else {
            console.log("Render dashboard not found in tabs.");
        }

        await browser.disconnect();
        console.log("Done controlling Chrome via CDP.");
    } catch (err) {
        console.error("Fatal error:", err);
    }
})();
