import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--disable-gpu-sandbox"],
});
try {
  const base = process.env.CARVEN_URL || "http://127.0.0.1:5173/";
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(name.startsWith("cover") ? 1350 : 550);
    await page.screenshot({ path: "test-results/" + name + ".png" });
  };
  for (const [width, height] of [
    [390, 844],
    [1280, 840],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + "#inicio");
    await page.reload();
    await page.locator("h1").waitFor();
    await shot("cover-" + width);
    await page.goto(base + "#servicos");
    await page.locator(".quick-quote").waitFor();
    const select = async (s) =>
      page
        .locator(".service-option")
        .filter({ has: page.getByText(s, { exact: true }) })
        .click();
    await select("Cabelo");
    await select("Barba");
    await shot("combo-" + width);
    assert.match(await page.locator(".quick-quote").innerText(), /90,00/);
    assert.doesNotMatch(
      await page.locator(".quick-quote").innerText(),
      /\d+\s*min|duração/i,
    );
    await page.locator(".quick-quote a").click();
    await page.locator(".steps").waitFor();
    await page.locator(".professionals").waitFor();
    await shot("step-" + width);
    await page
      .getByRole("button", { name: "Fechar agendamento", exact: true })
      .click();
    if (width <= 800) await page.locator(".menu-toggle").click();
    await page.getByRole("button", { name: /Ativar tema/ }).click();
    await page.keyboard.press("Escape");
    await page.goto(base + "#gestao");
    await shot("management-" + width);
    await page.evaluate(() => localStorage.clear());
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
