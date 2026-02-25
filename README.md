# Winday

**One Day. One Win.** — Anti-overwhelm habit tracker for mobile.

Daily checklist of 5 blocks. Complete them all = Perfect Day.

## Quick Start

```bash
cd winday
npm install
npx expo start
```

- Press `i` for iOS simulator, `a` for Android emulator
- Or scan QR code with Expo Go app on your phone

### Development Client (recommended for notifications)

```bash
cd winday
npm run ios:dev        # or npm run android:dev (first build)
npm run start:dev-client
```

- This avoids Expo Go notification limitations on SDK 54.

## Project Structure

```
winday/
├── app/                    # Expo Router screens
│   ├── (tabs)/             # Main tabs: Today, Settings
│   │   ├── index.tsx       # Daily checklist (home)
│   │   └── settings.tsx    # Edit schedule
│   ├── onboarding/         # First-time flow
│   ├── _layout.tsx
│   └── index.tsx           # Entry redirect
├── components/
├── constants/
│   ├── theme.ts            # Design tokens
│   └── blocks.ts           # Block presets
├── lib/
│   ├── schedule.ts         # Schedule generation algorithm
│   └── supabase.ts         # Supabase client (optional)
├── store/
│   ├── useScheduleStore.ts
│   └── useChecklistStore.ts
└── assets/
```

## Features (MVP)

- ✅ Onboarding: native time pickers + block selection
- ✅ Daily checklist: tap-to-complete with haptic feedback
- ✅ Progress indicator (e.g. 3/5 done)
- ✅ Perfect Day celebration when all 5 complete
- ✅ Settings: schedule editing, duration/reorder controls
- ✅ Custom blocks (onboarding + settings)
- ✅ Per-block notification toggles
- ✅ Notification permission controls with fallback guidance
- ✅ Local persistence (AsyncStorage)
- ✅ Schedule generation per TRD algorithm
- ✅ Dev Client setup for reliable push/local notification testing

## Environment (Optional)

Create `.env` for Supabase:

```
EXPO_PUBLIC_SUPABASE_URL=your_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_key
```

App works fully offline without Supabase.

## Next Steps (per PRD)

- [ ] Streak & Recovery system [Pro]
- [ ] Weekly Review [Pro]
- [ ] RevenueCat paywall

## References

- PRD: `Winday_PRD.docx`
- TRD: `Winday_TRD.docx`
