import { clamp, distance3, type Vec3 } from '@/shared/lib';
import type { Gesture } from './types';

// Đo trên ảnh thật: tay khép hờ khoảng 0.37, chạm hẳn dưới 0.2.
const PINCH_ON = 0.26;
const PINCH_OFF = 0.42;
const CURLED = 0.62;
const EXTENDED = 0.82;

/**
 * Độ duỗi của ngón: 1 = thẳng, ~0.3 = gập vào lòng bàn tay.
 * Là tỉ lệ độ dài nên không phụ thuộc hướng tay hay khoảng cách tới camera.
 */
function straightness(world: Vec3[], base: number): number {
  let length = 0;
  for (let i = base; i < base + 3; i++) length += distance3(world[i]!, world[i + 1]!);
  return length === 0 ? 0 : distance3(world[base]!, world[base + 3]!) / length;
}

/** Khoảng hở ngón cái - ngón trỏ, tính theo chiều dài lòng bàn tay. */
const pinchGap = (world: Vec3[]) =>
  distance3(world[4]!, world[8]!) / Math.max(distance3(world[0]!, world[9]!), 1e-6);

export const pinchCloseness = (world: Vec3[]) => clamp(1 - (pinchGap(world) - PINCH_ON) / 0.6, 0, 1);

/** `current` tạo độ trễ: đang chụm thì phải hở rõ ràng mới tính là thả. */
export function classifyGesture(world: Vec3[], current: Gesture = 'rest'): Gesture {
  const index = straightness(world, 5);
  const others = [9, 13, 17].map((base) => straightness(world, base));
  const pinching = current === 'pinch';
  // Khi nắm tay, ngón cái cũng sát ngón trỏ. Ngón trỏ gập hẳn thì không phải chụm.
  if (pinchGap(world) < (pinching ? PINCH_OFF : PINCH_ON) && index > (pinching ? 0.5 : CURLED)) {
    return 'pinch';
  }
  if (others.every((s) => s < CURLED)) {
    if (index < CURLED) return 'fist';
    if (index > EXTENDED) return 'point';
  }
  return index > EXTENDED && others.every((s) => s > EXTENDED) ? 'open' : 'rest';
}

const HOLD_MS: Record<Gesture, number> = { pinch: 45, fist: 110, point: 130, open: 90, rest: 90 };

/** Chỉ đổi cử chỉ khi cử chỉ mới giữ đủ lâu, tránh nhảy qua lại giữa các khung hình. */
export class GestureStabilizer {
  current: Gesture = 'rest';
  private candidate: Gesture = 'rest';
  private since = 0;

  update(raw: Gesture, now: number): Gesture {
    if (raw !== this.candidate) {
      this.candidate = raw;
      this.since = now;
    }
    if (raw !== this.current && now - this.since >= HOLD_MS[raw]) this.current = raw;
    return this.current;
  }
}
