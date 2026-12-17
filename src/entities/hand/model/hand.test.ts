import { describe, expect, it } from 'vitest';
import type { Vec3 } from '@/shared/lib';
import { classifyGesture, GestureStabilizer } from './classify-gesture';
import { HandTracker } from './hand-tracker';
import type { HandDetection } from './types';

/** Dựng bàn tay giả (mét). 0 = duỗi, 1 = gập. Thứ tự: trỏ, giữa, áp út, út. */
function hand(curls: number[]): Vec3[] {
  const pts: Vec3[] = [
    { x: 0, y: 0, z: 0 },
    { x: -0.02, y: -0.02, z: 0 },
    { x: -0.04, y: -0.04, z: 0 },
    { x: -0.06, y: -0.05, z: 0 },
    { x: -0.08, y: -0.06, z: 0 },
  ];
  curls.forEach((curl, i) => {
    let p = { x: -0.03 + i * 0.02, y: -0.09, z: 0 };
    pts.push(p);
    let angle = 0;
    for (const len of [0.04, 0.025, 0.02]) {
      angle += curl * 1.6;
      p = { x: p.x, y: p.y - Math.cos(angle) * len, z: p.z - Math.sin(angle) * len };
      pts.push(p);
    }
  });
  return pts;
}

/** Đưa ngón cái tới sát đầu ngón trỏ. */
function thumbToIndex(pts: Vec3[]): Vec3[] {
  return pts.map((p, i) => (i === 4 ? { ...pts[8]!, x: pts[8]!.x - 0.012 } : p));
}

const rotate = (pts: Vec3[], a: number) =>
  pts.map((p) => ({
    x: p.x * Math.cos(a) - p.y * Math.sin(a),
    y: p.x * Math.sin(a) + p.y * Math.cos(a),
    z: p.z,
  }));

describe('classifyGesture', () => {
  it.each([
    ['open', hand([0, 0, 0, 0])],
    ['point', hand([0, 1, 1, 1])],
    ['pinch', thumbToIndex(hand([0.5, 0, 0, 0]))],
    ['fist', thumbToIndex(hand([1, 1, 1, 1]))],
  ])('nhận ra %s ở mọi hướng xoay', (expected, pose) => {
    for (const a of [0, 0.8, Math.PI / 2, Math.PI, -2]) {
      expect(classifyGesture(rotate(pose, a))).toBe(expected);
    }
  });

  it('không phụ thuộc cỡ tay', () => {
    const small = thumbToIndex(hand([0.5, 0, 0, 0])).map((p) => ({ x: p.x * 0.4, y: p.y * 0.4, z: p.z * 0.4 }));
    expect(classifyGesture(small)).toBe('pinch');
  });
});

describe('GestureStabilizer', () => {
  it('bỏ qua cử chỉ chỉ lóe lên một khung hình', () => {
    const s = new GestureStabilizer();
    s.update('open', 0);
    expect(s.update('open', 100)).toBe('open');
    expect(s.update('fist', 116)).toBe('open');
    expect(s.update('open', 132)).toBe('open');
    s.update('fist', 148);
    expect(s.update('fist', 270)).toBe('fist');
  });
});

describe('HandTracker', () => {
  const media = { width: 1280, height: 720 };
  const detect = (cx: number, scale = 1): HandDetection => {
    const world = hand([0, 0, 0, 0]);
    return {
      world,
      image: world.map((p) => ({ x: cx + p.x * scale, y: 0.6 + (p.y * scale * 16) / 9, z: 0 })),
    };
  };

  it('giữ đúng danh tính khi model đổi thứ tự tay', () => {
    const t = new HandTracker();
    t.update([detect(0.2), detect(0.8)], media, media, 0);
    const [a, b] = t.update([detect(0.79), detect(0.21)], media, media, 33);
    expect(a!.palm.x).toBeGreaterThan(b!.palm.x); // ảnh lật gương
  });

  it('giữ tay khi mất dấu ngắn, bỏ khi mất lâu', () => {
    const t = new HandTracker();
    t.update([detect(0.5)], media, media, 0);
    expect(t.update([], media, media, 200)).toHaveLength(1);
    expect(t.update([], media, media, 600)).toHaveLength(0);
  });

  it('đưa tay lại gần màn hình thì depth tăng', () => {
    const t = new HandTracker();
    t.update([detect(0.5, 1)], media, media, 0);
    let last = 0;
    for (let i = 1; i < 60; i++) last = t.update([detect(0.5, 1.5)], media, media, i * 33)[0]!.depth;
    expect(last).toBeGreaterThan(0.4);
  });
});
