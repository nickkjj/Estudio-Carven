import type { Booking, State } from "./domain";
import { businessWeekday, nextDate, overlaps, time } from "./domain.ts";

export const bookingInstant = (booking: Booking, atEnd = false) =>
  new Date(
    `${booking.date}T${time(atEnd ? booking.end : booking.start)}:00-03:00`,
  ).getTime();

export const chronological = (a: Booking, b: Booking) =>
  a.date.localeCompare(b.date) || a.start - b.start || a.id.localeCompare(b.id);

export function moveMonth(month: string, delta: number) {
  const index =
    Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1 + delta;
  return `${String(Math.floor(index / 12)).padStart(4, "0")}-${String((index % 12) + 1).padStart(2, "0")}`;
}

export function monthDays(month: string) {
  const first = `${month}-01`;
  const offset = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    businessWeekday(first),
  );
  const days: (string | null)[] = Array(offset).fill(null);
  for (let day = first; day.startsWith(month); day = nextDate(day))
    days.push(day);
  while (days.length % 7) days.push(null);
  return days;
}

export type AgendaInterval = {
  start: number;
  end: number;
  kind: "free" | "occupied" | "blocked" | "past";
  labels: string[];
  bookings: Booking[];
};

// Partition at actual boundaries, never at rounded display-grid increments.
// Bookings take precedence so that even a reservation outside a changed shift stays visible.
export function dayIntervals(
  state: State,
  pid: string,
  date: string,
  now = new Date(),
): AgendaInterval[] {
  const professional = state.professionals.find((p) => p.id === pid);
  if (!professional) return [];
  const bookings = state.bookings.filter(
    (b) => !b.cancelled && b.professional === pid && b.date === date,
  );
  const blocks = state.blocks.filter(
    (b) => b.professional === pid && b.date === date,
  );
  const start = Math.min(state.open, ...bookings.map((b) => b.start));
  const end = Math.max(state.close, ...bookings.map((b) => b.end));
  const elapsed =
    (now.getTime() - new Date(`${date}T00:00:00-03:00`).getTime()) / 60_000;
  const boundaries = [
    ...new Set([
      start,
      end,
      state.open,
      state.close,
      professional.start,
      professional.end,
      Math.floor(elapsed) + 1,
      ...[...bookings, ...blocks, ...professional.breaks].flatMap((b) => [
        b.start,
        b.end,
      ]),
    ]),
  ]
    .filter((m) => m >= start && m <= end)
    .sort((a, b) => a - b);
  const result: AgendaInterval[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const interval = { start: boundaries[i], end: boundaries[i + 1] };
    const occupied = bookings.filter((b) => overlaps(interval, b));
    const labels: string[] = [];
    if (businessWeekday(date) === "Sun")
      labels.push("Sem expediente · domingo");
    if (interval.start < state.open || interval.end > state.close)
      labels.push("Fora do expediente");
    if (interval.start < professional.start || interval.end > professional.end)
      labels.push("Fora da escala");
    if (professional.breaks.some((b) => overlaps(interval, b)))
      labels.push("Pausa");
    for (const block of blocks.filter((b) => overlaps(interval, b)))
      labels.push(
        block.id === "demo-block" ? "Indisponível" : block.reason || "Ausência",
      );
    const kind = occupied.length
      ? "occupied"
      : labels.length
        ? "blocked"
        : interval.start <= elapsed
          ? "past"
          : "free";
    const next: AgendaInterval = {
      ...interval,
      kind,
      labels,
      bookings: occupied,
    };
    const previous = result.at(-1);
    if (
      previous &&
      previous.kind === kind &&
      previous.labels.join("\n") === labels.join("\n") &&
      previous.bookings.map((b) => b.id).join() ===
        occupied.map((b) => b.id).join()
    )
      previous.end = next.end;
    else result.push(next);
  }
  return result;
}
