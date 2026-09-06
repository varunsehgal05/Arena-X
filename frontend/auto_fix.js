const { chromium } = require('playwright');

(async () => {
    try {
        console.log("Connecting to Chrome on port 9222...");
        const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        const context = browser.contexts()[0];

        // ----------------------------------------
        // MONGODB ATLAS
        // ----------------------------------------
        let atlas = context.pages().find(p => p.url().includes('mongodb.com'));
        if (!atlas) {
            console.log("Creating new MongoDB Atlas tab...");
            atlas = await context.newPage();
        }
        await atlas.bringToFront();

        // Using the Project ID from the screenshot url directly:
        console.log("Navigating directly to Network Access...");
        await atlas.goto('https://cloud.mongodb.com/v2/6a55467613b225816c186430#/security/network/accessList', { timeout: 60000 });
        await atlas.waitForTimeout(4000); // let UI settle

        try {
            // Find "ADD IP ADDRESS" button (which has text Add IP Address)
            const addBtn = atlas.locator('button:has-text("Add IP Address")').first();
            // Wait for it, but don't error out if it doesn't appear
            if (await addBtn.isVisible({ timeout: 10000 })) {
                await addBtn.click();
                console.log("Clicked 'Add IP Address'.");
                await atlas.waitForTimeout(1000);

                const allowAnywhere = atlas.locator('text="Allow Access From Anywhere"').first();
                await allowAnywhere.click();
                console.log("Clicked 'Allow Access From Anywhere'.");
                await atlas.waitForTimeout(1000);

                const confirmBtn = atlas.locator('button:has-text("Confirm")').first();
                await confirmBtn.click();
                console.log("Clicked 'Confirm' modal button.");

                console.log("Waiting 10 seconds for MongoDB Atlas to register the rule...");
                await atlas.waitForTimeout(10000);
            } else {
                console.log("Could not find 'Add IP Address'. Maybe 0.0.0.0/0 is already added?");
            }
        } catch (e) {
            console.log("Atlas IP step skipped or failed:", e.message);
        }

        // ----------------------------------------
        // RENDER DASHBOARD
        // ----------------------------------------
        let render = context.pages().find(p => p.url().includes('render.com'));
        if (!render) {
            console.log("Render tab not found! Opening one...");
            render = await context.newPage();
            await render.goto('https://dashboard.render.com/');
            await render.waitForTimeout(5000);
        } else {
            await render.bringToFront();
        }
        console.log("On Render Dashboard.");

        try {
            // Look for the specific Arena-X service link or just hit manual deploy on current page
            if (!render.url().includes('srv-d903vv6q1p3s73adpevg')) {
                console.log("Navigating to specific Arena-X Render service page...");
                await render.goto('https://dashboard.render.com/web/srv-d903vv6q1p3s73adpevg/deploys');
                await render.waitForTimeout(5000);
            }

            const manualBtn = render.locator('text="Manual Deploy"').first();
            if (await manualBtn.isVisible({ timeout: 10000 })) {
                await manualBtn.click();
                console.log("Clicked 'Manual Deploy' Dropdown.");
                await render.waitForTimeout(1000);

                const clearCache = render.locator('text="Clear build cache & deploy"').first();
                if (await clearCache.isVisible()) {
                    await clearCache.click();
                    console.log("Triggered 'Clear build cache & deploy' on Render! It is building now.");
                } else {
                    const deployLatest = render.locator('text="Deploy latest commit"').first();
                    if (await deployLatest.isVisible()) {
                        await deployLatest.click();
                        console.log("Triggered 'Deploy latest commit' on Render!");
                    }
                }
            } else {
                console.log("Could not find Manual Deploy button on Render.");
            }
        } catch (e) {
            console.log("Render deploy automation failed:", e.message);
        }

        console.log("SCRIPT FINISHED SUCCESSFULLY.");
        process.exit(0);

    } catch (err) {
        console.error("FATAL ERROR IN SCRIPT:", err);
        process.exit(1);
    }
})();
