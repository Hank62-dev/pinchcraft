import { create } from 'zustand';
import type { ColorId, Voxels } from '@/entities/voxel';

export type Tool = 'place' | 'erase' | 'paint';
/** surface: khối bám vào mặt đang trỏ. free: khối lơ lửng theo độ sâu của tay. */
export type DepthMode = 'surface' | 'free';

interface ToolState {
  tool: Tool;
  color: ColorId;
  depthMode: DepthMode;
  xray: boolean;
  /** Cụm khối đang được nhấc lên. */
  held: Voxels | null;
}

export const useTool = create<ToolState>()(() => ({
  tool: 'place',
  color: 'ice',
  depthMode: 'surface',
  xray: false,
  held: null,
}));

export const setTool = (tool: Tool) => useTool.setState({ tool });
/** Chọn màu khi đang xóa thì chuyển về đặt khối, vì xóa không dùng màu. */
export const setColor = (color: ColorId) =>
  useTool.setState((s) => ({ color, tool: s.tool === 'erase' ? 'place' : s.tool }));
export const toggleDepthMode = () =>
  useTool.setState((s) => ({ depthMode: s.depthMode === 'surface' ? 'free' : 'surface' }));
export const toggleXray = () => useTool.setState((s) => ({ xray: !s.xray }));
