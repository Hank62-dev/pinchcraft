import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { colorHex, deserialize, serialize, useStructure, type Voxels } from '@/entities/voxel';
import { notify } from '@/shared/ui';

export function saveFile() {
  download(new Blob([serialize(useStructure.getState().voxels)], { type: 'application/json' }), 'json');
  notify('Đã lưu công trình.');
}

export async function openFile(file: File) {
  const voxels = deserialize(await file.text());
  if (!voxels) {
    notify('File này không phải công trình Hand Build.', 'error');
    return;
  }
  useStructure.getState().replaceAll(voxels);
  notify(`Đã mở ${voxels.size} khối.`);
}

/** GLB giữ màu, dùng cho Blender, game. */
export async function exportGlb() {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const scene = toScene(useStructure.getState().voxels);
  const data = (await new GLTFExporter().parseAsync(scene, { binary: true })) as ArrayBuffer;
  download(new Blob([data], { type: 'model/gltf-binary' }), 'glb');
  notify('Đã xuất GLB.');
}

/** STL dùng cho in 3D: 1 khối = 5 mm, trục Z hướng lên. */
export async function exportStl() {
  const { STLExporter } = await import('three/addons/exporters/STLExporter.js');
  const scene = toScene(useStructure.getState().voxels);
  scene.rotation.x = Math.PI / 2;
  scene.scale.setScalar(5);
  scene.updateMatrixWorld(true);
  const data = new STLExporter().parse(scene, { binary: true });
  download(new Blob([data as DataView<ArrayBuffer>], { type: 'model/stl' }), 'stl');
  notify('Đã xuất STL, mỗi khối 5 mm.');
}

const FACES = [
  { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
] as const;

/** Một mesh cho mỗi màu, chỉ giữ mặt ngoài nên vỏ kín, in 3D được. */
function toScene(voxels: Voxels) {
  const byColor = new Map<string, { position: number[]; normal: number[] }>();
  for (const v of voxels.values()) {
    const hex = colorHex(v.color);
    let part = byColor.get(hex);
    if (!part) byColor.set(hex, (part = { position: [], normal: [] }));
    for (const { n, v: corners } of FACES) {
      if (voxels.has(`${v.x + n[0]},${v.y + n[1]},${v.z + n[2]}`)) continue;
      for (const i of [0, 1, 2, 0, 2, 3] as const) {
        const c = corners[i];
        part.position.push(v.x + c[0] - 0.5, v.y + c[1], v.z + c[2] - 0.5);
        part.normal.push(...n);
      }
    }
  }
  const scene = new Group();
  for (const [hex, { position, normal }] of byColor) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3));
    scene.add(new Mesh(geometry, new MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0.1 })));
  }
  return scene;
}

function download(blob: Blob, extension: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `hand-build-${new Date().toISOString().slice(0, 10)}.${extension}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
