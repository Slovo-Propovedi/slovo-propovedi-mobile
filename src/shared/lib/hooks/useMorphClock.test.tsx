import { act, renderHook } from '@testing-library/react-native'
import { advanceMorphFrames } from '../../mocks/morphFrames'
import { useMorphClock } from './useMorphClock'

const DURATION_MS = 200

const driveFrames = async (frameCount = 4, deltaMs = 100) => {
  await act(async () => {
    advanceMorphFrames(frameCount, deltaMs)
  })
}

describe('useMorphClock', () => {
  test('seeds the per-pose end state without animating on mount', async () => {
    const { result } = await renderHook(() => useMorphClock(true, DURATION_MS))

    expect(result.current.value).toBe(1)
  })

  test('animates toward the new pose when the target flips', async () => {
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useMorphClock(expanded, DURATION_MS),
      { initialProps: { expanded: true } },
    )

    await rerender({ expanded: false })

    expect(result.current.value).toBe(1)

    await driveFrames(1, 100)

    expect(result.current.value).toBe(0.5)

    await driveFrames(1, 100)

    expect(result.current.value).toBe(0)
  })

  test('reverses mid-flight instead of sticking to the aborted pose', async () => {
    const { rerender, result } = await renderHook(
      ({ expanded }: { expanded: boolean }) => useMorphClock(expanded, DURATION_MS),
      { initialProps: { expanded: true } },
    )

    await rerender({ expanded: false })
    await driveFrames(1, 100)
    expect(result.current.value).toBe(0.5)

    await rerender({ expanded: true })
    await driveFrames()

    expect(result.current.value).toBe(1)
  })
})
