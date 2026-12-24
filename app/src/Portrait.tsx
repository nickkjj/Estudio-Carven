import type { Professional } from "./domain";

const portraits = new Set(["jota", "leo", "songs"]);

export function Portrait({
  person,
  large = false,
}: {
  person: Professional;
  large?: boolean;
}) {
  const initials = person.name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("");
  return (
    <span
      className={large ? "portrait portrait-large" : "portrait"}
      aria-hidden="true"
    >
      {portraits.has(person.id) ? (
        <img
          src={`/equipe/${person.id}-${large ? 512 : 128}.webp`}
          alt=""
          width={large ? 512 : 128}
          height={large ? 512 : 128}
          loading={large ? "lazy" : "eager"}
          decoding="async"
        />
      ) : (
        initials
      )}
    </span>
  );
}
