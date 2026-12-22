import { type OnboardingPlatform } from './platformSkip'
import { resolveScenarioForPlatform, resolveScenarioSteps } from './resolveScenarioPlatform'
import { type OnboardingScenario } from './scenarios'

const TOUCH: OnboardingPlatform = { isNonTouch: false, isTv: false, isWeb: false }
const DESKTOP: OnboardingPlatform = { isNonTouch: true, isTv: false, isWeb: true }
const TV: OnboardingPlatform = { isNonTouch: true, isTv: true, isWeb: false }

const gatedStepsScenario: OnboardingScenario = {
  description: '',
  icon: 'gift-outline',
  id: 'whatsNew',
  steps: [
    { text: 'always', title: 'Always' },
    {
      skipIf: platform => !platform.isNonTouch,
      text: 'non-touch',
      title: 'Non-touch',
    },
    { skipIf: platform => !platform.isWeb, text: 'web only', title: 'Web' },
  ],
  title: 'Gated steps',
}

const gatedScenario: OnboardingScenario = {
  ...gatedStepsScenario,
  skipIf: platform => !platform.isTv,
  title: 'TV only',
}

describe('resolveScenarioSteps', () => {
  test('drops a step whose platform predicate matches, preserving order', () => {
    expect(resolveScenarioSteps(gatedStepsScenario, TOUCH).map(step => step.title)).toEqual([
      'Always',
    ])
    expect(resolveScenarioSteps(gatedStepsScenario, DESKTOP).map(step => step.title)).toEqual([
      'Always',
      'Non-touch',
      'Web',
    ])
  })

  test('evaluates predicates against TV facts as well as web facts', () => {
    expect(resolveScenarioSteps(gatedStepsScenario, TV).map(step => step.title)).toEqual([
      'Always',
      'Non-touch',
    ])
  })

  test('drops the whole scenario when its scenario-level predicate matches', () => {
    expect(resolveScenarioSteps(gatedScenario, DESKTOP)).toEqual([])
    expect(resolveScenarioSteps(gatedScenario, TV).map(step => step.title)).toEqual([
      'Always',
      'Non-touch',
    ])
  })
})

describe('resolveScenarioForPlatform', () => {
  test('returns the same scenario object when nothing is gated', () => {
    const ungated: OnboardingScenario = { ...gatedStepsScenario, steps: [{ text: '', title: '' }] }

    expect(resolveScenarioForPlatform(ungated, TOUCH)).toBe(ungated)
  })

  test('returns a copy carrying only the platform-visible steps', () => {
    const resolved = resolveScenarioForPlatform(gatedStepsScenario, DESKTOP)

    expect(resolved).not.toBe(gatedStepsScenario)
    expect(resolved.steps.map(step => step.title)).toEqual(['Always', 'Non-touch', 'Web'])
    expect(gatedStepsScenario.steps).toHaveLength(3)
  })
})
