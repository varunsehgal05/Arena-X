# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Arena-X Auth Tests (TC AUTH-001 to AUTH-010) >> AUTH-001: Landing/login page is displayed
- Location: e2e\auth.spec.ts:4:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: expect(locator).toBeVisible() failed

Locator: locator('text=Login').first().or(locator('text=Sign Up').first())
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 10000ms
  - waiting for locator('text=Login').first().or(locator('text=Sign Up').first())

```

```yaml
- navigation:
  - link "ARENAX":
    - /url: /
    - img "ARENAX"
  - link "TOURNAMENTS":
    - /url: /tournaments
  - link "CLANS":
    - /url: /clans
  - link "CREATORS":
    - /url: /creators
  - link "RANKINGS":
    - /url: /rankings
  - link "LOG IN":
    - /url: /auth
  - link "JOIN FREE":
    - /url: /auth
- text: SYSTEM STATUS ONLINE ARENA API → [OK] MAIN SERVER → [UP]
- heading "COMPETE. CONNECT. BUILD YOUR LEGACY." [level=1]
- paragraph: The ultimate platform for competitive gaming. Join professional tournaments, climb the global ranks, and secure your place in the hall of fame.
- link "START COMPETING":
  - /url: /auth
- link "VIEW TOURNAMENTS":
  - /url: /tournaments
- text: ACTIVE PLAYERS 0 PRIZE POOL PAID ₹25,800 TOURNAMENTS 6 ELITE CLANS 2 HOT RIGHT NOW
- heading "TRENDING TOURNAMENTS" [level=2]
- link "VIEW ALL":
  - /url: /tournaments
- text: CODM UPCOMING
- heading [level=4]
- text: Standard Mode PRIZE POOL ₹15,000
- button "JOIN"
- text: CODM UPCOMING
- heading [level=4]
- text: Standard Mode PRIZE POOL ₹1,000
- button "JOIN"
- text: CODM UPCOMING
- heading [level=4]
- text: Standard Mode PRIZE POOL ₹4,000
- button "JOIN"
- heading "TOP CLANS" [level=2]
- link "VIEW ALL":
  - /url: /clans
- text: "01 NEON WOLVES MEMBERS: 2 02 SHADOW OPS MEMBERS: 1"
- heading "ELITE TEAMS" [level=2]
- link "FULL BOARD":
  - /url: /leaderboard
- text: NEON WOLVES
- link "VIEW ROSTER":
  - /url: /clans/60b7e0000000000000000012
- text: SHADOW OPS
- link "VIEW ROSTER":
  - /url: /clans/60b7e0000000000000000011
- text: ALL-IN-ONE PLATFORM
- heading "EVERYTHING IN ONE ARENA" [level=2]
- paragraph: The ultimate esports ecosystem designed for competitors, by competitors. From grassroots to global glory.
- heading "ELITE TOURNAMENTS" [level=3]
- paragraph: Join daily, weekly, and seasonal tournaments across all major titles. Automate your match reporting and claim your share of massive prize pools.
- text: DISCOVER EVENTS
- heading "PRO SCRIMS" [level=3]
- paragraph: Practice like the pros. Join high-tier scrim rooms with elite matchmaking to sharpen your team synergy.
- heading "CREATOR HUB" [level=3]
- paragraph: Stream, create, and grow. Get exclusive tools to monetize your content and reach a dedicated gaming audience.
- heading "CLAN WARFARE" [level=3]
- paragraph: Build your legacy. Create a clan, recruit members, and climb the global clan leaderboard together.
- heading "GLOBAL RANKINGS" [level=3]
- paragraph: Your skills, verified. Our advanced MMR system tracks your performance across all tournaments.
- button "CREATE TOURNAMENT"
- button "REGISTER TEAM"
- contentinfo:
  - img "ARENAX"
  - text: © 2026 ARENAX INDUSTRIAL SYSTEMS. ALL RIGHTS RESERVED.
  - link "TERMS":
    - /url: /legal/terms
  - link "PRIVACY":
    - /url: /legal/privacy
  - link "REFUNDS":
    - /url: /legal/refund
  - link "CONTACT":
    - /url: /legal/contact
  - link "API":
    - /url: /api
  - link "SUPPORT (support@arenax.gg)":
    - /url: mailto:support@arenax.gg
- alert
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
> 16 |         await expect(loginButton.or(signupBtn)).toBeVisible({ timeout: 10000 });
     |                                                 ^ Error: expect(locator).toBeVisible() failed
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
  50 |         await page.goto('/register');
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