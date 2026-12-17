import { HandGlyph, type Gesture } from '@/entities/hand';
import { useTool } from '@/features/sculpt';
import { useTracking } from '@/features/track-hands';
import css from './GestureGuide.module.css';

const PINCH_DOES = { place: 'Đặt khối, kéo để vẽ nét', paint: 'Tô màu, kéo để tô nhiều khối', erase: 'Xóa khối, kéo để xóa nhiều' };

/** Danh sách cử chỉ. Dòng ứng với tay bạn đang làm sẽ sáng lên. */
export function GestureGuide() {
  const live = useTracking((s) => s.status === 'live');
  return <aside className={css.guide}>{live ? <HandList /> : <MouseList />}</aside>;
}

function HandList() {
  const gestures = useTracking((s) => s.gestures);
  const tool = useTool((s) => s.tool);
  const zooming = gestures.length === 2 && gestures.every((g) => g === 'pinch');
  const rows: { gesture: Gesture; name: string; does: string }[] = [
    { gesture: 'pinch', name: 'Chụm', does: PINCH_DOES[tool] },
    { gesture: 'fist', name: 'Nắm', does: 'Nhấc cụm khối, mở tay để thả' },
    { gesture: 'point', name: 'Trỏ', does: 'Di để xoay, giữ trên nút để bấm' },
  ];
  return (
    <ul>
      {rows.map(({ gesture, name, does }) => (
        <li key={gesture} data-on={!zooming && gestures.includes(gesture)}>
          <HandGlyph gesture={gesture} />
          <div>
            <strong>{name}</strong>
            {does}
          </div>
        </li>
      ))}
      <li data-on={zooming}>
        <span className={css.pair}>
          <HandGlyph gesture="pinch" size={38} />
          <HandGlyph gesture="pinch" size={38} />
        </span>
        <div>
          <strong>Chụm hai tay</strong>
          Kéo ra vào để thu phóng
        </div>
      </li>
    </ul>
  );
}

const MOUSE = [
  ['Bấm', 'Dùng công cụ đang chọn'],
  ['Kéo', 'Xoay góc nhìn'],
  ['Lăn chuột', 'Thu phóng'],
  ['Shift + kéo', 'Vẽ, tô, xóa liền nét'],
  ['Alt + kéo', 'Dời cụm khối'],
] as const;

const TOUCH = [
  ['Chạm', 'Dùng công cụ đang chọn'],
  ['Kéo một ngón', 'Xoay góc nhìn'],
  ['Chụm hai ngón', 'Thu phóng'],
] as const;

function MouseList() {
  const rows = matchMedia('(pointer: coarse)').matches ? TOUCH : MOUSE;
  return (
    <ul>
      {rows.map(([name, does]) => (
        <li key={name}>
          <div>
            <strong>{name}</strong>
            {does}
          </div>
        </li>
      ))}
    </ul>
  );
}
