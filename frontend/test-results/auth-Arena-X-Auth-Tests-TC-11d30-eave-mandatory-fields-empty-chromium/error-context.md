# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Arena-X Auth Tests (TC AUTH-001 to AUTH-010) >> AUTH-006: Leave mandatory fields empty
- Location: e2e\auth.spec.ts:48:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/register", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - 'heading "SYSTEM 404: AREA CLEARED" [level=1] [ref=e5]'
    - paragraph [ref=e6]: The zone you are trying to deploy into does not exist. It may have been destroyed or relocated.
    - link "RETURN TO BASE" [ref=e7] [cursor=pointer]:
      - /url: /
  - alert [ref=e11]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Auth Tests (TC AUTH-001 to AUTH-010)', () => {
  4  |     test('AUTH-001: Landing/login page is displayed', async ({ page }) => {
  5  |         // Navigate to live site
  6  |         await page.goto('/');
  7  | 
  8  |         // Verify document title or main landing page hero
  9  |         await expect(page).toHaveTitle(/Arena-X|Arena X|Login/i);
  10 | 
  11 |         // Should have links/buttons for Login or Registration
  12 |         const loginButton = page.locator('text=Login').first();
  13 |         const signupBtn = page.locator('text=Sign Up').first();
  14 | 
  15 |         // If we're not logged in, we should see these options
  16 |         await expect(loginButton.or(signupBtn)).toBeVisible({ timeout: 10000 });
  17 |     });
  18 | 
  19 |     test('AUTH-004: Enter invalid email validation', async ({ page }) => {
  20 |         await page.goto('/login');
  21 | 
  22 |         // Fallback: If there's a Register link on login, click it
  23 |         const registerLink = page.locator('a:has-text("Register")').first();
  24 |         if (await registerLink.isVisible()) {
  25 |             await registerLink.click();
  26 |         } else {
  27 |             await page.goto('/register'); // direct fallback
  28 |         }
  29 | 
  30 |         // Try to fill out email with invalid structure
  31 |         const emailInput = page.locator('input[type="email"], input[name="email"]');
  32 |         if (await emailInput.isVisible()) {
  33 |             await emailInput.fill('invalidemailformat');
  34 | 
  35 |             // Submit form
  36 |             const submitBtn = page.locator('button[type="submit"]');
  37 |             if (await submitBtn.isVisible()) {
  38 |                 await submitBtn.click();
  39 | 
  40 |                 // Next.js forms typically use native HTML5 validation or show a message
  41 |                 // Playwright handles HTML5 validation via evaluate or we can check for an error class
  42 |                 const isValid = await emailInput.evaluate((el: HTMLInputElement) => el.checkValidity());
  43 |                 expect(isValid).toBe(false);
  44 |             }
  45 |         }
  46 |     });
  47 | 
  48 |     test('AUTH-006: Leave mandatory fields empty', async ({ page }) => {
  49 |         // Navigate directly to registration
> 50 |         await page.goto('/register');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  51 | 
  52 |         const submitBtn = page.locator('button[type="submit"]');
  53 |         if (await submitBtn.isVisible()) {
  54 |             await submitBtn.click();
  55 |             // Should show error for required fields, HTML5 validates this natively
  56 |             // So the page URL shouldn't change
  57 |             expect(page.url()).toContain('/register');
  58 |         }
  59 |     });
  60 | 
  61 | });
  62 | 
```