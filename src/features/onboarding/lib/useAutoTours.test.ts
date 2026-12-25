import AsyncStorage from '@react-native-async-storage/async-storage'
import { createCtx } from '@reatom/framework'
import { act, waitFor } from '@testing-library/react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { toursDisabledAtom } from 'shared/model'
import { onboardingTourAtom, startOnboardingTour } from '../model/tour'
import { contentFingerprint } from './contentFingerprint'
import { type OnboardingPlatform } from './platformSkip'
import { resolveScenarioSteps } from './resolveScenarioPlatform'
import { whatsNewScenario } from './scenarioData/whatsNew'
import { scenariosById } from './scenarioRegistry'
import { type OnboardingScenario } from './scenarios'
import { useAutoTours } from './useAutoTours'
import { resolveWhatsNewContent } from './whatsNewGate'

const mockPathname = jest.fn(() => '/listen')
const mockIsWideLayout = jest.fn(() => true)
let mockIsNonTouch = false

jest.mock('expo-router', () => ({ usePathname: () => mockPathname() }))

jest.mock('shared/ui/layout', () => ({ useIsWideLayout: () => mockIsWideLayout() }))

jest.mock('shared/lib/tv', () => {
  const actual = jest.requireActual('shared/lib/tv')

  return {
    ...actual,
    isNonTouchPlatform: () => mockIsNonTouch,
    useNonTouchPlatform: () => mockIsNonTouch,
  }
})

jest.mock('../model/tour', () => {
  const actual = jest.requireActual('../model/tour')

  return { ...actual, startOnboardingTour: jest.fn(actual.startOnboardingTour) }
})

const DELAY_MS = 10
const SEEN_KEY = 'tours_seen_version'
const LEGACY_VERSION = '0.32.0'
const TOUCH_PLATFORM: OnboardingPlatform = { isNonTouch: false, isTv: false, isWeb: false }
const DESKTOP_PLATFORM: OnboardingPlatform = { isNonTouch: true, isTv: false, isWeb: true }
const WHATS_NEW_FINGERPRINT = resolveWhatsNewContent(TOUCH_PLATFORM).fingerprint

const mockStartTour = jest.mocked(startOnboardingTour)
const mockGetItem = jest.mocked(AsyncStorage.getItem)
const mockSetItem = jest.mocked(AsyncStorage.setItem)

const renderAutoTours = (ctx = createCtx()) =>
  renderHookWithProviders(() => useAutoTours({ delayMs: DELAY_MS }), { ctx })

const flushDelay = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, DELAY_MS * 5))
  })
}

