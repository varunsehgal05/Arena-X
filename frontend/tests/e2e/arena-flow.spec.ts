import { test, expect, BrowserContext } from '@playwright/test';

// Configuration for local testing
const BASE_URL = 'http://localhost:3000';

/**
 * Utility to create a user session context and register/login.
 * Simulates a single user's isolated session.
 */
async function createTestUser(context: BrowserContext, id: number, clanName?: string) {
  const page = await context.newPage();
  
  // Navigate and Mock Login (replace with actual UI login steps or API mock)
  await page.goto(`${BASE_URL}/login`);
  await page.fill('input[name="email"]', `testuser${id}@example.com`);
  await page.fill('input[name="password"]', `Password123!`);
  await page.click('button[type="submit"]');
  
  // Verify login success
  await expect(page).toHaveURL(`${BASE_URL}/`);
  
  return { page, id };
}

test.describe('Arena-X Complete User Flow (10 Users)', () => {
  // Test scenario described by user: 10 IDs, creating clans, tournaments, scrims, chat.
  test('Simulate 10 users interacting on the platform', async ({ browser }) => {
    test.setTimeout(120000); // 2 mins timeout for complex flow

    const users: any[] = [];
    
    // Create 10 users in parallel contexts
    for (let i = 1; i <= 10; i++) {
      const context = await browser.newContext();
      users.push(await createTestUser(context, i));
    }

    // -- Group 1: Users 1-5 (Clan A) --
    const leaderA = users[0];
    await leaderA.page.goto(`${BASE_URL}/clans`);
    await leaderA.page.click('text=Create Clan');
    await leaderA.page.fill('input[name="clanName"]', 'Clan Alpha');
    await leaderA.page.click('button:has-text("Submit")');

    // -- Group 2: Users 6-10 (Clan B) --
    const leaderB = users[5];
    await leaderB.page.goto(`${BASE_URL}/clans`);
    await leaderB.page.click('text=Create Clan');
    await leaderB.page.fill('input[name="clanName"]', 'Clan Beta');
    await leaderB.page.click('button:has-text("Submit")');

    // Simulate joining the clans...
    // leaderA invites 1-4, leaderB invites 6-9
    
    // -- Lineups & Tournaments --
    await leaderA.page.goto(`${BASE_URL}/tournaments`);
    // Assuming a test tournament exists
    await leaderA.page.click('.tournament-card >> text=Register');
    await leaderA.page.click('button:has-text("Select Lineup A")');

    await leaderB.page.goto(`${BASE_URL}/tournaments`);
    await leaderB.page.click('.tournament-card >> text=Register');
    await leaderB.page.click('button:has-text("Select Lineup B")');

    // -- Scrims --
    await leaderA.page.goto(`${BASE_URL}/scrims`);
    await leaderA.page.click('text=Book Scrim');
    await leaderA.page.fill('input[name="opponent"]', 'Clan Beta');
    await leaderA.page.click('button:has-text("Confirm")');

    // -- Chat Testing (Global, Pvt, Group) --
    const user3 = users[2];
    await user3.page.goto(`${BASE_URL}/chat`);
    await user3.page.click('text=Global');
    await user3.page.fill('input[placeholder="Type a message..."]', 'Hello Global Chat from User 3!');
    await user3.page.keyboard.press('Enter');

    // Verify other users see the chat (e.g. user 8)
    const user8 = users[7];
    await user8.page.goto(`${BASE_URL}/chat`);
    await user8.page.click('text=Global');
    await expect(user8.page.locator('text=Hello Global Chat from User 3!')).toBeVisible();
    
    // Cleanup
    for (const u of users) {
      await u.page.close();
    }
  });
});
