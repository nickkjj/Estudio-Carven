// Offline surface nets: one vertex per cell crossing the sculpted bone surface.
// The delivered file contains just positions, shaded normals and triangle indices.
import { writeFileSync } from "node:fs";
const { abs, min, max, sqrt, round } = Math;
function union(a, b, k) {
  const h = max(0, k - abs(a - b)) / k;
  return min(a, b) - k * h * h * 0.25;
}
function ell(x, y, z, a, b, c) {
  return (sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2) - 1) * min(a, b, c);
}
function field(X, y, z) {
  const x = abs(X),
    dx = x - 0.38;
  let d = ell(x, y - 0.27, z + 0.095, 0.89, 0.93, 0.91);
  d = union(d, ell(x, y + 0.12, z - 0.39, 0.69, 0.51, 0.405), 0.17);
  d = union(d, ell(x - 0.625, y + 0.18, z - 0.477, 0.236, 0.18, 0.225), 0.095);
  d = union(d, ell(x - 0.68, y + 0.16, z - 0.21, 0.113, 0.095, 0.37), 0.075);
  d = union(d, ell(x, y + 0.375, z - 0.555, 0.485, 0.26, 0.284), 0.1);
  d = union(d, ell(x, y + 0.1, z - 0.77, 0.145, 0.265, 0.145), 0.08);
  d = union(
    d,
    ell(dx, y - 0.305 - 0.22 * dx, z - 0.643 + 0.38 * dx, 0.38, 0.14, 0.184),
    0.09,
  );
  // Hollow orbital sockets, nasal aperture and temples.
  const socket = ell(
    dx,
    y - 0.043 - 0.19 * dx,
    z - 0.705 + 0.33 * dx,
    0.285,
    0.242,
    0.385,
  );
  d = -union(-d, socket, 0.049);
  const nose = ell(
    x - 0.045,
    y + 0.236,
    z - 0.852,
    0.088 - 0.2 * max(-0.06, min(0.12, y + 0.23)),
    0.143,
    0.21,
  );
  d = -union(-d, nose, 0.023);
  d = -union(-d, ell(x - 0.74, y + 0.39, z - 0.42, 0.202, 0.214, 0.33), 0.042);
  d = -union(-d, y + 0.488 + 0.23 * min(0, z - 0.17) ** 2, 0.055);
  return d;
}
const n = 88,
  step = 2.6 / n,
  stride = [1, n, n * n],
  sample = new Float32Array(n ** 3),
  ids = new Int32Array(n ** 3);
const positions = [],
  shades = [],
  faces = [];
const coord = (i) => i * step - 1.3;
for (let k = 0; k < n; k++)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      sample[i + n * (j + n * k)] = field(coord(i), coord(j), coord(k));
const corners = Array.from(
  { length: 8 },
  (_, m) => (m & 1) + ((m >> 1) & 1) * n + ((m >> 2) & 1) * n * n,
);
const edges = [];
for (let a = 0; a < 3; a++)
  for (let c = 0; c < 8; c++) if (!(c & (1 << a))) edges.push([a, c]);
for (let k = 1; k < n - 1; k++)
  for (let j = 1; j < n - 1; j++)
    for (let i = 1; i < n - 1; i++) {
      const offset = i + n * (j + n * k),
        inside = sample[offset] < 0;
      if (corners.every((c) => sample[offset + c] < 0 === inside)) continue;
      const p = [0, 0, 0];
      let count = 0;
      for (const [axis, corner] of edges) {
        const index = offset + corners[corner],
          a = sample[index],
          b = sample[index + stride[axis]];
        if (a < 0 === b < 0) continue;
        for (let t = 0; t < 3; t++) p[t] += (corner >> t) & 1;
        p[axis] += a / (a - b);
        count++;
      }
      const [x, y, z] = p.map((v, t) => coord([i, j, k][t] + v / count));
      const normal = [0, 1, 2].map((a) => {
        const t = [0, 0, 0];
        t[a] = 0.014;
        return (
          field(x + t[0], y + t[1], z + t[2]) -
          field(x - t[0], y - t[1], z - t[2])
        );
      });
      const len = Math.hypot(...normal);
      const [nx, ny, nz] = normal.map((v) => v / len);
      // Bake occlusion into the orbital wells and under the cheeks.
      const well = ell(
        abs(x) - 0.38,
        y - 0.043 - 0.19 * (abs(x) - 0.38),
        z - 0.705 + 0.33 * (abs(x) - 0.38),
        0.285,
        0.242,
        0.385,
      );
      const depth = 0.719 - z - 0.34 * (abs(x) - 0.38);
      let ao = 1;
      if (well < 0.06) ao *= max(0.012, min(1, 1.15 - 5.6 * depth));
      if (abs(x) < 0.151 && y < -0.085 && y > -0.397 && z > 0.6)
        ao *= max(0.015, min(1, (z - 0.755) * 12));
      for (const h of [0.06, 0.14, 0.265]) {
        const distance = field(x + h * nx, y + h * ny, z + h * nz);
        ao *= max(0.5, min(1, 0.62 + (0.48 * distance) / h));
      }
      const v = (ids[offset] = positions.length / 3);
      positions.push(...[x, y, z].map((x) => round(x * 20000)));
      shades.push(...[nx, ny, nz].map((x) => round(x * 127)), round(ao * 255));
      for (let a = 0; a < 3; a++) {
        if (sample[offset + stride[a]] < 0 === inside) continue;
        const b = stride[(a + 1) % 3],
          c = stride[(a + 2) % 3];
        const q = ids[offset - b],
          r = ids[offset - b - c],
          s = ids[offset - c];
        if (inside) faces.push(v, q, r, v, r, s);
        else faces.push(v, s, r, v, r, q);
      }
    }
if (positions.length / 3 >= 65536) throw Error("mesh too large");
const binary = Buffer.concat(
  [
    new Uint32Array([positions.length / 3]),
    new Int16Array(positions),
    new Uint8Array(shades),
    new Uint16Array(faces),
  ].map((a) => Buffer.from(a.buffer)),
);
writeFileSync(new URL("../public/skull.bin", import.meta.url), binary);
console.log(positions.length / 3, "vertices", binary.length, "bytes");
