import { test } from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  normalize,
  available,
  qualified,
  overlaps,
} from "../src/domain.ts";
import { reserve, load, save, cancel, STORAGE_KEY } from "../src/repository.ts";
const now = new Date("2026-01-01T00:00:00-03:00"),
  date = "2026-12-22";
test("inclusion removes duplicate price/time in both orders, generic nesting", () => {
  const s = seed();
  for (const ids of [
    ["hair", "edge"],
    ["edge", "hair"],
  ]) {
    const q = normalize(ids, s.services);
    assert.equal(q.duration, 40);
    assert.equal(q.cents, 4500);
    assert.deepEqual(
      q.services.map((x) => x.id),
      ["hair"],
    );
  }
  s.services.find((x) => x.id === "beard")!.includes = ["hair"];
  assert.equal(normalize(["beard", "hair", "edge"], s.services).duration, 50);
});
test("alternatives replace prior selection and cents sum exactly", () => {
  const s = seed(),
    q = normalize(["hair", "afro", "beard", "express", "brows"], s.services);
  assert.deepEqual(
    q.services.map((x) => x.id),
    ["afro", "express", "brows"],
  );
  assert.equal(q.duration, 110);
  assert.equal(q.cents, 8000);
  assert.equal(q.notices.length, 2);
});
test("one professional must cover every selected service", () => {
  const s = seed();
  assert.equal(qualified(s.professionals[0], ["hair", "color"]), false);
  assert.equal(qualified(s.professionals[2], ["hair", "color"]), true);
  assert.equal(qualified(s.professionals[2], []), false);
});
test("half open intervals allow adjacency, exact closing; reject overflow and past", () => {
  const s = seed();
  s.bookings = [];
  s.blocks = [];
  assert.equal(
    overlaps({ start: 540, end: 580 }, { start: 580, end: 600 }),
    false,
  );
  assert.equal(available(s, "leo", date, 1100, 40, ["hair"], now), true);
  assert.equal(available(s, "leo", date, 1110, 40, ["hair"], now), false);
  assert.equal(available(s, "leo", date, 530, 40, ["hair"], now), false);
  assert.equal(
    available(s, "leo", "2025-12-22", 540, 40, ["hair"], now),
    false,
  );
  assert.equal(
    available(s, "leo", "2026-12-27", 540, 40, ["hair"], now),
    false,
  );
});
test("entire interval respects breaks, absences, reservations and cancellation", () => {
  const s = seed();
  s.bookings = [];
  s.blocks = [
    {
      id: "b",
      professional: "leo",
      date,
      start: 600,
      end: 660,
      reason: "test",
    },
  ];
  assert.equal(available(s, "leo", date, 570, 40, ["hair"], now), false);
  assert.equal(available(s, "leo", date, 660, 40, ["hair"], now), true);
  assert.equal(available(s, "jota", date, 770, 40, ["hair"], now), false);
  s.blocks = [];
  s.bookings = [
    {
      id: "x",
      professional: "leo",
      date,
      start: 600,
      end: 640,
      reason: "",
      services: [],
      cents: 0,
      customer: "",
      email: "",
      phone: "",
      cancelled: false,
      notifications: [],
    },
  ];
  assert.equal(available(s, "leo", date, 600, 40, ["hair"], now), false);
  s.bookings[0].cancelled = true;
  assert.equal(available(s, "leo", date, 600, 40, ["hair"], now), true);
});
const data = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  value: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  },
});
test("every haircut includes finishing in both selection orders, including old catalogs", () => {
  for (const id of ["hair", "afro", "long"]) {
    const state = seed();
    const haircut = state.services.find((s) => s.id === id)!;
    assert.deepEqual(haircut.includes, ["edge"]);
    haircut.includes = []; // Catalog saved by an older version.
    for (const ids of [
      [id, "edge"],
      ["edge", id],
    ]) {
      const quote = normalize(ids, state.services);
      assert.deepEqual(
        quote.services.map((s) => s.id),
        [id],
      );
      assert.equal(quote.cents, haircut.cents);
      assert.equal(quote.duration, haircut.minutes);
      assert.deepEqual(quote.services[0].includes, ["edge"]);
    }
    data.clear();
    save(state);
    assert.deepEqual(load().services.find((s) => s.id === id)!.includes, [
      "edge",
    ]);
    const reserved = reserve({
      ids: ["edge", id],
      professional: "leo",
      date: "2099-12-22",
      start: 600,
      customer: "Teste",
      email: "demo@example.com",
      phone: "11999999999",
    });
    const booking = reserved.bookings.at(-1)!;
    assert.equal(booking.end, 600 + haircut.minutes);
    assert.equal(booking.cents, haircut.cents);
    assert.equal(booking.services.length, 1);
    assert.deepEqual(booking.services[0].includes, ["edge"]);
    assert.equal(
      state.services.find((s) => s.id === id)!.includes.length,
      0,
      "Original saved catalog is not mutated",
    );
  }
});
test("repository persists snapshots, rechecks latest conflicts, cancellation releases, two simulated channels", () => {
  data.clear();
  save(seed());
  const input = {
    ids: ["hair", "edge"],
    professional: "leo",
    date: "2099-12-22",
    start: 600,
    customer: "Teste",
    email: "demo@example.com",
    phone: "11999999999",
  };
  const s = reserve(input),
    b = s.bookings.at(-1)!;
  assert.equal(b.end, 640);
  assert.equal(b.services.length, 1);
  assert.deepEqual(
    b.notifications.map((n) => n.channel),
    ["WhatsApp", "E-mail"],
  );
  assert.ok(
    b.notifications.every(
      (n) =>
        n.status.includes("não enviado") &&
        n.text.includes("10:00") &&
        n.text.includes("Leo"),
    ),
  );
  assert.throws(() => reserve(input), /não está mais/);
  const current = load();
  current.services[0].cents = 9900;
  save(current);
  assert.equal(load().bookings.at(-1)!.cents, 4500);
  cancel(b.id);
  assert.doesNotThrow(() => reserve(input));
});
test("invalid contact details never write or reserve the time", () => {
  data.clear();
  const input = {
    ids: ["hair"],
    professional: "leo",
    date: "2099-12-22",
    start: 600,
    customer: "Cliente",
    phone: "+55 (16) 99999-1234",
    email: "teste@example.com",
  };
  for (const invalid of [
    { customer: "   " },
    { phone: "x" },
    { phone: "----------" },
    { phone: "12345" },
  ]) {
    assert.throws(() => reserve({ ...input, ...invalid }), /Informe/);
    assert.equal(data.size, 0);
  }
  assert.doesNotThrow(() => reserve(input));
});
test("business weekend follows São Carlos even with a visitor a day ahead", () => {
  const old = process.env.TZ;
  try {
    for (const zone of [
      "America/Sao_Paulo",
      "Australia/Sydney",
      "Pacific/Kiritimati",
    ]) {
      process.env.TZ = zone;
      const state = seed();
      assert.equal(
        available(state, "leo", "2099-12-26", 600, 40, ["hair"], now),
        true,
      );
      assert.equal(
        available(state, "leo", "2099-12-27", 600, 40, ["hair"], now),
        false,
      );
    }
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});
test("write failure does not confirm a booking; corrupt storage reports failure", () => {
  data.clear();
  data.set(STORAGE_KEY, "bad");
  assert.throws(() => load(), /carregar os agendamentos/);
  data.clear();
  Object.defineProperty(globalThis.localStorage, "setItem", {
    value: () => {
      throw Error("quota");
    },
  });
  assert.throws(
    () =>
      reserve({
        ids: ["hair"],
        professional: "leo",
        date: "2099-12-22",
        start: 600,
        customer: "T",
        email: "demo@example.com",
        phone: "11999999999",
      }),
    /Nenhuma reserva foi confirmada/,
  );
  assert.equal(data.size, 0);
});
