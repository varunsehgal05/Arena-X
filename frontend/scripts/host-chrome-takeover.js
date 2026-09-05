const { chromium } = require('playwright');

(async () => {
    console.log('\n======================================================');
    console.log('🚀 ATTACHING TO YOUR ACTIVE CHROME BROWSER...');
    console.log('======================================================\n');

    try {
        // Connect locally over the Chrome Developer Tools Protocol
        const browser = await chromium.connectOverCDP('http://localhost:9222');
        const contexts = browser.contexts();

        let targetPage = null;

        // Find the Arena-X tab you already have open
        for (const context of contexts) {
            for (const page of context.pages()) {
                const url = page.url();
                if (url.includes('arena-x-frontend.vercel.app') || url.includes('localhost:3000')) {
                    targetPage = page;
                    break;
                }
            }
            if (targetPage) break;
        }

        if (!targetPage) {
            console.log('Arena-X tab not found in your open windows. Spawning a new tab natively...');
            targetPage = await contexts[0].newPage();
            await targetPage.goto('https://arena-x-frontend.vercel.app/tournaments');
        } else {
            console.log('Arena-X tab found! Seizing control and bringing it to the front of your screen...');
            await targetPage.bringToFront();

            console.log('Navigating your tab to the Tournaments Hub...');
            await targetPage.goto('https://arena-x-frontend.vercel.app/tournaments');
        }

        console.log('\n🤖 AI TAKEOVER ACTIVE: Look at your Chrome window now!');
        await targetPage.waitForTimeout(3000); // 3 seconds to let you watch

        // ─── START AUTOMATED CLICKS ON YOUR HOST TAB ───
        console.log('1/4: Analyzing Game Card Interactions (Targeting CODM)...');
        await targetPage.click('h3:has-text("CODM")');
        await targetPage.waitForTimeout(2000);

        console.log('2/4: Applying Filters (Targeting Mode & Status)...');
        await targetPage.click('button:has-text("SND")');
        await targetPage.waitForTimeout(1000);
        await targetPage.click('button:has-text("Live")');
        await targetPage.waitForTimeout(2000);

        console.log('3/4: Activating Host Tournament Navigation Flow...');
        await targetPage.click('a:has-text("Host Tournament")');
        await targetPage.waitForTimeout(2500); // Look at the form
        await targetPage.goBack();
        await targetPage.waitForURL('**/tournaments');

        console.log('4/4: Resetting App State...');
        await targetPage.click('button:has-text("ALL GAMES")');
        await targetPage.waitForTimeout(2000);

        console.log('\n✅ LIVE CHROME TAKEOVER TEST COMPLETE!');
        console.log('Releasing control back to you. I will NOT close your browser!');

        // Disconnect so we don't kill the user's host browser
        await browser.disconnect();
    } catch (err) {
        console.error('\n❌ FAILED TO CONNECT TO YOUR CHROME!');
        console.log('Reason:', err.message);
        console.log('Ensure you launched Chrome with: --remote-debugging-port=9222');
    }
})();
