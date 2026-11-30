import { create } from 'zustand';

const UNDO_MS = 6000;

// One notice at a time. `commit` runs when it expires or a new notice replaces it; `undo` runs instead
// when the user taps Undo (watch spec W-E4).
export interface ToastNotice {
  message: string;
  undo?: () => void;
  commit?: () => void;
}

interface ToastStore {
  notice: ToastNotice | null;
  show: (notice: ToastNotice) => void;
  settle: () => void;
  undo: () => void;
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const useToastStore = create<ToastStore>((set, get) => ({
  notice: null,
  show: notice => {
    get().notice?.commit?.();
    clearTimeout(timer);
    timer = setTimeout(() => get().settle(), UNDO_MS);
    set({ notice });
  },
  settle: () => {
    clearTimeout(timer);
    const { notice } = get();
    set({ notice: null });
    notice?.commit?.();
  },
  undo: () => {
    clearTimeout(timer);
    const { notice } = get();
    set({ notice: null });
    notice?.undo?.();
  }
}));
