import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { ShaderMaterial } from 'three';
import { PLATE_RADIUS } from '@/entities/voxel';

const SIZE = 36;

const vertexShader = /* glsl */ `
  varying vec2 vPos;
  void main() {
    vPos = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uRadius;
  varying vec2 vPos;
  const float TAU = 6.2831853;

  float ring(float r, float at, float halfWidth) {
    float w = fwidth(r);
    return 1.0 - smoothstep(halfWidth, halfWidth + w * 1.5, abs(r - at));
  }
  /** Vạch chia đều quanh vòng tròn. */
  float ticks(float a, float count, float duty) {
    float f = abs(fract(a / TAU * count) - 0.5);
    float w = fwidth(a / TAU * count);
    return 1.0 - smoothstep(duty, duty + min(w, 0.5), f);
  }

  void main() {
    float r = length(vPos);
    float a = atan(vPos.y, vPos.x);

    // Lưới ô: vạch nằm giữa hai ô.
    vec2 g = abs(fract(vPos) - 0.5);
    vec2 w = fwidth(vPos);
    vec2 l = 1.0 - smoothstep(w * 0.4, w * 1.6, g);
    float inside = 1.0 - smoothstep(uRadius - 0.2, uRadius + 0.1, r);
    float grid = max(l.x, l.y) * inside * mix(0.42, 0.1, r / uRadius);

    float edge = uRadius + 0.55;
    float band = step(edge + 0.35, r) * step(r, edge + 0.95);
    float spin = a + uTime * 0.05;
    float light = grid;
    light += ring(r, edge, 0.035) * 0.95;
    light += band * ticks(a, 180.0, 0.09) * 0.4;
    light += step(edge + 0.35, r) * step(r, edge + 1.35) * ticks(a, 12.0, 0.012) * 0.85;
    light += ring(r, edge + 2.1, 0.1) * step(0.36, fract(spin / TAU * 3.0)) * 0.5;
    light += exp(-abs(r - edge) * 1.6) * 0.13;

    vec3 ice = vec3(0.27, 0.77, 1.0);
    float base = inside * 0.34;
    gl_FragColor = vec4(mix(vec3(0.004, 0.02, 0.035), ice, clamp(light / max(light + base, 0.001), 0.0, 1.0)), clamp(light + base, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/** Đế chiếu hologram: lưới ô, vòng chia độ và một vòng xoay chậm. */
export function ProjectorPlate() {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uRadius: { value: PLATE_RADIUS } },
      }),
    [],
  );
  const still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame((_, dt) => {
    if (!still) material.uniforms.uTime!.value += dt;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.01} material={material} renderOrder={-1}>
      <planeGeometry args={[SIZE, SIZE]} />
    </mesh>
  );
}
