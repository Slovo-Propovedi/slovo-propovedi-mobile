import { contentFingerprint } from './contentFingerprint'
import { type OnboardingPlatform, resolveOnboardingPlatform } from './platformSkip'
import { resolveScenarioSteps } from './resolveScenarioPlatform'
import { scenariosById } from './scenarioRegistry'

/**
 * Resolves the «Что нового» content gate input. The platform filter runs
 * BEFORE the fingerprint: each platform hashes only the steps it can actually
 * see, so touch devices never count non-touch steps and vice versa.
 * @param platform - Current platform facts.
 * @returns Filtered steps, their content fingerprint and whether any remain.
 */
export const resolveWhatsNewContent = (
  platform: OnboardingPlatform = resolveOnboardingPlatform(),
) => {
  const steps = resolveScenarioSteps(scenariosById.whatsNew, platform)

  return { fingerprint: contentFingerprint(steps), hasSteps: steps.length > 0, steps }
}
