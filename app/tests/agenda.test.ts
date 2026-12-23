import { test } from "node:test";
import assert from "node:assert/strict";
import { available, seed } from "../src/domain.ts";
import type { Booking } from "../src/domain.ts";
import {
  bookingInstant,
  chronological,
  dayIntervals,
  monthDays,
  moveMonth,
} from "../src/calendarProjection.ts";

const date = "2028-02-29";
const now = new Date("2028-02-29T09:00:00-03:00");
function fixture() {
  const state = seed();
  state.bookings = [];
  state.blocks = [];
  const p = state.professionals[0];
  p.start = 550;
  p.end = 1120;
  p.breaks = [{ start: 781, end: 809 }];
  state.blocks.push({
    id: "block",
    date,
    professional: p.id,
    start: 681,
    end: 704,
    reason: "Ausência",
  });
  const booking = (
    id: string,
    start: number,
    end: number,
    cancelled = false,
  ): Booking => ({
    id,
    date,
    professional: p.id,
    start,
    end,
    reason: "Reserva",
    customer: "Fixture",
    email: "fixture@example.com",
    phone: "11999999999",
    services: [state.services[0]],
    cents: 4500,
    cancelled,
    notifications: [],
  });
  state.bookings.push(
    booking("a", 601, 643),
    booking("b", 643, 681),
    booking("c", 720, 750, true),
  );
  return state;
}
test("month grids preserve leap day, year transitions and business weekday in visitor zones", () => {
  const previous = process.env.TZ;
  try {
    for (const tz of [
      "America/Sao_Paulo",
      "Pacific/Kiritimati",
      "America/Los_Angeles",
    ]) {
      process.env.TZ = tz;
      assert.equal(moveMonth("2028-12", 1), "2029-01");
      assert.equal(moveMonth("2029-01", -1), "2028-12");
      assert.equal(monthDays("2028-02").filter(Boolean).length, 29);
      assert.equal(monthDays("2027-02").filter(Boolean).length, 28);
      assert.equal(monthDays("2028-02")[2], "2028-02-01");
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
test("actual boundaries preserve adjacent bookings, odd minutes, shifts, breaks and cancellations", () => {
  const state = fixture();
  const intervals = dayIntervals(state, "borges", date, now);
  assert.deepEqual(
    intervals
      .filter((i) => i.kind === "occupied")
      .map((i) => [i.start, i.end, i.bookings[0].id]),
    [
      [601, 643, "a"],
      [643, 681, "b"],
    ],
  );
  assert.ok(
    intervals.some(
      (i) => i.start === 681 && i.end === 704 && i.labels.includes("Ausência"),
    ),
  );
  assert.ok(
    intervals.some(
      (i) => i.start === 781 && i.end === 809 && i.labels.includes("Pausa"),
    ),
  );
  assert.ok(
    intervals.some(
      (i) =>
        i.start === 1120 &&
        i.end === 1140 &&
        i.labels.includes("Fora da escala"),
    ),
  );
  assert.ok(
    intervals.some((i) => i.start <= 720 && i.end >= 750 && i.kind === "free"),
  );
  for (let minute = state.open; minute < state.close; minute++) {
    const interval = intervals.find(
      (i) => i.start <= minute && minute < i.end,
    )!;
    assert.equal(
      interval.kind === "free",
      available(state, "borges", date, minute, 1, ["hair"], now),
      `minute ${minute}`,
    );
  }
});
test("at exact minute and seconds only elapsed starts are unavailable, never whole future window", () => {
  const state = fixture();
  state.professionals[0].start = 540;
  for (const instant of [
    "2028-02-29T09:00:00-03:00",
    "2028-02-29T09:00:59-03:00",
  ]) {
    const result = dayIntervals(state, "borges", date, new Date(instant));
    assert.deepEqual(
      [result[0].start, result[0].end, result[0].kind],
      [540, 541, "past"],
    );
    assert.equal(result[1].kind, "free");
  }
  assert.ok(
    dayIntervals(state, "borges", "2028-02-28", now).every(
      (i) => i.kind !== "free",
    ),
  );
  assert.ok(
    dayIntervals(state, "borges", "2028-03-05", now).every(
      (i) => i.kind === "blocked",
    ),
  );
});
test("seed occupancy and reservations outside edited hours remain present; closing endpoint is exclusive", () => {
  const state = seed();
  const seedBooking = state.bookings[0];
  const result = dayIntervals(
    state,
    seedBooking.professional,
    seedBooking.date,
    new Date("2020-01-01T00:00:00Z"),
  );
  assert.ok(
    result.some(
      (i) =>
        i.kind === "occupied" &&
        i.start === seedBooking.start &&
        i.end === seedBooking.end,
    ),
  );
  assert.ok(
    dayIntervals(state, "leo", seedBooking.date).some((i) =>
      i.labels.includes("Indisponível"),
    ),
  );
  const clean = fixture();
  clean.professionals[0].end = clean.close;
  assert.equal(available(clean, "borges", date, 1130, 10, ["hair"], now), true);
  clean.open = 660;
  clean.close = 670;
  const projected = dayIntervals(clean, "borges", date, now);
  assert.equal(projected[0].start, 601);
  assert.equal(projected.at(-1)?.end, 681);
  assert.deepEqual(
    [...new Set(projected.flatMap((i) => i.bookings.map((b) => b.id)))],
    ["a", "b"],
  );
});
test("sort is chronological and ongoing booking remains upcoming until internal end", () => {
  const bookings = fixture().bookings;
  assert.deepEqual(
    [...bookings]
      .reverse()
      .sort(chronological)
      .map((b) => b.id),
    ["a", "b", "c"],
  );
  assert.ok(
    bookingInstant(bookings[0]) <
      new Date("2028-02-29T10:20:00-03:00").getTime(),
  );
  assert.ok(
    bookingInstant(bookings[0], true) >
      new Date("2028-02-29T10:20:00-03:00").getTime(),
  );
});
