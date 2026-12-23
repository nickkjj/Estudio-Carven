import { useEffect, useState } from "react";
import type { State, Service, Booking, CustomerErrors } from "./domain";
import {
  money,
  time,
  minutes,
  today,
  nextDate,
  prettyDate,
  normalize,
  qualified,
  slots,
  seed,
  validateCustomer,
} from "./domain";
import { load, save, update, reserve, cancel } from "./repository";
import { Hero, Catalog, Icon, Options, Visual, instagram, map } from "./Studio";
import { Management } from "./Management";

export function App() {
  const [error, setError] = useState("");
  const [state, setState] = useState<State>(() => {
    try {
      return load();
    } catch (e) {
      return seed();
    }
  });
  const [page, setPage] = useState(location.hash.slice(1) || "inicio");
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem("carven-theme") || "dark";
    } catch {
      return "dark";
    }
  });
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && menu) {
        setMenu(false);
        document.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [menu]);
  const [ids, setIds] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const quote = normalize(ids, state.services);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("carven-theme", theme);
    } catch {}
  }, [theme]);
  useEffect(() => {
    try {
      setState(load());
    } catch (e) {
      setError((e as Error).message);
    }
    const listener = () => {
      setPage(location.hash.slice(1) || "inicio");
      setMenu(false);
      window.scrollTo(0, 0);
    };
    const storage = () => {
      try {
        setState(load());
      } catch (e) {
        setError((e as Error).message);
      }
    };
    window.addEventListener("hashchange", listener);
    window.addEventListener("storage", storage);
    return () => {
      window.removeEventListener("hashchange", listener);
      window.removeEventListener("storage", storage);
    };
  }, []);
  const change = (fn: () => State) => {
    try {
      setState(fn());
      setError("");
      return true;
    } catch (e) {
      setError((e as Error).message);
      try {
        setState(load());
      } catch {
        /* Preserve the last readable view. */
      }
      return false;
    }
  };
  const toggle = (s: Service) => {
    if (quote.included.includes(s.id)) {
      setNotice(`${s.name} já está incluído no serviço selecionado.`);
      return;
    }
    const next = ids.includes(s.id)
      ? ids.filter((id) => id !== s.id)
      : [...ids, s.id];
    const result = normalize(next, state.services);
    setIds(result.services.map((x) => x.id));
    setNotice(result.notices.join(" "));
  };
  return (
    <>
      <a
        className="skip"
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("conteudo")?.focus();
        }}
      >
        Pular para conteúdo
      </a>
      <header>
        <a className="brand" href="#inicio" aria-label="Estúdio Carven início">
          <img src="/logo.jpg" alt="Símbolo original do Estúdio Carven" />
          <span>
            ESTÚDIO<strong>CARVEN</strong>
          </span>
        </a>
        <button
          className="menu-toggle"
          aria-expanded={menu}
          aria-controls="main-nav"
          onClick={() => setMenu(!menu)}
        >
          Menu {menu ? "−" : "+"}
        </button>
        <nav
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setMenu(false);
          }}
          id="main-nav"
          className={menu ? "open" : ""}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setMenu(false);
              document
                .querySelector<HTMLButtonElement>(".menu-toggle")
                ?.focus();
            }
          }}
        >
          <a href="#inicio">Início</a>
          <a href="#servicos">Serviços</a>
          <a href="#equipe">Equipe</a>
          <a href="#visite">O estúdio</a>
          <a className="my-bookings" href="#reservas">
            <Icon name="calendar" /> Meus agendamentos
          </a>
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={
              theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
            }
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} />
          </button>
          <a className="button small" href="#agendar">
            Agendar horário <Icon name="arrow" />
          </a>
        </nav>
      </header>
      {error && (
        <div className="global-error" role="alert">
          {error}
          <button aria-label="Fechar aviso" onClick={() => setError("")}>
            ×
          </button>
        </div>
      )}
      <main id="conteudo" tabIndex={-1}>
        {page === "inicio" && <Hero />}
        {(page === "inicio" || page === "servicos") && (
          <Catalog
            services={state.services}
            toggle={toggle}
            quote={quote}
            notice={notice}
          />
        )}
        {page === "inicio" && (
          <>
            <Team state={state} />
            <Visit />
          </>
        )}
        {page === "equipe" && <Team state={state} />}
        {page === "visite" && <Visit />}
        {page === "agendar" && (
          <BookingFlow
            state={state}
            ids={ids}
            quote={quote}
            toggle={toggle}
            notice={notice}
            change={change}
            onDone={() => {
              setIds([]);
              location.hash = "reservas";
            }}
          />
        )}
        {page === "reservas" && (
          <section className="content">
            <div className="section-head">
              <div>
                <p className="eyebrow">SUA AGENDA LOCAL</p>
                <h1>Meus agendamentos.</h1>
              </div>
              <a className="button" href="#agendar">
                Novo agendamento ↗
              </a>
            </div>
            <p className="muted">
              Demonstração: estas reservas existem apenas neste navegador.
              Nenhuma mensagem foi enviada.
            </p>
            <BookingList
              bookings={state.bookings.filter((x) => !x.demo)}
              state={state}
              onCancel={(id) => change(() => cancel(id))}
            />
          </section>
        )}
        {page === "gestao" && <Management state={state} change={change} />}
        {![
          "inicio",
          "servicos",
          "equipe",
          "visite",
          "agendar",
          "reservas",
          "gestao",
        ].includes(page) && (
          <section className="content">
            <h1>Página não encontrada.</h1>
            <a href="#inicio">Voltar ao início</a>
          </section>
        )}
      </main>
      <footer>
        <a className="brand" href="#inicio">
          <img src="/logo.jpg" alt="" />
          <span>
            ESTÚDIO<strong>CARVEN</strong>
          </span>
        </a>
        <p>
          Seu estilo, sua assinatura.
          <br />
          <span>São Carlos · SP</span>
        </p>
        <a href={instagram} target="_blank" rel="noreferrer">
          Instagram ↗
        </a>
        <a href="#gestao">Gestão demo</a>
        <small>Protótipo · sem reservas ou envios reais</small>
      </footer>
    </>
  );
}
function Team({ state }: { state: State }) {
  return (
    <section className="content team">
      <p className="eyebrow">PROFISSIONAIS</p>
      <h2>Nossa equipe</h2>
      <p className="muted">
        Escolha um profissional durante o agendamento. Habilitações e escalas
        individuais são ilustrativas neste protótipo.
      </p>
      <div className="team-grid">
        {state.professionals.map((p) => (
          <article key={p.id}>
            <div className="avatar">
              <span>
                {p.name
                  .split(" ")
                  .map((x) => x[0])
                  .slice(0, 2)
                  .join("")}
              </span>
            </div>
            <h3>{p.name}</h3>
            <p>{p.owner ? "Proprietário" : "Profissional do estúdio"}</p>
            <a className="text-link" href="#agendar">
              Ver horários ↗
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
function Visit() {
  return (
    <section className="content visit">
      <div>
        <p className="eyebrow">VILA MONTEIRO · SÃO CARLOS</p>
        <h2>Visite o estúdio</h2>
        <a className="button" href={map} target="_blank" rel="noreferrer">
          Ver no Google Maps ↗
        </a>
      </div>
      <div className="visit-details">
        <h3>Estúdio Carven</h3>
        <p>
          Rua Dona Alexandrina, 157
          <br />
          Vila Monteiro (Gleba I)
          <br />
          São Carlos / SP · CEP 13560-290
        </p>
        <hr />
        <h3>Segunda a sábado</h3>
        <p>
          09h às 19h
          <br />
          <small>Domingo: disponibilidade a confirmar.</small>
        </p>
        <hr />
        <p>Dinheiro · Cartão de crédito e débito</p>
        <a href={instagram} target="_blank" rel="noreferrer">
          Fale com o estúdio pelo Instagram ↗
        </a>
        <p className="muted">
          Telefone e e-mail de atendimento serão informados pelo estúdio.
        </p>
      </div>
    </section>
  );
}

type Quote = ReturnType<typeof normalize>;
function BookingFlow({
  state,
  ids,
  quote,
  toggle,
  notice,
  change,
  onDone,
}: {
  state: State;
  ids: string[];
  quote: Quote;
  toggle: (s: Service) => void;
  notice: string;
  change: (fn: () => State) => boolean;
  onDone: () => void;
}) {
  const [step, setStep] = useState(quote.services.length ? 2 : 1);
  const [professional, setProfessional] = useState("");
  const [date, setDate] = useState(nextDate(today()));
  const [start, setStart] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fieldErrors, setFieldErrors] = useState<CustomerErrors>({});
  const selected = quote.services.map((x) => x.id);
  const eligible = state.professionals.filter((p) => qualified(p, selected));
  const availableSlots = slots(
    state,
    professional,
    date,
    quote.duration,
    selected,
  );
  const selectionKey = selected.join(",") + quote.duration;
  useEffect(() => {
    setStart(null);
    if (!eligible.some((x) => x.id === professional)) setProfessional("");
  }, [selectionKey]);
  useEffect(() => {
    setStart(null);
  }, [professional, date]);
  const next = () => {
    setStep(step + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  return (
    <section className="content booking">
      <p className="eyebrow">AGENDAMENTO DE DEMONSTRAÇÃO</p>
      <h1>Agendar horário</h1>
      <ol className="steps">
        {["Serviços", "Profissional e horário", "Revisar e reservar"].map(
          (s, i) => (
            <li key={s} className={step === i + 1 ? "current" : ""}>
              <button disabled={i + 1 > step} onClick={() => setStep(i + 1)}>
                <span>0{i + 1}</span>
                {s}
              </button>
            </li>
          ),
        )}
      </ol>
      <div className="booking-grid">
        <div className="booking-main">
          {step === 1 && (
            <>
              <h2>Escolha os serviços</h2>
              <p className="muted">
                Combine os serviços. O acabamento já está incluído em Cabelo.
              </p>
              <Options
                services={state.services}
                toggle={toggle}
                quote={quote}
                notice={notice}
              />
              <button
                className="button"
                disabled={!selected.length}
                onClick={next}
              >
                Escolher profissional e horário ↗
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <h2>Quem cuida de você?</h2>
              <p className="muted">
                Um único profissional para todo o atendimento. Habilidades e
                pausas abaixo são dados de demonstração, editáveis na Gestão
                demo.
              </p>
              <div className="professionals">
                {state.professionals.map((p) => (
                  <button
                    key={p.id}
                    aria-pressed={professional === p.id}
                    disabled={!eligible.some((x) => x.id === p.id)}
                    className={professional === p.id ? "selected" : ""}
                    onClick={() => setProfessional(p.id)}
                  >
                    <strong>{p.name}</strong>
                    <small>
                      {eligible.some((x) => x.id === p.id)
                        ? "Compatível com sua seleção"
                        : "Não atende esta combinação na demo"}
                    </small>
                  </button>
                ))}
              </div>
              {!eligible.length && (
                <p role="status">
                  Nenhum profissional habilitado para todos os serviços. Altere
                  a seleção ou ajuste as habilidades na Gestão demo.
                </p>
              )}
              <label className="field">
                Data do atendimento
                <input
                  type="date"
                  min={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <h3>Horários para {quote.duration} minutos</h3>
              {!professional ? (
                <p className="muted">
                  Selecione um profissional para ver os horários.
                </p>
              ) : (
                <div className="slots">
                  {availableSlots.map((m) => (
                    <button
                      key={m}
                      className={start === m ? "selected" : ""}
                      aria-pressed={start === m}
                      onClick={() => setStart(m)}
                    >
                      {time(m)}
                    </button>
                  ))}
                  {!availableSlots.length && (
                    <p role="status">
                      Sem intervalos compatíveis nesta data. Tente outro dia.
                      Domingo ainda não tem disponibilidade confirmada.
                    </p>
                  )}
                </div>
              )}
              <div className="actions">
                <button className="secondary" onClick={() => setStep(1)}>
                  ← Voltar aos serviços
                </button>
                <button
                  className="button"
                  disabled={start === null || !availableSlots.includes(start)}
                  onClick={next}
                >
                  Revisar atendimento ↗
                </button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2>Está tudo do seu jeito?</h2>
              <div className="review">
                <strong>
                  {state.professionals.find((p) => p.id === professional)?.name}
                </strong>
                <p>
                  {prettyDate(date)} · {time(start!)} às{" "}
                  {time(start! + quote.duration)}
                </p>
                <ul>
                  {quote.services.map((s) => (
                    <li key={s.id}>
                      {s.name}{" "}
                      <span>
                        {money(s.cents)} · {s.minutes} min
                      </span>
                      {s.note && <small className="estimate">{s.note}</small>}
                    </li>
                  ))}
                </ul>
                {quote.included.length > 0 && (
                  <p>
                    ✓ Incluído sem acréscimo:{" "}
                    {state.services
                      .filter((s) => quote.included.includes(s.id))
                      .map((s) => s.name)
                      .join(", ")}
                    .
                  </p>
                )}
                <div className="review-total">
                  <span>Total de referência</span>
                  <strong>
                    {money(quote.cents)} · {quote.duration} min
                  </strong>
                </div>
              </div>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  const errors = validateCustomer({
                    customer: name,
                    email,
                    phone,
                  });
                  setFieldErrors(errors);
                  const first = Object.keys(errors)[0];
                  if (first) {
                    document.getElementById("booking-" + first)?.focus();
                    return;
                  }
                  if (
                    change(() =>
                      reserve({
                        ids,
                        professional,
                        date,
                        start: start!,
                        customer: name.trim(),
                        email: email.trim(),
                        phone: phone.trim(),
                      }),
                    )
                  )
                    onDone();
                  else {
                    setStart(null);
                    setStep(2);
                  }
                }}
              >
                <p className="muted">
                  Use dados fictícios para testar. Nenhuma mensagem real será
                  enviada.
                </p>
                <div className="field">
                  <label htmlFor="booking-customer">Seu nome</label>
                  <input
                    id="booking-customer"
                    autoComplete="name"
                    required
                    aria-invalid={Boolean(fieldErrors.customer)}
                    aria-describedby={
                      fieldErrors.customer ? "customer-error" : undefined
                    }
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setFieldErrors((errors) => ({
                        ...errors,
                        customer: undefined,
                      }));
                    }}
                  />
                  {fieldErrors.customer && (
                    <span
                      id="customer-error"
                      className="field-error"
                      role="alert"
                    >
                      {fieldErrors.customer}
                    </span>
                  )}
                </div>
                <div className="form-row">
                  <div className="field">
                    <label htmlFor="booking-email">E-mail</label>
                    <input
                      id="booking-email"
                      type="email"
                      autoComplete="email"
                      required
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={
                        fieldErrors.email ? "email-error" : undefined
                      }
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setFieldErrors((errors) => ({
                          ...errors,
                          email: undefined,
                        }));
                      }}
                    />
                    {fieldErrors.email && (
                      <span
                        id="email-error"
                        className="field-error"
                        role="alert"
                      >
                        {fieldErrors.email}
                      </span>
                    )}
                  </div>
                  <div className="field">
                    <label htmlFor="booking-phone">WhatsApp (com DDD)</label>
                    <input
                      id="booking-phone"
                      type="tel"
                      autoComplete="tel"
                      required
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={
                        fieldErrors.phone ? "phone-error" : undefined
                      }
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setFieldErrors((errors) => ({
                          ...errors,
                          phone: undefined,
                        }));
                      }}
                    />
                    {fieldErrors.phone && (
                      <span
                        id="phone-error"
                        className="field-error"
                        role="alert"
                      >
                        {fieldErrors.phone}
                      </span>
                    )}
                  </div>
                </div>
                <p className="muted">
                  Ao confirmar, uma reserva de demonstração será salva neste
                  navegador. WhatsApp e e-mail terão apenas prévias simuladas.
                </p>
                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setStep(2)}
                  >
                    ← Alterar horário
                  </button>
                  <button className="button" type="submit">
                    Confirmar reserva local ↗
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
        <aside className="booking-aside">
          <Visual quote={quote} />
          <div className="summary">
            <h3>Seu atendimento</h3>
            {quote.services.length ? (
              <ul>
                {quote.services.map((s) => (
                  <li key={s.id}>
                    <span>{s.name}</span>
                    <strong>{money(s.cents)}</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Nenhum serviço selecionado.</p>
            )}
            {quote.included.length > 0 && (
              <small>
                ✓ Incluído:{" "}
                {state.services
                  .filter((s) => quote.included.includes(s.id))
                  .map((s) => s.name)
                  .join(", ")}
              </small>
            )}
            <div className="total">
              <span>
                Total de referência<strong>{money(quote.cents)}</strong>
              </span>
              <span>
                Duração<strong>{quote.duration} min</strong>
              </span>
            </div>
            <small>Sem cobrança online. Valores sujeitos à validação.</small>
          </div>
        </aside>
      </div>
    </section>
  );
}
export function BookingList({
  bookings,
  state,
  onCancel,
}: {
  bookings: Booking[];
  state: State;
  onCancel: (id: string) => void;
}) {
  const [confirm, setConfirm] = useState("");
  return (
    <div className="booking-list">
      {!bookings.length && (
        <div className="empty">
          <h2>Sua agenda está livre.</h2>
          <p>Monte seu atendimento para testar uma reserva.</p>
          <a className="button" href="#agendar">
            Agendar horário ↗
          </a>
        </div>
      )}
      {[...bookings].reverse().map((b) => (
        <article className="reservation" key={b.id}>
          <div className="reservation-top">
            <p className="eyebrow">
              {b.cancelled
                ? "CANCELADO LOCALMENTE"
                : b.demo
                  ? "RESERVA FICTÍCIA"
                  : "CONFIRMADO NESTE NAVEGADOR"}
            </p>
            <span>
              {money(b.cents)} · {b.end - b.start} min
            </span>
          </div>
          <h2>
            {prettyDate(b.date)} · {time(b.start)}—{time(b.end)}
          </h2>
          <p>
            {state.professionals.find((p) => p.id === b.professional)?.name} ·{" "}
            {b.customer}
          </p>
          <p>
            <strong>{b.services.map((s) => s.name).join(" + ")}</strong>
          </p>
          {b.services.some((s) => s.includes.includes("edge")) && (
            <small>Acabamento (Pezinho) incluído em Cabelo.</small>
          )}
          <details>
            <summary>Ver detalhes e avisos simulados</summary>
            <ul>
              {b.services.map((s) => (
                <li key={s.id}>
                  {s.name} · {s.minutes} min · {money(s.cents)}
                  {s.note && <small className="estimate">{s.note}</small>}
                </li>
              ))}
            </ul>
            {b.notifications.map((n) => (
              <div className="notification" key={n.channel}>
                <strong>
                  {n.channel} · {n.status}
                </strong>
                <p>{n.text}</p>
              </div>
            ))}
          </details>
          {!b.cancelled &&
            (confirm === b.id ? (
              <div className="actions">
                <p>Cancelar esta reserva de demonstração?</p>
                <button
                  onClick={() => {
                    onCancel(b.id);
                    setConfirm("");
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
