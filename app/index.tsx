/**
 * Entry: redirect to onboarding or daily checklist
 */

import { Redirect } from 'expo-router';
import { useScheduleStore } from '@/store/useScheduleStore';

export default function Index() {
  const hasCompletedOnboarding = useScheduleStore((s) => s.hasCompletedOnboarding);

  if (hasCompletedOnboarding) {
    return <Redirect href="/(tabs)" />;
  }
  return <Redirect href="/onboarding" />;
}
