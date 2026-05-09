import { create } from "zustand";

export type ActiveTab = "vibe" | "sixdegrees" | "timemachine";

interface UiStore {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  timeMachineYear: number | null;
  setTimeMachineYear: (year: number) => void;
}

export const useUiStore = create<UiStore>((set) => ({
  activeTab: "vibe",
  setActiveTab: (activeTab) => set({ activeTab }),
  timeMachineYear: null,
  setTimeMachineYear: (timeMachineYear) => set({ timeMachineYear }),
}));
