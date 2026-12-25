import { contentFingerprint } from './contentFingerprint'
import { type OnboardingPlatform } from './platformSkip'
import { resolveScenarioSteps } from './resolveScenarioPlatform'
import { scenariosById } from './scenarioRegistry'
import { resolveWhatsNewContent } from './whatsNewGate'

const TOUCH: OnboardingPlatform = { isNonTouch: false, isTv: false, isWeb: false }
const DESKTOP: OnboardingPlatform = { isNonTouch: true, isTv: false, isWeb: true }
const TV: OnboardingPlatform = { isNonTouch: true, isTv: true, isWeb: false }

describe('resolveWhatsNewContent', () => {
  test('touch sees only the ungated whats-new cards', () => {
    const content = resolveWhatsNewContent(TOUCH)

    expect(content.hasSteps).toBe(true)
    expect(content.steps.map(step => step.title)).toEqual([
      'Кнопка «Обновить» на TV',
      'Очередь-продолжение',
      'История в плеере',
      'Плавный разворот плеера',
    ])
  })

  test('filters steps before hashing so touch never counts non-touch steps', () => {
    const rawFingerprint = contentFingerprint(scenariosById.whatsNew.steps)
    const touch = resolveWhatsNewContent(TOUCH)

    expect(touch.fingerprint).toBe(
      contentFingerprint(resolveScenarioSteps(scenariosById.whatsNew, TOUCH)),
    )
    expect(touch.fingerprint).not.toBe(rawFingerprint)
  })

  test('desktop web and TV share the full non-touch fingerprint', () => {
    const desktop = resolveWhatsNewContent(DESKTOP)
    const tv = resolveWhatsNewContent(TV)

    expect(desktop.steps).toHaveLength(scenariosById.whatsNew.steps.length)
    expect(desktop.fingerprint).toBe(contentFingerprint(scenariosById.whatsNew.steps))
    expect(tv.fingerprint).toBe(desktop.fingerprint)
    expect(desktop.fingerprint).not.toBe(resolveWhatsNewContent(TOUCH).fingerprint)
  })
})
