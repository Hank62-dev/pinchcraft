export interface Vec2 {
  x: number;
  y: number;
}
export interface Vec3 extends Vec2 {
  z: number;
}
export interface Size {
  width: number;
  height: number;
}
export interface Ray {
  origin: Vec3;
  direction: Vec3;
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export const distance2 = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
export const distance3 = (a: Vec3, b: Vec3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const middle = (a: Vec2, b: Vec2): Vec2 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Đổi tọa độ chuẩn hóa trên khung hình camera sang pixel màn hình,
 * khớp với video hiển thị bằng `object-fit: cover` và lật gương.
 */
export function coverMirrored(p: Vec2, media: Size, view: Size): Vec2 {
  const scale = Math.max(view.width / media.width, view.height / media.height);
  const w = media.width * scale;
  const h = media.height * scale;
  return { x: (1 - p.x) * w - (w - view.width) / 2, y: p.y * h - (h - view.height) / 2 };
}
