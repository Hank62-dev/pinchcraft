import { startTracking, useTracking } from '@/features/track-hands';
import css from './StartScreen.module.css';

const PROGRESS = {
  camera: 'Đang mở camera. Bấm Cho phép nếu trình duyệt hỏi.',
  model: 'Đang tải bộ nhận diện tay',
} as const;

const TOUCH = matchMedia('(pointer: coarse)').matches;

export function StartScreen({ onSkipCamera }: { onSkipCamera: () => void }) {
  const { status, error } = useTracking();
  const loading = status === 'camera' || status === 'model' ? PROGRESS[status] : null;

  return (
    <section className={css.screen}>
      <h1>Pinchcraft</h1>
      <p className={css.lead}>Dựng khối 3D giữa không trung bằng tay không.</p>
      {loading ? (
        <div className={css.loading} role="status">
          <div className={css.track} data-step={status} />
          {loading}
        </div>
      ) : (
        <>
          {error && (
            <p className={css.error} role="alert">
              {error}
            </p>
          )}
          <div className={css.actions}>
            <button className={css.primary} onClick={() => void startTracking()}>
              {error ? 'Thử lại camera' : 'Bật camera'}
            </button>
            <button className={css.secondary} onClick={onSkipCamera}>
              {TOUCH ? 'Dùng cảm ứng' : 'Dùng chuột'}
            </button>
          </div>
          <p className={css.note}>Hình ảnh được xử lý ngay trên máy bạn, không gửi đi đâu.</p>
        </>
      )}
    </section>
  );
}
