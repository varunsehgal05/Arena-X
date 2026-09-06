const { chromium } = require('playwright');

(async () => {
    try {
        console.log("Connecting to user Chrome...");
        const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
        const ctx = browser.contexts()[0];

        // 1. Identity Toolkit Enabler
        const apiPage = ctx.pages().find(p => p.url().includes('identitytoolkit.googleapis.com'));
        if (apiPage) {
            console.log("Found API Page, attempting to Enable...");
            await apiPage.bringToFront();
            await apiPage.waitForTimeout(2000);

            // Look for "Enable" button
            await apiPage.evaluate(() => {
                let btns = Array.from(document.querySelectorAll('button'));
                let enableBtn = btns.find(b => b.innerText && b.innerText.trim().toUpperCase() === 'ENABLE');
                if (enableBtn) {
                    enableBtn.click();
                    console.log("Clicked ENABLE in DOM.");
                }
            });
            await apiPage.waitForTimeout(3000);
        }

        // 2. OAuth Consent Screen Publisher
        const consentPage = ctx.pages().find(p => p.url().includes('consent'));
        if (consentPage) {
            console.log("Found Consent Page...");
            await consentPage.bringToFront();
            await consentPage.waitForTimeout(2000);

            // If the user hasn't created it, we have to click "External" -> Create
            await consentPage.evaluate(() => {
                let textElements = Array.from(document.querySelectorAll('*'));
                // Try clicking 'External' radio
                let ext = textElements.find(e => e.innerText === 'External');
                if (ext) ext.click();

                let btns = Array.from(document.querySelectorAll('button'));
                let createBtn = btns.find(b => b.innerText && b.innerText.trim().toUpperCase() === 'CREATE');
                if (createBtn) createBtn.click();
            });
            await consentPage.waitForTimeout(2000);

            // Try to force fill the required fields to save it
            await consentPage.evaluate(() => {
                try {
                    let inputs = document.querySelectorAll('input');
                    if (inputs.length > 0) {
                        Array.from(inputs).forEach(i => {
                            if (i.placeholder === 'App name' || i.name === 'displayName') {
                                i.value = 'Arena-X';
                                i.dispatchEvent(new Event('input', { bubbles: true }));
                            }
                            if (i.placeholder === 'Email address' || i.name === 'email') {
                                i.value = 'arenaxgamingworld@gmail.com';
                                i.dispatchEvent(new Event('input', { bubbles: true }));
                            }
                        });
                    }

                    let btns = Array.from(document.querySelectorAll('button'));
                    let saveBtn = btns.find(b => b.innerText && b.innerText.includes('SAVE AND CONTINUE'));
                    if (saveBtn) saveBtn.click();
                } catch (e) { }
            });

            await consentPage.waitForTimeout(2000);
            // Finally look for 'PUBLISH APP'
            await consentPage.evaluate(() => {
                let btns = Array.from(document.querySelectorAll('button'));
                let pubBtn = btns.find(b => b.innerText && b.innerText.includes('PUBLISH APP'));
                if (pubBtn) pubBtn.click();

                let confirmBtn = btns.find(b => b.innerText && b.innerText.includes('CONFIRM'));
                if (confirmBtn) confirmBtn.click();
            });
            await consentPage.waitForTimeout(3000);
            console.log("Attempted to publish Consent Screen.");
        }

    } catch (e) {
        console.error("CDP execution failed:", e.message);
    }
    process.exit(0);
})();
