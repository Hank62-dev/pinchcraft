/**
 * One Euro Filter: lọc mạnh khi tay gần đứng yên (hết rung),
 * lọc nhẹ khi tay di chuyển nhanh (không trễ).
 */
export class OneEuro {
  private value: number | null = null;
  private slope = 0;
  private time = 0;
  private readonly minCutoff: number;
  private readonly beta: number;

  constructor(minCutoff: number, beta: number) {
    this.minCutoff = minCutoff;
    this.beta = beta;
  }

  next(raw: number, now: number): number {
    if (this.value === null) {
      this.value = raw;
      this.time = now;
      return raw;
    }
    const dt = Math.max((now - this.time) / 1000, 1e-3);
    this.time = now;
    const slope = (raw - this.value) / dt;
    this.slope += alpha(1, dt) * (slope - this.slope);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.slope);
    this.value += alpha(cutoff, dt) * (raw - this.value);
    return this.value;
  }
}

function alpha(cutoff: number, dt: number): number {
  const tau = 1 / (2 * Math.PI * cutoff);
  return dt / (dt + tau);
}
