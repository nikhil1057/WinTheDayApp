/**
 * Onboarding flow per PRD §5.1
 * Work start, wake time, sleep target, goal selection
 * Must complete in under 3 minutes
 */

import { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Platform,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MotiView } from 'moti';
import { useScheduleStore } from '@/store/useScheduleStore';
import { colors } from '@/constants/theme';
import { BLOCK_PRESETS } from '@/constants/blocks';
import type { UserBlock } from '@/store/useScheduleStore';
import { ScreenGradient } from '@/components/ScreenGradient';
import { BlockIcon } from '@/components/BlockIcon';
import { TimePickerField } from '@/components/TimePickerField';

interface CustomBlockDraft {
  id: string;
  label: string;
  duration: number;
}

function createCustomId(): string {
  return `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const setProfile = useScheduleStore((s) => s.setProfile);
  const setBlocks = useScheduleStore((s) => s.setBlocks);
  const setHasCompletedOnboarding = useScheduleStore((s) => s.setHasCompletedOnboarding);
  const generateDailySchedule = useScheduleStore((s) => s.generateDailySchedule);
  const saveToStorage = useScheduleStore((s) => s.saveToStorage);

  const [step, setStep] = useState(1);
  const [wake, setWake] = useState('07:00');
  const [workStart, setWorkStart] = useState('12:30');
  const [workEnd, setWorkEnd] = useState('20:30');
  const [sleep, setSleep] = useState('23:15');
  const [error, setError] = useState('');
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  const [customBlocks, setCustomBlocks] = useState<CustomBlockDraft[]>([]);
  const [customLabel, setCustomLabel] = useState('');
  const [customDuration, setCustomDuration] = useState('30');

  const totalSelected = selectedBlocks.length + customBlocks.length;

  const parseTime = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return { hours: h ?? 7, minutes: m ?? 0 };
  };

  const goToStepTwo = () => {
    setError('');
    setStep(2);
  };

  const addCustomBlock = () => {
    if (totalSelected >= 5) {
      setError('Maximum 5 blocks per day.');
      return;
    }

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

    setCustomBlocks((prev) => [...prev, { id: createCustomId(), label, duration }]);
    setCustomLabel('');
    setCustomDuration('30');
    setError('');
  };

  const removeCustomBlock = (id: string) => {
    setCustomBlocks((prev) => prev.filter((b) => b.id !== id));
  };

  const finish = () => {
    if (totalSelected === 0) {
      setError('Select at least 1 block.');
      return;
    }

    const selectedPresetBlocks = selectedBlocks
      .map((id) => BLOCK_PRESETS.find((p) => p.id === id))
      .filter((p): p is (typeof BLOCK_PRESETS)[number] => Boolean(p))
      .map((p) => ({
        id: p.id,
        type: p.type,
        label: p.label,
        duration: p.defaultDuration,
      }));

    const custom = customBlocks.map((b) => ({
      id: b.id,
      type: 'custom',
      label: b.label,
      duration: b.duration,
    }));

    const blocks: UserBlock[] = [...selectedPresetBlocks, ...custom].slice(0, 5).map((b, i) => ({
      ...b,
      orderIndex: i,
      active: true,
      notificationEnabled: true,
    }));

    setError('');
    setProfile({
      wakeTime: parseTime(wake),
      workStart: parseTime(workStart),
      workEnd: parseTime(workEnd),
      sleepTime: parseTime(sleep),
    });
    setBlocks(blocks);
    setHasCompletedOnboarding(true);
    generateDailySchedule();
    saveToStorage();
    router.replace('/(tabs)');
  };

  const toggleBlock = (id: string) => {
    setSelectedBlocks((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length + customBlocks.length >= 5) return prev;
      return [...prev, id];
    });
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
          <Text style={styles.eyebrow}>WELCOME</Text>
          <Text style={styles.title}>
            One Day.{'\n'}
            <Text style={styles.titleAccent}>One Win.</Text>
          </Text>
          <Text style={styles.subtitle}>Build your system in under 3 minutes.</Text>
        </MotiView>

        <View style={styles.stepRow}>
          <View style={[styles.stepDot, step === 1 && styles.stepDotActive]} />
          <View style={[styles.stepLine, step === 2 && styles.stepLineActive]} />
          <View style={[styles.stepDot, step === 2 && styles.stepDotActive]} />
        </View>

        {step === 1 && (
          <MotiView
            from={{ opacity: 0, translateY: 18 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 380 }}
            style={styles.card}
          >
            <Text style={styles.cardTitle}>Your daily timing</Text>
            <Text style={styles.hint}>Pick times with native selector.</Text>

            <TimePickerField label="Wake up" value={wake} onChange={setWake} />
            <TimePickerField label="Work start" value={workStart} onChange={setWorkStart} />
            <TimePickerField label="Work end" value={workEnd} onChange={setWorkEnd} />
            <TimePickerField label="Sleep target" value={sleep} onChange={setSleep} />

            <Pressable style={styles.button} onPress={goToStepTwo}>
              <Text style={styles.buttonText}>Continue</Text>
            </Pressable>
          </MotiView>
        )}

        {step === 2 && (
          <MotiView
            from={{ opacity: 0, translateY: 18 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 380 }}
            style={styles.card}
          >
            <Text style={styles.cardTitle}>Choose your daily blocks</Text>
            <Text style={styles.hint}>{totalSelected}/5 selected</Text>

            <View style={styles.blockGrid}>
              {BLOCK_PRESETS.map((b) => {
                const selected = selectedBlocks.includes(b.id);
                return (
                  <Pressable
                    key={b.id}
                    style={[styles.blockChip, selected && styles.blockChipSelected]}
                    onPress={() => toggleBlock(b.id)}
                  >
                    <View style={[styles.blockIconWrap, selected && styles.blockIconWrapSelected]}>
                      <BlockIcon type={b.type} size={18} color={selected ? '#4bd8b5' : '#9fb4d7'} />
                    </View>
                    <Text style={[styles.blockLabel, selected && styles.blockLabelSelected]}>{b.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.customSection}>
              <Text style={styles.sectionTitle}>Add custom block</Text>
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
                  </View>
                  <Pressable onPress={() => removeCustomBlock(b.id)} style={styles.removeButton}>
                    <Ionicons name="close-outline" size={16} color="#ffb7bf" />
                  </Pressable>
                </View>
              ))}
            </View>

            <View style={styles.rowButtons}>
              <Pressable style={[styles.button, styles.buttonSecondary]} onPress={() => setStep(1)}>
                <Text style={[styles.buttonText, styles.buttonTextSecondary]}>Back</Text>
              </Pressable>
              <Pressable style={styles.button} onPress={finish}>
                <Text style={styles.buttonText}>Start Winning</Text>
              </Pressable>
            </View>
          </MotiView>
        )}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 22, paddingTop: 14, paddingBottom: 50 },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 2.5,
    color: '#87a0c2',
    textTransform: 'uppercase',
    marginBottom: 10,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-condensed' }),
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
  subtitle: {
    marginTop: 10,
    fontSize: 14,
    color: '#adbfda',
    marginBottom: 20,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  stepDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(145, 170, 215, 0.35)',
  },
  stepDotActive: {
    backgroundColor: '#5ad6b5',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: 'rgba(145, 170, 215, 0.24)',
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: 'rgba(90, 214, 181, 0.5)',
  },
  card: {
    borderRadius: 22,
    backgroundColor: 'rgba(13, 22, 36, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    padding: 16,
  },
  cardTitle: {
    fontSize: 20,
    color: '#eef4ff',
    marginBottom: 4,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  hint: {
    fontSize: 12,
    color: '#8fa6ca',
    marginBottom: 10,
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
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
  blockChipSelected: {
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
  blockIconWrapSelected: {
    borderColor: 'rgba(90, 214, 181, 0.5)',
  },
  blockLabel: {
    marginTop: 8,
    fontSize: 14,
    color: '#c4d3eb',
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  blockLabelSelected: { color: '#dbfff5' },
  customSection: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(145, 170, 215, 0.18)',
  },
  sectionTitle: {
    fontSize: 14,
    color: '#d7e4f8',
    marginBottom: 8,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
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
    fontFamily: Platform.select({ ios: 'AvenirNext-Regular', android: 'sans-serif' }),
  },
  removeButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 126, 0.18)',
  },
  rowButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  button: {
    flex: 1,
    backgroundColor: '#4f8fff',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSecondary: {
    backgroundColor: 'rgba(145, 170, 215, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.25)',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f4f8ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
  buttonTextSecondary: {
    color: '#cad8ef',
  },
  errorText: {
    marginTop: 12,
    color: '#ff9ca8',
    fontSize: 13,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
});
