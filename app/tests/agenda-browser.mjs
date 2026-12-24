import { chromium, firefox, webkit } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { seed } from "../src/domain.ts";
const base = process.env.CARVEN_URL || "http://127.0.0.1:4173/";
const output = "test-results/agenda-v2-dev";
await mkdir(output, { recursive: true });
const fixture = seed();
fixture.blocks = [
  {
    id: "demo-block",
    professional: "leo",
    date: "2028-02-29",
    start: 840,
    end: 900,
    reason: "Do not show seed reason",
  },
];
fixture.bookings = [];
const add = (id, date, start, end, cancelled = false, demo = false) =>
  fixture.bookings.push({
    id,
    date,
    start,
    end,
    cancelled,
    demo,
    professional: "borges",
    services: [{ ...fixture.services[0], cents: 4321 }],
    cents: 4321,
    customer: demo ? "Do not show seed customer" : `Cliente ${id}`,
    email: "fixture@example.com",
    phone: "11999999999",
    reason: "fixture",
    notifications: [],
  });
add("past", "2028-02-28", 600, 640);
add("ongoing", "2028-02-29", 601, 643);
add("adjacent", "2028-02-29", 643, 681);
add("future", "2028-03-01", 1120, 1140);
add("cancelled", "2028-02-29", 720, 750, true);
add("seed", "2028-02-29", 900, 940, false, true);
const results = [];
async function selectDropdown(page, label, option) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

