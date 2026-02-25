/**
 * Zustand store for schedule and user preferences
 * Supports localStorage (AsyncStorage) for offline-first MVP
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateSchedule, type TimeInput, type BlockInput, type ScheduleBlock } from '@/lib/schedule';
import { BLOCK_PRESETS, MAX_BLOCKS_PER_DAY } from '@/constants/blocks';

const STORAGE_KEY = 'winday_schedule';

export interface UserProfile {
  wakeTime: TimeInput;
  workStart: TimeInput;
  workEnd: TimeInput;
  sleepTime: TimeInput;
}

export interface UserBlock {
  id: string;
  type: string;
  label: string;
  duration: number;
  orderIndex: number;
  active: boolean;
  notificationEnabled: boolean;
}

interface ScheduleState {
  profile: UserProfile | null;
  blocks: UserBlock[];
  schedule: ScheduleBlock[];
  hasCompletedOnboarding: boolean;
  isWeekend: boolean;
  notificationsPermissionGranted: boolean;

  setProfile: (profile: UserProfile) => void;
  setBlocks: (blocks: UserBlock[]) => void;
  setHasCompletedOnboarding: (v: boolean) => void;
  setWeekend: (v: boolean) => void;
  setNotificationsPermissionGranted: (v: boolean) => void;

  generateDailySchedule: () => ScheduleBlock[];
  loadFromStorage: () => Promise<void>;
  saveToStorage: () => Promise<void>;
}

const defaultProfile: UserProfile = {
  wakeTime: { hours: 7, minutes: 0 },
  workStart: { hours: 12, minutes: 30 },
  workEnd: { hours: 20, minutes: 30 },
  sleepTime: { hours: 23, minutes: 15 },
};

const defaultBlocks: UserBlock[] = BLOCK_PRESETS.slice(0, 5).map((p, i) => ({
  id: p.id,
  type: p.type,
  label: p.label,
  duration: p.defaultDuration,
  orderIndex: i,
  active: true,
  notificationEnabled: true,
}));

function normalizeBlocks(blocks: Partial<UserBlock>[]): UserBlock[] {
  return blocks.map((b, i) => ({
    id: b.id ?? `block_${i}`,
    type: b.type ?? 'custom',
    label: b.label ?? 'Block',
    duration: b.duration ?? 30,
    orderIndex: typeof b.orderIndex === 'number' ? b.orderIndex : i,
    active: b.active ?? true,
    notificationEnabled: b.notificationEnabled ?? true,
  }));
}

export const useScheduleStore = create<ScheduleState>((set, get) => ({
  profile: defaultProfile,
  blocks: defaultBlocks,
  schedule: [],
  hasCompletedOnboarding: false,
  isWeekend: false,
  notificationsPermissionGranted: false,

  setProfile: (profile) => set({ profile }),
  setBlocks: (blocks) => set({ blocks: normalizeBlocks(blocks) }),
  setHasCompletedOnboarding: (v) => set({ hasCompletedOnboarding: v }),
  setWeekend: (v) => set({ isWeekend: v }),
  setNotificationsPermissionGranted: (v) => set({ notificationsPermissionGranted: v }),

  generateDailySchedule: () => {
    const { profile, blocks, isWeekend } = get();
    if (!profile) return [];

    const activeBlocks = [...blocks]
      .filter((b) => b.active)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .slice(0, MAX_BLOCKS_PER_DAY);
    const blockInputs: BlockInput[] = activeBlocks.map((b) => ({
      id: b.id,
      type: b.type,
      label: b.label,
      duration: b.duration,
    }));

    const schedule = generateSchedule(
      profile.wakeTime,
      profile.workStart,
      profile.workEnd,
      profile.sleepTime,
      blockInputs,
      isWeekend
    );
    set({ schedule });
    return schedule;
  },

  loadFromStorage: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        set({
          profile: data.profile ?? defaultProfile,
          blocks: normalizeBlocks(data.blocks ?? defaultBlocks),
          hasCompletedOnboarding: data.hasCompletedOnboarding ?? false,
          isWeekend: data.isWeekend ?? false,
          notificationsPermissionGranted: data.notificationsPermissionGranted ?? false,
        });
        get().generateDailySchedule();
      }
    } catch (_) {}
  },

  saveToStorage: async () => {
    const { profile, blocks, hasCompletedOnboarding, isWeekend, notificationsPermissionGranted } = get();
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        profile,
        blocks,
        hasCompletedOnboarding,
        isWeekend,
        notificationsPermissionGranted,
      })
    );
  },
}));
