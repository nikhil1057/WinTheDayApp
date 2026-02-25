/**
 * Settings screen - edit schedule per PRD §5.1
 */

import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Platform,
  TextInput,
  Linking,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Notifications from 'expo-notifications';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MotiView } from 'moti';
import { useScheduleStore, type UserBlock } from '@/store/useScheduleStore';
import { colors } from '@/constants/theme';
import { BLOCK_PRESETS } from '@/constants/blocks';
import { ScreenGradient } from '@/components/ScreenGradient';
import { BlockIcon } from '@/components/BlockIcon';
import { TimePickerField } from '@/components/TimePickerField';

function timeToString(t: { hours: number; minutes: number }) {
  return `${String(t.hours).padStart(2, '0')}:${String(t.minutes).padStart(2, '0')}`;
}

function parseTime(s: string) {
  const [h, m] = s.split(':').map(Number);
  return { hours: h ?? 7, minutes: m ?? 0 };
}

function createCustomId(): string {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function clampDuration(value: number): number {
  return Math.max(15, Math.min(240, value));
}

function normalizeOrder(blocks: UserBlock[]): UserBlock[] {
  const active = blocks.filter((b) => b.active).sort((a, b) => a.orderIndex - b.orderIndex);
  const inactive = blocks.filter((b) => !b.active).sort((a, b) => a.orderIndex - b.orderIndex);
  return [...active, ...inactive].map((b, i) => ({ ...b, orderIndex: i }));
}

export default function SettingsScreen() {
  const profile = useScheduleStore((s) => s.profile);
  const blocks = useScheduleStore((s) => s.blocks);
  const isWeekend = useScheduleStore((s) => s.isWeekend);
  const notificationsPermissionGranted = useScheduleStore((s) => s.notificationsPermissionGranted);

  const setProfile = useScheduleStore((s) => s.setProfile);
  const setBlocks = useScheduleStore((s) => s.setBlocks);
  const setWeekend = useScheduleStore((s) => s.setWeekend);
  const setNotificationsPermissionGranted = useScheduleStore((s) => s.setNotificationsPermissionGranted);
  const generateDailySchedule = useScheduleStore((s) => s.generateDailySchedule);
  const saveToStorage = useScheduleStore((s) => s.saveToStorage);

  const [wake, setWake] = useState('07:00');
  const [workStart, setWorkStart] = useState('12:30');
  const [workEnd, setWorkEnd] = useState('20:30');
  const [sleep, setSleep] = useState('23:15');

  const [customLabel, setCustomLabel] = useState('');
  const [customDuration, setCustomDuration] = useState('30');
  const [error, setError] = useState('');

  const [permissionStatus, setPermissionStatus] =
    useState<Notifications.PermissionStatus>(Notifications.PermissionStatus.UNDETERMINED);
  const [permissionLoading, setPermissionLoading] = useState(false);

  const activeBlocks = useMemo(
    () => blocks.filter((b) => b.active).sort((a, b) => a.orderIndex - b.orderIndex),
    [blocks]
  );
  const customBlocks = useMemo(() => blocks.filter((b) => b.type === 'custom'), [blocks]);

  useEffect(() => {
    if (profile) {
      setWake(timeToString(profile.wakeTime));
      setWorkStart(timeToString(profile.workStart));
      setWorkEnd(timeToString(profile.workEnd));
      setSleep(timeToString(profile.sleepTime));
    }
  }, [profile]);

  useEffect(() => {
    refreshNotificationPermission();
  }, []);

  const persistBlocks = (next: UserBlock[]) => {
    const normalized = normalizeOrder(next);
    setBlocks(normalized);
    generateDailySchedule();
    saveToStorage();
  };

  const saveProfile = () => {
    setError('');

    setProfile({
      wakeTime: parseTime(wake),
      workStart: parseTime(workStart),
      workEnd: parseTime(workEnd),
      sleepTime: parseTime(sleep),
    });
    generateDailySchedule();
    saveToStorage();
  };

  const toggleWeekend = (v: boolean) => {
    setWeekend(v);
    generateDailySchedule();
    saveToStorage();
  };

  const setBlockActive = (blockId: string, nextActive: boolean) => {
    const current = blocks.find((b) => b.id === blockId);
    if (!current) return;

    const activeCount = blocks.filter((b) => b.active).length;
    if (!current.active && nextActive && activeCount >= 5) {
      setError('You can keep up to 5 active blocks.');
      return;
    }

    setError('');
    persistBlocks(blocks.map((b) => (b.id === blockId ? { ...b, active: nextActive } : b)));
  };

  const togglePresetBlock = (presetId: string) => {
    const current = blocks.find((b) => b.id === presetId);
    const preset = BLOCK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    if (current) {
      setBlockActive(presetId, !current.active);
      return;
    }

    if (activeBlocks.length >= 5) {
      setError('You can keep up to 5 active blocks.');
      return;
    }

    setError('');
    const next = [
      ...blocks,
      {
        id: preset.id,
        type: preset.type,
        label: preset.label,
        duration: preset.defaultDuration,
        orderIndex: blocks.length,
        active: true,
        notificationEnabled: true,
      },
    ];
    persistBlocks(next);
  };

  const reorderActiveBlock = (blockId: string, direction: 'up' | 'down') => {
    const ordered = [...activeBlocks];
    const idx = ordered.findIndex((b) => b.id === blockId);
    if (idx < 0) return;

    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= ordered.length) return;

    const temp = ordered[idx];
    ordered[idx] = ordered[target];
    ordered[target] = temp;

    const inactive = blocks.filter((b) => !b.active).sort((a, b) => a.orderIndex - b.orderIndex);
    persistBlocks([...ordered, ...inactive]);
  };

  const adjustBlockDuration = (blockId: string, delta: number) => {
    const current = blocks.find((b) => b.id === blockId);
    if (!current) return;

    const nextDuration = clampDuration(current.duration + delta);
    persistBlocks(blocks.map((b) => (b.id === blockId ? { ...b, duration: nextDuration } : b)));
  };

  const addCustomBlock = () => {
    const label = customLabel.trim();
    const duration = Number(customDuration);

    if (!label) {
      setError('Custom block name is required.');
      return;
    }
    if (!Number.isFinite(duration) || duration < 15 || duration > 240) {
      setError('Custom duration must be between 15 and 240 minutes.');
      return;
    }

    const canActivate = activeBlocks.length < 5;
    const next: UserBlock = {
      id: createCustomId(),
      type: 'custom',
      label,
      duration,
      orderIndex: blocks.length,
      active: canActivate,
      notificationEnabled: true,
    };

    persistBlocks([...blocks, next]);
    setCustomLabel('');
    setCustomDuration('30');
    setError(canActivate ? '' : 'Custom block added as inactive (max 5 active).');
  };

  const removeCustomBlock = (blockId: string) => {
    persistBlocks(blocks.filter((b) => b.id !== blockId));
    setError('');
  };

  const setBlockNotification = (blockId: string, enabled: boolean) => {
    persistBlocks(blocks.map((b) => (b.id === blockId ? { ...b, notificationEnabled: enabled } : b)));
  };

  const refreshNotificationPermission = async () => {
    const status = (await Notifications.getPermissionsAsync()).status;
    setPermissionStatus(status);
    setNotificationsPermissionGranted(status === 'granted');
    saveToStorage();
  };

  const requestNotificationPermission = async () => {
    setPermissionLoading(true);
    try {
      const result = await Notifications.requestPermissionsAsync();
      setPermissionStatus(result.status);
      setNotificationsPermissionGranted(result.status === 'granted');
      saveToStorage();
    } finally {
      setPermissionLoading(false);
    }
  };

  const openDeviceSettings = async () => {
    await Linking.openSettings();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenGradient />
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 420 }}
        >
          <Text style={styles.eyebrow}>SETTINGS</Text>
          <Text style={styles.title}>Edit schedule</Text>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 40 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Daily timing</Text>
          <Text style={styles.hint}>Pick times with native selector.</Text>

          <TimePickerField label="Wake" value={wake} onChange={setWake} />
          <TimePickerField label="Work start" value={workStart} onChange={setWorkStart} />
          <TimePickerField label="Work end" value={workEnd} onChange={setWorkEnd} />
          <TimePickerField label="Sleep target" value={sleep} onChange={setSleep} />

          <Pressable style={styles.button} onPress={saveProfile}>
            <Text style={styles.buttonText}>Save schedule</Text>
          </Pressable>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 80 }}
          style={styles.card}
        >
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>Weekend mode</Text>
            <Switch
              value={isWeekend}
              onValueChange={toggleWeekend}
              trackColor={{ false: 'rgba(145, 170, 215, 0.28)', true: '#4f8fff' }}
              thumbColor="#fff"
            />
          </View>
          <Text style={styles.hint}>Weekend uses a relaxed schedule without work blocks.</Text>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 120 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Block library</Text>
          <Text style={styles.hint}>Enable or disable presets. Max 5 active.</Text>

          <View style={styles.blockGrid}>
            {BLOCK_PRESETS.map((preset) => {
              const block = blocks.find((b) => b.id === preset.id);
              const isActive = Boolean(block?.active);
              return (
                <Pressable
                  key={preset.id}
                  style={[styles.blockChip, isActive && styles.blockChipActive]}
                  onPress={() => togglePresetBlock(preset.id)}
                >
                  <View style={[styles.blockIconWrap, isActive && styles.blockIconWrapActive]}>
                    <BlockIcon type={preset.type} size={18} color={isActive ? '#4bd8b5' : '#9fb4d7'} />
                  </View>
                  <Text style={[styles.blockLabel, isActive && styles.blockLabelActive]}>{preset.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 160 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Custom blocks</Text>
          <Text style={styles.hint}>Create your own block type and duration.</Text>

          <View style={styles.customRow}>
            <TextInput
              style={styles.customInput}
              placeholder="Block name"
              placeholderTextColor="#7c8fae"
              value={customLabel}
              onChangeText={setCustomLabel}
              maxLength={24}
            />
            <TextInput
              style={styles.customDurationInput}
              placeholder="30"
              placeholderTextColor="#7c8fae"
              value={customDuration}
              onChangeText={setCustomDuration}
              keyboardType="numeric"
              maxLength={3}
            />
          </View>
          <Pressable style={styles.customAddButton} onPress={addCustomBlock}>
            <Ionicons name="add-outline" size={18} color="#dff6ef" />
            <Text style={styles.customAddText}>Add custom</Text>
          </Pressable>

          {customBlocks.map((b) => (
            <View key={b.id} style={styles.customItem}>
              <View style={styles.customMeta}>
                <BlockIcon type="custom" size={16} color="#7fe0c2" />
                <Text style={styles.customItemText}>{b.label}</Text>
                <Text style={styles.customItemDuration}>{b.duration}m</Text>
                <Switch
                  value={b.active}
                  onValueChange={(value) => setBlockActive(b.id, value)}
                  trackColor={{ false: 'rgba(145, 170, 215, 0.28)', true: '#4f8fff' }}
                  thumbColor="#fff"
                />
              </View>
              <Pressable onPress={() => removeCustomBlock(b.id)} style={styles.removeButton}>
                <Ionicons name="trash-outline" size={16} color="#ffb7bf" />
              </Pressable>
            </View>
          ))}
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 200 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Active plan</Text>
          <Text style={styles.hint}>Reorder blocks and adjust duration (+/-15m).</Text>

          {activeBlocks.map((b, index) => (
            <View key={b.id} style={styles.planRow}>
              <View style={styles.planHeader}>
                <View style={styles.planTitleRow}>
                  <BlockIcon type={b.type} size={16} color="#8fd0ff" />
                  <Text style={styles.planTitle}>{b.label}</Text>
                </View>
                <View style={styles.planActions}>
                  <Pressable
                    onPress={() => reorderActiveBlock(b.id, 'up')}
                    disabled={index === 0}
                    style={[styles.iconButton, index === 0 && styles.iconButtonDisabled]}
                  >
                    <Ionicons name="chevron-up-outline" size={16} color="#d5e4ff" />
                  </Pressable>
                  <Pressable
                    onPress={() => reorderActiveBlock(b.id, 'down')}
                    disabled={index === activeBlocks.length - 1}
                    style={[styles.iconButton, index === activeBlocks.length - 1 && styles.iconButtonDisabled]}
                  >
                    <Ionicons name="chevron-down-outline" size={16} color="#d5e4ff" />
                  </Pressable>
                </View>
              </View>
              <View style={styles.durationRow}>
                <Pressable style={styles.durationButton} onPress={() => adjustBlockDuration(b.id, -15)}>
                  <Ionicons name="remove" size={16} color="#d5e4ff" />
                </Pressable>
                <Text style={styles.durationText}>{b.duration} min</Text>
                <Pressable style={styles.durationButton} onPress={() => adjustBlockDuration(b.id, 15)}>
                  <Ionicons name="add" size={16} color="#d5e4ff" />
                </Pressable>
              </View>
            </View>
          ))}
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 240 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Notification permissions</Text>
          <Text style={styles.hint}>Status: {permissionStatus}</Text>

          {permissionStatus === 'granted' ? (
            <Text style={styles.goodText}>Notifications are enabled on this device.</Text>
          ) : permissionStatus === 'denied' ? (
            <Text style={styles.warnText}>
              Notifications are denied. Use Open Settings to enable them.
            </Text>
          ) : (
            <Text style={styles.hint}>Tap Enable notifications to grant permission.</Text>
          )}

          <View style={styles.permissionButtons}>
            {permissionStatus === 'denied' ? (
              <Pressable style={styles.button} onPress={openDeviceSettings}>
                <Text style={styles.buttonText}>Open settings</Text>
              </Pressable>
            ) : (
              <Pressable
                style={styles.button}
                onPress={requestNotificationPermission}
                disabled={permissionLoading || permissionStatus === 'granted'}
              >
                <Text style={styles.buttonText}>
                  {permissionStatus === 'granted' ? 'Enabled' : permissionLoading ? 'Requesting...' : 'Enable notifications'}
                </Text>
              </Pressable>
            )}
            <Pressable style={[styles.button, styles.buttonSecondary]} onPress={refreshNotificationPermission}>
              <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Refresh</Text>
            </Pressable>
          </View>

          {!notificationsPermissionGranted ? (
            <Text style={styles.hint}>Fallback: reminders won&apos;t fire until device permission is granted.</Text>
          ) : null}
        </MotiView>

        <MotiView
          from={{ opacity: 0, translateY: 18 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'timing', duration: 380, delay: 280 }}
          style={styles.card}
        >
          <Text style={styles.sectionTitle}>Per-block notifications</Text>
          <Text style={styles.hint}>Choose which active blocks send reminders.</Text>

          {activeBlocks.map((b) => (
            <View key={`notif_${b.id}`} style={styles.notificationRow}>
              <View style={styles.planTitleRow}>
                <BlockIcon type={b.type} size={16} color="#8fd0ff" />
                <Text style={styles.planTitle}>{b.label}</Text>
              </View>
              <Switch
                value={b.notificationEnabled}
                onValueChange={(value) => setBlockNotification(b.id, value)}
                trackColor={{ false: 'rgba(145, 170, 215, 0.28)', true: '#4f8fff' }}
                thumbColor="#fff"
              />
            </View>
          ))}
        </MotiView>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 22, paddingTop: 14, paddingBottom: 120 },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 2.5,
    color: '#87a0c2',
    textTransform: 'uppercase',
    marginBottom: 6,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-condensed' }),
  },
  title: {
    fontSize: 34,
    lineHeight: 38,
    color: '#eef4ff',
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'AvenirNext-Bold', android: 'sans-serif-medium' }),
  },
  card: {
    borderRadius: 22,
    backgroundColor: 'rgba(13, 22, 36, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    color: '#eef4ff',
    marginBottom: 6,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  hint: {
    fontSize: 12,
    color: '#8fa6ca',
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  goodText: {
    color: '#9ce8c6',
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  warnText: {
    color: '#ffb7bf',
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  button: {
    marginTop: 6,
    backgroundColor: '#4f8fff',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  buttonSecondary: {
    backgroundColor: 'rgba(145, 170, 215, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.25)',
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#f4f8ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  buttonTextSecondary: {
    color: '#cad8ef',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  blockGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  blockChip: {
    width: '48%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    backgroundColor: 'rgba(9, 16, 28, 0.56)',
  },
  blockChipActive: {
    borderColor: 'rgba(90, 214, 181, 0.7)',
    backgroundColor: 'rgba(32, 89, 78, 0.26)',
  },
  blockIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.24)',
    backgroundColor: 'rgba(5, 11, 20, 0.75)',
  },
  blockIconWrapActive: {
    borderColor: 'rgba(90, 214, 181, 0.5)',
  },
  blockLabel: {
    marginTop: 8,
    fontSize: 14,
    color: '#c4d3eb',
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  blockLabelActive: {
    color: '#dbfff5',
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  customInput: {
    flex: 1,
    backgroundColor: 'rgba(9, 16, 28, 0.66)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#e8f1ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  customDurationInput: {
    width: 84,
    backgroundColor: 'rgba(9, 16, 28, 0.66)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#e8f1ff',
    textAlign: 'center',
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  customAddButton: {
    marginTop: 8,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(65, 130, 255, 0.32)',
  },
  customAddText: {
    color: '#dff6ef',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  customItem: {
    marginTop: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.2)',
    backgroundColor: 'rgba(9, 16, 28, 0.5)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  customItemText: {
    color: '#d9e7fb',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  customItemDuration: {
    color: '#91a7ca',
    fontSize: 12,
    marginRight: 4,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 126, 0.18)',
  },
  planRow: {
    marginTop: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.2)',
    backgroundColor: 'rgba(9, 16, 28, 0.5)',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  planTitle: {
    color: '#d9e7fb',
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  planActions: {
    flexDirection: 'row',
    gap: 6,
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(72, 126, 230, 0.32)',
  },
  iconButtonDisabled: {
    opacity: 0.4,
  },
  durationRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  durationButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(72, 126, 230, 0.32)',
  },
  durationText: {
    color: '#d9e7fb',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  permissionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  notificationRow: {
    marginTop: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.2)',
    backgroundColor: 'rgba(9, 16, 28, 0.5)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorText: {
    marginTop: 6,
    color: '#ff9ca8',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
});
