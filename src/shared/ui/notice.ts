import { create } from 'zustand';

interface Notice {
  id: number;
  text: string;
  tone: 'info' | 'error';
}

export const useNotice = create<{ notice: Notice | null }>()(() => ({ notice: null }));

let timer = 0;
let nextId = 0;

/** Hiện một dòng thông báo ngắn. Thông báo mới thay thông báo cũ. */
export function notify(text: string, tone: Notice['tone'] = 'info') {
  clearTimeout(timer);
  useNotice.setState({ notice: { id: ++nextId, text, tone } });
  timer = window.setTimeout(() => useNotice.setState({ notice: null }), tone === 'error' ? 5000 : 2600);
}
