import { act, renderHook } from '@testing-library/react-native'
import { useState } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import { COLLAPSE_DURATION_MS } from './expandDurations'
import { useFullscreenContentMount } from './useFullscreenContentMount'

interface MountProps {
  expanded: boolean
  preMounted?: boolean
}

const renderMount = async (initialProps: MountProps, onPreMountConsumed?: () => void) => {
  // Every render appends its returned flag, so the FIRST entry after a prop
  // change is the value of the commit itself — not the one after an effect ran.
  const seen: boolean[] = []
  const hook = await renderHook(
    ({ expanded, preMounted = false }: MountProps) => {
      const mounted = useFullscreenContentMount(expanded, preMounted, onPreMountConsumed)
      seen.push(mounted)
      return mounted
    },
    { initialProps },
  )

  return { ...hook, seen }
}

const mockAppState = () => {
  const listeners: Array<(state: AppStateStatus) => void> = []
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    listeners.push(listener)

    return {
      remove: () => {
        const index = listeners.indexOf(listener)
        if (index >= 0) listeners.splice(index, 1)
      },
    }
  })

  return listeners
}

describe('useFullscreenContentMount', () => {
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  test('mounts on the commit that flips expanded to true, without an effect lag', async () => {
    const { rerender, seen } = await renderMount({ expanded: false })
    seen.length = 0

    await rerender({ expanded: true })

    expect(seen[0]).toBe(true)
  })

  test('mounts for a drag pre-mount while the expanded atom is still false', async () => {
    const { rerender, result } = await renderMount({ expanded: false })
    expect(result.current).toBe(false)

    await rerender({ expanded: false, preMounted: true })

    expect(result.current).toBe(true)
  })

  test('unmounts immediately when a cancelled pre-mount clears', async () => {
    const { rerender, result } = await renderMount({ expanded: false, preMounted: true })
    expect(result.current).toBe(true)

    await rerender({ expanded: false, preMounted: false })

    expect(result.current).toBe(false)
  })

  test('consumes a live pre-mount once expanded takes the mount over', async () => {
    const onPreMountConsumed = jest.fn()
    const { rerender, result } = await renderMount(
      { expanded: false, preMounted: true },
      onPreMountConsumed,
    )

    await rerender({ expanded: true, preMounted: true })

    expect(result.current).toBe(true)
    expect(onPreMountConsumed).toHaveBeenCalledTimes(1)
  })

  test('clears a pre-mount on the AppState resume snap path', async () => {
    const listeners = mockAppState()
    const { result } = await renderHook(() => {
      const [preMounted, setPreMounted] = useState(true)

      return useFullscreenContentMount(false, preMounted, () => setPreMounted(false))
    })
    expect(result.current).toBe(true)

    await act(async () => {
      for (const listener of listeners) listener('active')
    })

    expect(result.current).toBe(false)
  })

  test('keeps content mounted through the collapse window, then unmounts', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { rerender, result } = await renderMount({ expanded: true })

    await rerender({ expanded: false })
    expect(result.current).toBe(true)

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS)
    })
    expect(result.current).toBe(false)
  })

  test('re-expanding during the collapse window cancels the pending unmount', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const { rerender, result } = await renderMount({ expanded: true })

    await rerender({ expanded: false })
    await rerender({ expanded: true })

    await act(async () => {
      jest.advanceTimersByTime(COLLAPSE_DURATION_MS * 2)
    })

    expect(result.current).toBe(true)
  })
})
