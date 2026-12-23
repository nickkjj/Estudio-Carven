import { Icon } from "./Icons";
import { useEffect, useRef, useState } from "react";
import type { State } from "./domain";
import { money, prettyDate, time, today } from "./domain";
import {
  chronological,
  dayIntervals,
  monthDays,
  moveMonth,
} from "./calendarProjection";
import { BookingList } from "./Bookings";
import { cancel } from "./repository";
import { useAgendaClock } from "./useAgendaClock";

export function Agenda({
  state,
  change,
}: {
  state: State;
  change: (fn: () => State) => boolean;
}) {
  const [date, setDate] = useState(today());
  const [month, setMonth] = useState(date.slice(0, 7));
  const [mode, setMode] = useState("day");
  const [pid, setPid] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState("");
  const [message, setMessage] = useState("");
  const detail = useRef<HTMLDivElement>(null);
  const now = useAgendaClock();
  const chooseDate = (key: string) => {
    if (!key) return;
    setDate(key);
    setMonth(key.slice(0, 7));
    setMode("day");
  };
  const professionals = state.professionals.filter((p) => !pid || p.id === pid);
  const active = state.bookings.filter(
    (b) => !b.demo && !b.cancelled && (!pid || b.professional === pid),
  );
  const records = state.bookings
    .filter(
      (b) =>
        !b.demo &&
        (!pid || b.professional === pid) &&
        (mode === "all" || b.date === date) &&
        (status === "all" ||
          (status === "cancelled" ? b.cancelled : !b.cancelled)),
    )
    .sort(chronological);
  const booking = state.bookings.find((b) => b.id === selected && !b.demo);
  useEffect(() => {
    if (selected) detail.current?.focus();
  }, [selected]);
  useEffect(() => {
    setSelected("");
  }, [date, pid, status, mode]);
  const onCancel = (id: string) => {
    setMessage("");
    if (!change(() => cancel(id))) return false;
    setMessage("Reserva cancelada. A agenda foi atualizada.");
    return true;
  };
  const monthLabel = prettyDate(`${month}-01`).replace(/^.*?,?\s*1 de /, "");
  return (
    <div className="agenda-workspace">
      <aside className="agenda-sidebar">
        <div className="calendar-card">
          <div className="calendar-heading">
            <h2 aria-live="polite">{monthLabel}</h2>
            <div>
              <button
                aria-label="Mês anterior"
                onClick={() => setMonth(moveMonth(month, -1))}
              >
                <Icon name="left" />
              </button>
              <button
                aria-label="Próximo mês"
                onClick={() => setMonth(moveMonth(month, 1))}
              >
                <Icon name="arrow" />
              </button>
            </div>
          </div>
          <button
            className="calendar-today secondary"
            onClick={() => chooseDate(today())}
          >
            Hoje
          </button>
          <div className="calendar-weekdays" aria-hidden="true">
            {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div className="calendar-days" aria-label="Dias do mês">
            {monthDays(month).map((key, i) => {
              if (!key) return <span key={`empty-${i}`} />;
              const count = active.filter((b) => b.date === key).length;
              return (
                <button
                  key={key}
                  aria-label={`${prettyDate(key)}${count ? `, ${count} agendamento${count > 1 ? "s" : ""} ativo${count > 1 ? "s" : ""}` : ""}`}
                  aria-pressed={date === key}
                  aria-current={key === today() ? "date" : undefined}
                  className={date === key ? "selected" : ""}
                  onClick={() => chooseDate(key)}
                >
                  {Number(key.slice(-2))}
                  <span
                    className={count ? "calendar-dot" : ""}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <p className="calendar-note">
            <span className="calendar-dot" /> Dias com agendamentos ativos
          </p>
        </div>
        <div className="agenda-controls">
          <label className="field">
            Data selecionada
            <input
              type="date"
              value={date}
              onChange={(e) => chooseDate(e.target.value)}
            />
          </label>
          <div className="field">
            <label htmlFor="agenda-professional">Profissional</label>
            <select
              id="agenda-professional"
              value={pid}
              onChange={(e) => setPid(e.target.value)}
            >
              <option value="">Toda a equipe</option>
              {state.professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="agenda-status">Status da lista</label>
            <select
              id="agenda-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">Todos os status</option>
              <option value="active">Ativos</option>
              <option value="cancelled">Cancelados</option>
            </select>
          </div>
          <button
            className="secondary"
            onClick={() => {
              setPid("");
              setStatus("all");
            }}
          >
            Limpar filtros
          </button>
        </div>
      </aside>
      <div className="agenda-main">
        <div className="agenda-view tabs" aria-label="Visualização da agenda">
          <button
            aria-pressed={mode === "day"}
            className={mode === "day" ? "selected" : ""}
            onClick={() => setMode("day")}
          >
            Dia
          </button>
          <button
            aria-pressed={mode === "all"}
            className={mode === "all" ? "selected" : ""}
            onClick={() => setMode("all")}
          >
            Todos os agendamentos
          </button>
        </div>
        <p role="status" className="agenda-feedback">
          {message}
        </p>
        {mode === "day" && (
          <>
            <div className="agenda-day-heading">
              <p className="eyebrow">AGENDA DO DIA</p>
              <h2>{prettyDate(date)}</h2>
              <p className="muted">
                {active.filter((b) => b.date === date).length} agendamentos
                ativos · expediente {time(state.open)}–{time(state.close)}
              </p>
            </div>
            <p className="agenda-hint">
              As janelas livres dependem dos serviços escolhidos para receber
              uma nova reserva.
            </p>
            <div className="day-grid">
              {professionals.map((p) => (
                <section
                  className="professional-day"
                  key={p.id}
                  aria-label={`Agenda de ${p.name}`}
                >
                  <div className="professional-day-heading">
                    <h3>{p.name}</h3>
                    <small>
                      Escala {time(p.start)}–{time(p.end)}
                    </small>
                  </div>
                  <ol className="agenda-intervals">
                    {dayIntervals(state, p.id, date, now).map((interval) => (
                      <li
                        key={interval.start}
                        className={`agenda-interval interval-${interval.kind}`}
                      >
                        <span className="interval-time">
                          {time(interval.start)}–{time(interval.end)}
                        </span>
                        <div>
                          <strong>
                            {
                              {
                                free: "Livre",
                                occupied: "Ocupado",
                                blocked: "Bloqueado",
                                past: "Encerrado",
                              }[interval.kind]
                            }
                          </strong>
                          {interval.labels.map((label, i) => (
                            <small key={i}>{label}</small>
                          ))}
                          {interval.bookings
                            .filter((b) => !b.demo)
                            .map((b) => (
                              <button
                                className="interval-booking"
                                key={b.id}
                                onClick={() => setSelected(b.id)}
                                aria-label={`Ver reserva de ${b.customer}, ${time(b.start)}, ${p.name}`}
                              >
                                {b.customer} <Icon name="arrow" />
                              </button>
                            ))}
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          </>
        )}
        {booking && (
          <div
            ref={detail}
            tabIndex={-1}
            className="agenda-detail"
            aria-label="Detalhes da reserva"
          >
            <div className="section-head">
              <h2>Detalhes da reserva</h2>
              <button
                onClick={() => {
                  setSelected("");
                  document
                    .querySelector<HTMLButtonElement>(".agenda-view button")
                    ?.focus();
                }}
              >
                Fechar detalhes
              </button>
            </div>
            <BookingList
              bookings={[booking]}
              state={state}
              showTiming
              onCancel={onCancel}
            />
          </div>
        )}
        <div className="agenda-records">
          <div className="section-head">
            <div>
              <p className="eyebrow">
                {mode === "all" ? "HISTÓRICO COMPLETO" : "RESERVAS DO DIA"}
              </p>
              <h2>
                Agendamentos <span>({records.length})</span>
              </h2>
            </div>
          </div>
          <p className="muted">
            {mode === "all" ? "Todas as datas" : prettyDate(date)} ·{" "}
            {pid ? professionals[0]?.name : "Toda a equipe"} ·{" "}
            {status === "all"
              ? "Todos os status"
              : status === "active"
                ? "Ativos"
                : "Cancelados"}
            . Ordem: mais antigos primeiro.
          </p>
          {!records.length ? (
            <p className="agenda-empty">
              Nenhum agendamento para estes filtros.
            </p>
          ) : (
            <div className="agenda-list">
              {records.map((b) => (
                <button
                  key={b.id}
                  className="agenda-row"
                  aria-label={`Ver reserva de ${b.customer}, ${prettyDate(b.date)}, ${time(b.start)}`}
                  onClick={() => setSelected(b.id)}
                >
                  <span>
                    <strong>{prettyDate(b.date)}</strong>
                    <small>
                      {time(b.start)}–{time(b.end)}
                    </small>
                  </span>
                  <span>
                    <strong>{b.customer}</strong>
                    <small>
                      {
                        state.professionals.find((p) => p.id === b.professional)
                          ?.name
                      }{" "}
                      · {b.services.map((s) => s.name).join(" + ")}
                    </small>
                  </span>
                  <span>
                    <strong>{money(b.cents)}</strong>
                    <small>
                      {b.cancelled ? "Cancelado" : "Agendado"}{" "}
                      <Icon name="arrow" />
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
