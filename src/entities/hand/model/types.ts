import type { Vec2, Vec3 } from '@/shared/lib';

export type Gesture = 'pinch' | 'fist' | 'point' | 'open' | 'rest';

/** Một bàn tay vừa được model nhận ra, chưa lọc. */
export interface HandDetection {
  /** 21 điểm, chuẩn hóa 0..1 theo khung hình camera. */
  image: Vec3[];
  /** 21 điểm, đơn vị mét, gốc ở giữa bàn tay. */
  world: Vec3[];
}

export interface HandSnapshot {
  id: 0 | 1;
  /** 21 điểm đã lọc, pixel màn hình. */
  points: Vec2[];
  gesture: Gesture;
  /** 0 = ngón cái và trỏ xa nhau, 1 = đã chạm. */
  pinch: number;
  /** Tay tiến về phía màn hình so với lúc xuất hiện: > 0, lùi lại: < 0. */
  depth: number;
  pinchPoint: Vec2;
  palm: Vec2;
  tip: Vec2;
  /** Bán kính lòng bàn tay, pixel. */
  palmRadius: number;
  /** Góc cổ tay → ngón giữa, radian. */
  roll: number;
}
