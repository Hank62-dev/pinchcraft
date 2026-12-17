import { Vector3, type Camera } from 'three';
import type { HandSnapshot } from '@/entities/hand';
import { airPress } from '@/features/air-press';
import { orbitBy, zoomBy } from '@/features/orbit-view';
import { sculptor, useTool, type Tool } from '@/features/sculpt';
import { distance2, middle, type Vec2 } from '@/shared/lib';
import { GroupDrag } from './group-drag';
import { depthOf, pointAtDepth, rayAt } from './projection';

/** Tay lại gần gấp đôi (depth = 1) thì điểm chạm tiến sâu thêm bấy nhiêu ô. */
const DEPTH_GAIN = 22;
/** Cỡ tay đo được luôn dao động nhẹ. Dưới mức này coi như tay không tiến lùi. */
const DEPTH_DEADZONE = 0.06;
const push = (depth: number) => Math.sign(depth) * Math.max(Math.abs(depth) - DEPTH_DEADZONE, 0) * DEPTH_GAIN;
/** Nét vừa bắt đầu mà tay kia cũng chụm thì người dùng muốn zoom, không phải vẽ. */
const ZOOM_INTENT_MS = 450;

type HandId = HandSnapshot['id'];

const WORKING: Record<Tool, string> = { place: 'Đang đặt', erase: 'Đang xóa', paint: 'Đang tô' };

/** Biến cử chỉ của hai tay thành thao tác. Mỗi lúc chỉ một việc được thực hiện. */
export class HandInteraction {
  hands: HandSnapshot[] = [];
  /** Nhãn hành động cạnh từng bàn tay, rỗng nếu tay đang nghỉ. */
  labels: Partial<Record<HandId, string>> = {};
  /** Tay đang trỏ vào một nút. */
  pressing: HandId | null = null;

  private zoom: { gap: number; center: Vec2 } | null = null;
  private drag: { hand: HandId; group: GroupDrag; depth: number } | null = null;
  private stroke: { hand: HandId; since: number } | null = null;
  private point: { hand: HandId; tip: Vec2 } | null = null;
  /** Sau khi zoom, phải mở cả hai tay rồi mới được vẽ lại. */
  private waitForRelease = false;

  update(hands: HandSnapshot[], camera: Camera, now: number) {
    const hadHands = this.hands.length > 0;
    this.hands = hands;
    this.labels = {};
    const pinching = hands.filter((h) => h.gesture === 'pinch');

    if (!this.drag && pinching.length === 2) {
      this.handleZoom(pinching[0]!, pinching[1]!, now);
      this.handlePoint(undefined, now);
      return;
    }
    if (this.zoom) this.waitForRelease = true;
    this.zoom = null;
    if (!pinching.length) this.waitForRelease = false;

    this.handleDrag(camera);
    this.handlePoint(hands.find((h) => h.gesture === 'point'), now);
    this.handleStroke(pinching, camera, now);
    this.handleAim(camera, hadHands);
  }

  private handleZoom(a: HandSnapshot, b: HandSnapshot, now: number) {
    const gap = Math.max(distance2(a.pinchPoint, b.pinchPoint), 1);
    const center = middle(a.pinchPoint, b.pinchPoint);
    if (this.zoom) {
      zoomBy(this.zoom.gap / gap);
      orbitBy(center.x - this.zoom.center.x, center.y - this.zoom.center.y);
    } else if (this.stroke) {
      if (now - this.stroke.since < ZOOM_INTENT_MS) sculptor.cancel();
      else sculptor.finish();
      this.stroke = null;
    }
    this.zoom = { gap, center };
    this.labels = { [a.id]: 'Thu phóng', [b.id]: 'Thu phóng' };
    sculptor.clearAim();
  }

  private handleDrag(camera: Camera) {
    if (this.drag) {
      const { hand: id, group, depth } = this.drag;
      const hand = this.hands.find((h) => h.id === id);
      if (hand?.gesture === 'fist') {
        group.move(camera, hand.palm, push(hand.depth - depth));
        this.labels[id] = `Đang giữ ${useTool.getState().held?.size ?? 0} khối`;
      } else {
        sculptor.drop();
        this.drag = null;
      }
      return;
    }
    if (this.stroke) return;
    const hand = this.hands.find((h) => h.gesture === 'fist');
    if (!hand) return;
    const group = GroupDrag.begin(camera, hand.palm, Math.max(hand.palmRadius, 60));
    if (group) this.drag = { hand: hand.id, group, depth: hand.depth };
    else this.labels[hand.id] = 'Đưa tay tới khối';
  }

  private handlePoint(hand: HandSnapshot | undefined, now: number) {
    const overButton = airPress.update(hand?.tip ?? null, now);
    this.pressing = hand && overButton ? hand.id : null;
    if (!hand) {
      this.point = null;
      return;
    }
    if (overButton) this.labels[hand.id] = 'Giữ yên để bấm';
    else {
      this.labels[hand.id] = 'Xoay';
      if (this.point?.hand === hand.id) {
        orbitBy(hand.tip.x - this.point.tip.x, hand.tip.y - this.point.tip.y);
      }
    }
    this.point = { hand: hand.id, tip: hand.tip };
  }

  private handleStroke(pinching: HandSnapshot[], camera: Camera, now: number) {
    if (this.stroke) {
      const hand = pinching.find((h) => h.id === this.stroke!.hand);
      if (!hand) {
        sculptor.finish();
        this.stroke = null;
        return;
      }
      this.draw(hand, camera);
      return;
    }
    const hand = pinching[0];
    if (!hand || this.drag || this.waitForRelease) return;
    this.draw(hand, camera);
    if (sculptor.stroking) this.stroke = { hand: hand.id, since: now };
  }

  private draw(hand: HandSnapshot, camera: Camera) {
    sculptor.draw(rayAt(camera, hand.pinchPoint), this.reach(hand, camera));
    this.labels[hand.id] = sculptor.stroking ? WORKING[useTool.getState().tool] : 'Ngoài vùng dựng';
  }

  private handleAim(camera: Camera, hadHands: boolean) {
    if (this.stroke || sculptor.stroking) return;
    const hand = !this.drag && this.hands.find((h) => h.gesture === 'rest' || h.gesture === 'open');
    if (hand) sculptor.aimAt(rayAt(camera, hand.pinchPoint), this.reach(hand, camera));
    // Không có tay thì nhường khung ngắm cho chuột.
    else if (hadHands) sculptor.clearAim();
  }

  private reach(hand: HandSnapshot, camera: Camera) {
    const base = depthOf(camera, new Vector3(0, 4, 0));
    return pointAtDepth(camera, hand.pinchPoint, base + push(hand.depth));
  }
}

export const handInteraction = new HandInteraction();
