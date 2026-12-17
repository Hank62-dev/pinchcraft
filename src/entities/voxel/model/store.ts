import { create } from 'zustand';
import {
  applyPatch,
  deserialize,
  mergePatches,
  replacePatch,
  sampleStructure,
  serialize,
  type Patch,
  type Voxels,
} from './structure';

const STORAGE_KEY = 'hand-build:structure';
const HISTORY_LIMIT = 200;

interface StructureState {
  voxels: Voxels;
  past: readonly Patch[];
  future: readonly Patch[];
  /** Nét đang vẽ: mọi thay đổi gộp vào đây cho tới khi kết thúc nét. */
  stroke: Patch | null;
  commit(patch: Patch): void;
  beginStroke(): void;
  endStroke(): void;
  cancelStroke(): void;
  undo(): void;
  redo(): void;
  replaceAll(next: Voxels): void;
}

function load(): Voxels {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return (saved && deserialize(saved)) || sampleStructure();
  } catch {
    return sampleStructure();
  }
}

const push = (past: readonly Patch[], patch: Patch) => [...past, patch].slice(-HISTORY_LIMIT);

export const useStructure = create<StructureState>()((set, get) => ({
  voxels: load(),
  past: [],
  future: [],
  stroke: null,

  commit(patch) {
    if (!patch.size) return;
    const { stroke, past } = get();
    const voxels = applyPatch(get().voxels, patch, 'after');
    if (stroke) set({ voxels, stroke: mergePatches(stroke, patch) });
    else set({ voxels, past: push(past, patch), future: [] });
  },
  beginStroke() {
    get().endStroke();
    set({ stroke: new Map() });
  },
  endStroke() {
    const { stroke, past } = get();
    if (!stroke) return;
    set(stroke.size ? { stroke: null, past: push(past, stroke), future: [] } : { stroke: null });
  },
  cancelStroke() {
    const { stroke, voxels } = get();
    if (stroke) set({ stroke: null, voxels: applyPatch(voxels, stroke, 'before') });
  },
  undo() {
    get().endStroke();
    const { past, future, voxels } = get();
    const patch = past.at(-1);
    if (!patch) return;
    set({ voxels: applyPatch(voxels, patch, 'before'), past: past.slice(0, -1), future: [...future, patch] });
  },
  redo() {
    get().endStroke();
    const { past, future, voxels } = get();
    const patch = future.at(-1);
    if (!patch) return;
    set({ voxels: applyPatch(voxels, patch, 'after'), past: [...past, patch], future: future.slice(0, -1) });
  },
  replaceAll(next) {
    get().endStroke();
    get().commit(replacePatch(get().voxels, next));
  },
}));

/** Tự lưu sau khi ngừng thay đổi. Trả về hàm dừng. */
export function startAutosave(): () => void {
  let timer = 0;
  const save = () => {
    try {
      localStorage.setItem(STORAGE_KEY, serialize(useStructure.getState().voxels));
    } catch {
      // Hết dung lượng hoặc bị chặn lưu trữ: vẫn dựng bình thường, chỉ không tự lưu.
    }
  };
  const unsubscribe = useStructure.subscribe((s, prev) => {
    if (s.voxels === prev.voxels) return;
    clearTimeout(timer);
    timer = window.setTimeout(save, 400);
  });
  return () => {
    clearTimeout(timer);
    unsubscribe();
  };
}
