import { useFeatureFlag } from 'entities/feature-flags'
import { useIsWideLayout } from 'shared/ui/layout'
import { resolveOnboardingPlatform } from './platformSkip'
import { resolveScenarioSteps } from './resolveScenarioPlatform'
import { scenarios } from './scenarioRegistry'
import { resolveScenarioScope, type ScenarioScope } from './scenarios'

export const useOnboardingScenarios = (scope: ScenarioScope = 'default') => {
  const hasReadAccess = useFeatureFlag('read')
  const isWideLayout = useIsWideLayout()
  const platform = resolveOnboardingPlatform()

  return scenarios.filter(scenario => {
    // A scenario whose steps are all filtered out on this platform is not
    // offered in the picker (and starts nothing if invoked directly).
    if (resolveScenarioSteps(scenario, platform).length === 0) return false
    // «Что нового» presents the wide-layout rebuild, so it is not offered manually
    // in the compact layout either.
    if (scenario.id === 'whatsNew' && !isWideLayout) return false
    if (resolveScenarioScope(scenario) !== scope) return false
    if (scenario.featureFlag === 'read') return hasReadAccess
    return true
  })
}
