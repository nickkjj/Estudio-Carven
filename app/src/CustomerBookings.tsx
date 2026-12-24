import { revealOnView } from "./revealOnView";
import { Icon } from "./Icons";
import { useState } from "react";
import type { State } from "./domain";
import { bookingInstant, chronological } from "./calendarProjection";
import { BookingList } from "./Bookings";
import { cancel } from "./repository";
import { useAgendaClock } from "./useAgendaClock";

const views = [
  ["upcoming", "Próximos", "Você não tem próximos agendamentos."],
  ["previous", "Anteriores", "Você ainda não tem agendamentos anteriores."],
  ["cancelled", "Cancelados", "Você não tem agendamentos cancelados."],
] as const;

export function CustomerBookings({
  state,
  change,
}: {
  state: State;
  change: (fn: () => State) => boolean;
}) {
  const [view, setView] = useState("upcoming");
  const [message, setMessage] = useState("");
  const now = useAgendaClock();
  const records = state.bookings.filter((b) => !b.demo);
  const forView = (filter: string) =>
    records.filter((b) =>
      filter === "cancelled"
        ? b.cancelled
        : !b.cancelled &&
          (filter === "upcoming"
            ? bookingInstant(b, true) > now.getTime()
            : bookingInstant(b, true) <= now.getTime()),
    );
  const bookings = forView(view).sort(chronological);
  if (view !== "upcoming") bookings.reverse();
  return (
    <>
      <div
        className="tabs customer-tabs"
        ref={revealOnView}
        aria-label="Filtrar meus agendamentos"
      >
        {views.map(([id, label]) => (
          <button
            key={id}
            aria-pressed={view === id}
            className={view === id ? "selected" : ""}
            onClick={() => setView(id)}
          >
            {label} <span>({forView(id).length})</span>
          </button>
        ))}
      </div>
      <p role="status" className="agenda-feedback">
        {message}
      </p>
      {bookings.length ? (
        <BookingList
          bookings={bookings}
          state={state}
          onCancel={(id) => {
            setMessage("");
            if (!change(() => cancel(id))) return false;
            setMessage(
              "Reserva cancelada. Consulte o agendamento em Cancelados.",
            );
            return true;
          }}
        />
      ) : (
        <div className="empty" ref={revealOnView}>
          <h2>{views.find(([id]) => id === view)?.[2]}</h2>
          {view === "upcoming" && (
            <a className="button" href="#agendar">
              Agendar horário <Icon name="arrow" />
            </a>
          )}
        </div>
      )}
    </>
  );
}
