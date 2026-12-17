import type { Ray, Vec3 } from '@/shared/lib';

/** Ô (x, y, z) chiếm [x-½, x+½] × [y, y+1] × [z-½, z+½]. Mặt đế ở y = 0. */
export type Cell = Vec3;

export const PLATE_RADIUS = 12.5;
export const MAX_HEIGHT = 22;

export const cellKey = (c: Cell) => `${c.x},${c.y},${c.z}`;

export const inBounds = (c: Cell) =>
  c.y >= 0 && c.y < MAX_HEIGHT && Math.hypot(c.x, c.z) <= PLATE_RADIUS;

/** `+ 0` biến -0 thành 0 để so sánh ô luôn đúng. */
export const cellAt = (p: Vec3): Cell => ({
  x: Math.round(p.x) + 0,
  y: Math.floor(p.y) + 0,
  z: Math.round(p.z) + 0,
});

export const cellCenter = (c: Cell): Vec3 => ({ x: c.x, y: c.y + 0.5, z: c.z });

export interface RayHit {
  /** Khối bị trúng, hoặc null nếu trúng mặt đế. */
  cell: Cell | null;
  /** Ô trống sát mặt bị trúng. */
  adjacent: Cell;
  normal: Vec3;
}

/** Đi dọc tia qua từng ô (Amanatides & Woo) tới khối đầu tiên hoặc mặt đế. */
export function castRay(ray: Ray, has: (key: string) => boolean, maxDistance = 140): RayHit | null {
  const { origin: o, direction: d } = ray;
  const pos = [o.x + 0.5, o.y, o.z + 0.5];
  const dir = [d.x, d.y, d.z];
  const cell = pos.map(Math.floor);
  const step = dir.map(Math.sign);
  const delta = dir.map((v) => (v === 0 ? Infinity : Math.abs(1 / v)));
  const next = dir.map((v, i) =>
    v === 0 ? Infinity : (v > 0 ? cell[i]! + 1 - pos[i]! : pos[i]! - cell[i]!) * delta[i]!,
  );
  let t = 0;
  let axis = -1;

  while (t <= maxDistance) {
    const here: Cell = { x: cell[0]! + 0, y: cell[1]! + 0, z: cell[2]! + 0 };
    const normal: Vec3 = { x: 0, y: 0, z: 0 };
    if (axis >= 0) normal[(['x', 'y', 'z'] as const)[axis]!] = -step[axis]! + 0;

    if (here.y < 0) {
      if (axis !== 1 || step[1]! > 0) return null;
      const adjacent = { ...here, y: 0 };
      return inBounds(adjacent) ? { cell: null, adjacent, normal } : null;
    }
    if (axis >= 0 && has(cellKey(here))) {
      return {
        cell: here,
        adjacent: { x: here.x + normal.x, y: here.y + normal.y, z: here.z + normal.z },
        normal,
      };
    }
    axis = next[0]! < next[1]! ? (next[0]! < next[2]! ? 0 : 2) : next[1]! < next[2]! ? 1 : 2;
    t = next[axis]!;
    cell[axis]! += step[axis]!;
    next[axis]! += delta[axis]!;
  }
  return null;
}

/** Các ô nằm giữa hai ô, để nét vẽ không bị đứt khi tay di nhanh. */
export function cellsBetween(a: Cell, b: Cell): Cell[] {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), Math.abs(b.z - a.z));
  return Array.from({ length: steps }, (_, i) => {
    const t = (i + 1) / steps;
    return {
      x: Math.round(a.x + (b.x - a.x) * t) + 0,
      y: Math.round(a.y + (b.y - a.y) * t) + 0,
      z: Math.round(a.z + (b.z - a.z) * t) + 0,
    };
  });
}
