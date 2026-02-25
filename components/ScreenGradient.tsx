import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export function ScreenGradient() {
  return (
    <LinearGradient
      colors={['#050a14', '#0a1324', '#0f1b31']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
    />
  );
}
