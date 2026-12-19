import { create } from 'zustand';

// The title whose detail sheet is open. Posters, covers and Library rows all open the same sheet.
interface DetailStore {
  openId: string | null;
  open: (id: string) => void;
  close: () => void;
}

export const useDetailStore = create<DetailStore>(set => ({
  openId: null,
  open: id => set({ openId: id }),
  close: () => set({ openId: null })
}));
