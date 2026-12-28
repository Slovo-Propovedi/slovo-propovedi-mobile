import { act, render } from '@testing-library/react-native'
import { Text } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue } from 'react-native-reanimated'
import { EXPAND_DURATION_MS } from './expandDurations'
import { useMorphTransition } from './useMorphTransition'

const progressRef: { current: null | SharedValue<number> } = { current: null }
const morphingRef: { current: boolean } = { current: false }

interface MorphState {
  isMorphing: boolean
  progress: SharedValue<number>
}

const exposeState = (state: MorphState) => {
  progressRef.current = state.progress
  morphingRef.current = state.isMorphing
}

const Harness = ({
  onReady,
  showPlaylist,
}: {
  onReady: (state: MorphState) => void
  showPlaylist: boolean
}) => {
  const { isMorphing, progress } = useMorphTransition(showPlaylist)

  onReady({ isMorphing, progress })

  return <Text>harness</Text>
}

const renderHarness = async (showPlaylist: boolean) => {
  progressRef.current = null
  morphingRef.current = false

  return render(<Harness onReady={exposeState} showPlaylist={showPlaylist} />)
}

const requireProgress = (): SharedValue<number> => {
  const progress = progressRef.current

  if (!progress) throw new Error('progress was not exposed')

  return progress
}

describe('useMorphTransition', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('starts settled on the list side when the queue is already open', async () => {
    await renderHarness(true)

    expect(requireProgress().value).toBe(1)
    expect(Reanimated.withTiming).not.toHaveBeenCalled()
  })

  test('animates to the list side when the queue opens', async () => {
    const view = await renderHarness(false)

    expect(requireProgress().value).toBe(0)

    await act(async () => {
      view.rerender(<Harness showPlaylist onReady={exposeState} />)
    })

    expect(Reanimated.withTiming).toHaveBeenCalledWith(
      1,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(requireProgress().value).toBe(1)
  })

  test('animates back to the cover side when the queue closes', async () => {
    const view = await renderHarness(true)

    await act(async () => {
      view.rerender(<Harness showPlaylist={false} onReady={exposeState} />)
    })

    expect(Reanimated.withTiming).toHaveBeenCalledWith(
      0,
      { duration: EXPAND_DURATION_MS },
      expect.any(Function),
    )
    expect(requireProgress().value).toBe(0)
  })

  test('keeps the morph flag until the UI-thread timing finishes', async () => {
    const timingSpy = jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation(((toValue: number) => toValue) as never)
    try {
      const view = await renderHarness(false)

      await act(async () => {
        view.rerender(<Harness showPlaylist onReady={exposeState} />)
      })

      expect(timingSpy).toHaveBeenCalledWith(
        1,
        { duration: EXPAND_DURATION_MS },
        expect.any(Function),
      )
      expect(morphingRef.current).toBe(true)
      const completion = timingSpy.mock.calls.at(-1)?.[2] as (finished: boolean) => void

      await act(async () => {
        completion(false)
      })
      expect(morphingRef.current).toBe(true)

      await act(async () => {
        completion(true)
      })
      expect(morphingRef.current).toBe(false)
    } finally {
      timingSpy.mockRestore()
    }
  })

  test('animates the close with the same timing config as the open', async () => {
    const timingSpy = jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation(((toValue: number) => toValue) as never)
    try {
      const view = await renderHarness(false)
      await act(async () => {
        view.rerender(<Harness showPlaylist onReady={exposeState} />)
      })
      const openConfig = timingSpy.mock.calls.at(-1)?.[1]

      const closing = await renderHarness(true)
      await act(async () => {
        closing.rerender(<Harness showPlaylist={false} onReady={exposeState} />)
      })
      const closeCall = timingSpy.mock.calls.at(-1)

      expect(openConfig).toEqual({ duration: EXPAND_DURATION_MS })
      expect(closeCall?.[0]).toBe(0)
      expect(closeCall?.[1]).toEqual(openConfig)
    } finally {
      timingSpy.mockRestore()
    }
  })

  test('reverses a mid-open close from the live progress without restarting from a stale end', async () => {
    const timingSpy = jest
      .spyOn(Reanimated, 'withTiming')
      .mockImplementation(((toValue: number) => toValue) as never)
    try {
      const view = await renderHarness(false)
      await act(async () => {
        view.rerender(<Harness showPlaylist onReady={exposeState} />)
      })
      const progress = requireProgress()

      progress.value = 0.6
      await act(async () => {
        view.rerender(<Harness showPlaylist={false} onReady={exposeState} />)
      })

      expect(timingSpy.mock.calls.at(-1)?.[0]).toBe(0)
      expect(progress.value).toBe(0.6)
      expect(morphingRef.current).toBe(true)
    } finally {
      timingSpy.mockRestore()
    }
  })
})
