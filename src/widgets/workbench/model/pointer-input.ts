import type { Camera } from 'three';
import { orbitBy, zoomBy } from '@/features/orbit-view';
import { sculptor } from '@/features/sculpt';
import { distance2, type Vec2 } from '@/shared/lib';
import { GroupDrag } from './group-drag';
import { rayAt } from './projection';

const CLICK_SLOP = 6;

/** Chuột và cảm ứng: bấm để dùng công cụ, kéo để xoay, Shift kéo để vẽ, Alt kéo để dời cụm. */
export function bindPointer(el: HTMLElement, camera: Camera): () => void {
  const pointers = new Map<number, Vec2>();
  let mode: 'idle' | 'press' | 'orbit' | 'draw' | 'drag' | 'zoom' = 'idle';
  let start: Vec2 = { x: 0, y: 0 };
  let group: GroupDrag | null = null;

  const at = (e: PointerEvent): Vec2 => ({ x: e.clientX, y: e.clientY });

  const down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    const p = at(e);
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) {
      sculptor.cancel();
      sculptor.drop();
      mode = 'zoom';
      return;
    }
    start = p;
    mode = 'press';
    if (e.shiftKey) {
      mode = 'draw';
      sculptor.draw(rayAt(camera, p), null);
    } else if (e.altKey) {
      group = GroupDrag.begin(camera, p, 0);
      if (group) mode = 'drag';
    }
  };

  const move = (e: PointerEvent) => {
    const p = at(e);
    const last = pointers.get(e.pointerId);
    if (!last) {
      if (e.pointerType === 'mouse') sculptor.aimAt(rayAt(camera, p), null);
      return;
    }
    if (mode === 'zoom') {
      const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
      if (other) zoomBy(Math.max(distance2(last, other), 1) / Math.max(distance2(p, other), 1));
    }
    pointers.set(e.pointerId, p);
    if (mode === 'press' && distance2(start, p) > CLICK_SLOP) {
      mode = 'orbit';
      sculptor.clearAim();
    }
    if (mode === 'orbit') orbitBy(p.x - last.x, p.y - last.y);
    if (mode === 'draw') sculptor.draw(rayAt(camera, p), null);
    if (mode === 'drag') group?.move(camera, p, 0);
  };

  const up = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return;
    if (mode === 'press' && e.type === 'pointerup') sculptor.draw(rayAt(camera, at(e)), null);
    if (mode === 'drag') sculptor.drop();
    sculptor.finish();
    group = null;
    if (!pointers.size) mode = 'idle';
    if (e.pointerType !== 'mouse') sculptor.clearAim();
  };

  const leave = () => {
    if (!pointers.size) sculptor.clearAim();
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    zoomBy(Math.exp(e.deltaY * 0.0011));
  };

  const listen = new AbortController();
  const { signal } = listen;
  el.addEventListener('pointerdown', down, { signal });
  el.addEventListener('pointermove', move, { signal });
  el.addEventListener('pointerup', up, { signal });
  el.addEventListener('pointercancel', up, { signal });
  el.addEventListener('pointerleave', leave, { signal });
  el.addEventListener('wheel', wheel, { signal, passive: false });
  return () => listen.abort();
}
