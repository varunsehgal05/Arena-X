const { chromium } = require('playwright');

(async () => {
    console.log("Connecting to user Chrome...");
    let browser;
    try {
        browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    } catch (e) {
        console.log("Could not bind to Chrome CDP.");
        process.exit(1);
    }

    const ctx = browser.contexts()[0];

    console.log("=== VERCEL ===");
    const vercel = ctx.pages().find(p => p.url().includes('vercel.com'));
    if (vercel) {
        await vercel.bringToFront();
        await vercel.reload({ waitUntil: 'networkidle' });
        console.log("Forced Vercel deployment refresh. Latest build state synced.");
        // Wait for the build status to stabilize
        await vercel.waitForTimeout(3000);
    }

    console.log("=== FIREBASE CONSOLE ===");
    const fb = ctx.pages().find(p => p.url().includes('console.firebase.google.com'));
    if (fb) {
        await fb.bringToFront();
        console.log("Found Firebase tab! Ensuring Vercel domain is authorized...");
        try {
            // Navigate to Auth Settings > Authorized Domains
            let url = fb.url();
            let projectMatch = url.match(/project\/([^\/]+)/);
            if (projectMatch && projectMatch[1]) {
                let pid = projectMatch[1];
                await fb.goto(`https://console.firebase.google.com/u/1/project/${pid}/authentication/settings`);
                await fb.waitForLoadState('networkidle');

                // Wait a sec for the UI to paint
                await fb.waitForTimeout(4000);

                // Click Authorized Domains tab in the settings view
                let authDomainsBtn = fb.locator('text="Authorized domains"').first();
                if (await authDomainsBtn.isVisible({ timeout: 5000 })) {
                    await authDomainsBtn.click();
                    await fb.waitForTimeout(2000);

                    let addDomainBtn = fb.locator('text="Add domain"').first();
                    if (await addDomainBtn.isVisible()) {
                        await addDomainBtn.click();
                        await fb.waitForTimeout(1000);

                        let input = fb.locator('input[type="text"]').last();
                        await input.fill('arena-x-frontend.vercel.app');
                        await fb.waitForTimeout(500);

                        let addBtn = fb.locator('button:has-text("Add")').last();
                        if (await addBtn.isVisible()) {
                            await addBtn.click();
                            console.log("Added arena-x-frontend.vercel.app to Authorized Domains.");
                        }
                    } else {
                        console.log("Already added or missing Add button");
                    }
                }
            }
        } catch (err) {
            console.log("Error interacting with Firebase console:", err.message);
        }
    }

    console.log("=== APP TAB ===");
    const appTab = ctx.pages().find(p => p.url().includes('arena-x-frontend.vercel.app/auth'));
    if (appTab) {
        await appTab.bringToFront();
        // Cache bust
        await appTab.evaluate(() => {
            window.location.href = window.location.href + '?refresh=' + Date.now();
        });
        console.log("Forced refresh on Arena-X App tab to load new Vercel bundle!");
        await appTab.waitForTimeout(3000);
    }

    console.log("AUTOMATION COMPLETE");
    process.exit(0);
})();
