import { type Ionicons } from '@expo/vector-icons'
import { type Href } from 'expo-router'
import { type PlatformSkipIf } from './platformSkip'
import { type OnboardingScenarioId } from './scenarioId'

export interface OnboardingScenario {
  description: string
  featureFlag?: 'read'
  // A screen-bound scenario still offered in the «Глобальные» group on the screens it
  // does not name (its lead-up starts on one of its own screens). Without it, a
  // scenario with `screens` is hidden on every foreign screen.
  globalFallback?: boolean
  icon: keyof typeof Ionicons.glyphMap
  id: OnboardingScenarioId
  scope?: ScenarioScope
  // Exact routes the scenario belongs to; `undefined` = global (offered everywhere).
  screens?: Href[]
  sinceVersion?: string
  // Platform predicate: true drops the whole scenario on that platform.
  skipIf?: PlatformSkipIf
  steps: OnboardingStep[]
  title: string
}

// Which picker offers the scenario: `default` = screen pickers, `player` = fullscreen only.
export type ScenarioScope = 'default' | 'player'

export const resolveScenarioScope = (scenario: OnboardingScenario): ScenarioScope =>
  scenario.scope ?? 'default'

export interface OnboardingStep {
  // Registered action performed once on activation, no blink/auto-advance (lib/tourActions.ts).
  actionOnEnterId?: string
  // Highlighted target rects (background dimmed, zones stay bright) — see ui/TourWaitLayer.tsx.
  areaTargetIds?: string[]
  // Bottom-anchored card for a `presentOnTop` step: the card sits at the screen bottom
  // instead of next to the target, so it covers no more than the lower half of the
  // app modal it spotlights (the highlighted rows stay visible above it).
  cardPosition?: 'bottom'
  // Pass-through card over the live UI, no spotlight modal.
  interactive?: boolean
  // Re-present the tour window (fresh native Modal keyed by step) above app modals.
  presentOnTop?: boolean
  route?: Href
  // Platform predicate: true filters the step out of this platform's deck.
  skipIf?: PlatformSkipIf
  // Target may be absent (admin/local/flag row): skip the step when its rect never registers.
  skipIfMissing?: boolean
  // Registered action the tour performs itself, then auto-advances (lib/tourActions.ts).
  tapActionId?: string
  tapTargetId?: string
  targetId?: string
  // Card content. Entry transitions navigate without rendering a card, so they carry neither.
  text?: string
  title?: string
  waitFor?: 'offlineLoaded' | 'paused' | 'sermonSelected'
}
