# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: social-clips.spec.ts >> Arena-X Social & Clips (TC SOC-001 / CLIP-001) >> CLIP-008: View clips section
- Location: e2e\social-clips.spec.ts:10:9

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.goto: Test timeout of 30000ms exceeded.
Call log:
  - navigating to "https://arena-x-frontend.vercel.app/clips", waiting until "load"

```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - generic [ref=e2]:
    - complementary [ref=e16]:
      - link "X ARENAX ESPORTS HUB" [ref=e18] [cursor=pointer]:
        - /url: /
        - generic [ref=e19]:
          - generic [ref=e20]: X
          - generic [ref=e21]:
            - generic [ref=e22]: ARENAX
            - generic [ref=e23]: ESPORTS HUB
      - link "Guest Guest" [ref=e24] [cursor=pointer]:
        - /url: /profile
        - generic [ref=e25]:
          - img "Guest" [ref=e27]
          - generic [ref=e28]: Guest
      - navigation [ref=e32]:
        - generic [ref=e33]:
          - generic [ref=e34]: Main
          - link "Dashboard" [ref=e35] [cursor=pointer]:
            - /url: /dashboard
          - link "Tournaments" [ref=e40] [cursor=pointer]:
            - /url: /tournaments
          - link "Scrims" [ref=e48] [cursor=pointer]:
            - /url: /scrims
          - link "Leaderboard" [ref=e59] [cursor=pointer]:
            - /url: /leaderboard
        - generic [ref=e62]:
          - generic [ref=e63]: Social
          - link "Clans" [ref=e64] [cursor=pointer]:
            - /url: /clans
          - link "Communities" [ref=e68] [cursor=pointer]:
            - /url: /communities
          - link "Clips" [ref=e73] [cursor=pointer]:
            - /url: /clips
          - link "Messages" [ref=e77] [cursor=pointer]:
            - /url: /messages
          - link "Recruitment" [ref=e81] [cursor=pointer]:
            - /url: /recruitment
          - link "Reports" [ref=e88] [cursor=pointer]:
            - /url: /reports
        - generic [ref=e92]:
          - generic [ref=e93]: Profile
          - link "Achievements" [ref=e94] [cursor=pointer]:
            - /url: /achievements
          - link "Wallet" [ref=e99] [cursor=pointer]:
            - /url: /wallet
          - link "Settings" [ref=e104] [cursor=pointer]:
            - /url: /settings
      - generic [ref=e109]:
        - generic [ref=e110]:
          - generic [ref=e111]: WALLET
          - generic [ref=e112]: ₹0
        - button "Sign Out" [ref=e113] [cursor=pointer]
    - generic [ref=e117]:
      - banner [ref=e118]:
        - generic [ref=e119]:
          - button [ref=e120] [cursor=pointer]
          - heading "ARENA X" [level=1] [ref=e122]
        - button "Search ⌘K" [ref=e124] [cursor=pointer]:
          - generic [ref=e128]: Search
          - generic [ref=e129]: ⌘K
        - generic [ref=e130]:
          - link "Rules" [ref=e131] [cursor=pointer]:
            - /url: /rules
          - link "About Us" [ref=e135] [cursor=pointer]:
            - /url: /about
          - link "Updates" [ref=e139] [cursor=pointer]:
            - /url: /updates
          - button [ref=e144] [cursor=pointer]
        - img "Guest" [ref=e149] [cursor=pointer]
      - main [ref=e150]:
        - generic [ref=e151]:
          - generic [ref=e152]:
            - generic [ref=e153]:
              - heading "ARENA CLIPS" [level=1] [ref=e154]
              - paragraph [ref=e157]: Watch and share premium gaming moments, highlights, and community clips.
            - button "Share Highlight" [ref=e158] [cursor=pointer]
          - generic [ref=e160]:
            - generic [ref=e161]:
              - iframe [ref=e163]:
                - generic: This content is blocked. Contact the site owner to fix the issue.
              - generic [ref=e165]:
                - generic [ref=e166]:
                  - heading "Test Clip" [level=2] [ref=e167]
                  - generic [ref=e168]: "@"
                - generic [ref=e172]:
                  - button "1" [ref=e173] [cursor=pointer]
                  - button "1" [ref=e177] [cursor=pointer]
                  - button "Report Clip" [ref=e181] [cursor=pointer]
                  - button "Delete Clip" [ref=e184] [cursor=pointer]
            - generic [ref=e188]:
              - heading "Trending Highlights" [level=3] [ref=e189]
              - generic [ref=e196] [cursor=pointer]:
                - heading "Test Clip" [level=4] [ref=e197]
                - generic [ref=e198]: by Player
                - generic [ref=e199]: 1 likes
  - alert [ref=e200]
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | 
  3  | test.describe('Arena-X Social & Clips (TC SOC-001 / CLIP-001)', () => {
  4  |     test('SOC-010: View community feed', async ({ page }) => {
  5  |         await page.goto('/community'); // or /social /feed
  6  |         if (page.url().includes('login')) return;
  7  |         await expect(page.locator('text=Post, text=Feed').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  8  |     });
  9  | 
  10 |     test('CLIP-008: View clips section', async ({ page }) => {
> 11 |         await page.goto('/clips');
     |                    ^ Error: page.goto: Test timeout of 30000ms exceeded.
  12 |         if (page.url().includes('login')) return;
  13 |         await expect(page.locator('video, text=Clips').first()).toBeVisible({ timeout: 5000 }).catch(() => { });
  14 |     });
  15 | });
  16 | 
```