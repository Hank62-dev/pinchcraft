import type { Camera, Vector3 } from 'three';
import { castRay, useStructure } from '@/entities/voxel';
import { sculptor } from '@/features/sculpt';
import type { Vec2 } from '@/shared/lib';
import { depthOf, nearestVoxel, pointAtDepth, rayAt } from './projection';

/** Nhấc một cụm khối và kéo nó theo con trỏ, giữ nguyên độ sâu lúc nhấc. */
export class GroupDrag {
  private readonly depth: number;
  private readonly start: Vector3;

  private constructor(camera: Camera, at: Vec2, depth: number) {
    this.depth = depth;
    this.start = pointAtDepth(camera, at, depth);
  }

  static begin(camera: Camera, at: Vec2, reachPixels: number): GroupDrag | null {
    const { voxels } = useStructure.getState();
    const hit = castRay(rayAt(camera, at), (k) => voxels.has(k))?.cell;
    const key = hit ? `${hit.x},${hit.y},${hit.z}` : nearestVoxel(camera, voxels, at, reachPixels);
    const voxel = key && voxels.get(key);
    if (!voxel || !sculptor.grab(key)) return null;
    return new GroupDrag(camera, at, depthOf(camera, voxel));
  }

  move(camera: Camera, to: Vec2, push: number) {
    sculptor.moveHeld(pointAtDepth(camera, to, this.depth + push).sub(this.start));
  }
}
