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
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - navigation [ref=e3]:
      - link [ref=e4] [cursor=pointer]:
        - /url: /
        - img "ARENAX" [ref=e5]
      - generic [ref=e6]:
        - link "TOURNAMENTS" [ref=e7] [cursor=pointer]:
          - /url: /tournaments
        - link "CLANS" [ref=e8] [cursor=pointer]:
          - /url: /clans
        - link "CREATORS" [ref=e9] [cursor=pointer]:
          - /url: /creators
        - link "RANKINGS" [ref=e10] [cursor=pointer]:
          - /url: /rankings
      - generic [ref=e11]:
        - img [ref=e12] [cursor=pointer]
        - img [ref=e15] [cursor=pointer]
        - link "LOG IN" [ref=e18] [cursor=pointer]:
          - /url: /auth
        - link "JOIN FREE" [ref=e19] [cursor=pointer]:
          - /url: /auth
    - generic [ref=e21]:
      - generic [ref=e22]:
        - generic [ref=e23]: SYSTEM STATUS ONLINE
        - generic [ref=e24]: ARENA API → [OK]
        - generic [ref=e27]: MAIN SERVER → [UP]
      - heading "COMPETE. CONNECT. BUILD YOUR LEGACY." [level=1] [ref=e30]: COMPETE. CONNECT.BUILD YOUR LEGACY.
      - paragraph [ref=e31]: The ultimate platform for competitive gaming. Join professional tournaments, climb the global ranks, and secure your place in the hall of fame.
      - generic [ref=e32]:
        - link "START COMPETING" [ref=e33] [cursor=pointer]:
          - /url: /auth
        - link "VIEW TOURNAMENTS" [ref=e36] [cursor=pointer]:
          - /url: /tournaments
    - generic [ref=e40]:
      - generic [ref=e41]:
        - generic [ref=e42]: ACTIVE PLAYERS
        - generic [ref=e43]: "0"
      - generic [ref=e44]:
        - generic [ref=e45]: PRIZE POOL PAID
        - generic [ref=e46]: ₹25,800
      - generic [ref=e47]:
        - generic [ref=e48]: TOURNAMENTS
        - generic [ref=e49]: "6"
      - generic [ref=e50]:
        - generic [ref=e51]: ELITE CLANS
        - generic [ref=e52]: "2"
    - generic [ref=e53]:
      - generic [ref=e54]: HOT RIGHT NOW
      - generic [ref=e57]:
        - heading "TRENDING TOURNAMENTS" [level=2] [ref=e58]
        - link "VIEW ALL" [ref=e59] [cursor=pointer]:
          - /url: /tournaments
      - generic [ref=e62]:
        - generic [ref=e63]:
          - generic [ref=e64]:
            - generic [ref=e65]: CODM
            - generic [ref=e66]: UPCOMING
          - generic [ref=e67]:
            - heading [level=4]
            - generic [ref=e68]: Standard Mode
          - generic [ref=e69]:
            - generic [ref=e70]:
              - generic [ref=e71]: PRIZE POOL
              - generic [ref=e72]: ₹15,000
            - button "JOIN" [ref=e73] [cursor=pointer]
        - generic [ref=e74]:
          - generic [ref=e75]:
            - generic [ref=e76]: CODM
            - generic [ref=e77]: UPCOMING
          - generic [ref=e78]:
            - heading [level=4]
            - generic [ref=e79]: Standard Mode
          - generic [ref=e80]:
            - generic [ref=e81]:
              - generic [ref=e82]: PRIZE POOL
              - generic [ref=e83]: ₹1,000
            - button "JOIN" [ref=e84] [cursor=pointer]
        - generic [ref=e85]:
          - generic [ref=e86]:
            - generic [ref=e87]: CODM
            - generic [ref=e88]: UPCOMING
          - generic [ref=e89]:
            - heading [level=4]
            - generic [ref=e90]: Standard Mode
          - generic [ref=e91]:
            - generic [ref=e92]:
              - generic [ref=e93]: PRIZE POOL
              - generic [ref=e94]: ₹4,000
            - button "JOIN" [ref=e95] [cursor=pointer]
    - generic [ref=e97]:
      - generic [ref=e98]:
        - generic [ref=e99]:
          - heading "TOP CLANS" [level=2] [ref=e100]
          - link "VIEW ALL" [ref=e101] [cursor=pointer]:
            - /url: /clans
        - generic [ref=e102]:
          - generic [ref=e103]:
            - generic [ref=e104]: "01"
            - generic [ref=e105]:
              - generic [ref=e106]: NEON WOLVES
              - generic [ref=e107]: "MEMBERS: 1"
          - generic [ref=e108]:
            - generic [ref=e109]: "02"
            - generic [ref=e110]:
              - generic [ref=e111]: SHADOW OPS
              - generic [ref=e112]: "MEMBERS: 1"
      - generic [ref=e113]:
        - generic [ref=e114]:
          - heading "ELITE TEAMS" [level=2] [ref=e115]
          - link "FULL BOARD" [ref=e116] [cursor=pointer]:
            - /url: /leaderboard
        - generic [ref=e117]:
          - generic [ref=e118]:
            - generic [ref=e119]: NEON WOLVES
            - link "VIEW ROSTER" [ref=e120] [cursor=pointer]:
              - /url: /clans/60b7e0000000000000000012
          - generic [ref=e121]:
            - generic [ref=e122]: SHADOW OPS
            - link "VIEW ROSTER" [ref=e123] [cursor=pointer]:
              - /url: /clans/60b7e0000000000000000011
    - generic [ref=e124]:
      - generic [ref=e125]: ALL-IN-ONE PLATFORM
      - heading "EVERYTHING IN ONE ARENA" [level=2] [ref=e129]
      - paragraph [ref=e130]: The ultimate esports ecosystem designed for competitors, by competitors. From grassroots to global glory.
      - generic [ref=e131]:
        - generic [ref=e132]:
          - heading "ELITE TOURNAMENTS" [level=3] [ref=e140]
          - paragraph [ref=e141]: Join daily, weekly, and seasonal tournaments across all major titles. Automate your match reporting and claim your share of massive prize pools.
          - generic [ref=e142]: DISCOVER EVENTS
        - generic [ref=e146]:
          - heading "PRO SCRIMS" [level=3] [ref=e153]
          - paragraph [ref=e154]: Practice like the pros. Join high-tier scrim rooms with elite matchmaking to sharpen your team synergy.
        - generic [ref=e155]:
          - heading "CREATOR HUB" [level=3] [ref=e161]
          - paragraph [ref=e162]: Stream, create, and grow. Get exclusive tools to monetize your content and reach a dedicated gaming audience.
        - generic [ref=e163]:
          - heading "CLAN WARFARE" [level=3] [ref=e168]
          - paragraph [ref=e169]: Build your legacy. Create a clan, recruit members, and climb the global clan leaderboard together.
        - generic [ref=e170]:
          - heading "GLOBAL RANKINGS" [level=3] [ref=e174]
          - paragraph [ref=e175]: Your skills, verified. Our advanced MMR system tracks your performance across all tournaments.
      - generic [ref=e176]:
        - button "CREATE TOURNAMENT" [ref=e177] [cursor=pointer]
        - button "REGISTER TEAM" [ref=e178] [cursor=pointer]
    - contentinfo [ref=e179]:
      - generic [ref=e180]:
        - img "ARENAX" [ref=e181]
        - generic [ref=e182]: © 2026 ARENAX INDUSTRIAL SYSTEMS. ALL RIGHTS RESERVED.
      - generic [ref=e183]:
        - link "TERMS" [ref=e184] [cursor=pointer]:
          - /url: /legal/terms
        - link "PRIVACY" [ref=e185] [cursor=pointer]:
          - /url: /legal/privacy
        - link "REFUNDS" [ref=e186] [cursor=pointer]:
          - /url: /legal/refund
        - link "CONTACT" [ref=e187] [cursor=pointer]:
          - /url: /legal/contact
        - link "API" [ref=e188] [cursor=pointer]:
          - /url: /api
        - link "SUPPORT (support@arenax.gg)" [ref=e189] [cursor=pointer]:
          - /url: mailto:support@arenax.gg
  - alert [ref=e190]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Auth Tests (TC AUTH-001 to AUTH-010)', () => {
  4  |     test('AUTH-001: Landing/login page is displayed', async ({ page }) => {
  5  |         // Navigate to live site
> 6  |         await page.goto('/');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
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