/**
 * Zustand store for daily checklist completions
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ScheduleBlock } from '@/lib/schedule';

const STORAGE_KEY_PREFIX = 'winday_completions_';

export interface CompletionRecord {
  blockId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  completedAt: string | null; // ISO string
}

interface ChecklistState {
  completions: Record<string, boolean>; // blockId -> completed
  date: string;
  allCompleted: boolean;

  setDate: (date: string) => void;
  toggleBlock: (blockId: string) => void;
  setCompleted: (blockId: string, completed: boolean) => void;
  loadForDate: (date: string) => Promise<void>;
  saveForDate: () => Promise<void>;
  getCompletedCount: (schedule: ScheduleBlock[]) => number;
  checkAllCompleted: (schedule: ScheduleBlock[]) => boolean;
}

function getToday(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const useChecklistStore = create<ChecklistState>((set, get) => ({
  completions: {},
  date: getToday(),
  allCompleted: false,

  setDate: (date) => set({ date }),

  toggleBlock: (blockId) => {
    const { completions } = get();
    const next = !completions[blockId];
    set({ completions: { ...completions, [blockId]: next } });
    get().saveForDate();
  },

  setCompleted: (blockId, completed) => {
    const { completions } = get();
    set({ completions: { ...completions, [blockId]: completed } });
    get().saveForDate();
  },

  loadForDate: async (date) => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY_PREFIX + date);
      if (raw) {
        const data = JSON.parse(raw);
        set({ completions: data.completions ?? {}, date });
      } else {
        set({ completions: {}, date });
      }
    } catch (_) {
      set({ completions: {}, date });
    }
  },

  saveForDate: async () => {
    const { completions, date } = get();
    await AsyncStorage.setItem(
      STORAGE_KEY_PREFIX + date,
      JSON.stringify({ completions, date })
    );
  },

  getCompletedCount: (schedule) => {
    const { completions } = get();
    return schedule.filter((b) => completions[b.id]).length;
  },

  checkAllCompleted: (schedule) => {
    if (schedule.length === 0) return false;
    const { completions } = get();
    return schedule.every((b) => completions[b.id]);
  },
}));
