export const PALETTE = [
  { id: 'ice', name: 'Lam băng', hex: '#7fdbff' },
  { id: 'white', name: 'Trắng sáng', hex: '#f2fbff' },
  { id: 'gold', name: 'Vàng kim', hex: '#f5b23d' },
  { id: 'red', name: 'Đỏ giáp', hex: '#e8453c' },
  { id: 'steel', name: 'Thép', hex: '#6d8ba6' },
  { id: 'green', name: 'Lục gamma', hex: '#62cf6a' },
] as const;

export type ColorId = (typeof PALETTE)[number]['id'];

const HEX = new Map<string, string>(PALETTE.map((c) => [c.id, c.hex]));

export const colorHex = (id: ColorId): string => HEX.get(id)!;
export const isColorId = (id: unknown): id is ColorId => typeof id === 'string' && HEX.has(id);
