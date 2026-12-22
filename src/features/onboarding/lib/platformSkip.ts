import { Platform } from 'react-native'
import { isNonTouchPlatform, isTVPlatform } from 'shared/lib/tv'

/** Platform facts a scenario/step `skipIf` predicate may reason about. */
export interface OnboardingPlatform {
  isNonTouch: boolean
  isTv: boolean
  isWeb: boolean
}

/** Generic platform predicate: true drops the scenario/step on that platform. */
export type PlatformSkipIf = (platform: OnboardingPlatform) => boolean

/**
 * Resolves the current platform facts once at the scenario boundary.
 * @returns Whether the platform is non-touch, TV and web.
 */
export const resolveOnboardingPlatform = (): OnboardingPlatform => ({
  isNonTouch: isNonTouchPlatform(),
  isTv: isTVPlatform(),
  isWeb: Platform.OS === 'web',
})

/**
 * Evaluates a scenario/step `skipIf` predicate.
 * @param skipIf - Optional predicate; absent means never skipped.
 * @param platform - Current platform facts.
 * @returns True when the predicate asks to drop the scenario/step.
 */
export const isSkippedOnPlatform = (
  skipIf: PlatformSkipIf | undefined,
  platform: OnboardingPlatform,
): boolean => skipIf !== undefined && skipIf(platform)
