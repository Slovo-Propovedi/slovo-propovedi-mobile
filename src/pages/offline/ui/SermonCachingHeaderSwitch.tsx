import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { Platform, StyleSheet, Switch } from 'react-native'
import { OnboardingTarget } from 'features/onboarding'
import { sermonCachingEnabledAtom, setSermonCachingEnabled } from 'entities/offline-cache'
import { useDebounce } from 'shared/lib/hooks/useDebounce'
import { buildToggleColors } from 'shared/ui'
import { PressableButton } from 'shared/ui/pressable-button'
import { COLORS, INDENTS, MIN_TOUCH_TARGET, useTheme } from 'shared/ui/theme'
import { cancelDownloadsAndClearCache } from '../lib/cancelDownloadsAndClearCache'

const CACHING_LABEL = 'Кеширование проповедей'
const SWITCH_SCALE = 0.8

// Turning caching OFF is destructive (cancel downloads + wipe the cache), so
// rapid back-and-forth flipping must not start and stop that clear on every
// press. The switch and the atom flip instantly on every press; only a settled
// OFF value, held for the whole window, runs a single clear.
export const TOGGLE_SETTLE_MS = 800

export const SermonCachingHeaderSwitch = ({
  onboardingTargetId,
}: {
  onboardingTargetId?: string
}) => {
  const ctx = useCtx()
  const [enabled] = useAtom(sermonCachingEnabledAtom)
  const setEnabled = useAction(setSermonCachingEnabled)
  const { currentTheme } = useTheme()

  // An unmounted screen must not fire a pending clear — useDebounce drops the
  // timer on unmount.
  const runSettledClear = useDebounce(
    () => {
      void cancelDownloadsAndClearCache(ctx).catch(error => {
        console.error('[offline] Failed to clear the audio cache:', error)
      })
    },
    TOGGLE_SETTLE_MS,
    [ctx],
  )

  const handleToggle = () => {
    runSettledClear.clear()

    // Target comes from the atom at PRESS time, not from the render closure: the
    // optimistic atom flip is synchronous, so it already holds the freshest
    // value even if a second press lands before the re-render.
    const nextEnabled = !ctx.get(sermonCachingEnabledAtom)

    void setEnabled(nextEnabled).catch(error => {
      console.error('[offline] Failed to apply the sermon caching setting:', error)
    })

    // Turning ON finishes immediately: the clear above also cancels any
    // scheduled OFF run. Turning OFF schedules the single destructive clear for
    // after the user stops toggling.
    if (nextEnabled) return

    runSettledClear()
  }

  // The switch is only a picture: RN ignores hitSlop on it (Android applies it
  // to ReactViewGroup only, iOS Fabric toggles via the UISwitch target-action),
  // so a tap on the ~41×25pt scaled control would miss the 44/48pt minimum —
  // unacceptable for an unconfirmed destructive toggle. The wrapper owns the
  // MIN_TOUCH_TARGET tap area, the press and the accessibility contract, and the
  // inner switch is made inert through `pointerEvents: 'none'` in its STYLE — the
  // prop form is not reliably honoured on Fabric — so a tap reaches only the
  // wrapper.
  //
  // Android ignores the iOS-only `thumbTintColor`/`onTintColor`/`tintColor` and
  // otherwise falls back to the platform-default green, so the themed colors must
  // ride on every prop family at once (see buildToggleColors). The web build
  // reads react-native-web's `thumbColor`/`trackColor`/`activeThumbColor`/
  // `activeTrackColor`; RN drops the foreign props on each platform, so setting
  // them all is safe.
  const toggleColors = buildToggleColors(currentTheme)
  // The inner switch is decorative: the wrapper owns the press, the focus
  // ring and the accessibility contract. On web its native input would still
  // be a separate Tab stop with a UA outline, and on Android/TV it would take
  // D-pad focus itself (drawing the platform focus look instead of the shared
  // ring) — `inert` removes the web subtree from the tab order, `focusable`
  // removes the native target.
  const webInertProps = Platform.OS === 'web' ? { inert: true } : {}

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <PressableButton
        onPress={handleToggle}
        style={styles.tapTarget}
        accessibilityRole='switch'
        accessibilityLabel={CACHING_LABEL}
        accessibilityState={{ checked: enabled }}
      >
        <Switch
          value={enabled}
          {...toggleColors}
          {...webInertProps}
          focusable={false}
          accessibilityElementsHidden
          ios_backgroundColor={COLORS.disabled}
          style={[styles.switch, styles.switchInert]}
          importantForAccessibility='no-hide-descendants'
        />
      </PressableButton>
    </OnboardingTarget>
  )
}

const styles = StyleSheet.create({
  switch: {
    marginRight: INDENTS.lowest,
    transform: [{ scaleX: SWITCH_SCALE }, { scaleY: SWITCH_SCALE }],
  },
  switchInert: {
    pointerEvents: 'none',
  },
  tapTarget: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    minWidth: MIN_TOUCH_TARGET,
  },
})
