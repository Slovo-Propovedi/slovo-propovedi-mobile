import {
  isSkippedOnPlatform,
  type OnboardingPlatform,
  resolveOnboardingPlatform,
} from './platformSkip'
import { type OnboardingScenario, type OnboardingStep } from './scenarios'

/**
 * Resolves the steps visible on one platform: a scenario-level `skipIf` drops
 * the whole scenario, then each step's own `skipIf` filters individual steps.
 * @param scenario - Scenario (or any object carrying `skipIf` and `steps`).
 * @param platform - Current platform facts.
 * @returns Steps visible on the platform, in their original order.
 */
export const resolveScenarioSteps = (
  scenario: Pick<OnboardingScenario, 'skipIf' | 'steps'>,
  platform: OnboardingPlatform = resolveOnboardingPlatform(),
): OnboardingStep[] => {
  if (isSkippedOnPlatform(scenario.skipIf, platform)) return []

  return scenario.steps.filter(step => !isSkippedOnPlatform(step.skipIf, platform))
}

/**
 * Returns the scenario with its platform-visible steps; scenarios/steps with
 * no predicates keep the same object reference.
 * @param scenario - Scenario to resolve.
 * @param platform - Current platform facts.
 * @returns The platform-resolved scenario.
 */
export const resolveScenarioForPlatform = (
  scenario: OnboardingScenario,
  platform: OnboardingPlatform = resolveOnboardingPlatform(),
): OnboardingScenario => {
  const hasPredicates =
    scenario.skipIf !== undefined || scenario.steps.some(step => step.skipIf !== undefined)
  if (!hasPredicates) return scenario

  return { ...scenario, steps: resolveScenarioSteps(scenario, platform) }
}