for (const [name, engine] of [
  ["chromium", chromium],
  ["firefox", firefox],
  ["webkit", webkit],
]) {
  const browser = await engine.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    timezoneId: "Pacific/Kiritimati",
    reducedMotion: "reduce",
  });
  await context.addInitScript((state) => {
    if (!localStorage.getItem("carven-demo-v1"))
      localStorage.setItem("carven-demo-v1", JSON.stringify(state));
  }, fixture);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install({ time: new Date("2028-02-29T10:20:00-03:00") });
  await page.goto(base + "#gestao");
  await page.getByLabel("Data selecionada").waitFor();
  assert.equal(
    await page.getByLabel("Data selecionada").inputValue(),
    "2028-02-29",
  );
  assert.equal(await page.locator(".calendar-days button").count(), 29);
  await page.getByRole("button", { name: "Próximo dia", exact: true }).click();
  assert.equal(
    await page.getByLabel("Data selecionada").inputValue(),
    "2028-03-01",
  );
  await page.getByRole("button", { name: "Dia anterior", exact: true }).click();
  assert.equal(
    await page.getByLabel("Data selecionada").inputValue(),
    "2028-02-29",
  );
  assert.match(
    await page.locator(".calendar-heading h2").innerText(),
    /fevereiro de 2028/i,
  );
  await page.getByRole("button", { name: "Próximo mês", exact: true }).click();
  assert.equal(await page.locator(".calendar-days button").count(), 31);
  await page
    .getByRole("button", { name: "Ver horários hoje", exact: true })
    .click();
  await page.getByLabel("Data selecionada").fill("2028-12-31");
  await page.getByRole("button", { name: "Próximo mês", exact: true }).click();
  assert.match(
    await page.locator(".calendar-heading h2").innerText(),
    /janeiro de 2029/i,
  );
  await page
    .getByRole("button", { name: "Ver horários hoje", exact: true })
    .click();
  await page.getByLabel("Data selecionada").fill("");
  assert.equal(
    await page.getByLabel("Data selecionada").inputValue(),
    "2028-02-29",
  );
  const grid = page.getByRole("list", { name: "Linha do tempo do dia" });
  assert.doesNotMatch(await grid.innerText(), /Do not show/);
  const currentBand = grid.locator(".time-band").filter({ hasText: "Agora" });
  assert.match(await currentBand.innerText(), /Reservado/);
  assert.match(await currentBand.innerText(), /Cliente ongoing/);
  for (const person of fixture.professionals) {
    assert.ok((await currentBand.innerText()).includes(person.name));
  }
  assert.match(await grid.innerText(), /Indisponível/);
  if (name === "chromium") {
    await page.screenshot({
      path: `${output}/agenda-active-desktop.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const calendar = page.getByRole("button", {
      name: "Calendário",
      exact: true,
    });
    assert.equal(await calendar.getAttribute("aria-expanded"), "false");
    await calendar.click();
    await page.getByLabel("Data selecionada").fill("2028-03-01");
    assert.equal(await calendar.getAttribute("aria-expanded"), "false");
    await page.getByRole("button", { name: "Dia anterior" }).click();
    await page.screenshot({
      path: `${output}/agenda-active-mobile.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
  await selectDropdown(page, "Profissional", "Borges");
  assert.doesNotMatch(
    await grid.innerText(),
    /Jota Cuts|Leo du Corte|Songs Barber/,
  );
  assert.equal(
    await grid.locator('[aria-label="Das 10:01 às 10:43"]').count(),
    1,
  );
  assert.equal(
    await grid.locator('[aria-label="Das 10:43 às 11:21"]').count(),
    1,
  );
  assert.equal(await page.locator(".interval-occupied").count(), 3);
  assert.match(await page.locator(".agenda-records h2").innerText(), /\(3\)/);
  await page
    .getByRole("button", { name: "Todas as reservas", exact: true })
    .click();
  assert.equal(await page.locator(".agenda-row").count(), 5);
  assert.match(
    await page.locator(".agenda-row").first().innerText(),
    /Cliente past/,
  );
  await selectDropdown(page, "Status da reserva", "Canceladas");
  assert.equal(await page.locator(".agenda-row").count(), 1);
  await selectDropdown(page, "Status da reserva", "Reservadas");
  assert.equal(await page.locator(".agenda-row").count(), 4);
  await page
    .getByRole("button", { name: "Linha do tempo", exact: true })
    .click();
  await page
    .getByRole("button", { name: /^Ver reserva de Cliente ongoing, 10:01/ })
    .focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page
      .locator(".agenda-detail")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  await page
    .locator(".agenda-detail")
    .getByRole("button", { name: "Cancelar reserva", exact: true })
    .click();
  await page
    .locator(".agenda-detail")
    .getByRole("button", { name: "Manter reserva", exact: true })
    .click();
  assert.equal(await page.locator(".interval-occupied").count(), 3);
  await page
    .locator(".agenda-detail")
    .getByRole("button", { name: "Cancelar reserva", exact: true })
    .click();
  await page
    .locator(".agenda-detail")
    .getByRole("button", { name: "Sim, cancelar reserva", exact: true })
    .click();
  assert.match(await page.locator(".agenda-feedback").innerText(), /cancelada/);
  assert.equal(await page.locator(".interval-occupied").count(), 2);
  await page.reload();
  await page.locator(".calendar-card").waitFor();
  await selectDropdown(page, "Profissional", "Borges");
  assert.equal(await page.locator(".interval-occupied").count(), 2);
  await page.goto(base + "#reservas");
  await page.getByRole("button", { name: /^Próximos/ }).waitFor();
  assert.equal(await page.locator(".reservation").count(), 2);
  assert.match(
    await page.locator(".reservation").first().innerText(),
    /Cliente adjacent/,
  );
  await page.locator(".reservation summary").first().click();
  assert.doesNotMatch(
    await page.locator("main").innerText(),
    /\d+\s*min|duração|11:21|19:00|Do not show/i,
  );
  assert.match(await page.locator(".reservation").first().innerText(), /43,21/);
  await page.getByRole("button", { name: /^Anteriores/ }).click();
  assert.equal(await page.locator(".reservation").count(), 1);
  await page.getByRole("button", { name: /^Cancelados/ }).click();
  assert.equal(await page.locator(".reservation").count(), 2);
  await page.getByRole("button", { name: /^Próximos/ }).click();
  await page
    .locator(".reservation")
    .first()
    .getByRole("button", { name: "Cancelar reserva", exact: true })
    .click();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error("quota");
    };
  });
  await page
    .getByRole("button", { name: "Sim, cancelar reserva", exact: true })
    .click();
  assert.match(
    await page.getByRole("alert").innerText(),
    /Não foi possível gravar/,
  );
  assert.equal(
    await page
      .getByRole("button", { name: "Sim, cancelar reserva", exact: true })
      .count(),
    1,
  );
  assert.equal(await page.locator(".agenda-feedback").innerText(), "");
  await page.reload();
  await page.locator(".reservation").first().waitFor();
  await page
    .locator(".reservation")
    .first()
    .getByRole("button", { name: "Cancelar reserva", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Sim, cancelar reserva", exact: true })
    .click();
  assert.match(
    await page.locator(".agenda-feedback").innerText(),
    /Reserva cancelada/,
  );
  assert.equal(await page.locator(".reservation").count(), 1);
  await page.goto(base + "#gestao");
  await page.getByLabel("Data selecionada").fill("2028-03-05");
  assert.equal(await page.locator(".interval-free").count(), 0);
  await page.getByLabel("Data selecionada").fill("2028-02-28");
  assert.equal(await page.locator(".interval-free").count(), 0);
  await page
    .getByRole("button", { name: "Ver horários hoje", exact: true })
    .click();
  if (name === "chromium") {
    for (const width of [1440, 768, 390, 320])
      for (const theme of ["dark", "light"]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate((value) => {
          document.documentElement.dataset.theme = value;
        }, theme);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `overflow ${width} ${theme}`,
        );
        await page.screenshot({
          path: `${output}/agenda-${width}-${theme}.png`,
          fullPage: true,
        });
      }
  }
  assert.deepEqual(errors, []);
  results.push({
    engine: name,
    version: browser.version(),
    result: "PASS",
    timezone: "Pacific/Kiritimati",
  });
  await context.close();
  await browser.close();
}
await writeFile(`${output}/results.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
