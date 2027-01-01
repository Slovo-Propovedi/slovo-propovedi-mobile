import { renderHook } from '@testing-library/react-native'
import { Platform, type ViewInstance } from 'react-native'
import { type SharedValue, withTiming } from 'react-native-reanimated'
import { useMenuPointerGlow } from './useMenuPointerGlow'

const mockedWithTiming = withTiming as jest.Mock

const shared = (value: number) => ({ value }) as SharedValue<number>

const createDrag = () => ({
  contentY: shared(0),
  dragStart: shared(0),
  dragY: shared(0),
  glowOpacity: shared(0),
  glowX: shared(0),
  glowY: shared(0),
  jellyRadius: shared(28),
  jellyScaleX: shared(1),
  jellyScaleY: shared(1),
})

type PointerListener = (event: { clientX?: number; clientY?: number; pointerId?: number }) => void

const createPointerHost = () => {
  const listeners: Record<string, PointerListener[]> = {}
  const host = {
    addEventListener: jest.fn((type: string, listener: PointerListener) => {
      ;(listeners[type] ??= []).push(listener)
    }),
    getBoundingClientRect: jest.fn(() => ({ left: 100, top: 50 })),
    removeEventListener: jest.fn((type: string, listener: PointerListener) => {
      const typeListeners = listeners[type]
      if (!typeListeners) return
      const index = typeListeners.indexOf(listener)
      if (index !== -1) typeListeners.splice(index, 1)
    }),
  }

  return {
    fire: (type: string, event: Parameters<PointerListener>[0]) => {
      listeners[type]?.forEach(listener => listener(event))
    },
    host,
    types: () => Object.keys(listeners),
  }
}

const renderGlow = async ({ enabled = true }: { enabled?: boolean } = {}) => {
  const { fire, host, types } = createPointerHost()
  const drag = createDrag()
  const nodeRef = { current: host as unknown as ViewInstance }
  const rendered = await renderHook(() => useMenuPointerGlow({ drag, enabled, nodeRef }))

  return { ...rendered, drag, fire, host, nodeRef, types }
}

describe('useMenuPointerGlow', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    jest.clearAllMocks()
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('attaches pointer listeners while enabled on web and detaches on unmount', async () => {
    const { host, types, unmount } = await renderGlow()

    expect(types().sort()).toEqual(['pointercancel', 'pointerdown', 'pointermove', 'pointerup'])

    await unmount()

    expect(host.removeEventListener).toHaveBeenCalledTimes(4)
  })

  test('does not attach when disabled or off web', async () => {
    const disabled = await renderGlow({ enabled: false })
    expect(disabled.host.addEventListener).not.toHaveBeenCalled()

    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    const native = await renderGlow()
    expect(native.host.addEventListener).not.toHaveBeenCalled()
  })

  test('follows the pressed pointer in surface-local coordinates and fades on release', async () => {
    const { drag, fire } = await renderGlow()

    // Surface rect starts at (100, 50): client (130, 90) is local (30, 40).
    fire('pointerdown', { clientX: 130, clientY: 90, pointerId: 1 })
    expect(drag.glowX.value).toBe(30)
    expect(drag.glowY.value).toBe(40)
    expect(drag.glowOpacity.value).toBe(1)
    expect(mockedWithTiming).toHaveBeenCalledWith(1, { duration: 100 })

    mockedWithTiming.mockClear()
    fire('pointermove', { clientX: 136, clientY: 108, pointerId: 1 })
    expect(drag.glowX.value).toBe(36)
    expect(drag.glowY.value).toBe(58)
    expect(mockedWithTiming).not.toHaveBeenCalled()

    fire('pointerup', { pointerId: 1 })
    expect(drag.glowOpacity.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenCalledWith(0, { duration: 150 })
  })

  test('ignores hover moves without a pressed pointer and fades out on cancel', async () => {
    const { drag, fire } = await renderGlow()

    fire('pointermove', { clientX: 200, clientY: 200, pointerId: 1 })
    expect(drag.glowOpacity.value).toBe(0)
    expect(drag.glowX.value).toBe(0)

    fire('pointerdown', { clientX: 130, clientY: 90, pointerId: 1 })
    mockedWithTiming.mockClear()
    fire('pointercancel', { pointerId: 1 })

    expect(drag.glowOpacity.value).toBe(0)
    expect(mockedWithTiming).toHaveBeenCalledWith(0, { duration: 150 })
  })
})
