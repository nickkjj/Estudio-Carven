import { revealOnView } from "./revealOnView";
import { Icon } from "./Icons";
import { useState } from "react";
import type { Booking, State } from "./domain";
import { money, prettyDate, time } from "./domain";
export function BookingList({
  bookings,
  state,
  onCancel,
  showTiming = false,
}: {
  bookings: Booking[];
  state: State;
  onCancel: (id: string) => boolean;
  showTiming?: boolean;
}) {
  const [confirm, setConfirm] = useState("");
  return (
    <div className="booking-list">
      {!bookings.length && (
        <div className="empty" ref={revealOnView}>
          <h2>Sua agenda está livre.</h2>
          <p>Escolha os serviços e reserve seu horário.</p>
          <a className="button" href="#agendar">
            Agendar horário <Icon name="arrow" />
          </a>
        </div>
      )}
      {bookings.map((b) => (
        <article className="reservation" key={b.id} ref={revealOnView}>
          <div className="reservation-top">
            <p className="eyebrow">{b.cancelled ? "CANCELADO" : "AGENDADO"}</p>
            <span>
              {money(b.cents)}
              {showTiming && ` · ${b.end - b.start} min`}
            </span>
          </div>
          <h2>
            {prettyDate(b.date)} · {time(b.start)}
            {showTiming && `—${time(b.end)}`}
          </h2>
          <p>
            {state.professionals.find((p) => p.id === b.professional)?.name} ·{" "}
            {b.customer}
          </p>
          <p>
            <strong>{b.services.map((s) => s.name).join(" + ")}</strong>
          </p>
          {b.services.some((s) => s.includes.includes("edge")) && (
            <small>Acabamento (Pezinho) incluído no corte.</small>
          )}
          <details>
            <summary>Ver detalhes do agendamento</summary>
            <ul>
              {b.services.map((s) => (
                <li key={s.id}>
                  {s.name} · {money(s.cents)}
                  {showTiming && ` · ${s.minutes} min`}
                </li>
              ))}
            </ul>
          </details>
          {!b.cancelled &&
            (confirm === b.id ? (
              <div className="actions">
                <p>Cancelar este agendamento?</p>
                <button
                  onClick={() => {
                    if (onCancel(b.id)) setConfirm("");
                  }}
                >
                  Sim, cancelar reserva
                </button>
                <button onClick={() => setConfirm("")}>Manter reserva</button>
              </div>
            ) : (
              <button className="secondary" onClick={() => setConfirm(b.id)}>
                Cancelar reserva
              </button>
            ))}
        </article>
      ))}
    </div>
  );
}
