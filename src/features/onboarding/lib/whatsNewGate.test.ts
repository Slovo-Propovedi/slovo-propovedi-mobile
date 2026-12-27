import { contentFingerprint } from './contentFingerprint'
import { type OnboardingPlatform } from './platformSkip'
import { resolveScenarioSteps } from './resolveScenarioPlatform'
import { scenariosById } from './scenarioRegistry'
import { type OnboardingScenario } from './scenarios'
import { resolveWhatsNewContent } from './whatsNewGate'

const TOUCH: OnboardingPlatform = { isNonTouch: false, isTv: false, isWeb: false }
const DESKTOP: OnboardingPlatform = { isNonTouch: true, isTv: false, isWeb: true }
const TV: OnboardingPlatform = { isNonTouch: true, isTv: true, isWeb: false }

describe('resolveWhatsNewContent', () => {
  test('touch sees the ungated release cards', () => {
    const content = resolveWhatsNewContent(TOUCH)

    expect(content.hasSteps).toBe(true)
    expect(content.steps.map(step => step.title)).toEqual([
      'Сводка в конце плейлиста',
      'Проповедники в этом плейлисте',
      'История в плеере',
      'Плавный разворот плеера',
    ])
  })

  test('desktop web and TV share the full fingerprint when no card is platform-gated', () => {
    const desktop = resolveWhatsNewContent(DESKTOP)
    const tv = resolveWhatsNewContent(TV)

    expect(desktop.steps).toHaveLength(scenariosById.whatsNew.steps.length)
    expect(desktop.fingerprint).toBe(contentFingerprint(scenariosById.whatsNew.steps))
    expect(tv.fingerprint).toBe(desktop.fingerprint)
    expect(resolveWhatsNewContent(TOUCH).fingerprint).toBe(desktop.fingerprint)
  })
})

describe('resolveWhatsNewContent with platform-gated steps', () => {
  const GATED_SCENARIO: OnboardingScenario = {
    ...scenariosById.whatsNew,
    steps: [
      { text: 'always', title: 'Always' },
      {
        skipIf: platform => !platform.isNonTouch,
        text: 'non-touch',
        title: 'Non-touch',
      },
    ],
  }
  const REGISTERED_WHATS_NEW = scenariosById.whatsNew

  beforeEach(() => {
    scenariosById.whatsNew = GATED_SCENARIO
  })

  afterEach(() => {
    scenariosById.whatsNew = REGISTERED_WHATS_NEW
  })

  test('filters steps before hashing so touch never counts non-touch steps', () => {
    const rawFingerprint = contentFingerprint(GATED_SCENARIO.steps)
    const touch = resolveWhatsNewContent(TOUCH)

    expect(touch.fingerprint).toBe(contentFingerprint(resolveScenarioSteps(GATED_SCENARIO, TOUCH)))
    expect(touch.fingerprint).not.toBe(rawFingerprint)
    expect(resolveWhatsNewContent(DESKTOP).fingerprint).toBe(rawFingerprint)
  })
})
