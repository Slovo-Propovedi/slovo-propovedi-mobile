import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { renderHookWithProviders } from '../../mocks'
import { type HintChipClampTarget, useHintChipClamp } from './useHintChipClamp'

const TABBAR_SELECTOR = '[data-arrow-hint="tabbar"]'
const PLAYER_SELECTOR = '[data-fullscreen-player="true"]'

interface FakeRect {
  height: number
  left: number
  top: number
  width: number
}

const makeRect = (top: number, height: number): FakeRect => ({
  height,
  left: 0,
  top,
  width: 1440,
})

const createFakeNode = (getRect: () => FakeRect) => ({
  getBoundingClientRect: getRect,
})

interface FakeWindow {
  addEventListener: jest.Mock
  fire: (type: string) => void
  innerHeight: number
  removeEventListener: jest.Mock
}

const installFakeWindow = (listeners: Map<string, Array<() => void>>): FakeWindow => {
  const eventListeners: Array<{ handler: () => void; type: string }> = []
  const fakeWindow = {
    addEventListener: jest.fn((type: string, handler: () => void) => {
      eventListeners.push({ handler, type })
      listeners.set(type, [...(listeners.get(type) ?? []), handler])
    }),
    fire: (type: string) => {
      for (const listener of listeners.get(type) ?? []) listener()
    },
    innerHeight: 900,
    removeEventListener: jest.fn((type: string, handler: () => void) => {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter(entry => entry !== handler),
      )
    }),
  }
  Object.defineProperty(global, 'window', {
    configurable: true,
    value: fakeWindow,
    writable: true,
  })

  return fakeWindow
}

describe('useHintChipClamp', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  let wrapperTop = 0
  let tabbarRect = makeRect(8, 81)
  let playerRect = makeRect(0, 900)
  let fakeWindow: FakeWindow
  let listeners: Map<string, Array<() => void>>
  let layerRef: { current: unknown }
  let querySelector: jest.Mock

  const renderClamp = (props: { anchoredTop?: number; clampTarget?: HintChipClampTarget } = {}) =>
    renderHookWithProviders(() =>
      useHintChipClamp({
        anchoredTop: props.anchoredTop ?? 176,
        clampTarget: props.clampTarget ?? 'tabbar',
        layerRef,
      }),
    )

  const fireScroll = async () => {
    await act(async () => {
      fakeWindow.fire('scroll')
    })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    wrapperTop = 0
    tabbarRect = makeRect(8, 81)
    playerRect = makeRect(0, 900)
    listeners = new Map()
    fakeWindow = installFakeWindow(listeners)
    const wrapperNode = createFakeNode(() => ({
      ...makeRect(wrapperTop, 900),
      left: 0,
      width: 1440,
    }))
    const layerNode = { parentElement: wrapperNode }
    layerRef = { current: layerNode }
    const tabbarNode = createFakeNode(() => tabbarRect)
    const playerNode = createFakeNode(() => playerRect)
    querySelector = jest.fn((selector: string) => {
      if (selector === TABBAR_SELECTOR) return tabbarNode
      if (selector === PLAYER_SELECTOR) return playerNode

      return null
    })
    Object.defineProperty(global, 'document', {
      configurable: true,
      value: { documentElement: { style: { setProperty: jest.fn() } }, querySelector },
      writable: true,
    })
  })

  afterEach(() => {
    restorePlatform.restore()
    // Leave listener no-op stubs behind: the testing library unmounts the hook
    // after this hook and the effect cleanup still calls removeEventListener.
    const noopStub = {
      addEventListener: jest.fn(),
      documentElement: { style: { setProperty: jest.fn() } },
      innerHeight: 900,
      querySelector: () => null,
      removeEventListener: jest.fn(),
    }
    Object.defineProperty(global, 'window', {
      configurable: true,
      value: noopStub,
      writable: true,
    })
    Object.defineProperty(global, 'document', {
      configurable: true,
      value: noopStub,
      writable: true,
    })
  })

  test('leaves the chip at its anchored top while the anchor stays below the tab bar', async () => {
    const { result } = await renderClamp()

    expect(result.current).toBe(0)
  })

  test('clamps the chip just below the top tab bar when scrolling pushes the anchor out of view and releases it on scroll back', async () => {
    const { result } = await renderClamp({ anchoredTop: 176 })

    // Anchor screen top -100: pinned at tab bar bottom (89) plus the 10px gap.
    wrapperTop = -276
    await fireScroll()
    expect(result.current).toBe(199)
    expect(wrapperTop + 176 + result.current).toBe(99)

    // Further scrolling keeps the pinned screen position stable.
    wrapperTop = -500
    await fireScroll()
    expect(result.current).toBe(423)
    expect(wrapperTop + 176 + result.current).toBe(99)

    // Scrolling back releases the clamp to the anchored position.
    wrapperTop = 0
    await fireScroll()
    expect(result.current).toBe(0)
  })

  test('clamps the fullscreen queue chip inside the player surface instead of the page tab bar', async () => {
    const { result } = await renderClamp({ anchoredTop: 16, clampTarget: 'player' })

    // The player covers the page: the clamp line is the player's top (0) + gap.
    wrapperTop = -50
    await fireScroll()
    expect(result.current).toBe(44)
    expect(wrapperTop + 16 + result.current).toBe(10)
    expect(querySelector).toHaveBeenCalledWith(PLAYER_SELECTOR)
  })

  test('clamps to the viewport top when the tab bar sits at the bottom', async () => {
    tabbarRect = makeRect(820, 80)
    const { result } = await renderClamp({ anchoredTop: 176 })

    wrapperTop = -500
    await fireScroll()

    expect(result.current).toBe(334)
    expect(wrapperTop + 176 + result.current).toBe(10)
  })

  test('recomputes on window resize and detaches listeners on unmount', async () => {
    const { result, unmount } = await renderClamp()
    expect(fakeWindow.addEventListener).toHaveBeenCalledWith('scroll', expect.any(Function), true)
    expect(fakeWindow.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function))

    wrapperTop = -300
    await act(async () => {
      fakeWindow.fire('resize')
    })
    expect(result.current).toBe(223)

    await act(async () => {
      unmount()
    })
    expect(fakeWindow.removeEventListener).toHaveBeenCalledWith(
      'scroll',
      expect.any(Function),
      true,
    )
    expect(fakeWindow.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function))
  })

  test('stays inert off web', async () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    wrapperTop = -500
    const { result } = await renderClamp()

    expect(result.current).toBe(0)
    expect(fakeWindow.addEventListener).not.toHaveBeenCalled()
  })
})
