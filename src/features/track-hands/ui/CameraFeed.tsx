import { attachVideo, useTracking } from '../model/tracking';
import css from './CameraFeed.module.css';

/** Hình camera làm nền, được hạ sáng và ngả xanh để hologram nổi lên trên. */
export function CameraFeed() {
  const live = useTracking((s) => s.status === 'model' || s.status === 'live');
  return (
    <div className={css.feed} data-live={live}>
      <video ref={attachVideo} muted playsInline />
    </div>
  );
}
