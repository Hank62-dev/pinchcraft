import { Vector3, type Camera } from 'three';
import { cellCenter, type Voxels } from '@/entities/voxel';
import { distance2, type Ray, type Vec2, type Vec3 } from '@/shared/lib';

const toNdc = (p: Vec2) =>
  new Vector3((p.x / window.innerWidth) * 2 - 1, 1 - (p.y / window.innerHeight) * 2, 0.5);

export function rayAt(camera: Camera, p: Vec2): Ray {
  const origin = camera.position.clone();
  return { origin, direction: toNdc(p).unproject(camera).sub(origin).normalize() };
}

/** Điểm nằm dưới pixel `p`, cách camera `depth` theo hướng nhìn. */
export function pointAtDepth(camera: Camera, p: Vec2, depth: number): Vector3 {
  const { origin, direction } = rayAt(camera, p);
  const forward = camera.getWorldDirection(new Vector3());
  const along = forward.dot(direction as Vector3);
  return (origin as Vector3).clone().addScaledVector(direction as Vector3, depth / along);
}

export function depthOf(camera: Camera, point: Vec3): number {
  return new Vector3(point.x, point.y, point.z).sub(camera.position).dot(camera.getWorldDirection(new Vector3()));
}

/** Khối gần điểm trên màn hình nhất, ưu tiên khối ở phía trước. */
export function nearestVoxel(camera: Camera, voxels: Voxels, p: Vec2, maxPixels: number): string | null {
  let best: string | null = null;
  let bestScore = Infinity;
  for (const [key, v] of voxels) {
    const center = cellCenter(v);
    const s = new Vector3(center.x, center.y, center.z).project(camera);
    const gap = distance2(p, { x: ((s.x + 1) / 2) * window.innerWidth, y: ((1 - s.y) / 2) * window.innerHeight });
    if (gap > maxPixels) continue;
    const score = gap + depthOf(camera, center) * 6;
    if (score < bestScore) {
      bestScore = score;
      best = key;
    }
  }
  return best;
}
