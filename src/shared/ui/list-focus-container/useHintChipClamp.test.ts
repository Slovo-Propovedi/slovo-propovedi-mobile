import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { installManualFrames, renderHookWithProviders } from '../../mocks'
import { type HintChipClampTarget } from './hintChipClampDom'
import { useHintChipClamp } from './useHintChipClamp'

const TABBAR_SELECTOR = '[data-arrow-hint="tabbar"]'
const PLAYER_SELECTOR = '[data-fullscreen-player="true"]'
const HEADER_SELECTOR = '[data-page-header]'
// Header block on the compact «Слушать» page: the heading row (0..48) plus the
// first section title row under it (56..104).
const HEADER_BOTTOM = 104
const HEADER_GAP = 8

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
  getBoundingClientRect: jest.fn(getRect),
})

interface FakeWindow {
  addEventListener: jest.Mock
  fire: (type: string, event?: unknown) => void
  innerHeight: number
  removeEventListener: jest.Mock
}

const installFakeWindow = (
  listeners: Map<string, Array<(event?: unknown) => void>>,
): FakeWindow => {
  const fakeWindow = {
    addEventListener: jest.fn((type: string, handler: (event?: unknown) => void) => {
      listeners.set(type, [...(listeners.get(type) ?? []), handler])
    }),
    fire: (type: string, event?: unknown) => {
      for (const listener of listeners.get(type) ?? []) listener(event)
    },
    innerHeight: 900,
    removeEventListener: jest.fn((type: string, handler: (event?: unknown) => void) => {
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
  let headerRect: FakeRect | null = null
  let fakeWindow: FakeWindow
  let frames: ReturnType<typeof installManualFrames>
  let listeners: Map<string, Array<(event?: unknown) => void>>
  let layerRef: { current: unknown }
  let querySelector: jest.Mock
  let querySelectorAll: jest.Mock
  let wrapperNode: ReturnType<typeof createFakeNode>
  let tabbarNode: ReturnType<typeof createFakeNode>
  let playerNode: ReturnType<typeof createFakeNode>
  let headerNode: ReturnType<typeof createFakeNode>
  let headerNodes: Array<ReturnType<typeof createFakeNode>>
  let innerScroller: object

  const renderClamp = (props: { anchoredTop?: number; clampTarget?: HintChipClampTarget } = {}) =>
    renderHookWithProviders(() =>
      useHintChipClamp({
        anchoredTop: props.anchoredTop ?? 176,
        clampTarget: props.clampTarget ?? 'tabbar',
        layerRef,
      }),
    )

  const fireScroll = async (target?: unknown) => {
    await act(async () => {
      fakeWindow.fire('scroll', { target: target ?? null })
      frames.flush()
    })
  }

  const fireResize = async () => {
    await act(async () => {
      fakeWindow.fire('resize')
      frames.flush()
    })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    frames = installManualFrames()
    wrapperTop = 0
    tabbarRect = makeRect(8, 81)
    playerRect = makeRect(0, 900)
    headerRect = null
    headerNodes = []
    listeners = new Map()
    fakeWindow = installFakeWindow(listeners)
    innerScroller = {}
    wrapperNode = createFakeNode(() => ({
      ...makeRect(wrapperTop, 900),
      left: 0,
      width: 1440,
    }))
    const wrapperWithContains = {
      ...wrapperNode,
      contains: (target: unknown) => target === innerScroller,
    }
    const layerNode = { parentElement: wrapperWithContains }
    layerRef = { current: layerNode }
    tabbarNode = createFakeNode(() => tabbarRect)
    playerNode = createFakeNode(() => playerRect)
    headerNode = createFakeNode(() => headerRect ?? makeRect(0, 0))
    querySelector = jest.fn((selector: string) => {
      if (selector === TABBAR_SELECTOR) return tabbarNode
      if (selector === PLAYER_SELECTOR) return playerNode

      return null
    })
    querySelectorAll = jest.fn((selector: string) =>
      selector === HEADER_SELECTOR ? headerNodes : [],
    )
    Object.defineProperty(global, 'document', {
      configurable: true,
      value: {
        documentElement: { style: { setProperty: jest.fn() } },
        querySelector,
        querySelectorAll,
      },
      writable: true,
    })
  })

  afterEach(() => {
    restorePlatform.restore()
    frames.restore()
    // Leave listener no-op stubs behind: the testing library unmounts the hook
    // after this hook and the effect cleanup still calls removeEventListener.
    const noopStub = {
      addEventListener: jest.fn(),
      documentElement: { style: { setProperty: jest.fn() } },
      innerHeight: 900,
      querySelector: () => null,
      querySelectorAll: () => [],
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

  test('clamps the compact playlist chip below the header islands with the header gap', async () => {
    tabbarRect = makeRect(820, 80)
    // Playlist header islands sit at the top line: 8 + 48 = bottom 56.
    headerRect = makeRect(8, 48)
    headerNodes = [headerNode]
    wrapperTop = 0
    const { result } = await renderClamp({ anchoredTop: 8 })

    const chipTop = wrapperTop + 8 + result.current
    expect(chipTop).toBe(64)
    expect(chipTop).toBeGreaterThanOrEqual(8 + 48 + HEADER_GAP)
  })

  test('keeps the chip below the page header block while the header is visible in the compact layout', async () => {
    tabbarRect = makeRect(820, 80)
    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    wrapperTop = 48
    const { result } = await renderClamp({ anchoredTop: 8 })

    // The anchored top (56) would sit on the row under the heading: the header
    // bottom (104) plus the 8px gap pushes the chip down to 112.
    expect(result.current).toBe(56)
    expect(wrapperTop + 8 + result.current).toBe(HEADER_BOTTOM + HEADER_GAP)

    // The header scrolls with the page: the chip follows 8px below its bottom.
    wrapperTop = -52
    headerRect = makeRect(-100, HEADER_BOTTOM)
    await fireScroll()
    expect(wrapperTop + 8 + result.current).toBe(4 + HEADER_GAP)

    // Once the header has scrolled out, the viewport-top clamp applies again.
    wrapperTop = -252
    headerRect = makeRect(-300, HEADER_BOTTOM)
    await fireScroll()
    expect(wrapperTop + 8 + result.current).toBe(10)

    // Scrolling back returns the chip to the header-clamped anchor position.
    wrapperTop = 48
    headerRect = makeRect(0, HEADER_BOTTOM)
    await fireScroll()
    expect(wrapperTop + 8 + result.current).toBe(HEADER_BOTTOM + HEADER_GAP)
  })

  test('never overlaps the page header at any sampled scroll offset', async () => {
    tabbarRect = makeRect(820, 80)
    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    const { result } = await renderClamp({ anchoredTop: 8 })

    for (const offset of [0, 20, 40, 60, 100, 150, 300, 600]) {
      wrapperTop = 48 - offset
      headerRect = makeRect(-offset, HEADER_BOTTOM)
      await fireScroll()
      const chipTop = wrapperTop + 8 + result.current
      const headerBottom = -offset + HEADER_BOTTOM

      if (headerBottom > 0) expect(chipTop).toBeGreaterThanOrEqual(headerBottom + HEADER_GAP)
      else expect(chipTop).toBe(10)
    }
  })

  test('reads the scrolling header rect per frame without re-querying the header node', async () => {
    tabbarRect = makeRect(820, 80)
    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    const { result } = await renderClamp({ anchoredTop: 8 })
    wrapperNode.getBoundingClientRect.mockClear()
    headerNode.getBoundingClientRect.mockClear()
    querySelectorAll.mockClear()

    wrapperTop = -252
    headerRect = makeRect(-300, HEADER_BOTTOM)
    await act(async () => {
      for (let index = 0; index < 5; index += 1) fakeWindow.fire('scroll', { target: null })
    })
    expect(wrapperNode.getBoundingClientRect).not.toHaveBeenCalled()
    expect(headerNode.getBoundingClientRect).not.toHaveBeenCalled()

    await act(async () => {
      frames.flush()
    })
    expect(result.current).toBe(254)
    expect(wrapperNode.getBoundingClientRect).toHaveBeenCalledTimes(1)
    expect(headerNode.getBoundingClientRect).toHaveBeenCalledTimes(1)
    expect(querySelectorAll).not.toHaveBeenCalledWith(HEADER_SELECTOR)
  })

  test('refreshes the cached header nodes on resize', async () => {
    tabbarRect = makeRect(820, 80)
    wrapperTop = 48
    const { result } = await renderClamp({ anchoredTop: 8 })
    expect(result.current).toBe(0)

    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    await fireResize()

    expect(result.current).toBe(56)
  })

  test('does not measure the page header in the wide top-tabbar layout', async () => {
    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    const { result } = await renderClamp({ anchoredTop: 176 })
    expect(querySelectorAll).not.toHaveBeenCalledWith(HEADER_SELECTOR)
    expect(headerNode.getBoundingClientRect).not.toHaveBeenCalled()

    wrapperTop = -276
    await fireScroll()
    expect(result.current).toBe(199)
  })

  test('does not apply the page header clamp to the fullscreen queue chip', async () => {
    headerRect = makeRect(0, HEADER_BOTTOM)
    headerNodes = [headerNode]
    const { result } = await renderClamp({ anchoredTop: 16, clampTarget: 'player' })
    expect(headerNode.getBoundingClientRect).not.toHaveBeenCalled()

    wrapperTop = -50
    await fireScroll()
    expect(result.current).toBe(44)
  })

  test('recomputes on window resize and detaches listeners on unmount', async () => {
    const { result, unmount } = await renderClamp()
    expect(fakeWindow.addEventListener).toHaveBeenCalledWith('scroll', expect.any(Function), true)
    expect(fakeWindow.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function))

    wrapperTop = -300
    await fireResize()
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

  test('coalesces a scroll burst into one measure per animation frame and reuses the clamp line', async () => {
    const { result } = await renderClamp({ anchoredTop: 176 })
    wrapperNode.getBoundingClientRect.mockClear()
    tabbarNode.getBoundingClientRect.mockClear()

    wrapperTop = -276
    await act(async () => {
      for (let index = 0; index < 5; index += 1) fakeWindow.fire('scroll', { target: null })
    })
    // No synchronous layout read inside the scroll events themselves.
    expect(wrapperNode.getBoundingClientRect).not.toHaveBeenCalled()
    expect(tabbarNode.getBoundingClientRect).not.toHaveBeenCalled()

    await act(async () => {
      frames.flush()
    })
    expect(result.current).toBe(199)
    expect(wrapperNode.getBoundingClientRect).toHaveBeenCalledTimes(1)
    // The clamp line is cached between frames: only the wrapper top is re-read.
    expect(tabbarNode.getBoundingClientRect).not.toHaveBeenCalled()
  })

  test('ignores scroll events from a scroller inside the wrapper', async () => {
    const { result } = await renderClamp({ anchoredTop: 176 })
    wrapperNode.getBoundingClientRect.mockClear()
    querySelector.mockClear()

    // An inner list scrolls its content under a chip anchored outside it: the
    // wrapper box does not move, so nothing needs re-measuring.
    wrapperTop = -276
    await fireScroll(innerScroller)
    expect(result.current).toBe(0)
    expect(wrapperNode.getBoundingClientRect).not.toHaveBeenCalled()
    expect(querySelector).not.toHaveBeenCalled()

    // A page scroll moves the wrapper and clamps the chip.
    await fireScroll({ documentScroll: true })
    expect(result.current).toBe(199)
  })

  test('refreshes the cached clamp line on resize', async () => {
    const { result } = await renderClamp({ anchoredTop: 176 })
    wrapperNode.getBoundingClientRect.mockClear()
    tabbarNode.getBoundingClientRect.mockClear()

    tabbarRect = makeRect(820, 80)
    wrapperTop = -500
    await fireResize()

    expect(result.current).toBe(334)
    expect(tabbarNode.getBoundingClientRect).toHaveBeenCalledTimes(1)
  })

  test('cancels a pending scroll frame on unmount', async () => {
    const { unmount } = await renderClamp()
    wrapperNode.getBoundingClientRect.mockClear()

    wrapperTop = -276
    await act(async () => {
      fakeWindow.fire('scroll', { target: null })
    })
    expect(frames.pending()).toBe(1)
    await act(async () => {
      await unmount()
    })
    expect(frames.cancel).toHaveBeenCalled()
    expect(frames.pending()).toBe(0)
    await act(async () => {
      frames.flush()
    })

    expect(wrapperNode.getBoundingClientRect).not.toHaveBeenCalled()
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
