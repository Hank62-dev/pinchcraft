import { clamp } from '@/shared/lib';

const HOME = { theta: 0.42, phi: 1.2, radius: 34 };

/** Đích đến của camera. ViewRig đưa camera tới đây một cách mượt mà. */
export const viewGoal = { ...HOME };

export function orbitBy(dxPixels: number, dyPixels: number) {
  viewGoal.theta -= dxPixels * 0.006;
  viewGoal.phi = clamp(viewGoal.phi - dyPixels * 0.005, 0.12, Math.PI / 2 - 0.04);
}

export function zoomBy(factor: number) {
  viewGoal.radius = clamp(viewGoal.radius * factor, 10, 62);
}

export function resetView() {
  const turns = Math.round((viewGoal.theta - HOME.theta) / (2 * Math.PI));
  Object.assign(viewGoal, HOME, { theta: HOME.theta + turns * 2 * Math.PI });
}
