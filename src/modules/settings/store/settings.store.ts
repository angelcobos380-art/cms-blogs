import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { env } from '@core/config/env';

interface SettingsState {
  projectsEnabled: boolean;
  autosaveDelayMs: number;
  setProjectsEnabled: (enabled: boolean) => void;
  setAutosaveDelayMs: (delayMs: number) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      projectsEnabled: true,
      autosaveDelayMs: env.VITE_AUTOSAVE_DELAY_MS,
      setProjectsEnabled: (projectsEnabled) => set({ projectsEnabled }),
      setAutosaveDelayMs: (autosaveDelayMs) => set({ autosaveDelayMs }),
    }),
    {
      name: 'cms-settings',
    },
  ),
);
