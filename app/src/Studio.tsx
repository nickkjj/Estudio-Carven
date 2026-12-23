import { useState } from "react";
import type { Service } from "./domain";
import { money, normalize } from "./domain";
import { Mannequin } from "./Preview";

export const instagram = "https://www.instagram.com/estudiocarven/";
export const map =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Rua Dona Alexandrina 157 Vila Monteiro São Carlos SP");

const paths = {
  pin: "M19.5 10c0 5.2-7.5 12-7.5 12S4.5 15.2 4.5 10a7.5 7.5 0 1 1 15 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2",
  instagram:
    "M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM17.5 6.5v.5",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  arrow: "M5 19 19 5M6 5h13v13",
  down: "M12 3v18m-7-7 7 7 7-7",
  calendar:
    "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5",
};
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Hero() {
  return (
    <>
      <section className="cover">
        <picture>
          <source media="(max-width: 640px)" srcSet="/carven-1000.webp" />
          <img
            fetchPriority="high"
            src="/carven-1856.webp"
            alt="Foto ilustrativa de um corte degradê com máquina"
          />
        </picture>
        <div className="cover-copy">
          <div className="kicker">
            <span aria-hidden="true">✦</span> BARBEARIA EM SÃO CARLOS, SP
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
      <div className="studio-line">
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
export function Visual({ quote }: { quote: Quote }) {
  const regions = quote.services.map((s) => s.region);
  if (quote.included.includes("edge")) regions.push("edge");
  return (
    <div className="preview">
      <div className="preview-top">
        <span>Seu visual</span>
        <small>360°</small>
      </div>
      <Mannequin regions={regions} />
      <div className="legend" aria-live="polite">
        <i />
        {quote.services.length
          ? quote.services.map((s) => s.name).join(" · ")
          : "Selecione um serviço para ver a região em roxo"}
      </div>
    </div>
  );
}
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
      <div className="filters" role="group" aria-label="Filtrar serviços">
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
                aria-pressed={chosen || included}
                className={`service-option ${chosen || included ? "selected" : ""}`}
                onClick={() => toggle(s)}
              >
                <span className="check">{chosen || included ? "✓" : "+"}</span>
                <span>
                  <strong>{s.name}</strong>
                  <small>
                    {included
                      ? "Incluído na seleção, sem acréscimo"
                      : s.description}
                  </small>
                  {s.note && <small className="estimate">{s.note}</small>}
                </span>
                <span className="option-price">
                  {included ? "Incluído" : money(s.cents)}
                  <small>
                    {included ? "Sem acréscimo" : s.minutes + " min"}
                  </small>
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
          <div className="eyebrow">ESTÚDIO CARVEN</div>
          <h2>Nossos serviços</h2>
          <p className="muted">
            Combine serviços e confira o preço e a duração do atendimento.
          </p>
          <Options {...props} />
          <small className="muted">
            Valores de referência. Reservas de demonstração salvas neste
            navegador.
          </small>
        </div>
        <aside className="booking-aside">
          <Visual quote={quote} />
          <div className="quick-quote">
            <div aria-live="polite">
              <strong>{money(quote.cents)}</strong>
              <small>{quote.duration} min</small>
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
