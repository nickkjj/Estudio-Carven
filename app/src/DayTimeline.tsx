import type { Professional, State } from "./domain";
import { revealOnView } from "./revealOnView";
import { time } from "./domain";
import { dayIntervals, type AgendaInterval } from "./calendarProjection";
import { Icon } from "./Icons";

const states = {
  free: { title: "Disponível", icon: "available" },
  occupied: { title: "Reservado", icon: "calendar" },
  blocked: { title: "Indisponível", icon: "lock" },
  past: { title: "Horário passado", icon: "clock" },
} as const;

type Group = { interval: AgendaInterval; names: string[] };

// A shared axis splits the day wherever any visible professional changes state.
function timeline(state: State, team: Professional[], date: string, now: Date) {
  const schedules = team.map((person) => ({
    person,
    intervals: dayIntervals(state, person.id, date, now),
  }));
  const boundaries = [
    ...new Set(
      schedules.flatMap(({ intervals }) =>
        intervals.flatMap(({ start, end }) => [start, end]),
      ),
    ),
  ].sort((a, b) => a - b);
  return boundaries.slice(0, -1).map((start, index) => {
    const groups = new Map<string, Group>();
    for (const { person, intervals } of schedules) {
      const interval = intervals.find(
        (item) => item.start <= start && start < item.end,
      ) ?? {
        start,
        end: boundaries[index + 1],
        kind: "blocked" as const,
        labels: ["Fora do expediente"],
        bookings: [],
      };
      const key = JSON.stringify([
        interval.kind,
        interval.labels,
        interval.bookings.map((b) => b.id),
      ]);
      const group = groups.get(key);
      if (group) group.names.push(person.name);
      else groups.set(key, { interval, names: [person.name] });
    }
    const priority = { occupied: 0, free: 1, blocked: 2, past: 3 };
    return {
      start,
      end: boundaries[index + 1],
      groups: [...groups.values()].sort(
        (a, b) => priority[a.interval.kind] - priority[b.interval.kind],
      ),
    };
  });
}

export function DayTimeline({
  state,
  team,
  date,
  now,
  onBooking,
}: {
  state: State;
  team: Professional[];
  date: string;
  now: Date;
  onBooking: (id: string, trigger: HTMLButtonElement) => void;
}) {
  const minute =
    (now.getTime() - new Date(date + "T00:00:00-03:00").getTime()) / 60000;
  return (
    <ol className="day-timeline" aria-label="Linha do tempo do dia">
      {timeline(state, team, date, now).map(({ start, end, groups }) => (
        <li className="time-band" key={start} ref={revealOnView}>
          <div
            className="time-band-range"
            aria-label={`Das ${time(start)} às ${time(end)}`}
          >
            <strong>{time(start)}</strong>
            <span>até {time(end)}</span>
            {start <= minute && minute < end && (
              <small className="now-label">Agora</small>
            )}
          </div>
          <div className="time-band-people">
            {groups.map(({ names, interval }) => {
              const status = states[interval.kind];
              return (
                <div
                  key={names[0]}
                  className={`timeline-entry interval-${interval.kind}`}
                >
                  <span className="timeline-status">
                    <Icon name={status.icon} />
                    {interval.kind === "past" && start <= minute && minute < end
                      ? "Sem reserva"
                      : status.title}
                  </span>
                  <div className="timeline-assignment">
                    <strong>{names.join(" · ")}</strong>
                    {interval.labels
                      .filter((label) => label !== status.title)
                      .map((label, i) => (
                        <small key={i}>{label}</small>
                      ))}
                    {interval.bookings
                      .filter((b) => !b.demo)
                      .map((b) => (
                        <button
                          className="interval-booking"
                          key={b.id}
                          aria-label={`Ver reserva de ${b.customer}, ${time(b.start)}, ${names[0]}`}
                          onClick={(event) =>
                            onBooking(b.id, event.currentTarget)
                          }
                        >
                          {b.customer} ·{" "}
                          {b.services.map((s) => s.name).join(" + ")}{" "}
                          <Icon name="arrow" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </li>
      ))}
    </ol>
  );
}
