import type { HandLandmarker } from '@mediapipe/tasks-vision';
import { create } from 'zustand';
import { HandTracker, type Gesture, type HandSnapshot } from '@/entities/hand';

export type TrackingStatus = 'idle' | 'camera' | 'model' | 'live' | 'error';

interface TrackingState {
  status: TrackingStatus;
  error: string | null;
  /** Cử chỉ của từng tay đang thấy. Chỉ đổi khi cử chỉ đổi. */
  gestures: readonly Gesture[];
  /** Số khung hình camera được phân tích mỗi giây. */
  rate: number;
}

export const useTracking = create<TrackingState>()(() => ({ status: 'idle', error: null, gestures: [], rate: 0 }));

type Listener = (hands: HandSnapshot[], now: number) => void;
const listeners = new Set<Listener>();

/** Nhận tay sau mỗi khung hình camera. Không đi qua React state vì chạy ~30 lần/giây. */
export function onHands(listener: Listener): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

let video: HTMLVideoElement | null = null;
export const attachVideo = (el: HTMLVideoElement | null) => {
  video = el;
};

/** Tăng sau mỗi lần bật/tắt, để phiên cũ tự dừng khi có phiên mới. */
let session = 0;
let stream: MediaStream | null = null;
let landmarker: HandLandmarker | null = null;

export async function startTracking(): Promise<void> {
  const el = video;
  if (!el) return;
  const mine = ++session;
  const stale = () => mine !== session;
  useTracking.setState({ status: 'camera', error: null });

  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'SecurityError');
    const opened = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
    });
    if (stale()) return stop(opened);
    stream = opened;
    opened.getVideoTracks()[0]?.addEventListener('ended', () => {
      if (!stale()) fail('Camera vừa ngắt kết nối. Cắm lại rồi bật camera.');
    });
    el.srcObject = opened;
    await el.play();
  } catch (e) {
    if (!stale()) fail(cameraMessage(e));
    return;
  }

  useTracking.setState({ status: 'model' });
  try {
    landmarker ??= await createLandmarker();
  } catch (e) {
    console.error(e);
    if (!stale()) fail('Không tải được bộ nhận diện tay. Tải lại trang để thử lại.');
    return;
  }
  if (stale()) return;
  useTracking.setState({ status: 'live' });
  run(el, landmarker, stale);
}

export function stopTracking() {
  session++;
  release();
  useTracking.setState({ status: 'idle', error: null, gestures: [], rate: 0 });
}

function fail(error: string) {
  session++;
  release();
  useTracking.setState({ status: 'error', error, gestures: [], rate: 0 });
}

function release() {
  if (stream) stop(stream);
  stream = null;
  if (video) video.srcObject = null;
  emit([], performance.now());
}

const stop = (s: MediaStream) => s.getTracks().forEach((t) => t.stop());

function emit(hands: HandSnapshot[], now: number) {
  for (const listener of listeners) listener(hands, now);
}

async function createLandmarker(): Promise<HandLandmarker> {
  const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision');
  const url = (path: string) => new URL(path, document.baseURI).href;
  const fileset = await FilesetResolver.forVisionTasks(url('mediapipe'));
  const create = (delegate: 'GPU' | 'CPU') =>
    HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: url('models/hand_landmarker.task'), delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.6,
    });
  return create('GPU').catch(() => create('CPU'));
}

function run(el: HTMLVideoElement, model: HandLandmarker, stale: () => boolean) {
  const tracker = new HandTracker();
  let frames = 0;
  let windowStart = performance.now();

  const tick = () => {
    if (stale()) return;
    if (el.readyState >= el.HAVE_CURRENT_DATA && el.videoWidth) {
      const now = performance.now();
      const result = model.detectForVideo(el, now);
      const hands = tracker.update(
        result.landmarks.map((image, i) => ({ image, world: result.worldLandmarks[i]! })),
        { width: el.videoWidth, height: el.videoHeight },
        { width: window.innerWidth, height: window.innerHeight },
        now,
      );
      emit(hands, now);

      frames++;
      const gestures = hands.map((h) => h.gesture);
      if (gestures.join() !== useTracking.getState().gestures.join()) useTracking.setState({ gestures });
      if (now - windowStart >= 1000) {
        useTracking.setState({ rate: Math.round((frames * 1000) / (now - windowStart)) });
        frames = 0;
        windowStart = now;
      }
    }
    schedule();
  };
  const schedule = () => {
    if ('requestVideoFrameCallback' in el) el.requestVideoFrameCallback(tick);
    else requestAnimationFrame(tick);
  };
  schedule();
}

function cameraMessage(e: unknown): string {
  switch (e instanceof DOMException ? e.name : '') {
    case 'NotAllowedError':
      return 'Trình duyệt đang chặn camera. Bấm biểu tượng camera trên thanh địa chỉ để cho phép, rồi thử lại.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Không tìm thấy camera. Cắm webcam vào máy rồi thử lại.';
    case 'NotReadableError':
      return 'Camera đang được ứng dụng khác dùng. Đóng ứng dụng đó rồi thử lại.';
    case 'SecurityError':
      return 'Camera chỉ dùng được qua https hoặc localhost. Mở lại trang bằng địa chỉ an toàn.';
    default:
      return 'Không mở được camera. Kiểm tra thiết bị rồi thử lại.';
  }
}
