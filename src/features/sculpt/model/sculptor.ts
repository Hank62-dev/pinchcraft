import {
  castRay,
  cellAt,
  cellCenter,
  cellKey,
  cellsBetween,
  connectedGroup,
  inBounds,
  moveGroup,
  paintCells,
  useStructure,
  type Cell,
} from '@/entities/voxel';
import type { Ray, Vec3 } from '@/shared/lib';
import { notify } from '@/shared/ui';
import { useTool } from './tool-store';

interface Stroke {
  last: Cell;
  /** Mặt phẳng khóa nét vẽ, để khối mới không chồng dần về phía người xem. */
  normal: Vec3 | null;
}

/**
 * Mọi thao tác lên công trình, dùng chung cho tay và chuột.
 * `reach` là điểm trong không gian ở độ sâu của tay, chỉ dùng cho chế độ tự do.
 */
class Sculptor {
  /** Ô sẽ chịu tác động nếu chụm tay lúc này. Đọc mỗi khung hình khi vẽ. */
  aim: Cell | null = null;
  heldOffset: Vec3 = { x: 0, y: 0, z: 0 };
  private stroke: Stroke | null = null;

  get stroking() {
    return this.stroke !== null;
  }

  aimAt(ray: Ray, reach: Vec3 | null) {
    this.aim = this.resolve(ray, reach)?.cell ?? null;
  }

  clearAim() {
    this.aim = null;
  }

  /** Bắt đầu hoặc kéo tiếp nét. Chưa trỏ trúng chỗ hợp lệ thì chờ. */
  draw(ray: Ray, reach: Vec3 | null) {
    if (this.stroke) {
      const cell = this.follow(this.stroke, ray, reach);
      if (!cell) return;
      const path = cellsBetween(this.stroke.last, cell);
      this.stroke.last = cell;
      this.aim = cell;
      if (path.length) this.apply(path);
      return;
    }
    const target = this.resolve(ray, reach);
    this.aim = target?.cell ?? null;
    if (!target) return;
    this.stroke = { last: target.cell, normal: target.normal };
    useStructure.getState().beginStroke();
    this.apply([target.cell]);
  }

  finish() {
    if (!this.stroke) return;
    this.stroke = null;
    useStructure.getState().endStroke();
  }

  cancel() {
    if (!this.stroke) return;
    this.stroke = null;
    useStructure.getState().cancelStroke();
  }

  grab(key: string): boolean {
    const group = connectedGroup(useStructure.getState().voxels, key);
    if (!group.size) return false;
    this.heldOffset = { x: 0, y: 0, z: 0 };
    this.aim = null;
    useTool.setState({ held: group });
    return true;
  }

  moveHeld(offset: Vec3) {
    const { held } = useTool.getState();
    if (!held) return;
    let lowest = Infinity;
    for (const v of held.values()) lowest = Math.min(lowest, v.y);
    this.heldOffset = { ...offset, y: Math.max(offset.y, -lowest) };
  }

  drop() {
    const { held } = useTool.getState();
    if (!held) return;
    useTool.setState({ held: null });
    const delta = {
      x: Math.round(this.heldOffset.x),
      y: Math.round(this.heldOffset.y),
      z: Math.round(this.heldOffset.z),
    };
    if (!delta.x && !delta.y && !delta.z) return;
    const { voxels, commit } = useStructure.getState();
    const result = moveGroup(voxels, held, delta);
    if (result.ok) commit(result.patch);
    else if (result.reason === 'blocked') notify('Chỗ đó đã có khối nên cụm khối về vị trí cũ.', 'error');
    else notify('Cụm khối vượt ra ngoài đế nên về vị trí cũ.', 'error');
  }

  private resolve(ray: Ray, reach: Vec3 | null): { cell: Cell; normal: Vec3 | null } | null {
    const { voxels } = useStructure.getState();
    const { tool, depthMode } = useTool.getState();
    if (depthMode === 'free' && reach) {
      const cell = cellAt({ ...reach, y: Math.max(0, reach.y) });
      return inBounds(cell) && voxels.has(cellKey(cell)) === (tool !== 'place') ? { cell, normal: null } : null;
    }
    const hit = castRay(ray, (key) => voxels.has(key));
    const cell = tool === 'place' ? hit?.adjacent : hit?.cell;
    return hit && cell && inBounds(cell) ? { cell, normal: hit.normal } : null;
  }

  private follow({ last, normal }: Stroke, ray: Ray, reach: Vec3 | null): Cell | null {
    if (!normal) {
      const cell = reach && cellAt({ ...reach, y: Math.max(0, reach.y) });
      return cell && inBounds(cell) ? cell : null;
    }
    const { origin: o, direction: d } = ray;
    const c = cellCenter(last);
    const facing = d.x * normal.x + d.y * normal.y + d.z * normal.z;
    // Nhìn gần song song với mặt phẳng thì nhích tay một chút đã văng rất xa.
    if (Math.abs(facing) < 0.06) return null;
    const t = ((c.x - o.x) * normal.x + (c.y - o.y) * normal.y + (c.z - o.z) * normal.z) / facing;
    if (t <= 0) return null;
    const cell = cellAt({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t });
    if (normal.x) cell.x = last.x;
    if (normal.y) cell.y = last.y;
    if (normal.z) cell.z = last.z;
    return inBounds(cell) ? cell : null;
  }

  private apply(cells: Cell[]) {
    const { voxels, commit } = useStructure.getState();
    const { tool, color } = useTool.getState();
    const targets = cells.filter((c) => voxels.has(cellKey(c)) === (tool !== 'place'));
    commit(paintCells(voxels, targets, tool === 'erase' ? null : color));
  }
}

export const sculptor = new Sculptor();
