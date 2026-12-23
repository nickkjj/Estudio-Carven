import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Region } from "./domain";
import { sculpture } from "./Sculpture";
import { Poster } from "./Poster";

export function Mannequin({ regions = [] }: { regions?: Region[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false),
    [view, setView] = useState(-1);
  const viewModel = useRef<{
    paint: (regions: Region[]) => void;
    turn: (angle: number) => void;
  } | null>(null);
  const latest = useRef(regions);
  const key = regions.join(",");
  useEffect(() => {
    latest.current = regions;
    viewModel.current?.paint(regions);
  }, [key]);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const controller = new AbortController();
    let cleanup = () => {};
    async function mount(element: HTMLDivElement) {
      const response = await fetch("/skull.bin", { signal: controller.signal });
      if (!response.ok) throw Error("Modelo indisponível");
      const data = await response.arrayBuffer();
      if (controller.signal.aborted) return;
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      const scene = new T.Scene();
      const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
      camera.position.set(2.55, 0.31, 6.85);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.minPolarAngle = 1;
      controls.maxPolarAngle = 2.13;
      const { group, highlight } = sculpture(data);
      scene.add(group, new T.HemisphereLight(0xfffaff, 0x82789c, 1.32));
      function light(
        color: number,
        power: number,
        x: number,
        y: number,
        z: number,
      ) {
        const l = new T.DirectionalLight(color, power);
        l.position.set(x, y, z);
        scene.add(l);
      }
      light(0xfff9ef, 2.07, -3, 5, 4);
      light(0xc7b0ff, 2.5, 3, 1.6, -3);
      light(0xe0dbff, 1, -3, 1, -2);
      const render = () => renderer.render(scene, camera);
      const paint = (areas: Region[]) => {
        highlight(areas);
        render();
      };
      const turn = (a: number) => {
        camera.position.set(7 * Math.sin(a), 0.28, 7 * Math.cos(a));
        controls.update();
        render();
      };
      viewModel.current = { paint, turn };
      controls.addEventListener("change", render);
      controls.addEventListener("start", () => setView(-1));
      const resize = () => {
        const w = element.clientWidth,
          h = element.clientHeight;
        if (!w || !h) return;
        const half = Math.max(1.62, (1.16 * h) / w);
        camera.left = (-half * w) / h;
        camera.right = (half * w) / h;
        camera.top = half;
        camera.bottom = -half;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        render();
      };
      highlight(latest.current);
      controls.update();
      const observer = new ResizeObserver(resize);
      element.appendChild(renderer.domElement);
      observer.observe(element);
      resize();
      cleanup = () => {
        viewModel.current = null;
        observer.disconnect();
        controls.dispose();
        group.traverse((obj) => {
          if (obj instanceof T.Mesh) {
            obj.geometry.dispose();
            obj.material.dispose();
          }
        });
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };
    }
    mount(el).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      cleanup();
    };
  }, []);
  if (failed) return <Poster regions={regions} />;
  return (
    <div className="mannequin">
      <div
        ref={host}
        className="scene"
        role="img"
        aria-label="Caveira 3D com cabelo e barba. As áreas escolhidas ficam roxas."
      />
      <div className="scene-tools" aria-label="Ângulo da caveira">
        {["Frente", "Lado", "Costas"].map((label, i) => (
          <button
            key={label}
            aria-pressed={view === i}
            onClick={() => {
              setView(i);
              viewModel.current?.turn((i * Math.PI) / 2);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="scene-caption">Arraste para girar</p>
    </div>
  );
}
