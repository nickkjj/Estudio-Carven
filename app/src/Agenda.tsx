import { Dropdown } from "./Dropdown";
import { useMediaQuery } from "./useMediaQuery";
import { revealOnView } from "./revealOnView";
import { Portrait } from "./Portrait";
import { Icon } from "./Icons";
import { useEffect, useRef, useState } from "react";
import type { State } from "./domain";
import { money, nextDate, prettyDate, time, today } from "./domain";
import { chronological, monthDays, moveMonth } from "./calendarProjection";
import { DayTimeline } from "./DayTimeline";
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
  const previousTrigger = useRef<HTMLButtonElement | null>(null);
  const calendarToggle = useRef<HTMLButtonElement>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const compactCalendar = useMediaQuery("(max-width: 800px)");
  const openBooking = (id: string, trigger: HTMLButtonElement) => {
    previousTrigger.current = trigger;
    setSelected(id);
    detail.current?.focus();
  };
  const now = useAgendaClock();
  const chooseDate = (key: string) => {
    if (!key) return;
    setDate(key);
    setMonth(key.slice(0, 7));
    setMode("day");
    if (calendarOpen && compactCalendar) {
      setCalendarOpen(false);
      calendarToggle.current?.focus();
    }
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
  const dayCount = active.filter((b) => b.date === date).length;
  return (
    <div className="agenda-workspace">
      <aside className="agenda-sidebar">
        <button
          ref={calendarToggle}
          className="calendar-toggle"
          aria-expanded={calendarOpen}
          aria-controls="agenda-calendar"
          onClick={() => setCalendarOpen(!calendarOpen)}
        >
          <Icon name="calendar" /> Calendário <Icon name="chevron" />
        </button>
        <div
          id="agenda-calendar"
          className={`calendar-disclosure ${calendarOpen ? "is-open" : ""}`}
          inert={compactCalendar && !calendarOpen}
          aria-hidden={compactCalendar && !calendarOpen}
          onKeyDown={(event) => {
            if (event.key === "Escape" && compactCalendar && calendarOpen) {
              event.stopPropagation();
              setCalendarOpen(false);
              calendarToggle.current?.focus();
            }
          }}
        >
          <div className="calendar-clip">
            <div
              className="calendar-card"
              ref={compactCalendar ? undefined : revealOnView}
            >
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
                <span className="calendar-dot" /> Dias com reservas
              </p>
              <label className="field">
                Data selecionada
                <input
                  type="date"
                  value={date}
                  onChange={(e) => chooseDate(e.target.value)}
                />
              </label>
            </div>
          </div>
        </div>
      </aside>
      <div className="agenda-main">
        <div className="agenda-toolbar">
          <div
            className="agenda-view"
            ref={revealOnView}
            role="group"
            aria-label="Visualização da agenda"
          >
            <button
              aria-pressed={mode === "day"}
              onClick={() => setMode("day")}
            >
              <Icon name="clock" /> Linha do tempo
            </button>
            <button
              aria-pressed={mode === "all"}
              onClick={() => setMode("all")}
            >
              <Icon name="list" /> Todas as reservas
            </button>
          </div>
          <div className="field">
            <label htmlFor="agenda-professional">Profissional</label>
            <Dropdown
              id="agenda-professional"
              label="Profissional"
              value={pid}
              onChange={setPid}
              options={[
                { value: "", label: "Toda a equipe" },
                ...state.professionals.map((p) => ({
                  value: p.id,
                  label: p.name,
                })),
              ]}
            />
          </div>
        </div>
        <p role="status" className="agenda-feedback">
          {message}
        </p>
        {mode === "day" && (
          <section
            className="timeline-panel"
            aria-label="Disponibilidade por horário"
          >
            <div className="agenda-day-heading" ref={revealOnView}>
              <div className="timeline-identity">
                {pid && professionals[0] && (
                  <Portrait person={professionals[0]} />
                )}
                <div>
                  <p className="agenda-date">{prettyDate(date)}</p>
                  <h2>{pid ? professionals[0]?.name : "Agenda da equipe"}</h2>
                  <p className="agenda-count">
                    {dayCount} {dayCount === 1 ? "reserva" : "reservas"} no dia
                  </p>
                </div>
              </div>
              <div className="day-actions">
                <div
                  className="day-pager"
                  role="group"
                  aria-label="Navegar entre dias"
                >
                  <button
                    aria-label="Dia anterior"
                    onClick={() => chooseDate(nextDate(date, -1))}
                  >
                    <Icon name="left" />
                  </button>
                  <button
                    aria-label="Próximo dia"
                    onClick={() => chooseDate(nextDate(date))}
                  >
                    <Icon name="arrow" />
                  </button>
                </div>
                <button
                  className="day-today"
                  onClick={() => chooseDate(today())}
                >
                  Ver horários hoje
                </button>
              </div>
            </div>
            <DayTimeline
              state={state}
              team={professionals}
              date={date}
              now={now}
              onBooking={openBooking}
            />
          </section>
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
                  if (previousTrigger.current?.isConnected)
                    previousTrigger.current.focus();
                  else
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
            <div ref={revealOnView}>
              <h2>
                {mode === "all" ? "Todas as reservas" : "Reservas do dia"}{" "}
                <span>({records.length})</span>
              </h2>
            </div>
            <div className="field">
              <label htmlFor="agenda-status">Status da reserva</label>
              <Dropdown
                id="agenda-status"
                label="Status da reserva"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "all", label: "Qualquer status" },
                  { value: "active", label: "Reservadas" },
                  { value: "cancelled", label: "Canceladas" },
                ]}
              />
            </div>
          </div>
          {!records.length ? (
            <p className="agenda-empty" ref={revealOnView}>
              {mode === "day"
                ? "Nenhuma reserva neste dia para a seleção atual."
                : "Nenhuma reserva para a seleção atual."}
            </p>
          ) : (
            <div className="agenda-list">
              {records.map((b) => (
                <button
                  key={b.id}
                  className="agenda-row"
                  ref={revealOnView}
                  aria-label={`Ver reserva de ${b.customer}, ${prettyDate(b.date)}, ${time(b.start)}`}
                  onClick={(event) => openBooking(b.id, event.currentTarget)}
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
                      {b.cancelled ? "Cancelada" : "Reservada"}{" "}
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
