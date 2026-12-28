import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CI ? "chrome" : "msedge",
  headless: true,
});
try {
  for (const width of [1440, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    async function check() {
      assert.deepEqual(errors, []);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        width,
        page.url(),
      );
    }
    await page.goto(process.env.SMOKE_URL || "http://localhost:4000/");
    await page
      .getByPlaceholder("What do you want to learn?")
      .fill("Mathematics");
    await check();
    await page.getByRole("button", { name: "Find tutors" }).click();
    await page.getByText("2 tutors found").waitFor();
    await check();
    await page.getByText("Clear filters").click();
    await page.getByText("6 tutors found").waitFor();
    await page.getByText("Search nearby").click();
    await page.locator(".leaflet-container").click();
    await page.getByText("Use this pin").click();
    await page.getByText("Remove pin").click();
    await page.getByText("Ananya Rao").click();
    await page.getByText("Availability · IST").waitFor();
    await check();
    await page.getByText("Message & Negotiate").click();
    await page.getByText("Welcome back").waitFor();
    await check();
    await page.locator("main").getByText("Demo login").click();
    await page.getByText("Save tutor").click();
    await page.getByText("Account", { exact: true }).click();
    await page.getByText("Ananya Rao").waitFor();
    await page.getByText("Message & Negotiate").click();
    await page.getByPlaceholder("Write a message…").fill("Hello");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page
      .locator(".bubble")
      .filter({ hasText: "Hello" })
      .waitFor()
      .catch(async (e) => {
        console.log(errors, await page.locator("body").innerText());
        throw e;
      });
    await page.reload();
    await page.locator(".bubble").filter({ hasText: "Hello" }).waitFor();
    await page.getByText("Sign out").click();
    await page.locator("nav").getByText("Demo login").click();
    await page.getByText("Hello, Demo Student").waitFor();
    await page.getByText("Sign out").click();
    await page.getByText("Get started").waitFor();
    console.log("Browser smoke passed at width", width);
    await page.close();
  }
} finally {
  await browser.close();
}
