import { describe, expect, it } from 'vitest';
import { coverMirrored, OneEuro } from './index';

describe('coverMirrored', () => {
  const media = { width: 1280, height: 720 };
  it('tâm khung hình luôn nằm giữa màn hình', () => {
    const p = coverMirrored({ x: 0.5, y: 0.5 }, media, { width: 400, height: 800 });
    expect(p.x).toBeCloseTo(200);
    expect(p.y).toBeCloseTo(400);
  });
  it('lật gương và bù phần video bị cắt', () => {
    const p = coverMirrored({ x: 0, y: 0 }, media, { width: 720, height: 720 });
    expect(p.x).toBeCloseTo(1000);
    expect(p.y).toBeCloseTo(0);
  });
});

describe('OneEuro', () => {
  it('giảm rung khi đứng yên nhưng vẫn theo kịp khi di chuyển', () => {
    const f = new OneEuro(1.6, 0.012);
    const still = Array.from({ length: 60 }, (_, i) => f.next(100 + (i % 2 ? 3 : -3), i * 33)).slice(-10);
    expect(Math.max(...still) - Math.min(...still)).toBeLessThan(3);
    let v = 0;
    for (let i = 60; i < 75; i++) v = f.next(600, i * 33);
    expect(v).toBeGreaterThan(585);
  });
});
