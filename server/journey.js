import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.SMOKE_URL || "http://localhost:4000";
const browser = await chromium.launch({
  channel: process.env.CI ? "chrome" : "msedge",
  headless: true,
});
try {
  const student = await browser.newPage();
  const tutor = await browser.newPage();
  const errors = [];
  for (const page of [student, tutor]) {
    page.setDefaultTimeout(9000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/login");
  }
  const click = (page, name) =>
    page.getByRole("button", { name, exact: true }).click();
  const dashboard = (page) =>
    page.getByRole("link", { name: "Dashboard" }).click();
  await click(tutor, "Try tutor account");
  await tutor.getByText("Hello, Ananya Rao").waitFor();
  await student.locator("main").getByText("Demo login").click();
  await student.getByText("Hello, Demo Student").waitFor();
  await student.goto(base + "/tutors");
  await student.getByText("Ananya Rao").click();
  await click(student, "Message & Negotiate");
  await click(student, "Make an offer");
  const date = new Date(Date.now() + 86400000 * 60).toISOString().slice(0, 10);
  const subject = "Algebra " + Date.now();
  await student.locator("input[name=subject]").fill(subject);
  await student.locator("input[name=date]").fill(date);
  await student.locator("input[name=proposedFee]").fill("550");
  await click(student, "Send offer");
  await student.getByText("pending", { exact: true }).waitFor();
  await tutor
    .locator("article")
    .filter({ hasText: subject })
    .getByText("Review offer")
    .click();
  await click(tutor, "Accept Offer");
  await student.getByText("accepted", { exact: true }).waitFor();
  await dashboard(student);
  await dashboard(tutor);
  const card = (page) => page.locator("article").filter({ hasText: subject });
  await card(student).getByText("Join Online Class").waitFor();
  await card(student).getByText("Reschedule").click();
  await student
    .locator("input[name=date]")
    .fill(new Date(Date.now() + 86400000 * 61).toISOString().slice(0, 10));
  await click(student, "Request change");
  await card(tutor).getByText("Accept new time").click();
  await card(student).getByText("Reschedule").waitFor();
  student.once("dialog", (d) => d.accept());
  await card(student).getByText("Cancel lesson").click();
  await tutor
    .locator("section")
    .filter({ hasText: "Cancelled sessions" })
    .getByText(subject, { exact: false })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Two-browser lesson negotiation, acceptance, change and cancellation passed",
  );
} finally {
  await browser.close();
}
