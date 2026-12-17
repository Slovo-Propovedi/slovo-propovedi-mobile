import { act } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { getSharedTestCtx, renderHookWithProviders } from '../../mocks/renderWithProviders'
import { isKeyboardFocusAtom } from '../focus-visibility/isKeyboardFocus'
import { createKeyEvent } from '../testing/createKeyEvent'
import { useArrowGroup } from './useArrowGroup'
import { useDomArrowGroup } from './useDomArrowGroup'
import { useMenuArrowFocus } from './useMenuArrowFocus'

const createNode = () => ({ focus: jest.fn() })

const createContainer = (nodes: unknown[]) => ({
  querySelectorAll: jest.fn(() => nodes),
})

const renderGroup = (
  options: {
    isSuspended?: boolean
    itemCount?: number
    orientation?: 'horizontal' | 'vertical'
  } = {},
) =>
  renderHookWithProviders(() =>
    useArrowGroup({
      isSuspended: options.isSuspended,
      itemCount: options.itemCount ?? 3,
      orientation: options.orientation ?? 'vertical',
    }),
  )

describe('useArrowGroup', () => {
  test('ArrowDown moves DOM focus to the next registered member and blocks scroll', async () => {
    const { result } = await renderGroup()
    const first = createNode()
    const second = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(second)
    })
    const event = createKeyEvent({ key: 'ArrowDown', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(event)
    })

    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(first.focus).not.toHaveBeenCalled()
    expect(event.preventDefault).toHaveBeenCalledTimes(1)
    expect(event.stopPropagation).toHaveBeenCalledTimes(1)
  })

  test('clamps at both ends without wrapping and still prevents page scroll', async () => {
    const { result } = await renderGroup()
    const first = createNode()
    const last = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(last)
    })
    const up = createKeyEvent({ key: 'ArrowUp', target: first })
    const down = createKeyEvent({ key: 'ArrowDown', target: last })

    await act(async () => {
      result.current.containerProps.onKeyDown(up)
      result.current.containerProps.onKeyDown(down)
    })

    expect(first.focus).not.toHaveBeenCalled()
    expect(last.focus).not.toHaveBeenCalled()
    expect(up.preventDefault).toHaveBeenCalledTimes(1)
    expect(down.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('horizontal group uses Left/Right and ignores Up/Down', async () => {
    const { result } = await renderGroup({ orientation: 'horizontal' })
    const first = createNode()
    const second = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
      result.current.getItemRef(1)(second)
    })
    const vertical = createKeyEvent({ key: 'ArrowDown', target: first })
    const right = createKeyEvent({ key: 'ArrowRight', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(vertical)
      result.current.containerProps.onKeyDown(right)
    })

    expect(vertical.preventDefault).not.toHaveBeenCalled()
    expect(second.focus).toHaveBeenCalledTimes(1)
  })

  test('Tab is left to the browser so it exits the group normally', async () => {
    const { result } = await renderGroup()
    const first = createNode()
    await act(async () => {
      result.current.getItemRef(0)(first)
    })
    const tab = createKeyEvent({ key: 'Tab', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(tab)
    })

    expect(first.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
    expect(tab.stopPropagation).not.toHaveBeenCalled()
  })
})

describe('useDomArrowGroup', () => {
  test('Left/Right move real DOM focus between queried buttons, clamped at ends', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() =>
      useDomArrowGroup({ orientation: 'horizontal' }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    const right = createKeyEvent({ key: 'ArrowRight', target: first })
    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(right.preventDefault).toHaveBeenCalledTimes(1)

    const rightAtEnd = createKeyEvent({ key: 'ArrowRight', target: second })
    await act(async () => {
      result.current.containerProps.onKeyDown(rightAtEnd)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(rightAtEnd.preventDefault).toHaveBeenCalledTimes(1)

    const left = createKeyEvent({ key: 'ArrowLeft', target: second })
    await act(async () => {
      result.current.containerProps.onKeyDown(left)
    })
    expect(first.focus).toHaveBeenCalledTimes(1)
  })

  test('stands down while another surface owns the arrows', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() =>
      useDomArrowGroup({ isSuspended: true, orientation: 'horizontal' }),
    )
    ;(result.current.containerRef as { current: unknown }).current = container
    const right = createKeyEvent({ key: 'ArrowRight', target: first })

    await act(async () => {
      result.current.containerProps.onKeyDown(right)
    })

    expect(second.focus).not.toHaveBeenCalled()
    expect(right.preventDefault).not.toHaveBeenCalled()
  })
})

describe('useMenuArrowFocus', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    isKeyboardFocusAtom(getSharedTestCtx(), false)
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('autofocuses the first menu item when opened with keyboard modality armed', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rerender({ visible: true })
    })

    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(second.focus).not.toHaveBeenCalled()
  })

  test('does not autofocus the first item when the menu opens from a tap', async () => {
    const first = createNode()
    const container = createContainer([first])
    const { rerender, result } = await renderHookWithProviders(
      (props: { visible: boolean }) => useMenuArrowFocus(props),
      { initialProps: { visible: false } },
    )
    ;(result.current.containerRef as { current: unknown }).current = container

    await act(async () => {
      rerender({ visible: true })
    })

    expect(first.focus).not.toHaveBeenCalled()
  })

  test('ArrowUp/ArrowDown move between items and clamp at the ends', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    isKeyboardFocusAtom(getSharedTestCtx(), true)
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container

    const down = createKeyEvent({ key: 'ArrowDown', target: first })
    const upAtTop = createKeyEvent({ key: 'ArrowUp', target: second })
    await act(async () => {
      result.current.menuProps.onKeyDown(upAtTop)
    })
    expect(first.focus).toHaveBeenCalledTimes(1)
    expect(upAtTop.preventDefault).toHaveBeenCalledTimes(1)

    await act(async () => {
      result.current.menuProps.onKeyDown(down)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)

    const downAtEnd = createKeyEvent({ key: 'ArrowDown', target: second })
    await act(async () => {
      result.current.menuProps.onKeyDown(downAtEnd)
    })
    expect(second.focus).toHaveBeenCalledTimes(1)
    expect(downAtEnd.preventDefault).toHaveBeenCalledTimes(1)
  })

  test('Tab leaves the menu group untouched', async () => {
    const first = createNode()
    const second = createNode()
    const container = createContainer([first, second])
    const { result } = await renderHookWithProviders(() => useMenuArrowFocus({ visible: false }))
    ;(result.current.containerRef as { current: unknown }).current = container
    const tab = createKeyEvent({ key: 'Tab', target: first })

    await act(async () => {
      result.current.menuProps.onKeyDown(tab)
    })

    expect(second.focus).not.toHaveBeenCalled()
    expect(tab.preventDefault).not.toHaveBeenCalled()
  })
})
