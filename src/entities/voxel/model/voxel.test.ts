import { beforeEach, describe, expect, it } from 'vitest';
import { castRay, cellKey, cellsBetween, inBounds, type Cell } from './grid';
import { useStructure } from './store';
import { connectedGroup, deserialize, measure, moveGroup, paintCells, sampleStructure, serialize, type Voxels } from './structure';

const c = (x: number, y: number, z: number): Cell => ({ x, y, z });
const build = (...cells: Cell[]): Voxels => new Map(cells.map((p) => [cellKey(p), { ...p, color: 'ice' as const }]));

describe('castRay', () => {
  it('trúng mặt đế', () => {
    const hit = castRay({ origin: c(2.2, 10, 3.1), direction: c(0, -1, 0) }, () => false);
    expect(hit).toEqual({ cell: null, adjacent: c(2, 0, 3), normal: c(0, 1, 0) });
  });
  it('trúng mặt bên của khối và trả ô kề', () => {
    const v = build(c(0, 0, 0));
    const hit = castRay({ origin: c(0, 0.5, 10), direction: c(0, 0, -1) }, (k) => v.has(k));
    expect(hit).toEqual({ cell: c(0, 0, 0), adjacent: c(0, 0, 1), normal: c(0, 0, 1) });
  });
  it('không trúng gì khi nhìn lên trời hoặc ngoài đế', () => {
    expect(castRay({ origin: c(0, 5, 0), direction: c(0, 1, 0) }, () => false)).toBeNull();
    expect(castRay({ origin: c(40, 5, 0), direction: c(0, -1, 0) }, () => false)).toBeNull();
  });
});

describe('cellsBetween', () => {
  it('nối liền, kết thúc đúng ô đích', () => {
    const line = cellsBetween(c(0, 0, 0), c(4, 2, 0));
    expect(line).toHaveLength(4);
    expect(line.at(-1)).toEqual(c(4, 2, 0));
    expect(cellsBetween(c(1, 1, 1), c(1, 1, 1))).toEqual([]);
  });
});

describe('structure', () => {
  it('chỉ lấy cụm dính mặt', () => {
    const v = build(c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(3, 0, 0), c(2, 1, 1));
    expect([...connectedGroup(v, '0,0,0').keys()].sort()).toEqual(['0,0,0', '1,0,0', '1,1,0']);
  });
  it('dời cụm đè lên chính nó vẫn đúng, đè lên khối khác thì từ chối', () => {
    const v = build(c(0, 0, 0), c(1, 0, 0), c(4, 0, 0));
    const group = connectedGroup(v, '0,0,0');
    expect(moveGroup(v, group, c(1, 0, 0)).ok).toBe(true);
    expect(moveGroup(v, group, c(3, 0, 0))).toEqual({ ok: false, reason: 'blocked' });
    expect(moveGroup(v, group, c(0, -1, 0))).toEqual({ ok: false, reason: 'outside' });
  });
  it('lưu rồi mở lại giống hệt, từ chối dữ liệu hỏng', () => {
    const v = sampleStructure();
    expect([...v.values()].every(inBounds)).toBe(true);
    expect(deserialize(serialize(v))).toEqual(v);
    const wrap = (row: string) => `{"format":"hand-build/1","voxels":[${row}]}`;
    for (const bad of ['', '{}', '[]', 'null', wrap('[0,0,0,"hồng"]'), wrap('[999,0,0,"ice"]'), wrap('7')]) {
      expect(deserialize(bad)).toBeNull();
    }
  });
  it('công trình mẫu là một cụm liền, nhấc lên không bị vỡ', () => {
    const v = sampleStructure();
    expect(connectedGroup(v, '0,0,0').size).toBe(v.size);
  });
  it('đo kích thước', () => {
    expect(measure(build(c(-1, 0, 0), c(2, 3, 0)))).toEqual(c(4, 4, 1));
  });
});

describe('useStructure', () => {
  const s = () => useStructure.getState();
  const keys = () => [...s().voxels.keys()].sort();
  const place = (...cells: Cell[]) => s().commit(paintCells(s().voxels, cells, 'ice'));
  beforeEach(() => useStructure.setState({ voxels: new Map(), past: [], future: [], stroke: null }));

  it('hoàn tác xong đặt lại được đúng ô đó (lỗi của bản cũ)', () => {
    place(c(0, 0, 0));
    s().undo();
    expect(s().voxels.size).toBe(0);
    place(c(0, 0, 0));
    expect(s().voxels.size).toBe(1);
  });
  it('dời cụm thì ô cũ trống, ô mới bị chiếm, hoàn tác về như cũ', () => {
    place(c(0, 0, 0), c(1, 0, 0));
    const r = moveGroup(s().voxels, s().voxels, c(1, 0, 0));
    if (r.ok) s().commit(r.patch);
    expect(keys()).toEqual(['1,0,0', '2,0,0']);
    s().undo();
    expect(keys()).toEqual(['0,0,0', '1,0,0']);
  });
  it('cả nét vẽ là một bước hoàn tác', () => {
    s().beginStroke();
    place(c(0, 0, 0));
    place(c(1, 0, 0));
    s().endStroke();
    expect(s().past).toHaveLength(1);
    s().undo();
    expect(s().voxels.size).toBe(0);
    s().redo();
    expect(s().voxels.size).toBe(2);
  });
  it('hủy nét trả lại nguyên trạng và không ghi lịch sử', () => {
    place(c(0, 0, 0));
    s().beginStroke();
    place(c(5, 0, 0));
    s().cancelStroke();
    expect(keys()).toEqual(['0,0,0']);
    expect(s().past).toHaveLength(1);
  });
  it('xóa tất cả hoàn tác được', () => {
    place(c(0, 0, 0), c(1, 0, 0));
    s().replaceAll(new Map());
    expect(s().voxels.size).toBe(0);
    s().undo();
    expect(s().voxels.size).toBe(2);
  });
});
