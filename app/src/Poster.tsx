import type { Region } from "./domain";
export function Poster({
  regions,
  enable,
}: {
  regions: Region[];
  enable?: () => void;
}) {
  const active = new Set(regions);
  if (active.has("color")) active.add("hair");
  active.delete("color");
  if (active.has("hair")) {
    active.delete("edge");
    active.delete("design");
  }
  return (
    <div className="poster-preview">
      <div className="poster-image">
        <img
          src="/skull/base.webp"
          alt="Caveira com cabelo e barba. As áreas escolhidas ficam roxas."
        />
        {Array.from(active).map((area) => (
          <img alt="" key={area} src={`/skull/${area}.webp`} />
        ))}
      </div>
      {enable ? (
        <button onClick={enable}>Explorar em 3D</button>
      ) : (
        <span className="scene-caption">Prévia estática · 3D indisponível</span>
      )}
    </div>
  );
}
