const { chromium } = require('playwright');
(async () => {
    try {
        console.log("Connecting to Chrome on port 9222 to trigger Latest Commit...");
        const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        const context = browser.contexts()[0];

        let render = context.pages().find(p => p.url().includes('render.com'));
        if (render) {
            console.log("Found Render. Refreshing the dashboard so it detects the newest pushed commit...");
            await render.bringToFront();
            await render.reload();
            await render.waitForTimeout(5000); // Give it time to load latest github webhooks

            const manualBtn = render.locator('text="Manual Deploy"').first();
            if (await manualBtn.isVisible({ timeout: 10000 })) {
                await manualBtn.click();
                console.log("Clicked manual deploy dropdown.");
                await render.waitForTimeout(1000);

                const deployLatest = render.locator('text="Deploy latest commit"').first();
                if (await deployLatest.isVisible()) {
                    await deployLatest.click();
                    console.log("SUCCESS! Triggered 'Deploy latest commit' to fetch the Router bugfix (4e3ee9c)!");
                } else {
                    // Fallback
                    const clearCache = render.locator('text="Clear build cache & deploy"').first();
                    if (await clearCache.isVisible()) {
                        await clearCache.click();
                        console.log("SUCCESS! Triggered 'Clear build cache & deploy' (Deploy latest omit fallback).");
                    }
                }
            } else {
                console.log("Could not find the 'Manual Deploy' button on Render page.");
            }
        } else {
            console.log("Could not find Render dashboard open. Please open it.");
        }

        // Check MongoDB for fun to make sure IP is active
        let atlas = context.pages().find(p => p.url().includes('mongodb.com'));
        if (atlas) {
            await atlas.bringToFront();
            console.log("Ensuring Atlas is still on screen.");
            await atlas.waitForTimeout(2000);
        }

        console.log("SCRIPT FINISHED SUCCESSFULLY.");
        process.exit(0);
    } catch (err) {
        console.error("FATAL ERROR IN SCRIPT:", err);
        process.exit(1);
    }
})();
