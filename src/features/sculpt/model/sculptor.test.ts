import { beforeEach, describe, expect, it } from 'vitest';
import { useStructure } from '@/entities/voxel';
import type { Ray } from '@/shared/lib';
import { sculptor } from './sculptor';
import { useTool } from './tool-store';

const down = (x: number, z: number): Ray => ({ origin: { x, y: 20, z }, direction: { x: 0, y: -1, z: 0 } });
const keys = () => [...useStructure.getState().voxels.keys()].sort();

describe('sculptor', () => {
  beforeEach(() => {
    useStructure.setState({ voxels: new Map(), past: [], future: [], stroke: null });
    useTool.setState({ tool: 'place', color: 'ice', depthMode: 'surface', held: null });
  });

  it('kéo nét trên đế: liền mạch, giữ nguyên một lớp, một bước hoàn tác', () => {
    for (const x of [0, 0, 0, 3]) sculptor.draw(down(x, 0), null);
    sculptor.finish();
    expect(keys()).toEqual(['0,0,0', '1,0,0', '2,0,0', '3,0,0']);
    expect(useStructure.getState().past).toHaveLength(1);
  });

  it('nét mới trên khối có sẵn thì xếp chồng lên', () => {
    sculptor.draw(down(0, 0), null);
    sculptor.finish();
    sculptor.draw(down(0, 0), null);
    sculptor.finish();
    expect(keys()).toEqual(['0,0,0', '0,1,0']);
  });

  it('xóa và tô chỉ tác động khối có sẵn', () => {
    sculptor.draw(down(0, 0), null);
    sculptor.draw(down(1, 0), null);
    sculptor.finish();
    useTool.setState({ tool: 'paint', color: 'gold' });
    sculptor.draw(down(0, 0), null);
    sculptor.draw(down(4, 0), null);
    sculptor.finish();
    expect([...useStructure.getState().voxels.values()].map((v) => v.color)).toEqual(['gold', 'gold']);
    useTool.setState({ tool: 'erase' });
    sculptor.draw(down(0, 0), null);
    sculptor.finish();
    expect(keys()).toEqual(['1,0,0']);
  });

  it('chế độ tự do đặt khối lơ lửng', () => {
    useTool.setState({ depthMode: 'free' });
    sculptor.draw(down(0, 0), { x: 2.1, y: 7.4, z: -1 });
    sculptor.finish();
    expect(keys()).toEqual(['2,7,-1']);
  });

  it('nhấc cụm khối, không cho lún xuống dưới đế, thả thì bắt vào lưới', () => {
    sculptor.draw(down(0, 0), null);
    sculptor.finish();
    expect(sculptor.grab('0,0,0')).toBe(true);
    sculptor.moveHeld({ x: 2.4, y: -5, z: 0.6 });
    expect(sculptor.heldOffset.y).toBe(-0);
    sculptor.drop();
    expect(keys()).toEqual(['2,0,1']);
    expect(useTool.getState().held).toBeNull();
  });
});
