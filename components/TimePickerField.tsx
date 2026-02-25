import { useMemo, useState } from 'react';
import { View, Text, Pressable, Platform, StyleSheet } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';

function parseTimeString(value: string): Date {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours ?? 0, minutes ?? 0, 0, 0);
  return date;
}

function formatTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

interface TimePickerFieldProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
}

export function TimePickerField({ label, value, onChange }: TimePickerFieldProps) {
  const [showPicker, setShowPicker] = useState(false);
  const pickerValue = useMemo(() => parseTimeString(value), [value]);

  const handleChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowPicker(false);
    }
    if (event.type === 'set' && selectedDate) {
      onChange(formatTime(selectedDate));
    }
  };

  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <Pressable style={styles.field} onPress={() => setShowPicker((prev) => !prev)}>
        <Text style={styles.value}>{value}</Text>
        <Ionicons name="time-outline" size={18} color="#9fb4d7" />
      </Pressable>

      {showPicker && (
        <View style={styles.pickerWrap}>
          <DateTimePicker
            value={pickerValue}
            mode="time"
            is24Hour
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleChange}
          />
          {Platform.OS === 'ios' ? (
            <Pressable style={styles.doneButton} onPress={() => setShowPicker(false)}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 13,
    color: '#a9bad8',
    marginTop: 10,
    marginBottom: 6,
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  field: {
    backgroundColor: 'rgba(9, 16, 28, 0.66)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  value: {
    fontSize: 16,
    color: '#eff5ff',
    fontFamily: Platform.select({ ios: 'AvenirNext-Medium', android: 'sans-serif' }),
  },
  pickerWrap: {
    marginTop: 8,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(9, 16, 28, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(145, 170, 215, 0.22)',
  },
  doneButton: {
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(145, 170, 215, 0.2)',
  },
  doneText: {
    color: '#7ab0ff',
    fontSize: 14,
    fontFamily: Platform.select({ ios: 'AvenirNext-DemiBold', android: 'sans-serif-medium' }),
  },
});