describe('useAutoTours', () => {
  beforeEach(async () => {
    jest.clearAllMocks()
    mockPathname.mockReturnValue('/listen')
    mockIsWideLayout.mockReturnValue(true)
    mockIsNonTouch = false
    await AsyncStorage.clear()
  })

  test('skips everything and does not write the seen fingerprint when tours are disabled', async () => {
    mockGetItem.mockResolvedValue(null)
    const ctx = createCtx()
    toursDisabledAtom(ctx, true)

    await renderAutoTours(ctx)
    await flushDelay()

    expect(mockSetItem).not.toHaveBeenCalled()
    expect(mockStartTour).not.toHaveBeenCalled()
    expect(ctx.get(onboardingTourAtom)).toBeNull()
  })

  test('starts welcome and writes the content fingerprint before starting when nothing was seen', async () => {
    mockGetItem.mockResolvedValue(null)

    const { ctx } = await renderAutoTours()

    await waitFor(() =>
      expect(ctx.get(onboardingTourAtom)).toEqual({
        deckIndex: 0,
        scenarioId: 'welcome',
        skippedDeckIndexes: [],
      }),
    )

    expect(mockSetItem).toHaveBeenCalledWith(SEEN_KEY, WHATS_NEW_FINGERPRINT)
    expect(mockSetItem.mock.invocationCallOrder[0]).toBeLessThan(
      mockStartTour.mock.invocationCallOrder[0],
    )
    // The auto-start passes the current pathname for uniformity (a no-op: the
    // auto scenarios are global).
    expect(mockStartTour).toHaveBeenCalledWith(expect.anything(), 'welcome', '/listen')
  })

  test('does nothing when the current whats-new content was already seen', async () => {
    mockGetItem.mockResolvedValue(WHATS_NEW_FINGERPRINT)

    const { ctx } = await renderAutoTours()
    await flushDelay()

    expect(mockSetItem).not.toHaveBeenCalled()
    expect(mockStartTour).not.toHaveBeenCalled()
    expect(ctx.get(onboardingTourAtom)).toBeNull()
  })

  test('starts whatsNew once when the stored value is a legacy app version', async () => {
    // Upgrading from a version-gated release: the stored app version never equals
    // a fingerprint, so the tour shows once and is then marked with the fingerprint.
    mockGetItem.mockResolvedValue(LEGACY_VERSION)

    const { ctx } = await renderAutoTours()

    await waitFor(() =>
      expect(ctx.get(onboardingTourAtom)).toEqual({
        deckIndex: 0,
        scenarioId: 'whatsNew',
        skippedDeckIndexes: [],
      }),
    )

    expect(mockSetItem).toHaveBeenCalledWith(SEEN_KEY, WHATS_NEW_FINGERPRINT)
    expect(mockSetItem.mock.invocationCallOrder[0]).toBeLessThan(
      mockStartTour.mock.invocationCallOrder[0],
    )
  })

  test('does not start whatsNew and writes nothing in the compact layout', async () => {
    mockGetItem.mockResolvedValue(LEGACY_VERSION)
    mockIsWideLayout.mockReturnValue(false)

    const { ctx } = await renderAutoTours()
    await flushDelay()

    expect(mockSetItem).not.toHaveBeenCalled()
    expect(mockStartTour).not.toHaveBeenCalled()
    expect(ctx.get(onboardingTourAtom)).toBeNull()
  })

  test('starts whatsNew once the compact window becomes wide', async () => {
    mockGetItem.mockResolvedValue(LEGACY_VERSION)
    mockIsWideLayout.mockReturnValue(false)

    const { ctx, rerender } = await renderAutoTours()
    await flushDelay()

    expect(mockStartTour).not.toHaveBeenCalled()

    mockIsWideLayout.mockReturnValue(true)
    await rerender(undefined)
    await flushDelay()

    await waitFor(() =>
      expect(ctx.get(onboardingTourAtom)).toEqual({
        deckIndex: 0,
        scenarioId: 'whatsNew',
        skippedDeckIndexes: [],
      }),
    )
    expect(mockSetItem).toHaveBeenCalledWith(SEEN_KEY, WHATS_NEW_FINGERPRINT)
  })

  test('does not re-present whatsNew in a compact session after a wide one', async () => {
    mockGetItem.mockResolvedValue(WHATS_NEW_FINGERPRINT)
    mockIsWideLayout.mockReturnValue(false)

    const { ctx } = await renderAutoTours()
    await flushDelay()

    expect(mockSetItem).not.toHaveBeenCalled()
    expect(mockStartTour).not.toHaveBeenCalled()
    expect(ctx.get(onboardingTourAtom)).toBeNull()
  })

  test('hashes only the whats-new steps visible on the current platform', async () => {
    mockIsNonTouch = true
    const gatedScenario: OnboardingScenario = {
      ...whatsNewScenario,
      steps: [
        ...whatsNewScenario.steps,
        {
          skipIf: platform => !platform.isNonTouch,
          text: 'Только для не-тача',
          title: 'Только для не-тача',
        },
      ],
    }
    const nonTouchFingerprint = contentFingerprint(
      resolveScenarioSteps(gatedScenario, DESKTOP_PLATFORM),
    )
    expect(nonTouchFingerprint).not.toBe(WHATS_NEW_FINGERPRINT)
    const registered = scenariosById.whatsNew
    scenariosById.whatsNew = gatedScenario
    mockGetItem.mockResolvedValue(WHATS_NEW_FINGERPRINT)

    try {
      const { ctx } = await renderAutoTours()

      await waitFor(() =>
        expect(ctx.get(onboardingTourAtom)).toEqual({
          deckIndex: 0,
          scenarioId: 'whatsNew',
          skippedDeckIndexes: [],
        }),
      )
      expect(mockSetItem).toHaveBeenCalledWith(SEEN_KEY, nonTouchFingerprint)
    } finally {
      scenariosById.whatsNew = registered
    }
  })

  test('still writes the seen fingerprint but skips start when a tour is already active', async () => {
    mockGetItem.mockResolvedValue(null)
    const ctx = createCtx()
    onboardingTourAtom(ctx, { deckIndex: 0, scenarioId: 'listen', skippedDeckIndexes: [] })

    await renderAutoTours(ctx)

    await waitFor(() => expect(mockSetItem).toHaveBeenCalledWith(SEEN_KEY, WHATS_NEW_FINGERPRINT))
    expect(mockStartTour).not.toHaveBeenCalled()
    expect(ctx.get(onboardingTourAtom)).toEqual({
      deckIndex: 0,
      scenarioId: 'listen',
      skippedDeckIndexes: [],
    })
  })
})
