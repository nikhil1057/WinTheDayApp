# Winday - Task List (Current)

## Current Status

- [x] Expo app scaffolded with router and tabs
- [x] Modern UI theme applied across onboarding, today, and settings
- [x] Onboarding flow with first-time block selection
- [x] Daily checklist (tap complete, progress, perfect day state)
- [x] Local persistence (schedule + completions)
- [x] Local notification scheduling baseline (block reminders + end-of-day nudge)
- [x] Schedule generation algorithm + weekend mode
- [x] Supabase schema migration and RLS baseline created

## What Is Missing (PRD/TRD Gaps)

- [ ] No real auth flow yet (magic link / Apple / Google)
- [ ] No backend sync (profile, blocks, completions still local-only)
- [ ] No Pro system (RevenueCat, paywall, entitlements)
- [ ] No streak/recovery feature implementation
- [ ] No weekly review generation or review UI
- [ ] No history screen (free 7 days / pro unlimited)
- [ ] No per-block notification toggle settings
- [ ] No analytics, crash tracking, or CI/CD pipeline
- [ ] No automated tests (unit/integration/e2e)

## Execution Queue (Do In Order)

### Phase A - Product Hardening

1. [x] Add native time pickers (replace HH:MM text inputs)
2. [x] Add block editing controls (duration edit + reorder)
3. [x] Add custom block creation from onboarding/settings
4. [x] Add per-block notification toggles in Settings
5. [x] Add explicit notification permissions UI + fallback messaging
6. [x] Build app as Expo Development Client for reliable notification testing

### Phase B - Backend and Auth

7. [ ] Configure Supabase project and environment values
8. [ ] Implement Supabase Auth (magic link)
9. [ ] Add Apple Sign-In (iOS)
10. [ ] Add Google Sign-In (Android)
11. [ ] Sync profile and block configuration to Supabase
12. [ ] Sync daily completions to Supabase
13. [ ] Add offline-first sync strategy (queue and retry)
14. [ ] Validate and test RLS policies end-to-end

### Phase C - Pro Features and Monetization

15. [ ] Integrate RevenueCat SDK
16. [ ] Build paywall screen and feature gating
17. [ ] Implement entitlement refresh on app open/resume
18. [ ] Build streak tracking logic (per habit)
19. [ ] Build recovery challenge logic and limits
20. [ ] Add streaks UI screen
21. [ ] Implement weekly review generation pipeline
22. [ ] Add weekly review UI screen + push trigger
23. [ ] Add shareable weekly card export

### Phase D - Quality, Analytics, and Release

24. [ ] Add unit tests (schedule, streak, recovery)
25. [ ] Add integration tests (Supabase + RLS + webhooks)
26. [ ] Add E2E tests for onboarding/checklist/paywall
27. [ ] Integrate Sentry crash and performance monitoring
28. [ ] Integrate PostHog analytics events
29. [ ] Add EAS + GitHub Actions CI/CD workflows
30. [ ] Prepare app store production checklist and release build

## Next Task To Start

- [ ] Task 7: Configure Supabase project and environment values
