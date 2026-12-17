import { Focus, FolderOpen, Hand, Layers2, Move3d, Redo2, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStructure } from '@/entities/voxel';
import { resetView } from '@/features/orbit-view';
import { toggleDepthMode, toggleXray, useTool } from '@/features/sculpt';
import { exportGlb, exportStl, openFile, saveFile } from '@/features/transfer-structure';
import { notify, useNotice } from '@/shared/ui';
import css from './CommandBar.module.css';

interface Props {
  guideOpen: boolean;
  onToggleGuide: () => void;
}

const { undo, redo, replaceAll } = useStructure.getState();

function clearAll() {
  replaceAll(new Map());
  notify('Đã xóa hết. Bấm Hoàn tác để lấy lại.');
}

export function CommandBar({ guideOpen, onToggleGuide }: Props) {
  const canUndo = useStructure((s) => s.past.length > 0);
  const canRedo = useStructure((s) => s.future.length > 0);
  const empty = useStructure((s) => s.voxels.size === 0);
  const depthMode = useTool((s) => s.depthMode);
  const xray = useTool((s) => s.xray);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      const action = key === 'y' || (key === 'z' && e.shiftKey) ? redo : key === 'z' ? undo : null;
      if (!action) return;
      e.preventDefault();
      action();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={css.wrap}>
      <NoticeLine />
      <div className={css.bar} role="toolbar" aria-label="Lệnh">
        <Command Icon={Undo2} label="Hoàn tác" disabled={!canUndo} onClick={undo} />
        <Command Icon={Redo2} label="Làm lại" disabled={!canRedo} onClick={redo} />
        <Command Icon={Trash2} label="Xóa hết" disabled={empty} onClick={clearAll} />
        <i className={css.gap} />
        <Command Icon={Move3d} label="Đặt tự do" pressed={depthMode === 'free'} onClick={toggleDepthMode} />
        <Command Icon={Layers2} label="Nhìn xuyên" pressed={xray} onClick={toggleXray} />
        <Command Icon={Focus} label="Về giữa" onClick={resetView} />
        <i className={css.gap} />
        <FileMenu empty={empty} />
        <Command Icon={Hand} label="Hướng dẫn" pressed={guideOpen} onClick={onToggleGuide} />
      </div>
    </div>
  );
}

interface CommandProps {
  Icon: LucideIcon;
  label: string;
  pressed?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function Command({ Icon, label, pressed, expanded, disabled, onClick }: CommandProps) {
  return (
    <button
      data-air
      className={css.command}
      aria-pressed={pressed}
      aria-expanded={expanded}
      disabled={disabled}
      title={label}
      onClick={onClick}
    >
      <Icon size={22} strokeWidth={1.5} aria-hidden />
      <span>{label}</span>
    </button>
  );
}

function FileMenu({ empty }: { empty: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    addEventListener('pointerdown', onDown);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onDown);
      removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = (action: () => void | Promise<void>) => () => {
    setOpen(false);
    Promise.resolve(action()).catch((e: unknown) => {
      console.error(e);
      notify('Không xuất được file. Thử lại lần nữa.', 'error');
    });
  };

  return (
    <div ref={root} className={css.file}>
      {open && (
        <div className={css.menu}>
          <button data-air disabled={empty} onClick={run(saveFile)}>
            Lưu công trình
          </button>
          <button onClick={() => input.current?.click()}>Mở công trình</button>
          <button data-air disabled={empty} onClick={run(exportGlb)}>
            Xuất GLB cho Blender
          </button>
          <button data-air disabled={empty} onClick={run(exportStl)}>
            Xuất STL để in 3D
          </button>
        </div>
      )}
      <Command Icon={FolderOpen} label="File" expanded={open} onClick={() => setOpen((v) => !v)} />
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          setOpen(false);
          if (file) void openFile(file);
        }}
      />
    </div>
  );
}

function NoticeLine() {
  const notice = useNotice((s) => s.notice);
  return (
    <div className={css.notice} role="status">
      {notice && (
        <span key={notice.id} data-tone={notice.tone}>
          {notice.text}
        </span>
      )}
    </div>
  );
}
