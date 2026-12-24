import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
await mkdir("test-results", { recursive: true });
const base = process.env.CARVEN_URL || "http://127.0.0.1:5173/";
const results = [];
async function selectDropdown(page, label, option) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

async function click(page, name) {
  await page.getByRole("button", { name, exact: true }).click();
}
async function select(page) {
  await page.goto(base + "#agendar");
  assert.doesNotMatch(
    await page.locator("dialog").innerText(),
    /\d+\s*min|duração/i,
  );
  await page.getByRole("button", { name: /^Cabelo Corte/ }).click();
  await page.getByRole("button", { name: /^Barba Express/ }).click();
  await page.getByRole("button", { name: /^Sobrancelhas/ }).click();
  await click(page, "Escolher profissional e horário");
  await page.getByRole("button", { name: /^Leo du Corte/ }).click();
  let date = "2099-12-22";
  await page.getByLabel("Data do atendimento").fill(date);
  assert.doesNotMatch(
    await page.locator("dialog").innerText(),
    /\d+\s*min|duração/i,
  );
  await page.locator(".slots button").first().click();
  await page.locator(".steps button").first().click();
  await page.getByRole("button", { name: /^Sobrancelhas/ }).click();
  await page.getByRole("button", { name: /^Sobrancelhas/ }).click();
  await click(page, "Escolher profissional e horário");
  assert.equal(
    await page.locator(".slots button[aria-pressed=true]").count(),
    0,
    "Changing services clears time",
  );
  await page.locator(".slots button").first().click();
  await click(page, "Revisar atendimento");
  await page.getByLabel("Seu nome", { exact: true }).fill("Cliente Teste");
  await page.getByLabel("E-mail", { exact: true }).fill("demo@example.com");
  await page.getByLabel("WhatsApp (com DDD)").fill("11999999999");
}
for (const [name, engine] of [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const browser = await engine.launch(
    name === "chromium"
      ? { args: ["--use-angle=swiftshader", "--disable-gpu-sandbox"] }
      : {},
  );
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const errors = [],
    failed = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(r.url() + ":" + r.status());
  });
  page.on("request", (r) => requests.push(r.url()));
  await page.goto(base);
  await page.getByRole("heading", { name: /seu estilo/i }).waitFor();
  assert.equal(await page.locator("canvas").count(), 0, "No mobile auto WebGL");
  assert.equal(
    requests.some((u) => u.includes("Mannequin")),
    false,
    "Three scene not requested on mobile",
  );
  await page.screenshot({
    path: `test-results/${name}-mobile-home.png`,
    fullPage: true,
  });
  await click(page, "Menu");
  await page.getByRole("button", { name: "Ativar tema claro" }).click();
  await page.keyboard.press("Escape");
  assert.equal(
    await page
      .getByRole("button", { name: "Menu" })
      .getAttribute("aria-expanded"),
    "false",
  );
  await page.goto(base + "#agendar");
  await page
    .getByRole("dialog", { name: "Agendar horário", exact: true })
    .waitFor();
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("dialog[open]"));
  assert.equal(await page.evaluate(() => document.body.style.overflow), "");
  await select(page);
  assert.match(await page.locator(".review-total").innerText(), /75,00/);
  assert.doesNotMatch(
    await page.locator("dialog").innerText(),
    /\d+\s*min|duração/i,
  );
  await page.screenshot({
    path: `test-results/${name}-review-light.png`,
    fullPage: true,
  });
  await page.locator("#booking-customer").fill("   ");
  await page.locator("#booking-phone").fill("x");
  await click(page, "Agendar atendimento");
  assert.equal(await page.locator("[aria-invalid=true]").count(), 2);
  assert.equal(
    await page.evaluate(() => localStorage.getItem("carven-demo-v1")),
    null,
  );
  await page
    .getByRole("textbox", { name: "Seu nome", exact: true })
    .fill("Cliente Teste");
  await page
    .getByRole("textbox", { name: "WhatsApp (com DDD)", exact: true })
    .fill("+55 (16) 99999-1234");
  assert.match(await page.locator(".review-total").innerText(), /75,00/);
  await click(page, "Agendar atendimento");
  await page.waitForURL("**/#reservas");
  await page.reload();
  await page.locator(".reservation").waitFor();
  assert.equal(await page.locator(".reservation").count(), 1);
  await page.waitForFunction(
    () => document.documentElement.dataset.theme === "light",
  );
  await page.locator("summary").click();
  assert.doesNotMatch(
    await page.locator(".reservation").innerText(),
    /simulad|demonstra|fictíci|a confirmar/i,
  );
  assert.doesNotMatch(
    await page.locator(".reservation").innerText(),
    /\d+\s*min/,
  );
  await click(page, "Cancelar reserva");
  await click(page, "Sim, cancelar reserva");
  assert.match(
    await page.locator(".agenda-feedback").innerText(),
    /Reserva cancelada/,
  );
  await page.getByRole("button", { name: /^Cancelados/ }).click();
  assert.ok(
    (await page.locator(".reservation").innerText()).includes("CANCELADO"),
  );
  // A concurrent local update arrives after review; the repository must reread before confirmation.
  await select(page);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("carven-demo-v1"));
    s.blocks.push({
      id: "race",
      professional: "leo",
      date: "2099-12-22",
      start: 540,
      end: 1140,
      reason: "concurrent",
    });
    localStorage.setItem("carven-demo-v1", JSON.stringify(s));
  });
  await click(page, "Agendar atendimento");
  assert.ok(
    (await page.getByRole("alert").innerText()).includes(
      "não está mais disponível",
    ),
  );
  assert.equal(
    await page.locator(".slots button[aria-pressed=true]").count(),
    0,
  );
  assert.deepEqual(errors, [], name + " page errors");
  assert.deepEqual(failed, [], name + " resource failures");
  results.push({
    engine: name,
    version: browser.version(),
    flow: "PASS",
    mobileLazy: "PASS",
    reloadThemeCancel: "PASS",
    collision: "PASS",
  });
  await context.close();
  await browser.close();
}
// Layout matrix, themes, keyboard skip, optional 3D, management and fs isolation.
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--disable-gpu-sandbox"],
});
const page = await browser.newPage();
for (const [width, height] of [
  [1440, 1000],
  [390, 844],
  [320, 740],
  [768, 1024],
  [667, 320],
]) {
  await page.setViewportSize({ width, height });
  await page.goto(base);
  await page.getByRole("heading", { name: /seu estilo/i }).waitFor();
  assert.equal(await page.locator("canvas").count(), 0, "No 3D preview");
  await page.screenshot({
    path: `test-results/layout-${width}-dark.png`,
    fullPage: true,
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    `overflow ${width}`,
  );
  await page.goto(base + "#agendar");
  await page.getByRole("heading", { name: /^agendar horário$/i }).waitFor();
  await page.screenshot({
    path: `test-results/booking-${width}.png`,
    fullPage: true,
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    `booking overflow ${width}`,
  );
}
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base);
await page
  .getByRole("dialog", { name: "Agendar horário", exact: true })
  .waitFor({ state: "hidden" });
await page.getByRole("heading", { name: /seu estilo/i }).waitFor();
await page.keyboard.press("Tab");
await page.keyboard.press("Enter");
assert.equal(await page.evaluate(() => document.activeElement?.id), "conteudo");
assert.equal(await page.locator("h1").count(), 1);
assert.equal(await page.locator("canvas").count(), 0);
await page.goto(base + "#gestao");
await selectDropdown(page, "Seção da gestão", "Ausências");
await selectDropdown(page, "Profissional", "Leo du Corte");
await page.getByLabel("Data", { exact: true }).fill("2099-12-23");
await click(page, "Salvar ausência");
assert.ok((await page.getByRole("status").innerText()).includes("salva"));
await page.reload();
await selectDropdown(page, "Seção da gestão", "Ausências");
assert.ok(
  (await page.locator(".block-list").innerText()).includes("2099-12-23"),
);
await page.getByRole("button", { name: "Remover ausência" }).last().click();
for (const route of [
  "/referencias/marca/logo-original.jpg",
  "/outputs/validacao-servicos-20261222/verificacao-local.json",
  "/@fs/C:/Users/Nicolas/Desktop/Estudio%20Carven/referencias/marca/logo-original.jpg",
]) {
  const response = await page.request.get(new URL(route, base).href);
  assert.ok(
    response.status() === 403 ||
      response.status() === 404 ||
      response.headers()["content-type"]?.includes("text/html"),
    "not exposed " + route,
  );
}
await browser.close();
await writeFile(
  "test-results/browser-results.json",
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
