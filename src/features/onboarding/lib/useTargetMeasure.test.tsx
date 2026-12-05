import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { type ViewInstance } from 'react-native'
import { renderHookWithProviders } from 'shared/mocks'
import { onboardingTargetRectsAtom } from '../model/targets'
import { endOnboardingTour, onboardingTourAtom } from '../model/tour'
import { useTargetMeasure } from './useTargetMeasure'

const TARGET_ID = 'listen.search-toggle'
const SAMPLE_WINDOW_MS = 700

const registeredRectFor = (ctx: ReturnType<typeof createCtx>, id: string) =>
  Object.values(ctx.get(onboardingTargetRectsAtom)[id] ?? {})[0]

const mockAddListener = jest.fn(() => jest.fn())

jest.mock('expo-router', () => ({
  useNavigation: () => ({ addListener: mockAddListener }),
}))

type MeasureCallback = (x: number, y: number, width: number, height: number) => void

// The hook only calls `measureInWindow` on the node, so a minimal stand-in is
// enough to drive it without mounting a real View.
const createNode = (measureInWindow: (callback: MeasureCallback) => void) =>
  ({ measureInWindow }) as unknown as ViewInstance

const renderMeasure = (getNode: () => null | ViewInstance, ctx: ReturnType<typeof createCtx>) =>
  renderHookWithProviders(() => useTargetMeasure({ getNode, id: TARGET_ID }), { ctx })

const activateTarget = (ctx: ReturnType<typeof createCtx>) => {
  onboardingTourAtom(ctx, { deckIndex: 1, scenarioId: 'listen', skippedDeckIndexes: [] })
}

const flush = (ms: number) =>
  act(async () => {
    await new Promise(resolve => setTimeout(resolve, ms))
  })

describe('useTargetMeasure', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('re-measures the active target on a bounded schedule', async () => {
    const measure = jest.fn()
    const ctx = createCtx()
    activateTarget(ctx)

    await renderMeasure(() => createNode(measure), ctx)
    await flush(SAMPLE_WINDOW_MS)

    // The 100ms and 500ms samples fired; the 1200ms and 2500ms ones have not.
    expect(measure).toHaveBeenCalledTimes(2)
  })

  test('updates the registry when the rect changes between samples', async () => {
    const ctx = createCtx()
    activateTarget(ctx)
    let calls = 0
    const getNode = () =>
      createNode(callback => {
        calls += 1
        callback(calls, calls, 10, 20)
      })

    await renderMeasure(getNode, ctx)
    await flush(SAMPLE_WINDOW_MS)

    expect(registeredRectFor(ctx, TARGET_ID)).toEqual({
      height: 20,
      width: 10,
      x: 2,
      y: 2,
    })
  })

  test('does not rewrite the registry when the rect is unchanged', async () => {
    const ctx = createCtx()
    activateTarget(ctx)

    await renderMeasure(() => createNode(callback => callback(1, 2, 3, 4)), ctx)
    await flush(150)
    const settledRects = ctx.get(onboardingTargetRectsAtom)

    await flush(SAMPLE_WINDOW_MS)

    expect(ctx.get(onboardingTargetRectsAtom)).toBe(settledRects)
  })

  test('clears pending samples when the target deactivates', async () => {
    const measure = jest.fn()
    const ctx = createCtx()
    activateTarget(ctx)

    await renderMeasure(() => createNode(measure), ctx)
    await flush(150)
    const callsAfterFirstSample = measure.mock.calls.length

    await act(async () => {
      endOnboardingTour(ctx)
    })
    await flush(SAMPLE_WINDOW_MS)

    expect(measure.mock.calls.length).toBe(callsAfterFirstSample)
  })

  test('releases the target rect when the target unmounts', async () => {
    const ctx = createCtx()
    activateTarget(ctx)

    const { unmount } = await renderMeasure(() => createNode(callback => callback(1, 2, 3, 4)), ctx)
    await flush(150)

    expect(registeredRectFor(ctx, TARGET_ID)).toEqual({
      height: 4,
      width: 3,
      x: 1,
      y: 2,
    })

    await unmount()

    expect(ctx.get(onboardingTargetRectsAtom)).toEqual({})
  })
})
