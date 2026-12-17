import { useEffect, useRef } from 'react';
import type { HandSnapshot } from '@/entities/hand';
import { airPress } from '@/features/air-press';
import { useTool } from '@/features/sculpt';
import { clamp, type Vec2 } from '@/shared/lib';
import { handInteraction } from '../model/hand-interaction';
import css from './Workbench.module.css';

const ICE = '143, 227, 255';
const GOLD = '245, 178, 61';
const RED = '255, 90, 77';
const BONES = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [0, 17],
];
const TAU = Math.PI * 2;

/** Vòng HUD bám theo lòng bàn tay: độ chụm, độ sâu và hành động đang làm. */
export function HandHud() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio, 2);
      canvas.width = innerWidth * dpr;
      canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    addEventListener('resize', resize);

    let frame = 0;
    let wasEmpty = true;
    const draw = () => {
      frame = requestAnimationFrame(draw);
      const { hands } = handInteraction;
      if (!hands.length && wasEmpty) return;
      wasEmpty = !hands.length;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const hand of hands) drawHand(ctx, hand);
    };
    draw();
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className={css.hud} aria-hidden />;
}

function drawHand(ctx: CanvasRenderingContext2D, hand: HandSnapshot) {
  const { tool, depthMode } = useTool.getState();
  const label = handInteraction.labels[hand.id];
  const busy = hand.gesture === 'pinch' || hand.gesture === 'fist';
  const accent = busy ? (tool === 'erase' && hand.gesture === 'pinch' ? RED : GOLD) : ICE;
  const { palm, roll } = hand;
  const r = clamp(hand.palmRadius * 1.5, 46, 190);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Khung xương
  ctx.beginPath();
  for (const bone of BONES) {
    bone.forEach((i, n) => {
      const p = hand.points[i]!;
      if (n) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    });
  }
  // Viền tối bên dưới giữ nét xương rõ cả khi nằm trên khối sáng màu.
  ctx.strokeStyle = 'rgba(3, 9, 15, 0.55)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = `rgba(${ICE}, 0.85)`;
  ctx.lineWidth = 1.75;
  ctx.stroke();
  for (const i of [4, 8, 12, 16, 20]) dot(ctx, hand.points[i]!, 4, 'rgb(234, 251, 255)');

  // Vòng chia độ xoay theo cổ tay
  ctx.save();
  ctx.translate(palm.x, palm.y);
  ctx.rotate(roll);
  ctx.strokeStyle = `rgba(${ICE}, 0.5)`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU;
    const inner = r * (i % 6 === 0 ? 0.9 : 0.95);
    ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.stroke();

  // Cung đo độ chụm: khép dần quanh hướng ngón tay, đầy là đã chạm
  const sweep = hand.gesture === 'fist' ? 1 : hand.pinch;
  arc(ctx, r * 1.1, -Math.PI * 0.75, Math.PI * 0.75, `rgba(${ICE}, 0.2)`, 3);
  if (sweep > 0.02) arc(ctx, r * 1.1, -Math.PI * 0.75 * sweep, Math.PI * 0.75 * sweep, `rgba(${accent}, 0.95)`, 3);
  ctx.restore();

  // Thước độ sâu, chỉ hiện khi độ sâu có tác dụng
  if (depthMode === 'free' || hand.gesture === 'fist') {
    const x = palm.x + r * 1.32;
    const half = r * 0.7;
    ctx.strokeStyle = `rgba(${ICE}, 0.45)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -4; i <= 4; i++) {
      const y = palm.y + (i / 4) * half;
      ctx.moveTo(x, y);
      ctx.lineTo(x + (i === 0 ? 12 : 6), y);
    }
    ctx.stroke();
    const y = palm.y - clamp(hand.depth, -1, 1) * half;
    ctx.fillStyle = `rgb(${accent})`;
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x - 12, y - 5);
    ctx.lineTo(x - 12, y + 5);
    ctx.fill();
  }

  // Điểm chạm của ngón cái và ngón trỏ
  if (hand.gesture === 'pinch') {
    circle(ctx, hand.pinchPoint, 13, `rgba(${accent}, 0.9)`, 1.5);
    dot(ctx, hand.pinchPoint, 4, `rgb(${accent})`);
  } else if (hand.gesture === 'open' || hand.gesture === 'rest') {
    circle(ctx, hand.pinchPoint, 7 + (1 - hand.pinch) * 12, `rgba(${ICE}, 0.75)`, 1.25);
  } else if (hand.gesture === 'point') {
    circle(ctx, hand.tip, 18, `rgba(${ICE}, 0.5)`, 1.5);
    if (handInteraction.pressing === hand.id) {
      ctx.save();
      ctx.translate(hand.tip.x, hand.tip.y);
      arc(ctx, 18, -Math.PI / 2, -Math.PI / 2 + TAU * airPress.progress, `rgb(${GOLD})`, 4);
      ctx.restore();
    }
  }

  if (label) drawLabel(ctx, label, palm, r, accent);
}

function drawLabel(ctx: CanvasRenderingContext2D, text: string, palm: Vec2, r: number, color: string) {
  ctx.font = '600 17px "Saira Variable", sans-serif';
  const width = ctx.measureText(text).width;
  // Đặt nhãn phía còn chỗ để không tràn khỏi màn hình.
  const side = palm.x + r * 1.5 + width + 40 < innerWidth ? 1 : -1;
  const from = { x: palm.x + side * r * 0.82, y: palm.y - r * 0.82 };
  const elbow = { x: from.x + side * 20, y: Math.max(from.y - 20, 26) };
  ctx.strokeStyle = `rgba(${color}, 0.8)`;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(elbow.x + side * (width + 14), elbow.y);
  ctx.stroke();
  ctx.textAlign = side === 1 ? 'left' : 'right';
  ctx.shadowColor = 'rgba(3, 9, 15, 0.9)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = `rgb(${color})`;
  ctx.fillText(text, elbow.x + side * 8, elbow.y - 7);
  ctx.shadowBlur = 0;
}

function arc(ctx: CanvasRenderingContext2D, r: number, from: number, to: number, style: string, width: number) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(0, 0, r, from, to);
  ctx.stroke();
}
function circle(ctx: CanvasRenderingContext2D, p: Vec2, r: number, style: string, width: number) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, TAU);
  ctx.stroke();
}
function dot(ctx: CanvasRenderingContext2D, p: Vec2, r: number, style: string) {
  ctx.fillStyle = style;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, TAU);
  ctx.fill();
}
