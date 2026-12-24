import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";

const base = process.env.CARVEN_URL || "http://127.0.0.1:4173/";
for (const [name, engine] of [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const browser = await engine.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
  });
  await context.addInitScript(() => {
    window.reveals = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (keyframes, options) {
      const animation = animate.call(this, keyframes, options);
      if (Array.isArray(keyframes) && keyframes[0]?.filter === "blur(6px)")
        window.reveals.push({ element: this, animation, keyframes });
      return animation;
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const count = (selector) =>
    page.evaluate(
      (selector) =>
        window.reveals.filter(({ element }) => element.matches(selector))
          .length,
      selector,
    );
  const waitReveal = (selector) =>
    page.waitForFunction(
      (selector) =>
        window.reveals.some(
          ({ element }) => element.isConnected && element.matches(selector),
        ),
      selector,
    );
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  const navigate = async (label) => {
    await menu.click();
    await page
      .locator("#main-nav")
      .getByRole("link", { name: label, exact: true })
      .click();
  };

  await page.goto(base);
  const logo = page.locator(".hero-mark");
  const openingBox = await logo.boundingBox();
  await page.waitForTimeout(1300);
  assert.deepEqual(await logo.boundingBox(), openingBox);
  assert.equal(await page.locator(".catalog, .team, .visit").count(), 0);
  const frame = page.locator(".gallery-frame").first();
  await frame.scrollIntoViewIfNeeded();
  await waitReveal(".gallery-frame");
  await page.waitForTimeout(550);
  const before = await frame.evaluate((el) => el.style.transform);
  await page.evaluate(() => window.scrollBy(0, -180));
  await page.waitForTimeout(120);
  assert.notEqual(await frame.evaluate((el) => el.style.transform), before);
  await page.evaluate(() => window.scrollTo(0, 0));
  await frame.scrollIntoViewIfNeeded();
  await page.waitForTimeout(180);
  assert.equal(
    await frame.evaluate(
      (el) => window.reveals.filter((entry) => entry.element === el).length,
    ),
    1,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await menu.click();
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector("#main-nav")).opacity === "1",
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator("#main-nav").evaluate((element) => element.inert),
    true,
  );
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#main-nav")).visibility ===
      "hidden",
  );

  await navigate("Serviços");
  await page.waitForURL("**/#servicos");
  await waitReveal(".catalog h2");
  const catalogCount = await count(".catalog h2");
  await navigate("Equipe");
  await page.waitForURL("**/#equipe");
  await waitReveal(".team h2");
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await page.waitForURL("**/#servicos");
  await waitReveal(".catalog h2");
  assert.ok((await count(".catalog h2")) > catalogCount);
  await page.getByRole("button", { name: "Voltar", exact: true }).click();
  await page.waitForFunction(
    () => !location.hash || location.hash === "#inicio",
  );

  await logo.waitFor();
  assert.equal(await page.locator(".opening").count(), 0);
  await page.goto(base + "#gestao");
  const dropdown = page.getByRole("combobox", {
    name: "Profissional",
    exact: true,
  });
  await dropdown.focus();
  await dropdown.press("ArrowDown");
  await dropdown.press("ArrowDown");
  await dropdown.press("Enter");
  assert.match(await dropdown.innerText(), /Borges/);
  await dropdown.click();
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#agenda-professional-options"))
        .opacity === "1",
  );
  await dropdown.press("Escape");
  assert.equal(await dropdown.getAttribute("aria-expanded"), "false");
  await page.waitForFunction(
    () =>
      getComputedStyle(document.querySelector("#agenda-professional-options"))
        .visibility === "hidden",
  );
  await dropdown.click();
  await page
    .getByRole("option", { name: "Toda a equipe", exact: true })
    .click();
  assert.match(await dropdown.innerText(), /Toda a equipe/);
  const calendar = page.getByRole("button", {
    name: "Calendário",
    exact: true,
  });
  await calendar.click();
  await page.getByLabel("Data selecionada").focus();
  await page.keyboard.press("Escape");
  assert.equal(await calendar.getAttribute("aria-expanded"), "false");
  assert.equal(
    await page.locator("#agenda-calendar").evaluate((element) => element.inert),
    true,
  );
  if (name === "chromium") {
    await page.setViewportSize({ width: 320, height: 820 });
    await dropdown.click();
    await page.waitForTimeout(250);
    await page.screenshot({ path: "test-results/dropdown-320.png" });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await dropdown.press("Escape");
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(base + "#inicio");
  await logo.waitFor();
  await frame.scrollIntoViewIfNeeded();
  assert.equal(
    await frame.evaluate((el) => getComputedStyle(el).transform),
    "none",
  );
  await page.goto(base + "#equipe");
  await page.waitForTimeout(550);
  assert.equal(
    await page.evaluate(
      () =>
        window.reveals.filter(
          ({ element, animation }) =>
            element.isConnected && animation.playState === "running",
        ).length,
    ),
    0,
  );
  const reducedCount = await count(".team-grid article");
  await page.locator(".team-grid article").last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  assert.equal(await count(".team-grid article"), reducedCount);
  assert.deepEqual(errors, []);
  await context.close();

  const fallback = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await fallback.addInitScript(() => {
    Object.defineProperty(window, "IntersectionObserver", { value: undefined });
  });
  await fallback.goto(base + "#servicos");
  await fallback.getByRole("heading", { name: "Nossos serviços" }).waitFor();
  assert.equal(
    await fallback
      .locator(".service-option")
      .first()
      .evaluate((element) => getComputedStyle(element).opacity),
    "1",
  );
  await fallback.getByRole("button", { name: "Voltar", exact: true }).click();
  await fallback.waitForURL("**/#inicio");
  await fallback.close();
  await browser.close();
  console.log(name + " PASS");
}
