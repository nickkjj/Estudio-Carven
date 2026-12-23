import { Poster } from "./Poster";
import { lazy, Suspense, useState } from "react";
import type { Region } from "./domain";
const Scene = lazy(() =>
  import("./Mannequin").then((module) => ({ default: module.Mannequin })),
);
export function Mannequin({ regions = [] }: { regions?: Region[] }) {
  const [enabled, setEnabled] = useState(
    () => !window.matchMedia("(max-width: 800px), (pointer: coarse)").matches,
  );
  return enabled ? (
    <Suspense
      fallback={
        <div className="scene-loading">Carregando visualização 3D…</div>
      }
    >
      <Scene regions={regions} />
    </Suspense>
  ) : (
    <Poster regions={regions} enable={() => setEnabled(true)} />
  );
}
