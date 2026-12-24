import { useEffect, useRef } from "react";
import { Icon } from "./Icons";
import { revealOnView } from "./revealOnView";
import { useMediaQuery } from "./useMediaQuery";
import "./home.css";

type GalleryFrame = {
  speed: number;
  photo?: { src: string; alt: string };
};

const frames: GalleryFrame[] = [
  { speed: -0.09 },
  { speed: 0.15 },
  { speed: -0.17 },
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
        {frames.map(({ photo }, index) => (
          <div className="gallery-frame" key={index} ref={revealOnView}>
            {photo ? (
              <img
                src={photo.src}
                alt={photo.alt}
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="gallery-art" aria-hidden="true">
                {index === 0 && <img src="/logo.jpg" alt="" />}
                {index === 1 && <span>Carven</span>}
              </div>
            )}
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
