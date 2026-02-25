/**
 * Design tokens extracted from daily-schedule.html prototype
 */

export const colors = {
  bg: '#060d18',
  surface: '#111a2b',
  border: '#26324a',
  text: '#eef4ff',
  muted: '#8a98b3',
  gym: '#ff7a59',
  work: '#56c2ff',
  study: '#5d8bff',
  walk: '#49d7a3',
  game: '#ffb24c',
  free: '#7b8da8',
} as const;

export const blockTypeColors: Record<string, string> = {
  gym: colors.gym,
  work: colors.work,
  study: colors.study,
  walk: colors.walk,
  reading: colors.study,
  game: colors.game,
  custom: colors.free,
  free: colors.free,
};

export const blockIconNames: Record<string, string> = {
  gym: 'barbell-outline',
  work: 'briefcase-outline',
  study: 'school-outline',
  walk: 'walk-outline',
  reading: 'book-outline',
  game: 'game-controller-outline',
  custom: 'sparkles-outline',
  free: 'leaf-outline',
};

export const fonts = {
  heading: 'AvenirNext-Bold',
  mono: 'monospace',
};
