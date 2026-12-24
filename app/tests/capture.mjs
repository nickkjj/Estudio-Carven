import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
await mkdir("test-results", { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto(process.env.CARVEN_URL || "http://127.0.0.1:5173/");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1300);
  await page.screenshot({
    path: "test-results/desktop-first.png",
    fullPage: true,
  });
  await page
    .locator(".cover")
    .getByRole("link", { name: "Agendar horário", exact: true })
    .click();
  await page.getByRole("dialog").waitFor();
  await page.screenshot({ path: "test-results/modal-sem-previa.png" });
} finally {
  await browser.close();
}
