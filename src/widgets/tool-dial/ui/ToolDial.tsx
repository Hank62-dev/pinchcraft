import { Box, Eraser, PaintBucket } from 'lucide-react';
import { useEffect, type CSSProperties } from 'react';
import { PALETTE } from '@/entities/voxel';
import { setColor, setTool, useTool, type Tool } from '@/features/sculpt';
import css from './ToolDial.module.css';

const TOOLS: { id: Tool; name: string; Icon: typeof Box }[] = [
  { id: 'place', name: 'Đặt', Icon: Box },
  { id: 'paint', name: 'Tô màu', Icon: PaintBucket },
  { id: 'erase', name: 'Xóa', Icon: Eraser },
];
const TOOL_STEP = 27;
const COLOR_STEP = 15;

/** Góc trên cung tròn, 0 là ngang tâm, âm là phía trên. */
const angle = (i: number, count: number, step: number) => (i - (count - 1) / 2) * step;
const at = (deg: number) => ({ '--a': `${deg}deg` }) as CSSProperties;

/** Mặt số cong ở mép trái: vòng trong chọn công cụ, vòng ngoài chọn màu. */
export function ToolDial() {
  const { tool, color } = useTool();
  const toolIndex = TOOLS.findIndex((t) => t.id === tool);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const picked = TOOLS[Number(e.key) - 1];
      if (picked) setTool(picked.id);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <nav className={css.dial} aria-label="Công cụ và màu">
      <svg className={css.rings} viewBox="-400 -400 800 800" aria-hidden>
        <circle r="152" />
        <circle r="262" />
        <circle r="350" className={css.ticks} pathLength="360" />
        <path
          className={css.needle}
          data-erase={tool === 'erase'}
          style={{ transform: `rotate(${angle(toolIndex, TOOLS.length, TOOL_STEP)}deg)` }}
          d="M258 -52 A263 263 0 0 1 258 52"
        />
      </svg>
      <div className={css.tools} role="group" aria-label="Công cụ">
        {TOOLS.map(({ id, name, Icon }, i) => (
          <button
            key={id}
            data-air
            className={css.tool}
            style={at(angle(i, TOOLS.length, TOOL_STEP))}
            aria-pressed={tool === id}
            title={`${name} (phím ${i + 1})`}
            onClick={() => setTool(id)}
          >
            <Icon size={26} strokeWidth={1.5} aria-hidden />
            {name}
          </button>
        ))}
      </div>
      <div className={css.colors} role="group" aria-label="Màu khối" data-off={tool === 'erase'}>
        {PALETTE.map((c, i) => (
          <button
            key={c.id}
            data-air
            className={css.color}
            style={{ ...at(angle(i, PALETTE.length, COLOR_STEP)), '--c': c.hex } as CSSProperties}
            aria-pressed={color === c.id}
            aria-label={c.name}
            title={c.name}
            onClick={() => setColor(c.id)}
          />
        ))}
      </div>
    </nav>
  );
}
