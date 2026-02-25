/**
 * Daily checklist - core screen per PRD §5.2
 * 5 blocks, tap-to-complete, progress indicator, Perfect Day animation
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatePresence, MotiView } from 'moti';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useScheduleStore } from '@/store/useScheduleStore';
import { useChecklistStore } from '@/store/useChecklistStore';
import { useNotifications } from '@/hooks/useNotifications';
import { colors, blockTypeColors } from '@/constants/theme';
import { BlockIcon } from '@/components/BlockIcon';
import { ScreenGradient } from '@/components/ScreenGradient';

function timeToString(t: { hours: number; minutes: number }) {
  return `${String(t.hours).padStart(2, '0')}:${String(t.minutes).padStart(2, '0')}`;
}

function getLocalDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDisplayDate(d: Date): string {
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${weekdays[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

export default function DailyChecklistScreen() {
  const schedule = useScheduleStore((s) => s.schedule);
  const blocks = useScheduleStore((s) => s.blocks);
  const profile = useScheduleStore((s) => s.profile);
  const notificationsPermissionGranted = useScheduleStore((s) => s.notificationsPermissionGranted);
  const generateDailySchedule = useScheduleStore((s) => s.generateDailySchedule);
  const loadFromStorage = useScheduleStore((s) => s.loadFromStorage);

  const completions = useChecklistStore((s) => s.completions);
  const toggleBlock = useChecklistStore((s) => s.toggleBlock);
  const loadForDate = useChecklistStore((s) => s.loadForDate);
  const getCompletedCount = useChecklistStore((s) => s.getCompletedCount);

  const [showPerfectDay, setShowPerfectDay] = useState(false);
  const perfectDayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sleepTime = profile ? timeToString(profile.sleepTime) : '23:15';
  const now = new Date();
  const today = getLocalDateString(now);
  const completedCount = getCompletedCount(schedule);
  const notificationsEnabledByBlock = useMemo(
    () =>
      blocks.reduce<Record<string, boolean>>((acc, block) => {
        acc[block.id] = block.notificationEnabled;
        return acc;
      }, {}),
    [blocks]
  );
  const hasIncompleteBlocks = schedule.some(
    (block) => !completions[block.id] && notificationsEnabledByBlock[block.id]
  );
  const completionRate = schedule.length > 0 ? Math.round((completedCount / schedule.length) * 100) : 0;
  const displayDate = useMemo(() => getDisplayDate(now), [today]);

  useNotifications(
    schedule,
    sleepTime,
    hasIncompleteBlocks,
    notificationsEnabledByBlock,
    notificationsPermissionGranted
  );

  useEffect(() => {
    loadFromStorage();
    generateDailySchedule();
  }, [loadFromStorage, generateDailySchedule]);

  useEffect(() => {
    loadForDate(today);
  }, [today, loadForDate]);

  useEffect(() => {
    return () => {
      if (perfectDayTimeoutRef.current) {
        clearTimeout(perfectDayTimeoutRef.current);
      }
    };
  }, []);

  const handleToggle = (blockId: string) => {
    const wasCompleted = completions[blockId];
    const completedBefore = getCompletedCount(schedule);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleBlock(blockId);

    if (!wasCompleted && completedBefore + 1 === schedule.length) {
      if (perfectDayTimeoutRef.current) {
        clearTimeout(perfectDayTimeoutRef.current);
      }
      setShowPerfectDay(true);
      perfectDayTimeoutRef.current = setTimeout(() => {
        setShowPerfectDay(false);
      }, 1800);
    }
  };

  if (schedule.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ScreenGradient />
        <View style={styles.emptyWrap}>
          <Text style={styles.eyebrow}>Your Daily System</Text>
          <Text style={styles.title}>One Day. One Win.</Text>
          <Text style={styles.empty}>No schedule yet. Complete onboarding first.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenGradient />

      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 450 }}
        >
          <Text style={styles.eyebrow}>TODAY</Text>
          <Text style={styles.dateLabel}>{displayDate}</Text>
          <Text style={styles.title}>
            One Day.{'\n'}
            <Text style={styles.titleAccent}>One Win.</Text>
          </Text>

          <LinearGradient
            colors={['rgba(101, 153, 255, 0.35)', 'rgba(28, 201, 167, 0.2)', 'rgba(255, 255, 255, 0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.summaryCard}
          >
            <View style={styles.summaryTop}>
              <Text style={styles.summaryTitle}>Today&apos;s progress</Text>
              <Text style={styles.summaryRate}>{completionRate}%</Text>
            </View>
            <Text style={styles.summaryBody}>
              {completedCount}/{schedule.length} blocks complete
            </Text>
            <View style={styles.progressTrack}>
              <MotiView
                animate={{ width: `${completionRate}%` }}
                transition={{ type: 'timing', duration: 380 }}
                style={styles.progressFill}
              />
            </View>
          </LinearGradient>
        </MotiView>

        <View style={styles.blocks}>
          {schedule.map((block, i) => {
            const done = completions[block.id];
            const blockColor = blockTypeColors[block.type] ?? colors.free;

            return (
              <MotiView
                key={block.id}
                from={{ opacity: 0, translateY: 20 }}
                animate={{ opacity: 1, translateY: 0, scale: done ? 0.985 : 1 }}
                transition={{ type: 'timing', duration: 360, delay: 120 + i * 70 }}
              >
                <Pressable onPress={() => handleToggle(block.id)} style={styles.cardPressable}>
                  <LinearGradient
                    colors={
                      done
                        ? [`${blockColor}33`, 'rgba(13, 21, 34, 0.9)']
                        : ['rgba(255, 255, 255, 0.09)', 'rgba(9, 14, 25, 0.78)']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.blockCard, done && styles.blockCardDone]}
                  >
                    <View style={[styles.iconBadge, { backgroundColor: `${blockColor}2e` }]}>
                      <BlockIcon type={block.type} size={21} color={blockColor} />
                    </View>

                    <View style={styles.blockContent}>
                      <View style={styles.blockHeader}>
                        <Text style={styles.blockLabel}>{block.label}</Text>
                        <View style={[styles.statusDot, done && { backgroundColor: blockColor }]}>
                          {done ? <Text style={styles.check}>✓</Text> : null}
                        </View>
                      </View>
                      <Text style={styles.blockMeta}>Focus window</Text>
                      <Text style={styles.blockTime}>
                        {block.startTime} - {block.endTime}
                      </Text>
                    </View>
                  </LinearGradient>
                </Pressable>
              </MotiView>
            );
          })}
        </View>
      </ScrollView>

      <AnimatePresence>
        {showPerfectDay && (
          <MotiView
            from={{ opacity: 0, scale: 0.9, translateY: 24 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            exit={{ opacity: 0, scale: 0.95, translateY: 12 }}
            transition={{ type: 'timing', duration: 280 }}
            style={styles.perfectDayOverlay}
          >
            <LinearGradient
              colors={['rgba(88, 150, 255, 0.95)', 'rgba(57, 209, 168, 0.92)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.perfectDayCard}
            >
              <Text style={styles.perfectDayText}>Perfect Day</Text>
              <Text style={styles.perfectDaySubtext}>You cleared every block.</Text>
            </LinearGradient>
          </MotiView>
        )}
      </AnimatePresence>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 22, paddingTop: 62, paddingBottom: 120 },
  emptyWrap: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 2.5,
    color: '#87a0c2',
    textTransform: 'uppercase',
    marginBottom: 6,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-condensed' }),
  },
  dateLabel: {
    color: '#d3ddf0',
    fontSize: 15,
    marginBottom: 12,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  title: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '700',
    color: '#eef4ff',
    letterSpacing: -0.8,
    fontFamily: Platform.select({ ios: 'AvenirNext-Bold', android: 'sans-serif-medium' }),
  },
  titleAccent: { color: '#4ad8bf' },
  summaryCard: {
    marginTop: 22,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(166, 189, 226, 0.26)',
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryTitle: {
    fontSize: 15,
    color: '#e0eaff',
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  summaryRate: {
    fontSize: 28,
    color: '#f3f8ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-Bold', android: 'sans-serif-medium' }),
  },
  summaryBody: {
    color: '#adbfda',
    marginTop: 4,
    marginBottom: 14,
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(14, 26, 44, 0.7)',
    borderRadius: 99,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#57d2b0',
    borderRadius: 99,
  },
  blocks: { gap: 12, marginTop: 18 },
  cardPressable: {
    borderRadius: 20,
  },
  blockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(152, 177, 217, 0.18)',
    gap: 14,
  },
  blockCardDone: {
    borderColor: 'rgba(77, 211, 170, 0.5)',
  },
  iconBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  blockContent: { flex: 1 },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockLabel: {
    fontSize: 17,
    color: '#f2f7ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  blockMeta: {
    marginTop: 2,
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: '#8ea4c4',
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  blockTime: {
    fontSize: 14,
    color: '#c3d1e8',
    marginTop: 3,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  statusDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(172, 192, 222, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(9, 16, 28, 0.68)',
  },
  check: {
    fontSize: 13,
    color: '#081322',
    fontWeight: '800',
  },
  empty: {
    color: '#adc0df',
    marginTop: 18,
    fontSize: 15,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  perfectDayOverlay: {
    position: 'absolute',
    top: '36%',
    left: 24,
    right: 24,
  },
  perfectDayCard: {
    borderRadius: 24,
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#44d3b0',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 8,
  },
  perfectDayText: {
    fontSize: 33,
    fontWeight: '800',
    color: '#f8fcff',
    fontFamily: Platform.select({ ios: 'AvenirNext-Bold', android: 'sans-serif-medium' }),
  },
  perfectDaySubtext: {
    fontSize: 15,
    color: '#e8f3ff',
    marginTop: 6,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
});
