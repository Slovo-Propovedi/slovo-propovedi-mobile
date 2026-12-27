import { act, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { GLASS_FLIGHT_CROSSFADE_MS } from '../lib/getGlassCrossfadeOpacity'
import { setExpandGestureActive } from './expandGestureActivity'
import { useGlassFlightOpacity } from './useGlassFlightOpacity'

type Prepare = () => 'flight' | 'rest'
type Reaction = (current: 'flight' | 'rest', previous?: 'flight' | 'rest') => void
type StyleWorklet = () => Record<string, unknown>

describe('useGlassFlightOpacity', () => {
  beforeEach(() => {
    setExpandGestureActive(false)
  })

  afterEach(() => {
    setExpandGestureActive(false)
    jest.restoreAllMocks()
  })

  const setup = async (initial: { progress: number; restCommitted: boolean; settled: boolean }) => {
    let prepare: Prepare | undefined
    let reaction: Reaction | undefined
    const worklets: StyleWorklet[] = []

    jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
      prepareFn: Prepare,
      reactFn: Reaction,
    ) => {
      prepare = prepareFn
      reaction = reactFn
    }) as unknown as typeof Reanimated.useAnimatedReaction)
    jest.spyOn(Reanimated, 'useAnimatedStyle').mockImplementation(((worklet: StyleWorklet) => {
      worklets.push(worklet)
      return worklet()
    }) as unknown as typeof Reanimated.useAnimatedStyle)

    const progress = Reanimated.makeMutable(initial.progress)
    const settledExpandedSv = Reanimated.makeMutable(initial.settled)
    const restCommittedExpandedSv = Reanimated.makeMutable(initial.restCommitted)
    const opacities = () => ({
      blur: worklets.at(-2)?.().opacity,
      flight: worklets.at(-1)?.().opacity,
    })
    const rendered = await renderHook(() =>
      useGlassFlightOpacity(progress, settledExpandedSv, restCommittedExpandedSv),
    )
    let lastState: 'flight' | 'rest' | undefined

    const converge = async () => {
      const state = prepare?.()
      if (!state) throw new Error('glass flight state was not prepared')
      await act(async () => {
        if (state !== lastState) reaction?.(state, lastState)
        lastState = state
      })
      expect(opacities()).toEqual(
        state === 'rest' ? { blur: 1, flight: 0 } : { blur: 0, flight: 1 },
      )

      return state
    }

    return {
      ...rendered,
      converge,
      opacities,
      prepare: () => prepare?.(),
      progress,
      restCommittedExpandedSv,
      settledExpandedSv,
    }
  }

  test('starts on the resting blur glass and switches to the flight glass surface', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })
    const timing = jest.mocked(Reanimated.withTiming)

    expect(harness.prepare()).toBe('rest')
    expect(harness.opacities()).toEqual({ blur: 1, flight: 0 })

    await act(async () => {
      harness.progress.value = 0.2
    })
    expect(harness.prepare()).toBe('flight')
    await harness.converge()
    expect(timing).toHaveBeenCalledWith(1, { duration: GLASS_FLIGHT_CROSSFADE_MS })
  })

  test('reads the settled and committed-layout SVs without waiting for a React re-render', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })

    expect(await harness.converge()).toBe('rest')

    await act(async () => {
      harness.progress.value = 1
      harness.settledExpandedSv.value = true
      harness.restCommittedExpandedSv.value = true
    })
    expect(harness.prepare()).toBe('rest')

    await act(async () => {
      harness.progress.value = 0
      harness.settledExpandedSv.value = false
      harness.restCommittedExpandedSv.value = false
    })
    expect(await harness.converge()).toBe('rest')
  })

  test('holds the flight glass while the committed resting layout lags the settle flag (collapse veil)', async () => {
    const harness = await setup({ progress: 1, restCommitted: true, settled: true })
    expect(await harness.converge()).toBe('rest')

    await act(async () => {
      harness.progress.value = 0.5
    })
    expect(await harness.converge()).toBe('flight')

    // Collapse reaches 0 and commitSettled flips the settled SV; the React
    // resting styles are still the expanded fullscreen layout one tick later.
    await act(async () => {
      harness.progress.value = 0
      harness.settledExpandedSv.value = false
    })
    expect(harness.prepare()).toBe('flight')
    await harness.converge()
    expect(harness.opacities()).toEqual({ blur: 0, flight: 1 })

    await act(async () => {
      harness.restCommittedExpandedSv.value = false
    })
    expect(await harness.converge()).toBe('rest')
  })

  test('holds the flight glass while the committed resting layout lags on expand', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })
    expect(await harness.converge()).toBe('rest')

    await act(async () => {
      harness.progress.value = 1
      harness.settledExpandedSv.value = true
    })
    // Resting styles are still the collapsed pill layout.
    expect(harness.prepare()).toBe('flight')
    await harness.converge()

    await act(async () => {
      harness.restCommittedExpandedSv.value = true
    })
    expect(await harness.converge()).toBe('rest')
  })

  test('stays on the flight glass while the settle commit lags, then reverses to blur', async () => {
    const harness = await setup({ progress: 1, restCommitted: false, settled: false })
    const timing = jest.mocked(Reanimated.withTiming)

    expect(harness.prepare()).toBe('flight')
    expect(await harness.converge()).toBe('flight')

    await act(async () => {
      harness.progress.value = 1
    })
    expect(harness.prepare()).toBe('flight')

    await act(async () => {
      harness.settledExpandedSv.value = true
    })
    expect(harness.prepare()).toBe('flight')

    await act(async () => {
      harness.restCommittedExpandedSv.value = true
    })
    expect(await harness.converge()).toBe('rest')
    expect(timing).toHaveBeenCalledWith(0, { duration: GLASS_FLIGHT_CROSSFADE_MS })
  })

  test('enters flight as soon as a drag activates even before progress moves', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })

    setExpandGestureActive(true)
    expect(harness.prepare()).toBe('flight')
  })

  test('stays in flight when the settled SV flips ahead of progress normalization', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })
    await harness.converge()

    await act(async () => {
      harness.progress.value = 0.999
      harness.settledExpandedSv.value = true
      harness.restCommittedExpandedSv.value = true
    })
    expect(harness.prepare()).toBe('flight')
    await harness.converge()

    await act(async () => {
      harness.progress.value = 1
    })
    expect(await harness.converge()).toBe('rest')

    await act(async () => {
      harness.progress.value = 0.001
      harness.settledExpandedSv.value = false
      harness.restCommittedExpandedSv.value = false
    })
    expect(harness.prepare()).toBe('flight')
    await harness.converge()

    await act(async () => {
      harness.progress.value = 0
    })
    expect(await harness.converge()).toBe('rest')
  })

  test('hands over to blur glass within the crossfade when a drag reaches the pill and releases', async () => {
    const harness = await setup({ progress: 1, restCommitted: true, settled: true })
    expect(await harness.converge()).toBe('rest')

    // Drag all the way to the pill: the endpoint pre-commit flips the layout
    // mirror during the drag (blur hidden), the settle mirror still holds.
    await act(async () => {
      setExpandGestureActive(true)
      harness.progress.value = 0.4
    })
    expect(await harness.converge()).toBe('flight')
    await act(async () => {
      harness.progress.value = 0
      harness.restCommittedExpandedSv.value = false
    })
    expect(harness.prepare()).toBe('flight')

    // Release at the pill: the UI settle mirror flips together with the
    // gesture end (no React settle commit involved), so the glass enters
    // rest and the backdrop releases with the ~100 ms blur crossfade.
    await act(async () => {
      setExpandGestureActive(false)
      harness.settledExpandedSv.value = false
    })

    expect(await harness.converge()).toBe('rest')
    expect(harness.opacities()).toEqual({ blur: 1, flight: 0 })
  })

  test('rapid collapse/expand cycling converges at every rest and never paints blur over a stale layout', async () => {
    const harness = await setup({ progress: 0, restCommitted: false, settled: false })
    expect(await harness.converge()).toBe('rest')

    for (let cycle = 0; cycle < 10; cycle += 1) {
      await act(async () => {
        setExpandGestureActive(true)
        harness.progress.value = 0.35
      })
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.progress.value = 1
        setExpandGestureActive(false)
      })
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.settledExpandedSv.value = true
      })
      // Settled flag flipped, committed layout still collapsed → hold SVG.
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.restCommittedExpandedSv.value = true
      })
      expect(await harness.converge()).toBe('rest')

      await act(async () => {
        harness.progress.value = 0.65
      })
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.progress.value = 0
      })
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.settledExpandedSv.value = false
      })
      // Collapse settled flag flipped, committed layout still fullscreen → hold SVG.
      expect(await harness.converge()).toBe('flight')

      await act(async () => {
        harness.restCommittedExpandedSv.value = false
      })
      expect(await harness.converge()).toBe('rest')
    }
  })
})
