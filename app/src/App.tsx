import { revealOnView } from "./revealOnView";
import { Portrait } from "./Portrait";
import { Icon } from "./Icons";
import { useEffect, useState, useRef, useLayoutEffect } from "react";
import { useMediaQuery } from "./useMediaQuery";
import type { State, Service, CustomerErrors } from "./domain";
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
import { load, save, update, reserve } from "./repository";
import { Home } from "./Home";
import { Catalog, Options, instagram, map } from "./Studio";
import { Management } from "./Management";
import { CustomerBookings } from "./CustomerBookings";

import { BookingModal } from "./BookingModal";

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
  const [destination, setDestination] = useState(page);
  const [firstVisit, setFirstVisit] = useState(true);
  const main = useRef<HTMLElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useLayoutEffect(() => {
    if (page === destination) return;
    const outgoing =
      main.current?.querySelector("dialog[open]") ?? main.current;
    const swap = () => {
      setFirstVisit(false);
      setPage(destination);
      window.scrollTo(0, 0);
    };
    if (reduced || !outgoing?.animate) {
      swap();
      return;
    }
    const exit = outgoing.animate(
      [
        { opacity: 1, filter: "blur(0px)" },
        { opacity: 0, filter: "blur(5px)" },
      ],
      { duration: 170, easing: "ease-in", fill: "forwards" },
    );
    exit.onfinish = swap;
    return () => {
      exit.onfinish = null;
      exit.cancel();
    };
  }, [page, destination, reduced]);
  const [menu, setMenu] = useState(false);
  const compactNav = useMediaQuery("(max-width: 940px)");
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
    if (history.state?.carvenBack === undefined)
      history.replaceState({ ...history.state, carvenBack: false }, "");
    const listener = () => {
      // A fresh hash entry came from a route inside this site.
      if (history.state?.carvenBack === undefined)
        history.replaceState({ ...history.state, carvenBack: true }, "");
      setDestination(location.hash.slice(1) || "inicio");
      setMenu(false);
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
  const replacePage = (destination: string) => {
    history.replaceState(history.state, "", "#" + destination);
    setDestination(destination);
    setMenu(false);
  };
  const goBack = () => {
    setMenu(false);
    if (history.state?.carvenBack) history.back();
    else replacePage("inicio");
  };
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
      <header
        className={
          firstVisit && page === "inicio" ? "opening-header" : undefined
        }
      >
        <a
          className="brand"
          ref={revealOnView}
          href="#inicio"
          aria-label="Estúdio Carven início"
        >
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
          Menu <Icon name={menu ? "close" : "menu"} />
        </button>
        <nav
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setMenu(false);
          }}
          id="main-nav"
          className={menu ? "open" : ""}
          inert={compactNav && !menu}
          aria-hidden={compactNav && !menu}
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
      {error && page !== "agendar" && (
        <div className="global-error" role="alert">
          {error}
          <button aria-label="Fechar aviso" onClick={() => setError("")}>
            <Icon name="close" />
          </button>
        </div>
      )}
      <main id="conteudo" tabIndex={-1} ref={main} inert={page !== destination}>
        <div key={page} className={firstVisit ? "route" : "route route-enter"}>
          {page !== "inicio" && page !== "agendar" && (
            <div className="page-back" ref={revealOnView}>
              <button type="button" onClick={goBack}>
                <Icon name="left" /> Voltar
              </button>
            </div>
          )}
          {page === "inicio" && <Home intro={firstVisit} />}
          {page === "servicos" && (
            <Catalog
              services={state.services}
              toggle={toggle}
              quote={quote}
              notice={notice}
            />
          )}
          {page === "equipe" && <Team state={state} />}
          {page === "visite" && <Visit />}
          {page === "agendar" && (
            <BookingModal
              error={error}
              onClose={() => {
                setError("");
                goBack();
              }}
            >
              <BookingFlow
                state={state}
                ids={ids}
                quote={quote}
                toggle={toggle}
                notice={notice}
                change={change}
                onDone={() => {
                  setIds([]);
                  replacePage("reservas");
                }}
              />
            </BookingModal>
          )}
          {page === "reservas" && (
            <section className="content">
              <div className="section-head" ref={revealOnView}>
                <div>
                  <p className="eyebrow">SUA AGENDA</p>
                  <h1>Meus agendamentos.</h1>
                </div>
                <a className="button" href="#agendar">
                  Novo agendamento <Icon name="arrow" />
                </a>
              </div>
              <CustomerBookings state={state} change={change} />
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
              <h1 ref={revealOnView}>Página não encontrada.</h1>
              <a href="#inicio">Voltar ao início</a>
            </section>
          )}
        </div>
      </main>
      <footer ref={revealOnView}>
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
          Instagram <Icon name="external" />
        </a>
        <a href="#gestao">Gestão</a>
      </footer>
    </>
  );
}
function Team({ state }: { state: State }) {
  return (
    <section className="content team">
      <p className="eyebrow" ref={revealOnView}>
        PROFISSIONAIS
      </p>
      <h2 ref={revealOnView}>Nossa equipe</h2>
      <p className="muted" ref={revealOnView}>
        Escolha um profissional durante o agendamento.
      </p>
      <div className="team-grid">
        {state.professionals.map((p) => (
          <article key={p.id} ref={revealOnView}>
            <Portrait person={p} large />
            <h3>{p.name}</h3>
            <p>{p.owner ? "Proprietário" : "Profissional do estúdio"}</p>
            <a className="text-link" href="#agendar">
              Ver horários <Icon name="arrow" />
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
      <div ref={revealOnView}>
        <p className="eyebrow">VILA MONTEIRO · SÃO CARLOS</p>
        <h2>Visite o estúdio</h2>
        <p>Rua Dona Alexandrina, 157</p>
        <iframe
          className="studio-front"
          title="Fachada do Estúdio Carven em 360° no Google Street View"
          src="https://www.google.com/maps/embed?pb=!4v1798108565092!6m8!1m7!1sN6B4k6JuDcTVmYxeJg4v1g!2m2!1d-22.02519909327776!2d-47.88940716447395!3f257!4f0!5f2.45"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
        <a className="button" href={map} target="_blank" rel="noreferrer">
          Ver no Google Maps <Icon name="external" />
        </a>
      </div>
      <div className="visit-details" ref={revealOnView}>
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
        <p>09h às 19h</p>
        <hr />
        <p>Dinheiro · Cartão de crédito e débito</p>
        <a href={instagram} target="_blank" rel="noreferrer">
          Fale com o estúdio pelo Instagram <Icon name="external" />
        </a>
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
  useEffect(() => {
    document.querySelector(".modal-scroll")?.scrollTo(0, 0);
    document.querySelector<HTMLElement>(".booking h1")?.focus();
  }, [step]);
  const next = () => setStep(step + 1);
  return (
    <section className={`content booking booking-step-${step}`}>
      <p className="eyebrow">SEU ATENDIMENTO</p>
      <h1 tabIndex={-1}>Agendar horário</h1>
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
              <h2 ref={revealOnView}>Escolha os serviços</h2>
              <p className="muted" ref={revealOnView}>
                Todo corte de cabelo já inclui o acabamento.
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
                Escolher profissional e horário <Icon name="arrow" />
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <h2 ref={revealOnView}>Quem cuida de você?</h2>
              <p className="muted" ref={revealOnView}>
                Um único profissional para todo o atendimento.
              </p>
              <div className="professionals">
                {state.professionals.map((p) => (
                  <button
                    key={p.id}
                    ref={revealOnView}
                    aria-pressed={professional === p.id}
                    disabled={!eligible.some((x) => x.id === p.id)}
                    className={professional === p.id ? "selected" : ""}
                    onClick={() => setProfessional(p.id)}
                  >
                    <span className="choice-name">
                      <Portrait person={p} />
                      <strong>{p.name}</strong>
                    </span>
                    <small>
                      {eligible.some((x) => x.id === p.id)
                        ? "Compatível com sua seleção"
                        : "Não atende esta combinação"}
                    </small>
                  </button>
                ))}
              </div>
              {!eligible.length && (
                <p role="status">
                  Nenhum profissional habilitado para todos os serviços. Altere
                  a seleção ou ajuste as habilidades na Gestão.
                </p>
              )}
              <label className="field" ref={revealOnView}>
                Data do atendimento
                <input
                  type="date"
                  min={today()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <h3 ref={revealOnView}>Escolha seu horário</h3>
              {!professional ? (
                <p className="muted">
                  Selecione um profissional para ver os horários.
                </p>
              ) : (
                <div className="slots" ref={revealOnView}>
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
                      Nenhum horário disponível nesta data. Escolha outro dia.
                    </p>
                  )}
                </div>
              )}
              <div className="actions">
                <button className="secondary" onClick={() => setStep(1)}>
                  <Icon name="left" /> Voltar aos serviços
                </button>
                <button
                  className="button"
                  disabled={start === null || !availableSlots.includes(start)}
                  onClick={next}
                >
                  Revisar atendimento <Icon name="arrow" />
                </button>
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h2 ref={revealOnView}>Está tudo do seu jeito?</h2>
              <div className="review" ref={revealOnView}>
                <strong>
                  {state.professionals.find((p) => p.id === professional)?.name}
                </strong>
                <p>
                  {prettyDate(date)} · {time(start!)}
                </p>
                <ul>
                  {quote.services.map((s) => (
                    <li key={s.id}>
                      {s.name} <span>{money(s.cents)}</span>
                    </li>
                  ))}
                </ul>
                {quote.included.length > 0 && (
                  <p>
                    <Icon name="check" /> Incluído sem acréscimo:{" "}
                    {state.services
                      .filter((s) => quote.included.includes(s.id))
                      .map((s) => s.name)
                      .join(", ")}
                    .
                  </p>
                )}
                <div className="review-total">
                  <span>Total</span>
                  <strong>{money(quote.cents)}</strong>
                </div>
              </div>
              <form
                ref={revealOnView}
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
                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setStep(2)}
                  >
                    <Icon name="left" /> Alterar horário
                  </button>
                  <button className="button" type="submit">
                    Agendar atendimento <Icon name="arrow" />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
        <aside className="booking-aside">
          <div className="summary" ref={revealOnView}>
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
                <Icon name="check" /> Incluído:{" "}
                {state.services
                  .filter((s) => quote.included.includes(s.id))
                  .map((s) => s.name)
                  .join(", ")}
              </small>
            )}
            <div className="total">
              <span>
                Total<strong>{money(quote.cents)}</strong>
              </span>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
