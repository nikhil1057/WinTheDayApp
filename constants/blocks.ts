/**
 * Block types and presets per PRD
 */

export const BLOCK_PRESETS = [
  { id: 'gym', label: 'Gym', type: 'gym', defaultDuration: 90, iconName: 'barbell-outline' },
  { id: 'study', label: 'Study', type: 'study', defaultDuration: 60, iconName: 'school-outline' },
  { id: 'walk', label: 'Walk', type: 'walk', defaultDuration: 45, iconName: 'walk-outline' },
  { id: 'work', label: 'Work', type: 'work', defaultDuration: 240, iconName: 'briefcase-outline' },
  { id: 'game', label: 'Gaming', type: 'game', defaultDuration: 120, iconName: 'game-controller-outline' },
  { id: 'reading', label: 'Reading', type: 'reading', defaultDuration: 30, iconName: 'book-outline' },
] as const;

export const MAX_BLOCKS_PER_DAY = 5;
export const MIN_BUFFER_MINUTES = 30;
export const MAX_CUSTOM_BLOCKS = 6;

export type BlockType = (typeof BLOCK_PRESETS)[number]['type'] | 'custom';
