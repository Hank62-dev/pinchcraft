import type { Vec3 } from '@/shared/lib';
import { cellKey, inBounds, type Cell } from './grid';
import { isColorId, type ColorId } from './palette';

export interface Voxel extends Cell {
  color: ColorId;
}
export type Voxels = ReadonlyMap<string, Voxel>;

interface Change {
  before: Voxel | null;
  after: Voxel | null;
}
/** Thay đổi đảo ngược được: trạng thái trước và sau của từng ô. */
export type Patch = ReadonlyMap<string, Change>;

export function applyPatch(voxels: Voxels, patch: Patch, side: keyof Change): Voxels {
  const next = new Map(voxels);
  for (const [key, change] of patch) {
    const v = change[side];
    if (v) next.set(key, v);
    else next.delete(key);
  }
  return next;
}

/** Gộp hai thay đổi liên tiếp thành một bước hoàn tác. */
export function mergePatches(first: Patch, second: Patch): Patch {
  const merged = new Map(first);
  for (const [key, change] of second) {
    merged.set(key, { before: (merged.get(key) ?? change).before, after: change.after });
  }
  return merged;
}

/** Đặt hoặc xóa (color = null) một loạt ô. Bỏ ô ngoài biên và ô không đổi. */
export function paintCells(voxels: Voxels, cells: Iterable<Cell>, color: ColorId | null): Patch {
  const patch = new Map<string, Change>();
  for (const { x, y, z } of cells) {
    const key = cellKey({ x, y, z });
    const before = voxels.get(key) ?? null;
    if (!inBounds({ x, y, z }) || (before?.color ?? null) === color) continue;
    patch.set(key, { before, after: color && { x, y, z, color } });
  }
  return patch;
}

export function replacePatch(from: Voxels, to: Voxels): Patch {
  const patch = new Map<string, Change>();
  for (const [key, v] of from) patch.set(key, { before: v, after: null });
  for (const [key, v] of to) patch.set(key, { before: from.get(key) ?? null, after: v });
  return patch;
}

const NEIGHBOURS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;

/** Cụm khối dính mặt với khối bắt đầu. */
export function connectedGroup(voxels: Voxels, start: string): Voxels {
  const group = new Map<string, Voxel>();
  const queue = [start];
  while (queue.length) {
    const key = queue.pop()!;
    const v = voxels.get(key);
    if (!v || group.has(key)) continue;
    group.set(key, v);
    for (const [x, y, z] of NEIGHBOURS) queue.push(cellKey({ x: v.x + x, y: v.y + y, z: v.z + z }));
  }
  return group;
}

export type MoveResult = { ok: true; patch: Patch } | { ok: false; reason: 'blocked' | 'outside' };

export function moveGroup(voxels: Voxels, group: Voxels, delta: Vec3): MoveResult {
  const patch = new Map<string, Change>();
  for (const [key, v] of group) patch.set(key, { before: v, after: null });
  for (const v of group.values()) {
    const moved = { ...v, x: v.x + delta.x, y: v.y + delta.y, z: v.z + delta.z };
    const key = cellKey(moved);
    if (!inBounds(moved)) return { ok: false, reason: 'outside' };
    if (voxels.has(key) && !group.has(key)) return { ok: false, reason: 'blocked' };
    patch.set(key, { before: voxels.get(key) ?? null, after: moved });
  }
  return { ok: true, patch };
}

/** Kích thước bao ngoài: rộng × cao × sâu. */
export function measure(voxels: Voxels): Vec3 {
  const size = { x: 0, y: 0, z: 0 };
  if (!voxels.size) return size;
  for (const axis of ['x', 'y', 'z'] as const) {
    let min = Infinity;
    let max = -Infinity;
    for (const v of voxels.values()) {
      min = Math.min(min, v[axis]);
      max = Math.max(max, v[axis]);
    }
    size[axis] = max - min + 1;
  }
  return size;
}

const FORMAT = 'pinchcraft/1';

export const serialize = (voxels: Voxels): string =>
  JSON.stringify({ format: FORMAT, voxels: [...voxels.values()].map((v) => [v.x, v.y, v.z, v.color]) });

/** Đọc dữ liệu từ file hoặc localStorage. Trả null nếu không phải công trình hợp lệ. */
export function deserialize(text: string): Voxels | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const { format, voxels } = data as { format?: unknown; voxels?: unknown };
  if (format !== FORMAT || !Array.isArray(voxels)) return null;

  const result = new Map<string, Voxel>();
  for (const row of voxels as unknown[]) {
    if (!Array.isArray(row)) return null;
    const [x, y, z, color] = row as unknown[];
    if (!isInt(x) || !isInt(y) || !isInt(z) || !isColorId(color)) return null;
    const v: Voxel = { x, y, z, color };
    if (!inBounds(v)) return null;
    result.set(cellKey(v), v);
  }
  return result;
}

const isInt = (v: unknown): v is number => Number.isInteger(v);

/** Công trình mẫu cho lần mở đầu tiên: lò phản ứng đứng trên bệ. */
export function sampleStructure(): Voxels {
  const result = new Map<string, Voxel>();
  const add = (x: number, y: number, z: number, color: ColorId) =>
    result.set(cellKey({ x, y, z }), { x, y, z, color });

  for (let x = -6; x <= 6; x++) {
    for (let y = -6; y <= 6; y++) {
      const r = Math.hypot(x, y);
      const spoke = x === 0 || y === 0 || Math.abs(x) === Math.abs(y);
      if (r <= 1.5) add(x, y + 8, 0, 'white');
      else if (r > 2.6 && r <= 3.7) add(x, y + 8, 0, 'ice');
      else if (r > 4.9 && r <= 6.4) add(x, y + 8, 0, 'steel');
      else if (r > 1.5 && r <= 4.9 && spoke) add(x, y + 8, 0, 'gold');
    }
  }
  for (let x = -4; x <= 4; x++) {
    for (let z = -2; z <= 2; z++) {
      add(x, 0, z, 'steel');
      if (Math.abs(x) <= 2 && Math.abs(z) <= 1) add(x, 1, z, 'steel');
    }
  }
  return result;
}
