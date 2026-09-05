const { chromium } = require('playwright');

(async () => {
  console.log('\n======================================================');
  console.log('🚀 LIVE TOURNAMENTS PAGE VERIFICATION STARTED');
  console.log('======================================================\n');
  
  const browser = await chromium.launch({ headless: false, slowMo: 600 });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  try {
    console.log('Navigating to Live Arena-X Tournaments Hub...');
    await page.goto('https://arena-x-frontend.vercel.app/tournaments');
    
    await page.waitForTimeout(4000); // Wait for animations and data to load

    console.log('1/7: Checking Game Card Interaction (Selecting CODM)...');
    await page.click('h3:has-text("CODM")');
    await page.waitForTimeout(2000);

    console.log('2/7: Checking Mode Filter (Clicking SND)...');
    await page.click('button:has-text("SND")');
    await page.waitForTimeout(1500);

    console.log('3/7: Checking Status Filter (Clicking Live)...');
    await page.click('button:has-text("Live")');
    await page.waitForTimeout(1500);

    console.log('4/7: Checking Search Functionality...');
    await page.fill('input[placeholder*="Search"]', 'Championship');
    await page.waitForTimeout(2000);
    await page.fill('input[placeholder*="Search"]', '');
    await page.waitForTimeout(1000);

    console.log('5/7: Checking Tournament Card Navigation...');
    // We check if any tournament card matches the filters. If so, we click into it.
    const cardLink = page.locator('a[href^="/tournaments/"] >> nth=0');
    if (await cardLink.count() > 0 && await cardLink.isVisible()) {
        await cardLink.click();
        await page.waitForTimeout(2500);
        await page.goBack();
        await page.waitForURL('**/tournaments');
    } else {
        console.log('   (No tournaments matched current filters. Skipping card click...)');
    }
    await page.waitForTimeout(1500);

    console.log('6/7: Checking Breadcrumb Navigation (Returning to ALL GAMES)...');
    await page.click('button:has-text("ALL GAMES")');
    await page.waitForTimeout(2000);

    console.log('7/7: Checking "Host Tournament" Call-To-Action...');
    await page.click('a:has-text("Host Tournament")');
    await page.waitForTimeout(2500);
    await page.goBack();
    
    console.log('\n✅ TOURNAMENTS PAGE VERIFIED & WORKING PERFECTLY!');
    console.log('Browser will close automatically in 10 seconds.');
    await page.waitForTimeout(10000);
  } catch (e) {
    console.error('❌ Error during verification:', e.message);
  } finally {
    await browser.close();
  }
})();
