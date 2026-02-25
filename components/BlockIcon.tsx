import Ionicons from '@expo/vector-icons/Ionicons';
import { blockIconNames } from '@/constants/theme';

interface BlockIconProps {
  type: string;
  size?: number;
  color?: string;
}

export function BlockIcon({ type, size = 20, color = '#eaf1ff' }: BlockIconProps) {
  const name = blockIconNames[type] ?? 'ellipse-outline';
  return <Ionicons name={name as keyof typeof Ionicons.glyphMap} size={size} color={color} />;
}
