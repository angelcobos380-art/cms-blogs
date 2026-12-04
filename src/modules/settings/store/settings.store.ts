import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  projectsEnabled: boolean;
  setProjectsEnabled: (enabled: boolean) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      projectsEnabled: true,
      setProjectsEnabled: (projectsEnabled) => set({ projectsEnabled }),
    }),
    {
      name: 'cms-settings',
    },
  ),
);
