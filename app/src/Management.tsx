import { useState } from "react";
import type { State } from "./domain";
import { minutes, time, today } from "./domain";
import { update, cancel } from "./repository";
import { BookingList } from "./App";
export function Management({
  state,
  change,
}: {
  state: State;
  change: (fn: () => State) => boolean;
}) {
  const [tab, setTab] = useState("agenda");
  const [pid, setPid] = useState(state.professionals[0].id);
  const [date, setDate] = useState(today());
  const [start, setStart] = useState("12:00");
  const [end, setEnd] = useState("13:00");
  const [reason, setReason] = useState("Ausência demonstrativa");
  const [message, setMessage] = useState("");
  const [agendaProfessional, setAgendaProfessional] = useState("");
  const [agendaDate, setAgendaDate] = useState("");
  const appointments = state.bookings
    .filter(
      (b) =>
        (!agendaProfessional || b.professional === agendaProfessional) &&
        (!agendaDate || b.date === agendaDate),
    )
    .sort((a, b) => b.date.localeCompare(a.date) || b.start - a.start);
  return (
    <section className="content management">
      <p className="eyebrow">GESTÃO · DEMONSTRAÇÃO LOCAL</p>
      <div className="section-head">
        <h1>Painel do estúdio</h1>
        <a href="#agendar" className="button">
          Novo agendamento ↗
        </a>
      </div>
      <p className="muted">
        Agenda e escalas ilustrativas. Alterações ficam salvas neste navegador.
      </p>
      <div className="tabs">
        {[
          ["agenda", "Agenda"],
          ["ausencias", "Ausências"],
          ["equipe", "Habilidades e escalas"],
          ["catalogo", "Serviços e expediente"],
          ["contatos", "Contatos futuros"],
        ].map(([id, label]) => (
          <button
            key={id}
            aria-pressed={tab === id}
            className={tab === id ? "selected" : ""}
            onClick={() => {
              setTab(id);
              setMessage("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p role="status">{message}</p>
      {tab === "agenda" && (
        <>
          <div className="agenda-filters">
            <label className="field">
              Data
              <input
                type="date"
                value={agendaDate}
                onChange={(e) => setAgendaDate(e.target.value)}
              />
            </label>
            <label className="field">
              Profissional
              <select
                value={agendaProfessional}
                onChange={(e) => setAgendaProfessional(e.target.value)}
              >
                <option value="">Toda a equipe</option>
                {state.professionals.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="secondary"
              onClick={() => {
                setAgendaProfessional("");
                setAgendaDate("");
              }}
            >
              Limpar filtros
            </button>
          </div>
          <h2>
            Agendamentos <span>({appointments.length})</span>
          </h2>
          {!appointments.length ? (
            <p className="muted">Nenhum agendamento para estes filtros.</p>
          ) : (
            <BookingList
              bookings={appointments}
              state={state}
              onCancel={(id) => change(() => cancel(id))}
            />
          )}
        </>
      )}
      {tab === "ausencias" && (
        <>
          <h2>Bloquear um intervalo</h2>
          <form
            className="admin-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (minutes(end) <= minutes(start)) {
                setMessage("O fim deve ser depois do início.");
                return;
              }
              if (
                change(() =>
                  update((s) => ({
                    ...s,
                    blocks: [
                      ...s.blocks,
                      {
                        id: crypto.randomUUID(),
                        professional: pid,
                        date,
                        start: minutes(start),
                        end: minutes(end),
                        reason,
                      },
                    ],
                  })),
                )
              )
                setMessage(
                  "Ausência demonstrativa salva. Reservas existentes permanecem visíveis; revise a agenda.",
                );
            }}
          >
            <label className="field">
              Profissional
              <select
                aria-label="Profissional"
                value={pid}
                onChange={(e) => setPid(e.target.value)}
              >
                {state.professionals.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Data
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <div className="form-row">
              <label className="field">
                Início
                <input
                  required
                  type="time"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </label>
              <label className="field">
                Fim
                <input
                  required
                  type="time"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              Motivo
              <input
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button className="button">Salvar ausência local</button>
          </form>
          <div className="block-list">
            {state.blocks.map((b) => (
              <article key={b.id}>
                <strong>
                  {
                    state.professionals.find((p) => p.id === b.professional)
                      ?.name
                  }
                </strong>
                <p>
                  {b.date} · {time(b.start)}—{time(b.end)} · {b.reason}
                </p>
                <button
                  onClick={() =>
                    change(() =>
                      update((s) => ({
                        ...s,
                        blocks: s.blocks.filter((x) => x.id !== b.id),
                      })),
                    )
                  }
                >
                  Remover ausência
                </button>
              </article>
            ))}
          </div>
        </>
      )}
      {tab === "equipe" && (
        <>
          <h2>Habilidades e escalas ilustrativas</h2>
          <p className="muted">
            Não representam habilitações reais. Pausa opcional única por dia,
            recorrente de segunda a sábado. Reservas já existentes não são
            alteradas.
          </p>
          <div className="admin-grid">
            {state.professionals.map((p) => (
              <form
                className="admin-card"
                key={p.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget),
                    from = minutes(String(data.get("start"))),
                    to = minutes(String(data.get("end"))),
                    bs = String(data.get("breakStart")),
                    be = String(data.get("breakEnd"));
                  if (
                    to <= from ||
                    ((bs || be) &&
                      (!bs ||
                        !be ||
                        minutes(be) <= minutes(bs) ||
                        minutes(bs) < from ||
                        minutes(be) > to))
                  ) {
                    setMessage(
                      "Revise a escala e a pausa: os intervalos precisam ter fim após início e a pausa deve caber na escala.",
                    );
                    return;
                  }
                  const skills = data.getAll("skill").map(String);
                  const saved = change(() =>
                    update((s) => ({
                      ...s,
                      professionals: s.professionals.map((x) =>
                        x.id === p.id
                          ? {
                              ...x,
                              skills,
                              start: from,
                              end: to,
                              breaks:
                                bs && be
                                  ? [{ start: minutes(bs), end: minutes(be) }]
                                  : [],
                            }
                          : x,
                      ),
                    })),
                  );
                  setMessage(
                    saved
                      ? "Habilidades e escala demonstrativas atualizadas."
                      : "Não foi possível salvar as habilidades e escala.",
                  );
                }}
              >
                <h3>{p.name}</h3>
                <div className="skill-checks">
                  {state.services.map((s) => (
                    <label key={s.id}>
                      <input
                        type="checkbox"
                        name="skill"
                        value={s.id}
                        defaultChecked={p.skills.includes(s.id)}
                      />
                      {s.name}
                    </label>
                  ))}
                </div>
                <div className="form-row">
                  <label className="field">
                    Início
                    <input
                      name="start"
                      required
                      type="time"
                      defaultValue={time(p.start)}
                    />
                  </label>
                  <label className="field">
                    Fim
                    <input
                      name="end"
                      required
                      type="time"
                      defaultValue={time(p.end)}
                    />
                  </label>
                </div>
                <div className="form-row">
                  <label className="field">
                    Pausa de
                    <input
                      name="breakStart"
                      type="time"
                      defaultValue={p.breaks[0] ? time(p.breaks[0].start) : ""}
                    />
                  </label>
                  <label className="field">
                    Pausa até
                    <input
                      name="breakEnd"
                      type="time"
                      defaultValue={p.breaks[0] ? time(p.breaks[0].end) : ""}
                    />
                  </label>
                </div>
                <button>Salvar {p.name}</button>
              </form>
            ))}
          </div>
        </>
      )}
      {tab === "catalogo" && (
        <>
          <h2>Valores, durações e expediente da demo</h2>
          <p className="muted">
            Não substitui a validação comercial. Relação confirmada: Cabelo
            inclui Pezinho. Outras inclusões podem ser exercitadas abaixo; não
            são regras comerciais aprovadas. Evite relações circulares.
          </p>
          <form
            className="admin-card"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget),
                open = minutes(String(data.get("open"))),
                close = minutes(String(data.get("close")));
              if (close <= open) {
                setMessage("Fechamento precisa ser após abertura.");
                return;
              }
              if (change(() => update((s) => ({ ...s, open, close }))))
                setMessage(
                  "Expediente demonstrativo salvo. Domingo continua indisponível.",
                );
            }}
          >
            <div className="form-row">
              <label className="field">
                Abertura
                <input
                  required
                  type="time"
                  name="open"
                  defaultValue={time(state.open)}
                />
              </label>
              <label className="field">
                Fechamento
                <input
                  required
                  type="time"
                  name="close"
                  defaultValue={time(state.close)}
                />
              </label>
            </div>
            <button>Salvar expediente</button>
          </form>
          <div className="admin-grid">
            {state.services.map((s) => (
              <form
                className="admin-card"
                key={s.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget),
                    cents = Math.round(Number(data.get("price")) * 100),
                    duration = Number(data.get("duration"));
                  const includes = [
                    ...new Set([
                      ...(s.id === "hair" ? ["edge"] : []),
                      ...data.getAll("include").map(String),
                    ]),
                  ];
                  const hasCycle = (
                    id: string,
                    visited = new Set<string>(),
                  ): boolean => {
                    if (id === s.id) return true;
                    if (visited.has(id)) return false;
                    visited.add(id);
                    return (
                      state.services.find((x) => x.id === id)?.includes || []
                    ).some((child) => hasCycle(child, visited));
                  };
                  if (includes.some((id) => hasCycle(id))) {
                    setMessage(
                      "Inclusão circular não permitida. Revise as relações.",
                    );
                    return;
                  }
                  if (
                    change(() =>
                      update((st) => ({
                        ...st,
                        services: st.services.map((x) =>
                          x.id === s.id
                            ? { ...x, cents, minutes: duration, includes }
                            : x,
                        ),
                      })),
                    )
                  )
                    setMessage(
                      "Serviço atualizado. Reservas anteriores preservam valores e durações originais.",
                    );
                }}
              >
                <h3>{s.name}</h3>
                {s.note && <p className="estimate">{s.note}</p>}
                <div className="form-row">
                  <label className="field">
                    Preço (R$)
                    <input
                      name="price"
                      type="number"
                      min="0"
                      max="9999"
                      step="0.01"
                      required
                      defaultValue={s.cents / 100}
                    />
                  </label>
                  <label className="field">
                    Duração (min)
                    <input
                      name="duration"
                      type="number"
                      min="10"
                      max="600"
                      step="10"
                      required
                      defaultValue={s.minutes}
                    />
                  </label>
                </div>
                <details>
                  <summary>Serviços incluídos</summary>
                  {state.services
                    .filter((x) => x.id !== s.id)
                    .map((x) => (
                      <label className="skill-checks" key={x.id}>
                        <input
                          type="checkbox"
                          name="include"
                          value={x.id}
                          defaultChecked={s.includes.includes(x.id)}
                          disabled={s.id === "hair" && x.id === "edge"}
                        />
                        {x.name}
                        {s.id === "hair" && x.id === "edge"
                          ? " (confirmado)"
                          : ""}
                      </label>
                    ))}
                </details>
                <button>Salvar {s.name}</button>
              </form>
            ))}
          </div>
        </>
      )}
      {tab === "contatos" && (
        <>
          <h2>Atendimento futuro</h2>
          <p className="muted">
            Campos preparados para a próxima etapa. Nenhuma integração ou envio
            é executado. Canal confirmado: Instagram @estudiocarven.
          </p>
          <form
            className="admin-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              if (
                change(() =>
                  update((s) => ({
                    ...s,
                    contactPhone: String(d.get("phone")),
                    contactEmail: String(d.get("email")),
                  })),
                )
              )
                setMessage("Configuração local salva. Sem envios reais.");
            }}
          >
            <label className="field">
              Telefone de atendimento
              <input
                name="phone"
                type="tel"
                defaultValue={state.contactPhone}
              />
            </label>
            <label className="field">
              E-mail de atendimento
              <input
                name="email"
                type="email"
                defaultValue={state.contactEmail}
              />
            </label>
            <button className="button">Salvar contatos da demo</button>
          </form>
        </>
      )}
    </section>
  );
}
