import type { Gesture } from '../model/types';

type Finger = 'up' | 'bent' | 'down';

const POSES: Record<Gesture, { thumb: string; fingers: [Finger, Finger, Finger, Finger] }> = {
  open: { thumb: '24,50 14,42 7,34', fingers: ['up', 'up', 'up', 'up'] },
  rest: { thumb: '24,50 15,42 13,32', fingers: ['bent', 'bent', 'bent', 'bent'] },
  pinch: { thumb: '24,50 13,42 11,29', fingers: ['bent', 'up', 'up', 'up'] },
  point: { thumb: '24,50 20,42 30,39', fingers: ['up', 'down', 'down', 'down'] },
  fist: { thumb: '24,50 20,42 32,40', fingers: ['down', 'down', 'down', 'down'] },
};

const KNUCKLES = [[23, 33], [31, 31], [39, 32], [46, 36]] as const;
const LENGTH = [22, 25, 22, 17];
const LEAN = [-3, 0, 3, 7];

function finger(i: number, pose: Finger): string {
  const [x, y] = KNUCKLES[i]!;
  const len = LENGTH[i]!;
  const lean = LEAN[i]!;
  if (pose === 'up') return `${x},${y} ${x + lean / 2},${y - len / 2} ${x + lean},${y - len}`;
  if (pose === 'bent') return `${x},${y} ${x - 4},${y - 12} ${x - 11},${y - 6}`;
  return `${x},${y} ${x},${y - 8} ${x + 2},${y + 5}`;
}

/** Hình bàn tay dạng khung xương, cùng ngôn ngữ với HUD vẽ lên tay thật. */
export function HandGlyph({ gesture, size = 56 }: { gesture: Gesture; size?: number }) {
  const { thumb, fingers } = POSES[gesture];
  return (
    <svg width={size} height={size} viewBox="0 0 60 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M32 60 24 50 23 33 31 31 39 32 46 36 42 52Z" strokeWidth="1.2" opacity=".45" />
      {fingers.map((pose, i) => (
        <polyline key={i} points={finger(i, pose)} strokeWidth="2.6" />
      ))}
      <polyline points={thumb} strokeWidth="2.6" />
      {gesture === 'pinch' && <circle cx="11.5" cy="28" r="5" strokeWidth="1.2" className="glyph-contact" />}
    </svg>
  );
}
