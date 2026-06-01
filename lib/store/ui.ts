import { create } from "zustand";

export type FilterTab = "all" | "enabled" | "disabled" | "expired" | "deleted";

type UiState = {
  search: string;
  filter: FilterTab;
  selected: Set<string>;
  detailName: string | null;
  createOpen: boolean;
  importOpen: boolean;
  revealed: Set<string>; // names whose value is currently shown

  setSearch: (s: string) => void;
  setFilter: (f: FilterTab) => void;
  toggleSelected: (name: string) => void;
  clearSelected: () => void;
  openDetail: (name: string) => void;
  closeDetail: () => void;
  setCreateOpen: (open: boolean) => void;
  setImportOpen: (open: boolean) => void;
  toggleRevealed: (name: string) => void;
};

export const useUiStore = create<UiState>((set) => ({
  search: "",
  filter: "all",
  selected: new Set(),
  detailName: null,
  createOpen: false,
  importOpen: false,
  revealed: new Set(),

  setSearch: (s) => set({ search: s }),
  setFilter: (f) => set({ filter: f }),
  toggleSelected: (name) =>
    set((st) => {
      const next = new Set(st.selected);
      if (next.has(name)) next.delete(name); else next.add(name);
      return { selected: next };
    }),
  clearSelected: () => set({ selected: new Set() }),
  openDetail: (name) => set({ detailName: name }),
  closeDetail: () => set({ detailName: null, revealed: new Set() }),
  setCreateOpen: (open) => set({ createOpen: open }),
  setImportOpen: (open) => set({ importOpen: open }),
  toggleRevealed: (name) =>
    set((st) => {
      const next = new Set(st.revealed);
      if (next.has(name)) next.delete(name); else next.add(name);
      return { revealed: next };
    }),
}));
