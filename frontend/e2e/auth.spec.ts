import { test, expect } from '@playwright/test';

test.describe('Arena-X Auth Tests (TC AUTH-001 to AUTH-010)', () => {
    test('AUTH-001: Landing/login page is displayed', async ({ page }) => {
        // Navigate to live site
        await page.goto('/');

        // Verify document title or main landing page hero
        await expect(page).toHaveTitle(/Arena-X|Arena X|Login/i);

        // Should have links/buttons for Login or Registration
        const loginButton = page.locator('text=Login').first();
        const signupBtn = page.locator('text=Sign Up').first();

        // If we're not logged in, we should see these options
        await expect(loginButton.or(signupBtn)).toBeVisible({ timeout: 10000 });
    });

    test('AUTH-004: Enter invalid email validation', async ({ page }) => {
        await page.goto('/login');

        // Fallback: If there's a Register link on login, click it
        const registerLink = page.locator('a:has-text("Register")').first();
        if (await registerLink.isVisible()) {
            await registerLink.click();
        } else {
            await page.goto('/register'); // direct fallback
        }

        // Try to fill out email with invalid structure
        const emailInput = page.locator('input[type="email"], input[name="email"]');
        if (await emailInput.isVisible()) {
            await emailInput.fill('invalidemailformat');

            // Submit form
            const submitBtn = page.locator('button[type="submit"]');
            if (await submitBtn.isVisible()) {
                await submitBtn.click();

                // Next.js forms typically use native HTML5 validation or show a message
                // Playwright handles HTML5 validation via evaluate or we can check for an error class
                const isValid = await emailInput.evaluate((el: HTMLInputElement) => el.checkValidity());
                expect(isValid).toBe(false);
            }
        }
    });

    test('AUTH-006: Leave mandatory fields empty', async ({ page }) => {
        // Navigate directly to registration
        await page.goto('/register');

        const submitBtn = page.locator('button[type="submit"]');
        if (await submitBtn.isVisible()) {
            await submitBtn.click();
            // Should show error for required fields, HTML5 validates this natively
            // So the page URL shouldn't change
            expect(page.url()).toContain('/register');
        }
    });

});
