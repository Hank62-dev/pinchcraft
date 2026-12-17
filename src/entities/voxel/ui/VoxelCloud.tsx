import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4, ShaderMaterial } from 'three';
import { colorHex } from '../model/palette';
import type { Voxels } from '../model/structure';

const vertexShader = /* glsl */ `
  attribute vec3 aColor;
  attribute float aBirth;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  varying float vFlash;

  void main() {
    float t = clamp((uTime - aBirth) / 0.28, 0.0, 1.0);
    float eased = 1.0 - pow(1.0 - t, 3.0);
    vColor = aColor;
    vNormal = normalize(normal);
    vUv = uv;
    vFlash = (1.0 - t) * step(aBirth, uTime);
    vec3 local = position * (t == 0.0 ? 0.0 : mix(0.6, 0.97, eased));
    vec4 world = modelMatrix * instanceMatrix * vec4(local, 1.0);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uXray;
  uniform float uHeld;
  varying vec3 vColor;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec2 vUv;
  varying float vFlash;

  void main() {
    vec2 toEdge = min(vUv, 1.0 - vUv);
    float d = min(toEdge.x, toEdge.y);
    float w = fwidth(d);
    float line = 1.0 - smoothstep(w, w * 2.4, d);
    float glow = exp(-d * 11.0);
    float light = 0.5 + 0.5 * dot(vNormal, normalize(vec3(0.35, 0.85, 0.55)));
    float rim = pow(1.0 - abs(dot(vNormal, vView)), 2.0);

    vec3 edge = mix(vColor * 1.25 + 0.08, vec3(1.0, 0.45, 0.05), uHeld);
    vec3 body = vColor * (0.1 + 0.48 * light * light);
    vec3 col = body + edge * (line * 0.75 + glow * 0.22 + rim * 0.18) + vFlash * 0.7;
    float alpha = mix(0.94, 0.08 + line * 0.7 + glow * 0.15, uXray);
    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;

/** Lần dựng đầu, công trình hiện dần từ dưới lên. */
const REVEAL_PER_LEVEL = 0.055;
const seconds = () => performance.now() / 1000;

interface Props {
  voxels: Voxels;
  xray?: boolean;
  held?: boolean;
}

/** Vẽ mọi khối bằng một draw call. */
export function VoxelCloud({ voxels, xray = false, held = false }: Props) {
  const births = useRef<Map<string, number> | null>(null);
  const capacity = 2 ** Math.ceil(Math.log2(Math.max(voxels.size, 256)));

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        uniforms: { uTime: { value: 0 }, uXray: { value: 0 }, uHeld: { value: 0 } },
      }),
    [],
  );
  const mesh = useMemo(() => {
    const geometry = new BoxGeometry(1, 1, 1);
    for (const [name, size] of [['aColor', 3], ['aBirth', 1]] as const) {
      const attribute = new InstancedBufferAttribute(new Float32Array(capacity * size), size);
      attribute.setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
    }
    const m = new InstancedMesh(geometry, material, capacity);
    m.frustumCulled = false;
    m.raycast = () => {};
    return m;
  }, [capacity, material]);

  useEffect(() => () => {
    mesh.geometry.dispose();
    mesh.dispose();
  }, [mesh]);
  useEffect(() => () => material.dispose(), [material]);

  useLayoutEffect(() => {
    const colors = mesh.geometry.getAttribute('aColor') as InstancedBufferAttribute;
    const birthAttr = mesh.geometry.getAttribute('aBirth') as InstancedBufferAttribute;
    const matrix = new Matrix4();
    const color = new Color();
    const previous = births.current;
    const next = new Map<string, number>();
    const now = seconds();
    let i = 0;
    for (const [key, v] of voxels) {
      // Khối đang cầm đã tồn tại từ trước nên không hiện lại từ đầu.
      const birth = previous?.get(key) ?? (held ? 0 : previous ? now : now + 0.15 + v.y * REVEAL_PER_LEVEL);
      next.set(key, birth);
      mesh.setMatrixAt(i, matrix.makeTranslation(v.x, v.y + 0.5, v.z));
      color.set(colorHex(v.color));
      colors.setXYZ(i, color.r, color.g, color.b);
      birthAttr.setX(i, birth);
      i++;
    }
    births.current = next;
    mesh.count = voxels.size;
    mesh.instanceMatrix.needsUpdate = true;
    colors.needsUpdate = true;
    birthAttr.needsUpdate = true;
  }, [voxels, mesh, held]);

  useFrame(() => {
    const u = material.uniforms;
    u.uTime!.value = seconds();
    u.uXray!.value = xray ? 1 : 0;
    u.uHeld!.value = held ? 1 : 0;
    material.depthWrite = !xray;
  });

  return <primitive object={mesh} />;
}
