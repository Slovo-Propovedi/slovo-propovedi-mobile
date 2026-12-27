import { act, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'
import { COLLAPSE_DURATION_MS } from './expandDurations'
import { useFullscreenContentMount } from './useFullscreenContentMount'

interface MountProps {
  expanded: boolean
}

const renderMount = async (initialProps: MountProps) => {
  // Every render appends its returned flag, so the FIRST entry after a prop
  // change is the value of the commit itself — not the one after an effect ran.
  const seen: boolean[] = []
  const hook = await renderHook(
    ({ expanded }: MountProps) => {
      const mounted = useFullscreenContentMount(expanded)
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

  test('stays unmounted at the collapsed rest', async () => {
    const { result } = await renderMount({ expanded: false })

    expect(result.current).toBe(false)
  })

  test('mounts on the commit that flips expanded to true, without an effect lag', async () => {
    const { rerender, seen } = await renderMount({ expanded: false })
    seen.length = 0

    await rerender({ expanded: true })

    expect(seen[0]).toBe(true)
  })

  test('drops a pending collapse grace mount when AppState resumes', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const listeners = mockAppState()
    const { rerender, result } = await renderMount({ expanded: true })

    await rerender({ expanded: false })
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
