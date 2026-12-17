import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BoxGeometry, Color, EdgesGeometry, type Group, type LineBasicMaterial, type MeshBasicMaterial } from 'three';
import { cellKey, useStructure, VoxelCloud } from '@/entities/voxel';
import { sculptor } from '../model/sculptor';
import { useTool, type Tool } from '../model/tool-store';

/** Công trình, cụm khối đang cầm và khung xem trước. */
export function SculptScene() {
  const voxels = useStructure((s) => s.voxels);
  const { held, xray } = useTool();
  const resting = useMemo(() => {
    if (!held) return voxels;
    return new Map([...voxels].filter(([key]) => !held.has(key)));
  }, [voxels, held]);
  const heldGroup = useRef<Group>(null);

  useFrame((_, dt) => {
    const { x, y, z } = sculptor.heldOffset;
    heldGroup.current?.position.lerp({ x, y, z }, 1 - Math.exp(-dt * 22));
  });

  return (
    <>
      <VoxelCloud voxels={resting} xray={xray} />
      {held && (
        <group ref={heldGroup}>
          <VoxelCloud voxels={held} held />
        </group>
      )}
      <AimMarker />
    </>
  );
}

const AIM_COLOR: Record<Tool, string> = { place: '#c9f1ff', paint: '#f5b23d', erase: '#ff5a4d' };
const ACTIVE = new Color('#f5b23d');

/** Khung ô sắp tác động, kèm bóng chiếu thẳng xuống đế để dễ đoán độ sâu. */
function AimMarker() {
  const root = useRef<Group>(null);
  const foot = useRef<Group>(null);
  const drop = useRef<Group>(null);
  const line = useRef<LineBasicMaterial>(null);
  const fill = useRef<MeshBasicMaterial>(null);
  const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(1.04, 1.04, 1.04)), []);

  useFrame(() => {
    const { aim } = sculptor;
    if (!root.current || !foot.current || !drop.current) return;
    root.current.visible = foot.current.visible = aim !== null;
    if (!aim) return;
    const { tool } = useTool.getState();
    root.current.position.set(aim.x, aim.y + 0.5, aim.z);
    foot.current.position.set(aim.x, 0.03, aim.z);
    drop.current.visible = aim.y > 0;
    drop.current.scale.y = Math.max(aim.y, 0.001);
    line.current?.color.set(AIM_COLOR[tool]);
    if (sculptor.stroking && tool === 'place') line.current?.color.copy(ACTIVE);
    if (fill.current) {
      fill.current.color.copy(line.current!.color);
      // Ô đã có khối thì chỉ viền, tránh phủ lên màu khối.
      fill.current.opacity = useStructure.getState().voxels.has(cellKey(aim)) ? 0 : 0.22;
    }
  });

  return (
    <>
      <group ref={root} visible={false}>
        <lineSegments geometry={edges} renderOrder={3}>
          <lineBasicMaterial ref={line} transparent depthTest={false} />
        </lineSegments>
        <mesh renderOrder={2}>
          <boxGeometry args={[1, 1, 1]} />
          <meshBasicMaterial ref={fill} transparent depthWrite={false} />
        </mesh>
      </group>
      <group ref={foot} visible={false}>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.5, 0.58, 4, 1, Math.PI / 4]} />
          <meshBasicMaterial color="#8fe3ff" transparent opacity={0.8} depthWrite={false} />
        </mesh>
        <group ref={drop}>
          <mesh position-y={0.5}>
            <cylinderGeometry args={[0.02, 0.02, 1, 6, 1, true]} />
            <meshBasicMaterial color="#8fe3ff" transparent opacity={0.55} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </>
  );
}
