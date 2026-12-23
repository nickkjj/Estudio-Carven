import * as T from "three";
import type { Region } from "./domain";

type Point = [number, number, number];
const { sin, cos, PI, abs, pow, max, min, sqrt } = Math;
const pearl = "#faf9ff",
  violet = "#8736fc";
const attr = (a: number[]) => new T.Float32BufferAttribute(a, 3);
function cranium(data: ArrayBuffer) {
  const count = new Uint32Array(data, 0, 1)[0];
  const points = new Int16Array(data, 4, count * 3),
    detail = new Int8Array(data, 4 + count * 6, count * 4);
  const normals: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < count; i++) {
    const j = i * 4;
    normals.push(detail[j] / 127, detail[j + 1] / 127, detail[j + 2] / 127);
    const shade = (detail[j + 3] & 255) / 255;
    colors.push(shade, shade, shade);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", attr(Array.from(points, (p) => p / 20000)));
  geometry.setAttribute("normal", attr(normals));
  geometry.setAttribute("color", attr(colors));
  geometry.setIndex(
    new T.BufferAttribute(new Uint16Array(data, 4 + count * 10), 1),
  );
  return geometry;
}
// Closed cross sections, sharing normals across the seam.
function loft(
  rows: number,
  cols: number,
  point: (t: number, a: number) => Point,
  shade = (t: number, a: number) => 1,
) {
  const p: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < cols; j++) {
      const t = i / rows,
        a = (2 * PI * j) / cols;
      p.push(...point(t, a));
      const light = shade(t, a);
      colors.push(light, light, light);
      if (i === rows) continue;
      const v = i * cols + j,
        w = i * cols + ((j + 1) % cols);
      indices.push(v, w, v + cols, w, w + cols, v + cols);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", attr(p));
  g.setAttribute("color", attr(colors));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
// Cubic sweeps for the quiff, sideburns, brows and curled moustache.
function lock(
  path: Point[],
  width: number,
  depth: number,
  axis: Point,
  twist = 0,
  taper = 0.55,
) {
  const curve = new T.CubicBezierCurve3(
    ...(path.map((p) => new T.Vector3(...p)) as [
      T.Vector3,
      T.Vector3,
      T.Vector3,
      T.Vector3,
    ]),
  );
  const ref = new T.Vector3(...axis);
  return loft(
    30,
    20,
    (t, a) => {
      const c = curve.getPoint(t),
        dir = curve.getTangent(t);
      const h = new T.Vector3().crossVectors(dir, ref).normalize();
      const w = new T.Vector3().crossVectors(h, dir).normalize();
      const r = pow(max(0, sin(PI * t)), taper) * (1.25 - 0.55 * t);
      return c
        .addScaledVector(w, r * width * cos(a + twist * t))
        .addScaledVector(h, r * depth * sin(a + twist * t))
        .toArray();
    },
    (t, a) => 0.68 + 0.32 * pow(abs(sin(a + twist * t)), 0.45),
  );
}
function oval(center: Point, size: Point, power = 1) {
  const f = (v: number) => Math.sign(v) * pow(abs(v), power);
  return loft(14, 24, (t, a) => {
    const b = PI * (t - 0.5);
    return [
      center[0] + size[0] * f(cos(b) * sin(a)),
      center[1] + size[1] * f(sin(b)),
      center[2] + size[2] * f(cos(b) * cos(a)),
    ];
  });
}
export function sculpture(data: ArrayBuffer) {
  const group = new T.Group();
  const parts = new Map<string, T.MeshStandardMaterial>();
  function add(geometry: T.BufferGeometry, part = "bone") {
    let material = parts.get(part);
    if (!material) {
      material = new T.MeshStandardMaterial({
        color: part === "shadow" ? "#282431" : pearl,
        roughness: 0.62,
        vertexColors: true,
        side: T.DoubleSide,
      });
      parts.set(part, material);
    }
    group.add(new T.Mesh(geometry, material));
  }
  add(cranium(data));
  // Teeth follow a shallow arch. Dark recess behind them keeps the smile legible.
  add(oval([0, -0.623, 0.55], [0.495, 0.193, 0.244]), "shadow");
  add(oval([0, -0.81, 0.403], [0.427, 0.23, 0.315], 0.85));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = 0.064 + 0.123 * i;
      for (const upper of [true, false]) {
        const z = 0.841 - 0.91 * x * x - (upper ? 0 : 0.021);
        add(
          oval(
            [s * x, (upper ? -0.569 : -0.712) + 0.24 * x * x, z],
            [0.059, 0.074 - (upper ? 0 : 0.013), 0.059],
            0.54,
          ),
        );
      }
    }
    add(
      lock(
        [
          [s * 0.08, 0.305, 0.846],
          [s * 0.28, 0.373, 0.89],
          [s * 0.53, 0.51, 0.746],
          [s * 0.77, 0.315, 0.533],
        ],
        0.056,
        0.047,
        [0, 1, 0],
      ),
      "brows",
    );
  }
  // Close-cropped back and sides, with a distinct narrow contour at the hairline.
  function cap(t: number, a: number, offset = 0): Point {
    const end =
      1.21 +
      0.83 * pow((1 - cos(a)) * 0.5, 1.35) +
      0.285 * pow(max(0, 1 - abs(cos(a) - 0.34) * 3.5), 2);
    const b = t * end,
      r = 0.93 + offset + 0.005 * cos(29 * a + 3 * b) * sin(b);
    return [
      r * sin(a) * sin(b),
      0.27 + (0.977 + offset) * cos(b),
      -0.095 + (r + 0.03) * cos(a) * sin(b),
    ];
  }
  add(
    loft(34, 100, (t, a) => cap(0.94 * (1 - t), a)),
    "hair",
  );
  add(
    loft(8, 100, (t, a) =>
      cap(1.01 - 0.082 * t, a, 0.009 - 0.082 * pow(1 - t, 6)),
    ),
    "edge",
  );
  for (const s of [-1, 1]) {
    for (const offset of [0, 0.078]) {
      add(
        loft(24, 10, (t, a) => {
          const angle = s * (0.92 + 0.81 * t),
            height = 0.42 + 0.15 * t * t + offset;
          const theta = Math.acos(
            (height - 0.27 + 0.021 * sin(a) * sin(PI * t)) / 0.977,
          );
          const r =
            0.941 + 0.021 * cos(a) * sin(PI * t) - 0.055 * pow(2 * t - 1, 6);
          return [
            r * sin(angle) * sin(theta),
            0.27 + 0.977 * cos(theta),
            -0.095 + (r + 0.03) * cos(angle) * sin(theta),
          ];
        }),
        "design",
      );
    }
  }
  // One continuous swept quiff. The part and channels curve over the crown.
  function wave(t: number, a: number) {
    const u = 2 * t - 1,
      r = sqrt(max(0, 1 - u * u)),
      front = r * cos(a),
      top = r * sin(a);
    const line = PI * (8.7 * u + 0.69 * front - 0.64 * top + 0.24 * sin(u * 4));
    const channel = pow(0.5 + 0.5 * cos(line), 3);
    const height = 0.49 - 0.063 * channel + 0.012 * sin(3 * line);
    const x = 0.79 * u - 0.24 * front + 0.076 * top;
    return {
      point: [
        x,
        0.96 + height * top + 0.184 * front + 0.11 * u - 0.165 * u * u,
        -0.014 + (0.922 - 0.054 * channel) * front + 0.062 * top,
      ] as Point,
      shade: 0.98 - 0.41 * channel,
    };
  }
  add(
    loft(
      136,
      62,
      (t, a) => wave(t, a).point,
      (t, a) => wave(t, a).shade,
    ),
    "hair",
  );
  // Beard narrows smoothly from the jaw to a rounded, slightly pointed lower edge.
  function chin(t: number, a: number) {
    const v = 1 - t,
      arch = pow(abs(sin(a)), 1.65),
      r = pow(max(0, 1 - v * v), 0.6);
    const line = 22 * a + 0.84 * sin(5 * v + 2 * a) + 0.28 * sin(7 * a);
    const groove = pow(0.5 + 0.5 * cos(line), 3);
    const flute = (0.013 - 0.048 * groove) * sin(PI * v);
    const width = (0.69 + flute) * r;
    const y =
      (-0.851 + 0.56 * pow(arch, 1.8) + 0.52 * max(0, -cos(a))) * (1 - v) -
      1.394 * v;
    return {
      point: [
        width * sin(a),
        y,
        0.26 + 0.34 * v + (0.575 + flute) * cos(a) * r,
      ] as Point,
      shade: 0.96 - 0.44 * groove * sin(PI * v),
    };
  }
  add(
    loft(
      32,
      156,
      (t, a) => chin(t, a).point,
      (t, a) => chin(t, a).shade,
    ),
    "beard",
  );
  add(
    loft(4, 156, (t, a) => {
      const [x, y, z] = chin(1, a).point;
      return [x * (1 - t), y * (1 - t) - 0.67 * t, (z - 0.29) * (1 - t) + 0.29];
    }),
    "beard",
  );
  for (const s of [-1, 1]) {
    add(
      lock(
        [
          [s * 0.788, 0.125, 0.15],
          [s * 0.797, -0.41, 0.213],
          [s * 0.628, -0.72, 0.52],
          [s * 0.32, -1.15, 0.61],
        ],
        0.117,
        0.153,
        [1, 0, 0],
      ),
      "beard",
    );
    add(
      lock(
        [
          [s * 0.001, -0.427, 0.858],
          [s * 0.19, -0.31, 1.032],
          [s * 0.46, -0.675, 0.828],
          [s * 0.745, -0.423, 0.545],
        ],
        0.109,
        0.093,
        [0, 1, 0],
        0,
        0.74,
      ),
      "beard",
    );
  }
  function highlight(regions: Region[]) {
    const full = regions.includes("hair") || regions.includes("color");
    for (const [name, m] of parts) {
      if (name === "bone" || name === "shadow") continue;
      const active =
        regions.includes(name as Region) ||
        (full && ["hair", "edge", "design"].includes(name));
      m.color.set(active ? violet : pearl);
    }
  }
  return { group, highlight };
}
