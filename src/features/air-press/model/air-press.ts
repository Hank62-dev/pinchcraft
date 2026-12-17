import type { Vec2 } from '@/shared/lib';

const DWELL_MS = 700;

/**
 * Bấm nút từ xa: trỏ ngón tay vào phần tử có `data-air` và giữ yên.
 * Phải rời khỏi nút rồi quay lại mới bấm được lần nữa.
 */
class AirPress {
  progress = 0;
  private target: HTMLElement | null = null;
  private since = 0;
  private fired = false;

  /** Trả về true khi ngón tay đang ở trên một nút. */
  update(tip: Vec2 | null, now: number): boolean {
    const hit = tip && document.elementFromPoint(tip.x, tip.y)?.closest<HTMLElement>('[data-air]:not(:disabled)');
    const next = hit || null;
    if (next !== this.target) {
      this.target?.removeAttribute('data-air-hover');
      next?.setAttribute('data-air-hover', '');
      this.target = next;
      this.since = now;
      this.fired = false;
    }
    this.progress = next && !this.fired ? Math.min((now - this.since) / DWELL_MS, 1) : 0;
    if (next && this.progress === 1) {
      this.fired = true;
      next.click();
    }
    return next !== null;
  }
}

export const airPress = new AirPress();
