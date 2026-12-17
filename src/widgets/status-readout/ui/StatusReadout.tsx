import { useMemo } from 'react';
import { measure, useStructure } from '@/entities/voxel';
import { startTracking, stopTracking, useTracking } from '@/features/track-hands';
import css from './StatusReadout.module.css';

export function StatusReadout() {
  return (
    <>
      <header className={css.top}>
        <span className={css.mark}>Hand Build</span>
        <Tracking />
      </header>
      <Dimensions />
    </>
  );
}

function Tracking() {
  const { status, gestures, rate } = useTracking();
  const on = status === 'camera' || status === 'model' || status === 'live';
  const text = {
    idle: 'Camera đang tắt',
    error: 'Camera đang tắt',
    camera: 'Đang mở camera',
    model: 'Đang tải bộ nhận diện tay',
    live: gestures.length ? `Thấy ${gestures.length} tay` : 'Giơ tay trước camera',
  }[status];

  return (
    <div className={css.tracking}>
      <span data-live={gestures.length > 0} className={css.state}>
        {text}
      </span>
      {status === 'live' && rate > 0 && <span className={css.rate}>{rate} hình/giây</span>}
      <button onClick={() => (on ? stopTracking() : void startTracking())}>{on ? 'Tắt camera' : 'Bật camera'}</button>
    </div>
  );
}

function Dimensions() {
  const voxels = useStructure((s) => s.voxels);
  const size = useMemo(() => measure(voxels), [voxels]);
  return (
    <dl className={css.dimensions}>
      <dt>khối</dt>
      <dd className={css.count}>{voxels.size}</dd>
      <dt>rộng, cao, sâu</dt>
      <dd>
        {size.x} × {size.y} × {size.z}
      </dd>
    </dl>
  );
}
