import { coverMirrored, distance2, middle, OneEuro, type Size, type Vec2, type Vec3 } from '@/shared/lib';
import { classifyGesture, GestureStabilizer, pinchCloseness } from './classify-gesture';
import type { HandDetection, HandSnapshot } from './types';

/** Mất dấu ngắn hơn mức này thì giữ nguyên tay cũ, không nhả khối đang cầm. */
const LOST_GRACE_MS = 260;
/** Xa hơn mức này (theo bề ngang khung hình) thì coi là bàn tay khác. */
const MAX_JUMP = 0.35;

class Track {
  readonly id: 0 | 1;
  wrist: Vec3;
  seen = 0;
  snapshot: HandSnapshot | null = null;
  private readonly gesture = new GestureStabilizer();
  private readonly fx = Array.from({ length: 21 }, () => new OneEuro(1.6, 0.012));
  private readonly fy = Array.from({ length: 21 }, () => new OneEuro(1.6, 0.012));
  private readonly scale = new OneEuro(0.8, 0.4);
  private baseline: number | null = null;

  constructor(id: 0 | 1, wrist: Vec3) {
    this.id = id;
    this.wrist = wrist;
  }

  update({ image, world }: HandDetection, media: Size, view: Size, now: number) {
    this.seen = now;
    this.wrist = image[0]!;

    const points = image.map((p, i): Vec2 => {
      const s = coverMirrored(p, media, view);
      return { x: this.fx[i]!.next(s.x, now), y: this.fy[i]!.next(s.y, now) };
    });
    const size = this.scale.next(Math.log2(Math.max(apparentScale(image, world, media), 1e-6)), now);
    this.baseline ??= size;

    const at = (i: number) => points[i]!;
    this.snapshot = {
      id: this.id,
      points,
      gesture: this.gesture.update(classifyGesture(world, this.gesture.current), now),
      pinch: pinchCloseness(world),
      depth: size - this.baseline,
      pinchPoint: middle(at(4), at(8)),
      palm: middle(at(0), at(9)),
      tip: at(8),
      palmRadius: Math.max(distance2(at(0), at(9)), distance2(at(5), at(17))) * 0.75,
      roll: Math.atan2(at(9).y - at(0).y, at(9).x - at(0).x),
    };
  }
}

/**
 * Giữ danh tính từng bàn tay qua các khung hình (model có thể đổi thứ tự),
 * lọc rung và suy ra cử chỉ.
 */
export class HandTracker {
  private tracks: Track[] = [];

  update(detections: HandDetection[], media: Size, view: Size, now: number): HandSnapshot[] {
    this.tracks = this.tracks.filter((t) => now - t.seen <= LOST_GRACE_MS);

    const pairs = this.tracks
      .flatMap((track) => detections.map((d) => ({ track, d, gap: distance2(track.wrist, d.image[0]!) })))
      .filter((p) => p.gap < MAX_JUMP)
      .sort((a, b) => a.gap - b.gap);

    const matched = new Set<Track | HandDetection>();
    for (const { track, d } of pairs) {
      if (matched.has(track) || matched.has(d)) continue;
      matched.add(track).add(d);
      track.update(d, media, view, now);
    }
    for (const d of detections) {
      if (matched.has(d)) continue;
      const id = ([0, 1] as const).find((i) => !this.tracks.some((t) => t.id === i));
      if (id === undefined) break;
      const track = new Track(id, d.image[0]!);
      track.update(d, media, view, now);
      this.tracks.push(track);
    }
    return this.tracks.flatMap((t) => t.snapshot ?? []).sort((a, b) => a.id - b.id);
  }
}

/**
 * Pixel trên mỗi mét: so độ trải của 21 điểm trên ảnh với độ trải thật.
 * Tỉ lệ nghịch với khoảng cách tới camera và không đổi khi xoay hay gập tay.
 */
function apparentScale(image: Vec3[], world: Vec3[], media: Size): number {
  const pixels = image.map((p) => ({ x: p.x * media.width, y: p.y * media.height }));
  return Math.sqrt(spread(pixels) / Math.max(spread(world), 1e-9));
}

function spread(pts: Vec2[]): number {
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
  const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return pts.reduce((s, p) => s + (p.x - cx) ** 2 + (p.y - cy) ** 2, 0);
}
