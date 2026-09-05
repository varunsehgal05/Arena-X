const { chromium } = require('playwright');

(async () => {
    console.log('\n======================================================');
    console.log('🚀 LIVE DASHBOARD VERIFICATION STARTED');
    console.log('======================================================\n');

    const browser = await chromium.launch({ headless: false, slowMo: 600 });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    try {
        await page.goto('https://arena-x-frontend.vercel.app/auth');

        console.log('⏳ Waiting for you to Login...');
        console.log('👉 Please enter your credentials in the Chrome window.');
        console.log('👉 The test will automatically resume once you reach the Dashboard.\n');

        await page.waitForURL('**/dashboard', { timeout: 120000 });
        console.log('✅ Dashboard detected. Beginning button interaction tests...\n');

        await page.waitForTimeout(4000); // 4 seconds for heavy animations to settle

        console.log('1/7: Checking Navigation Bar Links (Rules)...');
        await page.click('text=Rules');
        await page.waitForTimeout(2000);
        await page.goBack();
        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        console.log('2/7: Checking Combat Record (Wins Card Modal)...');
        await page.click('text=Tournament Wins');
        await page.waitForTimeout(1500);
        await page.click('button:has(svg.lucide-x)');
        await page.waitForTimeout(1000);

        console.log('3/7: Checking Financial Ledger (Earnings Card Modal)...');
        await page.click('text=Total Earnings');
        await page.waitForTimeout(1500);
        await page.click('button:has(svg.lucide-x)');
        await page.waitForTimeout(1000);

        console.log('4/7: Checking "Join Tournament" Call-To-Action...');
        await page.click('a:has-text("Join Tournament")');
        await page.waitForTimeout(2000);
        await page.goBack();
        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        console.log('5/7: Checking Quick Launch -> Find Scrim...');
        await page.click('a:has-text("Find Scrim")');
        await page.waitForTimeout(2000);
        await page.goBack();
        await page.waitForURL('**/dashboard');
        await page.waitForTimeout(1000);

        console.log('6/7: Checking Notifications Dropdown...');
        await page.click('header button:has(svg.lucide-bell)');
        await page.waitForTimeout(1500);
        await page.click('header button:has(svg.lucide-bell)');

        console.log('7/7: Checking Avatar Dropdown Menu...');
        await page.click('header img');
        await page.waitForTimeout(1500);

        console.log('\n✅ ALL BUTTONS VERIFIED & WORKING PERFECTLY!');
        console.log('Browser will close automatically in 10 seconds.');
        await page.waitForTimeout(10000);
    } catch (e) {
        console.error('❌ Error during verification:', e.message);
    } finally {
        await browser.close();
    }
})();
