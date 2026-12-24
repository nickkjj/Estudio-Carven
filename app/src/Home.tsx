import { useEffect, useRef } from "react";
import { Icon } from "./Icons";
import { revealOnView } from "./revealOnView";
import { useMediaQuery } from "./useMediaQuery";
import "./home.css";

const frames = [
  {
    speed: -0.09,
    src: "/estudio/salao.webp",
    alt: "Equipe do Carven atendendo nas cadeiras do salão",
  },
  {
    speed: 0.15,
    src: "/estudio/barba.webp",
    alt: "Barbeiro ajustando o contorno da barba de um cliente",
  },
  {
    speed: -0.17,
    src: "/estudio/finalizacao.webp",
    alt: "Barbeiro finalizando um corte com o secador junto à janela",
  },
];

function Gallery() {
  const gallery = useRef<HTMLElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  useEffect(() => {
    const section = gallery.current;
    if (!section || reduced) return;
    const panels = section.querySelectorAll<HTMLElement>(".gallery-frame");
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const distance =
        window.innerHeight / 2 - (bounds.top + bounds.height / 2);
      const limit = (bounds.height + window.innerHeight) / 2;
      const offset = Math.max(-limit, Math.min(limit, distance));
      const strength = window.innerWidth <= 700 ? 0.35 : 1;
      panels.forEach((panel, index) => {
        const shift = offset * strength * frames[index].speed;
        panel.style.transform = `translateY(${shift}px)`;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      panels.forEach((panel) => panel.style.removeProperty("transform"));
    };
  }, [reduced]);

  return (
    <section
      ref={gallery}
      className="studio-gallery"
      aria-labelledby="gallery-title"
    >
      <h2 id="gallery-title" ref={revealOnView}>
        Por dentro do Carven
      </h2>
      <div className="gallery-stage">
        {frames.map(({ src, alt }) => (
          <div className="gallery-frame" key={src} ref={revealOnView}>
            <img src={src} alt={alt} loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
      <a className="text-link" href="#visite">
        Conheça o estúdio <Icon name="arrow" />
      </a>
    </section>
  );
}

export function Home({ intro }: { intro: boolean }) {
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  return (
    <>
      <section className={intro ? "cover opening" : "cover"}>
        <div className="hero-mark">
          {/* Keep the original white and lime artwork, masking the purple JPEG background. */}
          <svg width="0" height="0" aria-hidden="true">
            <filter id="carven-ink" colorInterpolationFilters="sRGB">
              <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 1.3 0 0 -0.15" />
            </filter>
          </svg>
          <img src="/logo.jpg" alt="Estúdio Carven" fetchPriority="high" />
        </div>
        <div className="cover-copy">
          <h1>
            Seu estilo. <em>Sua assinatura.</em>
          </h1>
          <p>Barbearia em São Carlos. Do corte à barba, cada detalhe conta.</p>
          <a className="button" href="#agendar">
            Agendar horário <Icon name="arrow" />
          </a>
        </div>
        <button
          type="button"
          className="gallery-jump"
          aria-label="Ver galeria do estúdio"
          onClick={() =>
            document.querySelector(".studio-gallery")?.scrollIntoView({
              behavior: reduced ? "instant" : "smooth",
            })
          }
        >
          <Icon name="down" />
        </button>
      </section>
      <Gallery />
    </>
  );
}
