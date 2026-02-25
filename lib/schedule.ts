/**
 * Schedule generation algorithm per TRD §5.1
 * Client-side: takes user inputs, produces ordered time blocks for the day
 */

export interface TimeInput {
  hours: number;
  minutes: number;
}

export interface BlockInput {
  id: string;
  type: string;
  label: string;
  duration: number; // minutes
  priority?: number; // lower = higher priority
}

export interface ScheduleBlock {
  id: string;
  type: string;
  label: string;
  startTime: string; // "HH:mm"
  endTime: string;
  duration: number;
}

function toMinutes(t: TimeInput): number {
  return t.hours * 60 + t.minutes;
}

function fromMinutes(m: number): TimeInput {
  return { hours: Math.floor(m / 60) % 24, minutes: m % 60 };
}

function formatTime(t: TimeInput): string {
  return `${String(t.hours).padStart(2, '0')}:${String(t.minutes).padStart(2, '0')}`;
}

/**
 * Generate daily schedule per TRD:
 * - Pre-work: gym, study, walk (priority order)
 * - Work window: work block(s)
 * - Post-work: remaining blocks + gaming last
 * - Min 30 min buffer between blocks
 */
export function generateSchedule(
  wakeTime: TimeInput,
  workStart: TimeInput,
  workEnd: TimeInput,
  sleepTime: TimeInput,
  blocks: BlockInput[],
  isWeekend: boolean = false
): ScheduleBlock[] {
  const result: ScheduleBlock[] = [];
  const wake = toMinutes(wakeTime);
  const workS = toMinutes(workStart);
  const workE = toMinutes(workEnd);
  const sleep = toMinutes(sleepTime);
  const buffer = 30;

  // Separate blocks by type; weekend = no work blocks
  const blocksToUse = isWeekend ? blocks.filter((b) => b.type !== 'work') : blocks;
  const workBlocks = blocksToUse.filter((b) => b.type === 'work');
  const nonWorkBlocks = blocksToUse.filter((b) => b.type !== 'work');
  const gameBlocks = nonWorkBlocks.filter((b) => b.type === 'game');
  const preWorkBlocks = nonWorkBlocks.filter((b) => b.type !== 'game');

  // Priority: gym > study > walk > others (per prototype)
  const priorityOrder: Record<string, number> = {
    gym: 0,
    study: 1,
    walk: 2,
    reading: 3,
    custom: 4,
  };
  preWorkBlocks.sort((a, b) => (priorityOrder[a.type] ?? 5) - (priorityOrder[b.type] ?? 5));

  let cursor = wake;

  if (!isWeekend && workBlocks.length > 0) {
    // Pre-work window: gym, study, walk
    const preWorkEnd = workS - buffer;
    for (const block of preWorkBlocks) {
      if (cursor + block.duration + buffer <= preWorkEnd) {
        result.push({
          id: block.id,
          type: block.type,
          label: block.label,
          startTime: formatTime(fromMinutes(cursor)),
          endTime: formatTime(fromMinutes(cursor + block.duration)),
          duration: block.duration,
        });
        cursor += block.duration + buffer;
      }
    }
    cursor = workS;

    // Work window
    const totalWorkMins = workBlocks.reduce((s, b) => s + b.duration, 0);
    const workSlots = workBlocks.length;
    const slotDuration = Math.floor((workE - workS) / workSlots);
    for (let i = 0; i < workBlocks.length; i++) {
      const block = workBlocks[i];
      const start = workS + i * slotDuration;
      const dur = i === workBlocks.length - 1 ? workE - start : slotDuration - buffer;
      result.push({
        id: block.id,
        type: block.type,
        label: block.label,
        startTime: formatTime(fromMinutes(start)),
        endTime: formatTime(fromMinutes(start + dur)),
        duration: dur,
      });
    }
    cursor = workE + buffer;
  }

  // Post-work: remaining preWork + gaming last
  const postWorkBlocks = [...preWorkBlocks.filter((b) => !result.some((r) => r.id === b.id)), ...gameBlocks];
  const dayEnd = sleep - buffer;

  for (const block of postWorkBlocks) {
    if (cursor + block.duration <= dayEnd) {
      result.push({
        id: block.id,
        type: block.type,
        label: block.label,
        startTime: formatTime(fromMinutes(cursor)),
        endTime: formatTime(fromMinutes(cursor + block.duration)),
        duration: block.duration,
      });
      cursor += block.duration + buffer;
    }
  }

  return result;
}
