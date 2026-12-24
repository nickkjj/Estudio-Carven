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
  await waitReveal(".cover-copy");
  assert.equal(
    await page.evaluate(() => {
      const entry = window.reveals.find(({ element }) =>
        element.matches(".cover-copy"),
      );
      return (
        entry.keyframes[0].opacity < entry.keyframes[1].opacity &&
        entry.keyframes[1].filter === "blur(0px)"
      );
    }),
    true,
  );
  assert.equal(await count(".team-grid article"), 0);
  const portrait = page.locator(".team-grid article").first();
  await portrait.scrollIntoViewIfNeeded();
  await waitReveal(".team-grid article");
  await page.waitForTimeout(520);
  const original = await portrait.evaluate(
    (element) =>
      window.reveals.filter((entry) => entry.element === element).length,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await portrait.scrollIntoViewIfNeeded();
  await page.waitForTimeout(520);
  assert.equal(
    await portrait.evaluate(
      (element) =>
        window.reveals.filter((entry) => entry.element === element).length,
    ),
    original,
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
