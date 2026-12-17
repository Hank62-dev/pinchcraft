import { Canvas, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { ViewRig } from '@/features/orbit-view';
import { SculptScene } from '@/features/sculpt';
import { onHands } from '@/features/track-hands';
import { handInteraction } from '../model/hand-interaction';
import { bindPointer } from '../model/pointer-input';
import { HandHud } from './HandHud';
import { ProjectorPlate } from './ProjectorPlate';
import css from './Workbench.module.css';

/** Bàn dựng: cảnh 3D, điều khiển bằng tay/chuột, và HUD bám theo tay. */
export function Workbench({ active }: { active: boolean }) {
  return (
    <>
      <Canvas
        className={css.stage}
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.5, far: 300 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        aria-label="Không gian dựng khối 3D"
      >
        <ViewRig idle={!active} />
        <ProjectorPlate />
        <SculptScene />
        {active && <Controls />}
      </Canvas>
      {active && <HandHud />}
    </>
  );
}

function Controls() {
  const camera = useThree((s) => s.camera);
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => bindPointer(el, camera), [el, camera]);
  useEffect(() => onHands((hands, now) => handInteraction.update(hands, camera, now)), [camera]);
  return null;
}
