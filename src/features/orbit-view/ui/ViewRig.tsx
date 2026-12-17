import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { MathUtils, type PerspectiveCamera } from 'three';
import { viewGoal } from '../model/view';

const TARGET_Y = 5.6;
/** Màn hình chờ dời công trình (phần bề ngang hoặc bề cao) để chừa chỗ cho tiêu đề. */
const IDLE_SHIFT = 0.2;
const IDLE_LIFT = 0.2;

/** `idle`: màn hình chờ, công trình tự xoay chậm và nằm lệch phải. */
export function ViewRig({ idle }: { idle: boolean }) {
  const view = useRef({ ...viewGoal, shift: 0, lift: 0 });
  const still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useFrame(({ camera, size }, dt) => {
    if (idle && !still) viewGoal.theta += Math.min(dt, 0.1) * 0.12;
    const v = view.current;
    for (const k of ['theta', 'phi', 'radius'] as const) v[k] = MathUtils.damp(v[k], viewGoal[k], 11, dt);
    const aspect = size.width / size.height;
    const speed = still ? 1000 : 4;
    v.shift = MathUtils.damp(v.shift, idle && aspect > 1.1 ? IDLE_SHIFT : 0, speed, dt);
    v.lift = MathUtils.damp(v.lift, idle && aspect <= 1.1 ? IDLE_LIFT : 0, speed, dt);

    // Màn hình dọc hẹp hơn nên lùi ra cho vừa công trình.
    const r = v.radius * Math.max(1, 1.15 / aspect);
    camera.position.set(
      r * Math.sin(v.phi) * Math.sin(v.theta),
      TARGET_Y + r * Math.cos(v.phi),
      r * Math.sin(v.phi) * Math.cos(v.theta),
    );
    camera.lookAt(0, TARGET_Y, 0);
    camera.updateMatrixWorld();
    (camera as PerspectiveCamera).setViewOffset(size.width, size.height, -v.shift * size.width, v.lift * size.height, size.width, size.height);
  }, -1);
  return null;
}
