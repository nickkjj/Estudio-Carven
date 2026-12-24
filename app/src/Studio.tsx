import { revealOnView } from "./revealOnView";
import { Icon } from "./Icons";
import { useState } from "react";
import type { Service } from "./domain";
import { money, normalize } from "./domain";

export const instagram = "https://www.instagram.com/estudiocarven/";
export const map =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Rua Dona Alexandrina 157 Vila Monteiro São Carlos SP");

export function Hero() {
  return (
    <>
      <section className="cover">
        <picture ref={revealOnView}>
          <source media="(max-width: 640px)" srcSet="/carven-1000.webp" />
          <img
            fetchPriority="high"
            src="/carven-1856.webp"
            alt="Foto ilustrativa de um corte degradê com máquina"
          />
        </picture>
        <div className="cover-copy" ref={revealOnView}>
          <div className="kicker">
            <Icon name="star" /> BARBEARIA EM SÃO CARLOS, SP
          </div>
          <h1>
            Seu estilo.
            <br />
            <em>Sua assinatura.</em>
          </h1>
          <p>Do corte à barba, cada detalhe conta.</p>
          <div className="cover-actions">
            <a className="button" href="#agendar">
              Agendar meu horário <Icon name="arrow" />
            </a>
            <a className="quiet" href="#servicos">
              Ver serviços <Icon name="down" />
            </a>
          </div>
        </div>
      </section>
      <div className="studio-line" ref={revealOnView}>
        <a href={map} target="_blank" rel="noreferrer">
          <Icon name="pin" />
          Rua Dona Alexandrina, 157 <span>· Vila Monteiro</span>
        </a>
        <span>
          <Icon name="clock" />
          Segunda a sábado <b>09h às 19h</b>
        </span>
        <a href={instagram} target="_blank" rel="noreferrer">
          <Icon name="instagram" />
          @estudiocarven <Icon name="arrow" />
        </a>
      </div>
    </>
  );
}
type Quote = ReturnType<typeof normalize>;
const groups = ["Todos", "Cabelo", "Barba", "Detalhes"];
export function Options({
  services,
  quote,
  toggle,
  notice,
}: {
  services: Service[];
  quote: Quote;
  toggle: (s: Service) => void;
  notice: string;
}) {
  const [filter, setFilter] = useState(0);
  return (
    <>
      <div
        className="filters"
        ref={revealOnView}
        role="group"
        aria-label="Filtrar serviços"
      >
        {groups.map((g, i) => (
          <button
            key={g}
            aria-pressed={filter === i}
            onClick={() => setFilter(i)}
          >
            {g}
          </button>
        ))}
      </div>
      <div role="status" className="notice">
        {notice}
      </div>
      <div className="service-options">
        {services
          .filter(
            (s) =>
              !filter ||
              filter ===
                (s.region === "hair" ? 1 : s.region === "beard" ? 2 : 3),
          )
          .map((s) => {
            const included = quote.included.includes(s.id),
              chosen = quote.services.some((item) => item.id === s.id);
            return (
              <button
                key={s.id}
                ref={revealOnView}
                aria-pressed={chosen || included}
                className={`service-option ${chosen || included ? "selected" : ""}`}
                onClick={() => toggle(s)}
              >
                <span className="check">
                  <Icon name={chosen || included ? "check" : "plus"} />
                </span>
                <span>
                  <strong>{s.name}</strong>
                  <small>
                    {included
                      ? "Incluído na seleção, sem acréscimo"
                      : s.description}
                  </small>
                </span>
                <span className="option-price">
                  {included ? "Incluído" : money(s.cents)}
                  {included && <small>Sem acréscimo</small>}
                </span>
              </button>
            );
          })}
      </div>
    </>
  );
}
export function Catalog(props: Parameters<typeof Options>[0]) {
  const { quote } = props;
  return (
    <section className="content catalog">
      <div className="booking-grid">
        <div className="booking-main">
          <div className="eyebrow" ref={revealOnView}>
            ESTÚDIO CARVEN
          </div>
          <h2 ref={revealOnView}>Nossos serviços</h2>
          <p className="muted" ref={revealOnView}>
            Combine os serviços e confira o valor do atendimento. Todos os
            cortes de cabelo incluem acabamento.
          </p>
          <Options {...props} />
        </div>
        <aside className="booking-aside" ref={revealOnView}>
          <div className="selection-summary">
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
              <p className="muted">
                Selecione os serviços para montar seu atendimento.
              </p>
            )}
            {quote.included.includes("edge") && (
              <small>
                <Icon name="check" /> Acabamento incluído no corte
              </small>
            )}
          </div>
          <div className="quick-quote">
            <div aria-live="polite">
              <strong>{money(quote.cents)}</strong>
            </div>
            <a className="button" href="#agendar">
              {quote.services.length ? "Continuar" : "Agendar horário"}{" "}
              <Icon name="arrow" />
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
